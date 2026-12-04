// Drawing for the title, how-to-play, settings and pause screens, the first-run hint and the map
// overlay's captions. All text goes through render.js's pixel font (`txt`), and panels use the
// pick-card 9-slice (`panel`) so the menus look like the pick screen. `g` is the small bundle of
// render.js helpers: { ctx, txt, TXT, fill, panel, VIEW_W, VIEW_H }.
import { menuRects, TRACK } from './menuLayout.js';
import { HOWTO, HOWTO_GOAL, CREDITS, VERSION_LABEL, TEXT } from './ui.config.js';
import { store } from './storage.js';
import { measureText, fontScale, FONTS } from './art/font.js';
import {
  fxNow, prune, flashAlpha, shakeX, nodeAlpha, lineAlpha, wireProgress, floats, sparks,
} from './sanctumFx.js';
import { ui, settingValue, currentNotice } from './ui.js';
import { ROOT, NODE } from './tree.config.js';
import { floorsShown, rankOf } from './tree.js';
import {
  sanctumRects, webLines, nodeLabels, tooltipLines, toScreen, zoomOf, branchColor, TIP, VIEW, SANCTUM_HINT_Y,
} from './sanctumLayout.js';

const GOLD = '#ffd86b';
const EMBER = '#ffb347';
const TITLE_RUNS = 3; // the full list is on the Run history screen
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

function dim(g, a) {
  g.fill(`rgba(0,0,0,${a})`);
  g.ctx.fillRect(0, 0, g.VIEW_W, g.VIEW_H);
}

function heading(g, text, y, size = TEXT.heading, color = '#fff') {
  g.TXT.align = 'center';
  g.TXT.size = size;
  g.fill(color);
  g.txt(text, g.VIEW_W / 2, y);
}

function button(g, r, selected) {
  g.panel(r.x, r.y, r.w, r.h, selected ? 'panel:1' : 'panel:0'); // the gold trim marks the selection
  if (selected) {
    g.ctx.strokeStyle = GOLD;
    g.ctx.lineWidth = 2;
    g.ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }
  g.TXT.align = 'center';
  g.TXT.size = TEXT.body;
  g.fill(selected ? GOLD : '#fff');
  g.txt(r.label, r.x + r.w / 2, r.y + r.h / 2 + 7);
}

function buttons(g, context) {
  menuRects(context).forEach((r, i) => button(g, r, i === ui.sel));
}

export function drawTitle(g) {
  dim(g, 0.6);
  heading(g, CREDITS, 44, TEXT.small, '#aaa');
  g.TXT.align = 'right';
  g.TXT.size = TEXT.body;
  g.fill('#aaa');
  g.txt(VERSION_LABEL, g.VIEW_W - 16, 28);
  g.TXT.align = 'left';
  g.fill(EMBER);
  g.txt(`Embers ${store.data.embers}`, 16, 28);
  heading(g, 'DUNGEY', 120, TEXT.title, GOLD);
  heading(g, 'Survive. Level up. Find the stairs.', 150, TEXT.small, '#ccc');
  buttons(g, 'title');
  heading(g, 'Choose: Arrows/W/S. Select: Enter/Click.', 432, TEXT.small, '#999');
  const d = store.data;
  if (d.best.time > 0 || d.runs.length) {
    heading(g, `Most embers: ${d.best.embers}    Best time: ${clock(d.best.time)}    Most kills: ${d.best.kills}`, 456, TEXT.small, '#fff');
    const floors = floorsShown(d.ranks);
    const rows = d.runs.slice(0, TITLE_RUNS);
    g.TXT.size = TEXT.small;
    g.TXT.align = 'center';
    g.fill('#bbb');
    rows.forEach((r, i) => {
      g.txt(`${i + 1}.  ${r.embers} embers   ${clock(r.time)}   ${r.kills} kills${floors ? `   floor ${r.floor}` : ''}${r.overtime ? '   overtime' : ''}`, g.VIEW_W / 2, 478 + i * 18);
    });
  }
  storageNotice(g, 536);
}

export function drawPause(g) {
  dim(g, 0.6);
  heading(g, 'PAUSED', 170, 32);
  buttons(g, 'pause');
  heading(g, 'Resume: Esc', 466, TEXT.small, '#999');
}

export function drawHowto(g) {
  dim(g, 0.82);
  heading(g, 'HOW TO PLAY', 64, 32);
  g.TXT.size = TEXT.body;
  HOWTO.forEach((row, i) => {
    const y = 128 + i * 27;
    g.TXT.align = 'right';
    g.fill(GOLD);
    g.txt(row.label, 450, y);
    g.TXT.align = 'left';
    g.fill('#fff');
    g.txt(row.does, 474, y);
  });
  g.fill('#cfd8ff');
  HOWTO_GOAL.forEach((line, i) => heading(g, line, 410 + i * 26, TEXT.small, '#cfd8ff'));
  buttons(g, 'howto');
}

// Every stored run (up to 20), newest first: time, kills, embers, floor (once floors are unlocked), overtime.
export const HISTORY_COLS = [
  { key: 'n', title: '#', x: 110 },
  { key: 'time', title: 'TIME', x: 170 },
  { key: 'kills', title: 'KILLS', x: 290 },
  { key: 'embers', title: 'EMBERS', x: 420 },
  { key: 'floor', title: 'FLOOR', x: 570 },
  { key: 'overtime', title: 'OVERTIME', x: 690 },
];
export const historyCols = (ranks) => HISTORY_COLS.filter((c) => c.key !== 'floor' || floorsShown(ranks));
export function historyRows(runs) {
  return runs.slice(0, 20).map((r, i) => ({
    n: String(i + 1), time: clock(r.time), kills: String(r.kills), embers: String(r.embers), floor: String(r.floor), overtime: r.overtime ? 'yes' : '-',
  }));
}
export function drawHistory(g) {
  dim(g, 0.84);
  heading(g, 'RUN HISTORY', 40, 32);
  const runs = store.data.runs;
  const rows = historyRows(runs);
  g.TXT.align = 'left';
  g.TXT.size = TEXT.body;
  if (!rows.length) {
    heading(g, store.notice() ? 'Saving is off, so no history.' : 'No runs yet.', 230, TEXT.small, '#ccc');
    storageNotice(g, 262);
  } else {
    const cols = historyCols(store.data.ranks);
    g.fill(GOLD);
    for (const c of cols) g.txt(c.title, c.x, 88);
    rows.forEach((row, i) => {
      g.fill(i === 0 ? '#fff' : '#cfd8ff');
      for (const c of cols) g.txt(row[c.key], c.x, 110 + i * 18);
    });
    storageNotice(g, 470);
  }
  buttons(g, 'history');
}

function storageNotice(g, y) {
  const n = store.notice();
  if (!n) return;
  heading(g, n, y, TEXT.small, '#ffb347');
}

export function drawSettings(g) {
  dim(g, 0.82);
  heading(g, 'SETTINGS', 64, 32);
  menuRects('settings').forEach((r, i) => {
    const selected = i === ui.sel;
    if (r.kind === 'button') { button(g, r, selected); return; }
    if (selected) {
      g.fill('rgba(255,255,255,0.07)');
      g.ctx.fillRect(r.x, r.y, r.w, r.h);
      g.ctx.strokeStyle = GOLD;
      g.ctx.lineWidth = 2;
      g.ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    g.TXT.align = 'left';
    g.TXT.size = TEXT.body;
    g.fill(selected ? GOLD : '#fff');
    g.txt(r.label, r.x + 12, r.y + 24);
    const v = settingValue(r.id);
    if (r.kind === 'slider') {
      const ty = r.y + r.h / 2;
      g.fill('rgba(255,255,255,0.22)');
      g.ctx.fillRect(TRACK.x, ty - 3, TRACK.w, 6);
      g.fill(GOLD);
      g.ctx.fillRect(TRACK.x, ty - 3, TRACK.w * v, 6);
      g.fill('#fff');
      g.ctx.fillRect(Math.round(TRACK.x + TRACK.w * v) - 4, ty - 10, 8, 20);
      g.TXT.align = 'left';
      g.fill('#fff');
      g.txt(`${Math.round(v * 100)}%`, TRACK.x + TRACK.w + 20, r.y + 24);
    } else {
      g.fill(v ? GOLD : '#999');
      g.TXT.align = 'left';
      g.txt(r.id === 'mute' ? (v ? 'Muted' : 'Sound on') : (v ? 'On (F)' : 'Off (F)'), TRACK.x, r.y + 24);
    }
  });
  const msg = currentNotice();
  if (msg) heading(g, msg, 470, TEXT.small, '#ffb347');
  storageNotice(g, 494);
  heading(g, 'Choose: W/S. Adjust: A/D. Back: Esc.', 524, TEXT.small, '#999');
}

// The controls hint for the first seconds of a first run.
export function drawHint(g) {
  const w = 600;
  const x = (g.VIEW_W - w) / 2;
  const y = 384;
  g.fill('rgba(0,0,0,0.6)');
  g.ctx.fillRect(x, y, w, 62);
  g.TXT.align = 'center';
  g.TXT.size = TEXT.body;
  g.fill('#fff');
  g.txt('Move: WASD/Arrows     Aim: Mouse', g.VIEW_W / 2, y + 22);
  g.TXT.size = TEXT.body;
  g.fill('#ccc');
  g.txt('Weapons fire automatically. Pause: Esc.', g.VIEW_W / 2, y + 48);
}

// Captions around the full map (the map itself is drawn by minimap.js).
export function drawMapCaptions(g, rect) {
  g.TXT.align = 'left';
  g.TXT.size = TEXT.body;
  g.fill(GOLD);
  g.txt('MAP', rect.x - 8, 16);
  g.TXT.align = 'center';
  g.TXT.size = TEXT.body;
  g.fill('#ccc');
  g.txt('Close: Tab/Esc. The game keeps running.', g.VIEW_W / 2, rect.y + rect.h + 22);
}

// ---------- the Sanctum (skill tree) ----------
// Colours per node state: the cost text on a box.
const STATE_COLOR = {
  available: GOLD, short: '#e07a6a', locked: '#8a8a96', soon: '#8a8a96', maxed: '#8fe08a',
};
const QUIP = '#a89cc4'; // muted lilac, drawn slanted
// A node box's status, shown as the colour of its inner border (owner, 0.2.0).
export const BOX_STATUS = {
  unavailable: '#5c5c6a', // locked, Coming soon, or ????
  short: '#c0503c', // not enough embers
  available: '#7fd36b', // can be bought now
  maxed: GOLD,
};
export const boxStatus = (state) => (state === 'locked' || state === 'soon' ? 'unavailable' : state);

// The focused node: the one under the selection, else the last node looked at.
export function sanctumFocus(rects = sanctumRects(ui.cam, store.data.ranks)) {
  const r = rects[ui.sel];
  return r?.kind === 'node' ? r.id : (ui.focus ?? ROOT);
}

export const SANCTUM_HINT = 'Move: WASD. Buy: Enter/Click. Pan: Drag. Zoom: Scroll/+/-. Branch: Q/E. Run: R. Exit: Esc.';

// The quip in the tooltip: a wave runs along it, each letter bobbing up and down (owner, 0.2.0).
export const WAVE = { amp: 2, speed: 4, step: 0.45 }; // px, radians a second, radians per letter
export function waveText(g, text, x, y, t) {
  const k = Math.max(2, fontScale(g.TXT.size));
  const m = (str) => measureText(str, k);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ') continue;
    const cx = x + m(text.slice(0, i + 1)) - m(ch); // where this letter starts in the whole line
    g.txt(ch, cx, y + Math.round(Math.sin(t * WAVE.speed - i * WAVE.step) * WAVE.amp));
  }
}

export function drawSanctum(g) {
  dim(g, 0.86);
  const { ctx } = g;
  const d = store.data;
  const cam = ui.cam;
  const rects = sanctumRects(cam, d.ranks);
  heading(g, 'SANCTUM', 38, TEXT.heading, GOLD);
  g.TXT.align = 'left';
  g.TXT.size = TEXT.body;
  g.fill(EMBER);
  g.txt(`Embers: ${d.embers}`, 16, 30);
  if (ui.sanctumFrom === 'run' && ui.banked > 0) {
    g.TXT.align = 'right';
    g.fill('#ccc');
    g.txt(`Last run: +${ui.banked}`, g.VIEW_W - 16, 30);
  }
  // the web, clipped to its window. Text is drawn only for boxes wholly inside it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();
  const t = fxNow();
  prune(t);
  // Metro-style lines in the branch colours: faint until lit, then solid. Unlit lines go first so a lit
  // line shows on top where two share a leg.
  const Zl = zoomOf(cam);
  ctx.lineWidth = Math.max(2, Math.round(4 * Zl.s));
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'square';
  const path = (pts, color, upto = 1) => { // the first `upto` (0..1) of a polyline, by length
    const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    let left = lens.reduce((x, y) => x + y, 0) * upto;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for (let i = 1; i < pts.length && left > 0; i++) {
      const f = Math.min(1, left / (lens[i - 1] || 1));
      ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
      left -= lens[i - 1];
    }
    ctx.stroke();
  };
  const lines = webLines(d.ranks, true);
  for (const lit of [false, true]) {
    for (const l of lines) {
      const wp = wireProgress(l, t); // a line a purchase just lit fills with colour from its start
      if (l.met !== lit && wp === null) continue;
      if (wp !== null && lit) continue; // animating lines are drawn in the unlit pass, then filled below
      const pts = l.pts.map((p) => toScreen(cam, ...p));
      const color = branchColor(l.branch);
      const alpha = lineAlpha(l, t); // a line a purchase just revealed fades in
      ctx.globalAlpha = alpha * 0.28;
      path(pts, color);
      ctx.globalAlpha = alpha;
      if (wp !== null) path(pts, color, wp);
      else if (l.met) path(pts, color);
    }
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
  const focus = sanctumFocus(rects);
  const Z = zoomOf(cam);
  rects.forEach((r0, i) => {
    if (r0.kind !== 'node') return;
    const r = { ...r0, x: r0.x + shakeX(r0.id, t) }; // a refused purchase shakes the box
    ctx.globalAlpha = nodeAlpha(r.id, t); // a node a purchase just revealed fades in
    if (r.x > VIEW.x + VIEW.w || r.y > VIEW.y + VIEW.h || r.x + r.w < VIEW.x || r.y + r.h < VIEW.y) return;
    const selected = i === ui.sel;
    const lab = nodeLabels(r.id, d.ranks, d.embers);
    const dull = lab.state === 'locked' || lab.state === 'soon';
    g.panel(r.x, r.y, r.w, r.h, lab.state === 'maxed' || selected || r.id === ROOT ? 'panel:1' : 'panel:0');
    if (dull) { g.fill('rgba(0,0,0,0.45)'); ctx.fillRect(r.x, r.y, r.w, r.h); }
    // Owned (any rank): the box is filled with its branch's colour.
    if (rankOf(d.ranks, r.id) >= 1) {
      g.fill(r.id === ROOT ? GOLD : branchColor(NODE[r.id].branch));
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * 0.32;
      ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
      ctx.globalAlpha = a0;
    }
    // Status: the inner border's colour.
    ctx.strokeStyle = BOX_STATUS[boxStatus(lab.state)];
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    if (r.id !== ROOT) { // the branch's colour as a stripe along the top, dimmer while out of reach
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * (dull ? 0.5 : 1);
      g.fill(branchColor(NODE[r.id].branch));
      ctx.fillRect(r.x + 5, r.y + 5, r.w - 10, 2 * Math.max(1, Z.k / 2));
      ctx.globalAlpha = a0;
    }
    const fl = flashAlpha(r.id, t); // a purchase flashes the box gold
    if (fl > 0) { g.fill(`rgba(255,216,107,${fl.toFixed(3)})`); ctx.fillRect(r.x, r.y, r.w, r.h); }
    if (selected || r.id === focus) {
      ctx.strokeStyle = selected ? GOLD : 'rgba(255,216,107,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    }
    // Node text is the small font (5k px capitals: k is 2, or 4 zoomed in). Each line shows when it fits
    // in the web on its own, so a box cut off by the edge keeps whatever is still readable.
    const k = Z.k;
    if (k === 4) g.TXT.size = TEXT.heading; // 4x, zoomed in
    else g.TXT.size = TEXT.small;
    g.TXT.font = 'small';
    const m = (t) => measureText(t, k, FONTS.small);
    const fits = (x0, x1, base) => x0 >= VIEW.x + 4 && x1 <= VIEW.x + VIEW.w - 4 && base - 5 * k >= VIEW.y && base + k <= VIEW.y + VIEW.h;
    // Centred: the name on top, then rank and cost side by side as one centred pair (???? in the middle).
    // Zoomed out, the name only.
    const cx = r.x + r.w / 2;
    const nameY = r.vis === 'mystery' ? r.y + Math.round((r.h + 5 * k) / 2) : r.y + Z.nameY;
    g.TXT.align = 'left';
    g.fill(dull ? '#9a9aa6' : '#fff');
    const nw = m(r.label);
    if (fits(cx - nw / 2, cx + nw / 2, nameY)) g.txt(r.label, Math.round(cx - nw / 2), nameY);
    const parts = Z.subY === null ? [] : [[lab.rank, '#cfd8ff'], [lab.right, STATE_COLOR[lab.state]]].filter(([t]) => t);
    const gap = 6 * k;
    const total = parts.reduce((w, [t]) => w + m(t), 0) + gap * Math.max(0, parts.length - 1);
    let x = Math.round(cx - total / 2);
    for (const [t, c] of parts) {
      g.fill(c);
      if (fits(x, x + m(t), r.y + Z.subY)) g.txt(t, x, r.y + Z.subY);
      x += m(t) + gap;
    }
    g.TXT.font = 'main';
    ctx.globalAlpha = 1;
  });
  // ember sparks: squares that shrink and fade as they fall, and the floating "-cost"
  sparks(t).forEach((sp, i) => {
    const [x, y] = toScreen(cam, NODE[sp.id].web[0] + sp.x, NODE[sp.id].web[1] + sp.y);
    const size = sp.life > 0.5 ? 4 : 2;
    ctx.globalAlpha = Math.min(1, sp.life * 2);
    g.fill(i % 2 ? EMBER : '#fff3c4');
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  });
  ctx.globalAlpha = 1;
  g.TXT.size = TEXT.body;
  g.TXT.align = 'center';
  for (const f of floats(t)) {
    const [x, y] = toScreen(cam, ...NODE[f.id].web);
    ctx.globalAlpha = f.alpha;
    g.fill(EMBER);
    g.txt(f.text, x, Math.round(y - Z.h / 2 - 4 - f.dy));
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // tooltip and buttons
  g.panel(TIP.x, TIP.y, TIP.w, TIP.h, 'panel:0');
  g.TXT.size = TEXT.body;
  for (const l of tooltipLines(focus, d.ranks, d.embers)) {
    g.TXT.align = l.align;
    g.TXT.slant = !!l.slant;
    const tint = focus === ROOT ? null : branchColor(NODE[focus]?.branch);
    g.fill({
      name: tint ?? GOLD, status: l.state === 'short' ? STATE_COLOR.short : '#fff', effect: '#fff', now: '#9fe08a', quip: tint ?? QUIP,
    }[l.role]);
    if (l.role === 'quip') waveText(g, l.text, l.x, l.y, t);
    else g.txt(l.text, l.x, l.y);
  }
  g.TXT.slant = false;
  rects.forEach((r, i) => { if (r.kind === 'button') button(g, r, i === ui.sel); });
  // When saving is blocked the notice takes the hint's line (purchases then last only this visit).
  const n = store.notice();
  if (n) heading(g, n, SANCTUM_HINT_Y, TEXT.small, EMBER);
  else heading(g, SANCTUM_HINT, SANCTUM_HINT_Y, TEXT.small, '#999');
}
