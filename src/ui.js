// Menus, screen flow and onboarding state. No DOM import: the keyboard handler is given events, the
// renderer reads `ui`, and tests drive both directly.
//
// Screens: `ui.screen` is null while a run is on screen, else 'title' | 'howto' | 'settings' | 'history'
// | 'sanctum'. The Sanctum (skill tree) opens from the title, and every finished run goes there: the
// end screen's keys and clicks all lead to it, and its New run button starts the next run.
// The pause menu is not a screen of its own: it is what shows when the loop is paused during a run.
//
// ESC RULES (one place, `escape()` below). First match wins:
//   1. settings or how-to-play open  -> go back (to the title, or to the pause menu if opened from it)
//   2. title screen                  -> nothing
//   3. Sanctum                       -> the title (with a fresh run behind it, using the new ranks)
//   4. full map open                 -> close the map only (it does not pause)
//   5. dead                          -> the Sanctum
//   6. otherwise (playing, pick, paused) -> toggle pause, as before
// So Esc from the map never pauses; Esc from settings opened in the pause menu returns to the pause
// menu and a second Esc resumes. The pick screen pauses like any frame of play (the clock stops with
// the loop, which is the existing pause, not a new one).
// TAB: opens or closes the full map, only while a run is live (no menu, not paused, not dead, no
// pick open). The game keeps running underneath. F: fullscreen, any time. M: mute, any time.
import { game, resetGame, runSummary, endRun } from './game.js';
import { FULL, rulesFrom } from './meta.js';
import { isPaused, setPaused, togglePause } from './loop.js';
import { audio } from './audio.js';
import { store } from './storage.js';
import { setShakeScale, shake } from './shake.js';
import { toggleFullscreen, isFullscreen, fullscreenMessage } from './fullscreen.js';
import { menuRects, itemAt, sliderValue } from './menuLayout.js';
import {
  sanctumRects, sanctumItemAt, moveSel, follow, clampCam, inView, branchHeads, zoomCam, zoomOf, VIEW,
} from './sanctumLayout.js';
import { NODE, ROOT, TREE } from './tree.config.js';
import { buy, visibility, nextCost } from './tree.js';
import { bought, refused } from './sanctumFx.js';
import { HINT } from './ui.config.js';
import { mouse, drainWheel } from './input.js';
import { player } from './entities.js';
import { updateCamera } from './camera.js';

export const ui = {
  unlockAll: false, // ?unlock=all: every run uses the FULL rules (developers, soak and harness scripts)
  banked: 0, // embers the last finished run added to the bank (the end screen shows it)
  screen: null, // null (a run) | 'title' | 'howto' | 'settings' | 'history' | 'sanctum'
  cam: { x: 0, y: 0 }, // Sanctum: the web point at the centre of its window (starts on the root); kept between visits
  pan: null, // Sanctum: a mouse drag in progress { mx, my, cx, cy }
  focus: null, // Sanctum: the node the tooltip describes (the last node selected)
  sanctumFrom: 'title', // 'title' | 'run' (opened from the end screen: shows what the run banked)
  from: 'title', // where how-to-play or settings was opened from: 'title' | 'pause'
  mapOpen: false,
  sel: 0, // selected item on the current menu
  drag: null, // id of the slider being dragged with the mouse
  notice: '', // a short transient message (a failed fullscreen)
  noticeUntil: 0,
  runRecorded: false, // this run's record is already saved
  newBest: null, // { score, time, kills } booleans for the run that just ended
  hint: { active: false, t: 0, start: null, aim: null },
};

// Keys handled by `onKeyDown` below (main.js installs it), beside the ones input.js queues.
export const GLOBAL_KEYS = ['Escape', 'm', 'f', 'Tab'];

// Which menu is up: 'title' | 'howto' | 'settings' | 'history' | 'sanctum' | 'pause' | null.
export function context() {
  if (ui.screen) return ui.screen;
  if (isPaused() && game.state === 'playing') return 'pause';
  return null;
}

// A screen that replaces play: nothing updates while it is open.
export const isModal = () => ui.screen !== null;

const notify = (text) => { ui.notice = text; ui.noticeUntil = Date.now() + 3000; };
export const currentNotice = () => (ui.notice && Date.now() < ui.noticeUntil ? ui.notice : '');

// ---------- settings ----------
export function settingValue(id) {
  switch (id) {
    // The store is the source of truth for sound, so the screen is right even if WebAudio is missing
    // (the audio setters do nothing then). Shake reads the live scale, which ?shake= can set.
    case 'master': return store.settings.master;
    case 'music': return store.settings.music;
    case 'sfx': return store.settings.sfx;
    case 'shake': return Math.min(1, shake.scale);
    case 'mute': return store.settings.muted;
    case 'fullscreen': return isFullscreen();
    default: return 0;
  }
}

const q = (v) => Math.round(Math.max(0, Math.min(1, v)) * 20) / 20; // steps of 0.05

export function setSetting(id, v) {
  const prev = store.settings[id === 'mute' ? 'muted' : id];
  if (id === 'master') { const n = q(v); audio.setMasterVolume(n); store.updateSettings({ master: n }); }
  else if (id === 'music') { const n = q(v); audio.setMusicVolume(n); store.updateSettings({ music: n }); }
  else if (id === 'sfx') { const n = q(v); audio.setSfxVolume(n); store.updateSettings({ sfx: n }); }
  else if (id === 'shake') { const n = q(v); setShakeScale(n); store.updateSettings({ shake: n }); }
  else if (id === 'mute') { audio.setMuted(!!v); store.updateSettings({ muted: !!v }); }
  return prev;
}

// Apply saved settings at load. `shakeFromUrl` keeps ?shake=... in charge for the session.
export function applySavedSettings({ shakeFromUrl = false } = {}) {
  const s = store.settings;
  audio.setMasterVolume(s.master);
  audio.setMusicVolume(s.music);
  audio.setSfxVolume(s.sfx);
  audio.setMuted(s.muted);
  if (!shakeFromUrl) setShakeScale(s.shake);
}

export async function toggleFs() {
  const res = await toggleFullscreen();
  if (!res.ok) notify(fullscreenMessage(res.reason));
  else store.updateSettings({ fullscreen: res.on });
  return res;
}

// ---------- run flow ----------
// Call whenever a run begins (first Play, ?play, restart after death).
export function newRun() {
  ui.runRecorded = false;
  ui.newBest = null;
  ui.mapOpen = false;
  ui.hint = { active: !store.data.hintSeen, t: 0, start: null, aim: null };
}

export function startPlay() {
  ui.screen = null;
  ui.sel = 0;
  newRun();
  // A saved fullscreen preference is applied on this click or key press, the gesture browsers need.
  if (store.settings.fullscreen && !isFullscreen()) toggleFs();
}

// The rules a new run uses: the player's owned ranks, or everything with ?unlock=all.
export function runRules() {
  return ui.unlockAll ? FULL : rulesFrom(store.data.ranks);
}

// Start a fresh run with the player's rules. `seed` is random when omitted.
export function resetRun(seed) {
  resetGame(seed === undefined ? { rules: runRules() } : { seed, rules: runRules() });
}

export function toTitle() {
  setPaused(false);
  resetRun(); // a fresh seed behind the title
  updateCamera(player); // nothing updates behind a menu, so point the camera at the new spawn here
  ui.screen = 'title';
  ui.sel = 0;
  ui.mapOpen = false;
  ui.hint.active = false;
}

export function initUi({ skipTitle }) {
  updateCamera(player);
  if (skipTitle) { ui.screen = null; newRun(); } else { ui.screen = 'title'; ui.sel = 0; }
}

// The Sanctum. From the end screen (`from` 'run') the run is recorded first, so its embers are in the
// bank even if Esc reached here before the update loop saw the death. The selection starts on New run,
// so Enter, Enter (or R, R) from the end screen is a quick restart.
export function openSanctum(from = 'title') {
  if (from === 'run') onDeath();
  setPaused(false);
  ui.screen = 'sanctum';
  ui.sanctumFrom = from;
  ui.mapOpen = false;
  ui.hint.active = false;
  ui.pan = null;
  ui.cam = clampCam(ui.cam, store.data.ranks);
  ui.sel = sanctumRects(ui.cam, store.data.ranks).findIndex((r) => r.id === 'newrun');
  if (!NODE[ui.focus]) ui.focus = ROOT;
}

// Has this player played before? Any finished run, any ember earned or any rank owned. Play on the title
// then opens the Sanctum first (owner, 0.2.0); a first-time player goes straight into a run.
export function hasSave(d = store.data) {
  return d.runs.length > 0 || d.lifetimeEmbers > 0 || Object.values(d.ranks).some((r) => r > 0);
}

// New run from the Sanctum: a fresh seed and the rules from the ranks owned now.
export function newRunFromSanctum() {
  setPaused(false);
  resetRun();
  updateCamera(player);
  startPlay();
}

// Select a node and bring it into view.
function selectNode(id) {
  ui.sel = sanctumRects(ui.cam, store.data.ranks).findIndex((r) => r.id === id);
  ui.focus = id;
  ui.cam = follow(ui.cam, id, store.data.ranks);
}

// Q and E: the first node of the previous or next branch, with the view centred on that branch.
function jumpBranch(dir) {
  const cur = NODE[ui.focus]?.branch;
  const heads = branchHeads(store.data.ranks);
  const i = heads.findIndex((id) => NODE[id].branch === cur);
  const n = heads.length;
  const id = heads[i < 0 ? (dir > 0 ? 0 : n - 1) : (i + dir + n) % n];
  const nodes = TREE.filter((x) => x.branch === NODE[id].branch && visibility(x.id, store.data.ranks) !== 'hidden'); // centre on what shows of the branch, then make sure its first node does
  ui.cam = clampCam({ ...ui.cam, x: nodes.reduce((t, x) => t + x.web[0], 0) / nodes.length, y: nodes.reduce((t, x) => t + x.web[1], 0) / nodes.length }, store.data.ranks);
  selectNode(id);
}

function open(id) {
  ui.from = ui.screen === 'title' ? 'title' : 'pause';
  ui.screen = id;
  ui.sel = 0;
}

function back() {
  ui.screen = ui.from === 'pause' ? null : 'title';
  ui.sel = 0;
}

// Record a finished run once, banking its embers. Call every tick; it does nothing until the run is
// over (death, the timer, or a quit from the pause menu).
export function onDeath() {
  if (game.state !== 'dead' || ui.runRecorded) return;
  ui.runRecorded = true;
  const r = runSummary();
  ui.banked = r.embers;
  ui.newBest = store.recordRun({
    time: r.time, kills: r.kills, score: r.score, floor: game.floor, overtime: r.reachedOvertime, seed: game.seed,
    embers: r.embers, timeUp: r.endReason === 'time',
  });
  ui.mapOpen = false;
}

// ---------- keys ----------
export function escape() {
  if (ui.screen === 'howto' || ui.screen === 'settings' || ui.screen === 'history') { back(); return 'back'; }
  if (ui.screen === 'title') return 'none';
  if (ui.screen === 'sanctum') { toTitle(); return 'title'; }
  if (ui.mapOpen) { ui.mapOpen = false; return 'map-closed'; }
  if (game.state === 'dead') { openSanctum('run'); return 'sanctum'; }
  togglePause();
  return isPaused() ? 'paused' : 'resumed';
}

export function tab() {
  if (ui.screen || isPaused() || game.state !== 'playing' || game.pick || !game.rules.map) return false; // MAP unlocks it
  ui.mapOpen = !ui.mapOpen;
  return true;
}

// The window keydown handler for the keys that must work in every state, including paused.
// main.js installs it; the others (movement, menu navigation, Enter, R, 1 to 3) come through the
// queue in src/input.js. Returns true when it handled the key.
export function onKeyDown(e) {
  if (e.repeat) return false;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!GLOBAL_KEYS.includes(k)) return false;
  e.preventDefault?.();
  if (k === 'Escape') escape();
  else if (k === 'Tab') tab();
  else if (k === 'm') setSetting('mute', !store.settings.muted);
  else if (k === 'f') toggleFs();
  return true;
}

// Keep screen state consistent each frame (the map must not stay open over a pick, a death or a menu).
export function sync() {
  if (ui.mapOpen && (ui.screen || isPaused() || game.state !== 'playing' || game.pick)) ui.mapOpen = false;
  if (ui.drag && context() !== 'settings') ui.drag = null;
}

// ---------- menu input ----------
function adjust(rect, dir) {
  if (rect.kind === 'slider') setSetting(rect.id, settingValue(rect.id) + dir * 0.1);
  else if (rect.kind === 'toggle' && rect.id === 'mute') setSetting('mute', !store.settings.muted);
  else if (rect.kind === 'toggle' && rect.id === 'fullscreen') toggleFs();
}

function activate(rect) {
  if (rect.kind === 'node') { // buying: a chime when it works, a dull hit when it cannot
    ui.focus = rect.id;
    const before = { ...store.data.ranks };
    const cost = nextCost(rect.id, before);
    if (buy(store, rect.id)) { audio.sfx('levelup'); bought(rect.id, cost, before, store.data.ranks); } else { audio.sfx('hit'); refused(rect.id); }
    ui.sel = sanctumRects(ui.cam, store.data.ranks).findIndex((r) => r.id === rect.id); // a purchase can reveal nodes and shift the list
    return;
  }
  audio.sfx('pickchoose');
  switch (rect.id) {
    case 'play': if (hasSave()) openSanctum('title'); else startPlay(); break; // a returning player goes via the Sanctum
    case 'howto': case 'settings': case 'history': open(rect.id); break;
    case 'sanctum': openSanctum('title'); break;
    case 'newrun': newRunFromSanctum(); break;
    case 'title': toTitle(); break;
    case 'back': back(); break;
    case 'resume': setPaused(false); break;
    case 'quit': // a run abandoned from the pause menu still banks its embers
      endRun('quit');
      onDeath();
      toTitle();
      break;
    case 'mute': setSetting('mute', !store.settings.muted); break;
    case 'fullscreen': toggleFs(); break;
    default: break;
  }
}

let lastMx = -1;
let lastMy = -1;

// Run once a frame while a menu is up. `presses` and `clicks` are the drained input queues. Returns
// true when a menu consumed the frame's input.
export function handleMenuInput(presses, clicks) {
  const ctx = context();
  const wheel = drainWheel();
  if (!ctx) return false;
  if (ctx === 'sanctum') return handleSanctumInput(presses, clicks, wheel);
  const rects = menuRects(ctx);
  ui.sel = Math.max(0, Math.min(rects.length - 1, ui.sel));
  if (mouse.x !== lastMx || mouse.y !== lastMy) { // hover moves the selection, only when the mouse moves
    lastMx = mouse.x;
    lastMy = mouse.y;
    const h = itemAt(ctx, mouse.x, mouse.y);
    if (h >= 0) ui.sel = h;
  }
  for (const k of presses) {
    const n = rects.length;
    if (k === 'ArrowUp' || k === 'w') ui.sel = (ui.sel + n - 1) % n;
    else if (k === 'ArrowDown' || k === 's') ui.sel = (ui.sel + 1) % n;
    else if (k === 'ArrowLeft' || k === 'a') adjust(rects[ui.sel], -1);
    else if (k === 'ArrowRight' || k === 'd') adjust(rects[ui.sel], 1);
    else if (k === 'Enter' || k === ' ') {
      const r = rects[ui.sel];
      if (r.kind === 'slider') continue; // sliders use the arrow keys
      activate(r);
      if (context() !== ctx) break; // the menu changed: drop the rest of this frame's keys
    }
  }
  for (const c of clicks) {
    if (context() !== ctx) break;
    const i = itemAt(ctx, c.x, c.y);
    if (i < 0) continue;
    ui.sel = i;
    const r = rects[i];
    if (r.kind === 'slider') {
      if (c.x >= r.track.x - 8 && c.x <= r.track.x + r.track.w + 8) { ui.drag = r.id; setSetting(r.id, sliderValue(r, c.x)); }
    } else activate(r);
  }
  if (ui.drag) {
    if (mouse.down) { const r = rects.find((x) => x.id === ui.drag); if (r) setSetting(r.id, sliderValue(r, mouse.x)); }
    else ui.drag = null;
  }
  return true;
}

// The Sanctum's input: arrows (or WASD) move to the nearest item that way and the web scrolls to
// keep it in view; Enter or Space activates (a node buys a rank, a button acts); Q and E jump between
// branches; R starts a run. The mouse: hover focuses a node, a click acts like Enter, and a drag that
// starts on empty web pans it.
const DIRS = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
const VIEW_CX = VIEW.x + VIEW.w / 2;
const VIEW_CY = VIEW.y + VIEW.h / 2;
// Zoom one step in (1) or out (-1) about a screen point; the selection keeps its node.
export function zoomSanctum(dir, px, py) {
  const cam = zoomCam(ui.cam, dir, px, py, store.data.ranks);
  if (cam === ui.cam) return;
  const id = sanctumRects(ui.cam, store.data.ranks)[ui.sel]?.id;
  ui.cam = cam;
  ui.pan = null;
  ui.sel = Math.max(0, sanctumRects(ui.cam, store.data.ranks).findIndex((r) => r.id === id));
}

function handleSanctumInput(presses, clicks, wheel = []) {
  const rects = () => sanctumRects(ui.cam, store.data.ranks);
  ui.sel = Math.max(0, Math.min(rects().length - 1, ui.sel));
  for (const w of wheel) zoomSanctum(w.dir, ...(inView(w.x, w.y) ? [w.x, w.y] : [VIEW_CX, VIEW_CY]));
  if (ui.pan) {
    const { s } = zoomOf(ui.cam);
    if (mouse.down) ui.cam = clampCam({ ...ui.cam, x: ui.pan.cx - (mouse.x - ui.pan.mx) / s, y: ui.pan.cy - (mouse.y - ui.pan.my) / s }, store.data.ranks);
    else ui.pan = null;
  }
  if (!ui.pan && (mouse.x !== lastMx || mouse.y !== lastMy)) {
    const h = sanctumItemAt(ui.cam, mouse.x, mouse.y, store.data.ranks);
    if (h >= 0) { ui.sel = h; if (rects()[h].kind === 'node') ui.focus = rects()[h].id; }
  }
  lastMx = mouse.x;
  lastMy = mouse.y;
  for (const k of presses) {
    if (context() !== 'sanctum') return true; // a button left the Sanctum: drop the rest
    if (DIRS[k]) {
      ui.sel = moveSel(rects(), ui.sel, ...DIRS[k]);
      const r = rects()[ui.sel];
      if (r.kind === 'node') selectNode(r.id);
    } else if (k === 'q') jumpBranch(-1);
    else if (k === 'e') jumpBranch(1);
    else if (k === 'r') newRunFromSanctum();
    else if (k === '=' || k === '+') zoomSanctum(1, VIEW_CX, VIEW_CY);
    else if (k === '-') zoomSanctum(-1, VIEW_CX, VIEW_CY);
    else if (k === 'Enter' || k === ' ') activate(rects()[ui.sel]);
  }
  for (const c of clicks) {
    if (context() !== 'sanctum') break;
    const i = sanctumItemAt(ui.cam, c.x, c.y, store.data.ranks);
    if (i < 0) {
      if (inView(c.x, c.y)) ui.pan = { mx: c.x, my: c.y, cx: ui.cam.x, cy: ui.cam.y };
      continue;
    }
    ui.sel = i;
    activate(rects()[i]);
  }
  return true;
}

// ---------- first-run hint ----------
// Shows the controls for the first seconds of a run until the player has moved and aimed, or the
// timeout passes. Seen once (saved), it does not come back.
export function tickHint(dt) {
  const h = ui.hint;
  if (!h.active) return;
  h.t += dt;
  if (!h.start) { h.start = { x: player.x, y: player.y }; h.aim = { x: mouse.x, y: mouse.y }; }
  const moved = Math.hypot(player.x - h.start.x, player.y - h.start.y) >= HINT.moveDist;
  const aimed = Math.hypot(mouse.x - h.aim.x, mouse.y - h.aim.y) >= 20;
  if ((moved && aimed) || h.t >= HINT.timeout) { h.active = false; store.markHintSeen(); }
}
