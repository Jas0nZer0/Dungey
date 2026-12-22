// Canvas setup, resize scaling and drawing. Every body, tile, projectile, pickup, telegraph and
// effect is drawn from the sprite atlas (src/art/sheet.js) with drawImage. What stays flat on
// purpose: HUD and card panel backgrounds, the XP and boss bars, full-screen dim and tint
// overlays, the pause and death screens, and text (monospace). tests/art.test.mjs enforces that no
// entity body is drawn with fillRect.
import { TILE, VIEW_W, VIEW_H, PLAYER_SIZE } from './config.js';
import { map, mapWidth, mapHeight } from './map.js';
import { player } from './entities.js';
import { camera } from './camera.js';
import { fitCanvas, mapToGame } from './viewport.js';
import { mouse } from './input.js';
import { game, runSummary, clockTime, fadeLevel, timeLeft } from './game.js';
import { overtimeCue } from './overtime.js';
import { DIFFICULTY } from './difficulty.config.js';
import { ENEMIES, BOSS, BOSSES, bossDef } from './enemies.config.js';
import { fanBolts, lashRays } from './enemies.js';
import { stairsArrow } from './arrow.js';
import { build, xpForLevel, cardName, cardDesc, synergiesGained } from './build.js';
import { UPGRADES } from './upgrades.config.js';
import { WEAPONS } from './weapons.config.js';
import { SYNERGIES } from './synergies.config.js';
import { PICK } from './build.config.js';
import { pickCardRects, cardAt, cardTextRows } from './pickLayout.js';
import {
  SCALE, SPRITE_SIZE, ANIM, CREATURE_ANIM, FLASH,
} from './art.config.js';
import { createArt, paletteOf } from './art/sheet.js';
import { LAIR } from './lair.config.js';
import { bossPose, partPoint } from './bossrig.js';
import { tentacleChain, lashCarry, tentacleEnergy, tentacleRadius, tentacleAnchor, SEGMENTS } from './tentacles.js';
import { drawBossTell, drawBossEffect, drawBossBolt, drawDash, drawHazards } from './bossfx.js';
import { blit as blitFx } from './fxkit.js';
import { bossDesignOf } from './art/data.js';
import { BOSS_CANVAS } from './art/bosses.js';
import { TEXT, TEXT_MIN_SCALE } from './ui.config.js';
import { rasterText, fontScale, measureText, wrapText, FONTS } from './art/font.js';
import {
  KIND_KEYS, K, PROP_KEYS, computeKinds, isPropKind,
} from './tiles.js';
import { PROP_VARIANTS, PROP_FRAMES } from './art/data.js';
import { currentTheme, themeInfo } from './theme.js';
import { shakeOffset } from './shake.js';
import { createMinimap } from './minimap.js';
import { ui, context } from './ui.js';
import { store } from './storage.js';
import { floorsShown } from './tree.js';
import { sceneOf, curtainAt } from './curtain.js';
import {
  drawTitle, drawPause, drawHowto, drawSettings, drawHistory, drawSanctum, drawHint, drawMapCaptions,
} from './menus.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
canvas.style.cursor = 'none'; // the pixel crosshair replaces the OS cursor
ctx.imageSmoothingEnabled = false; // crisp pixel art

export { canvas };

// ---------- art ----------
// Tests replace the canvas factory, so the atlas builds in Node without a browser.
let makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
let art = null;
export function setCanvasFactory(factory) {
  makeCanvas = factory;
  art = null;
  minimap = makeMinimap();
  textCache.clear();
}
// The fog-of-war map cache (src/minimap.js). Rebuilt when the canvas factory is replaced.
const makeMinimap = () => createMinimap({ makeCanvas: (w, h) => makeCanvas(w, h) });
let minimap = makeMinimap();
export const getMinimap = () => minimap;
export const artBuildLog = () => getArt().buildLog; // atlas builds so far, for profiling
const getArt = () => (art ??= createArt({ makeCanvas: (w, h) => makeCanvas(w, h) }));
const fxSprites = (def) => { const f = getArt().fx(def?.id ?? 'keep'); return { img: f.canvas, rects: f.rects, tiles: f.tiles }; }; // the effect sprites of that boss (src/art/fxsheet.js)

// The sheet in use for the world being drawn: S.canvas is the atlas, R the rectangle table.
let S = null;
let R = null;
let T = 0; // animation clock: game.time, so a pause freezes every animation

let themeNow = 'keep';
function useTheme(theme) {
  themeNow = theme;
  S = getArt().sheet(theme);
  R = S.rects;
}

// Draw atlas entry `key` with its top-left at (x, y), optionally scaled.
function blit(key, x, y, k = 1) {
  const r = R[key];
  ctx.drawImage(S.canvas, r.x, r.y, r.w, r.h, Math.round(x), Math.round(y), r.w * k, r.h * k);
}
// Same, centred on (cx, cy).
function blitC(key, cx, cy, k = 1) {
  const r = R[key];
  ctx.drawImage(S.canvas, r.x, r.y, r.w, r.h, Math.round(cx - (r.w * k) / 2), Math.round(cy - (r.h * k) / 2), r.w * k, r.h * k);
}
// Same, centred and rotated by `angle` (radians, 0 = pointing right).
function blitRot(key, cx, cy, angle, k = 1) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(angle);
  blitC(key, 0, 0, k);
  ctx.restore();
}
const frameAt = (anim, offset = 0) => Math.floor(T * anim.fps + offset) % anim.frames;

// A creature sprite, centred on sx with its feet 2 px below the bottom of the hitbox (the atlas rect
// has one more native row under the feet for the ground shadow). Heads rise above the hitbox, as
// the view is 3/4 from above.
const BODY = { player: PLAYER_SIZE, boss: BOSS.size, big: BOSSES.keep.size, ...Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, v.size])) };
function blitCreature(key, name, sx, sy) {
  const sz = SPRITE_SIZE[name];
  blit(key, sx - (sz.w * SCALE) / 2, sy + BODY[name] / 2 + 2 - sz.h * SCALE);
}

// Fit the canvas to the window, keeping 16:9 (src/viewport.js: whole device pixels per game pixel
// at 1x and above, fractional only when the window is smaller than the game).
export function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const { cssW, cssH } = fitCanvas(w, h, dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  // Centre on a whole device pixel: a half-pixel offset would blur every edge of the picture.
  canvas.style.left = `${Math.floor((w * dpr - cssW * dpr) / 2) / dpr}px`;
  canvas.style.top = `${Math.floor((h * dpr - cssH * dpr) / 2) / dpr}px`;
}

// Called every frame: re-fit when the window size or the pixel ratio changed without an event reaching
// us (browser zoom, an iframe resized by its parent, fullscreen reporting late). Three numbers, no allocation.
export function checkViewport() {
  const dpr = window.devicePixelRatio || 1;
  if (window.innerWidth !== lastW || window.innerHeight !== lastH || dpr !== lastDpr) {
    lastW = window.innerWidth; lastH = window.innerHeight; lastDpr = dpr;
    resize();
  }
}
let lastW = 0;
let lastH = 0;
let lastDpr = 0;

// Client (window) coordinates to game-space coordinates. A zero-size canvas keeps the last point.
let lastGamePoint = { x: 0, y: 0 };
export function clientToGame(cx, cy) {
  const p = mapToGame(cx, cy, canvas.getBoundingClientRect());
  if (p) lastGamePoint = p;
  return lastGamePoint;
}

// Resize when the window, the pixel ratio, fullscreen or the orientation changes. The pixel ratio
// has no event of its own, so a matchMedia query for the current ratio re-arms itself after each change.
export function initRender() {
  resize();
  const again = () => { resize(); window.requestAnimationFrame?.(resize); }; // fullscreen reports its size a frame late in some browsers
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', again);
  for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, again);
  const watchRatio = () => {
    const mq = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    if (!mq) return;
    const onChange = () => { resize(); mq.removeEventListener?.('change', onChange); watchRatio(); };
    mq.addEventListener?.('change', onChange);
  };
  watchRatio();
}

// ---------- tiles ----------
// Tile kinds come from src/tiles.js (computed once per loaded map and theme). Each cell is one
// drawImage; a clutter cell draws its floor and then its prop, after the whole floor, so a tall prop
// can rise over the tile behind it. An animated prop picks its frame from game time and its own phase,
// so a pause freezes it, and it is still one drawImage.
export { KIND_KEYS, computeKinds };
let kinds = null;
let kindsFor = null;
const propCells = [];

function buildKinds() {
  const lf = game.lairFx;
  const open = lf && !lf.landed && lf.endT === null ? new Set(lf.doors.map(([x, y]) => x + y * mapWidth)) : null; // until the gates land the doorways still look open
  const V = game.layout.lair?.vault;
  const hidden = V && !game.bossDefeated ? V : null; // the stairs chamber is solid rock until the boss dies
  const inVault = (x, y) => hidden && x >= hidden.x && x < hidden.x + hidden.w && y >= hidden.y && y < hidden.y + hidden.h;
  return computeKinds((x, y) => ((map[y]?.[x] ?? '#') === '#' && !(open && open.has(x + y * mapWidth))) || inVault(x, y), mapWidth, mapHeight, V ? [...game.layout.rooms, V] : game.layout.rooms, (x, y) => map[y]?.[x] === 'o', themeNow); // the vault's floor gets room decals when it is revealed
}

function drawMap() {
  if (!kinds || kindsFor.version !== game.mapVersion || kindsFor.w !== mapWidth || kindsFor.h !== mapHeight || kindsFor.layout !== game.layout || kindsFor.theme !== themeNow || kindsFor.fx !== game.lairFx || kindsFor.landed !== game.lairFx?.landed || kindsFor.won !== game.bossDefeated) {
    kinds = buildKinds();
    kindsFor = {
      version: game.mapVersion, w: mapWidth, h: mapHeight, layout: game.layout, theme: themeNow, fx: game.lairFx, landed: game.lairFx?.landed, won: game.bossDefeated,
    };
  }
  const x0 = Math.max(0, Math.floor(camera.x / TILE));
  const y0 = Math.max(0, Math.floor(camera.y / TILE));
  const x1 = Math.min(mapWidth - 1, Math.floor((camera.x + VIEW_W - 1) / TILE));
  const y1 = Math.min(mapHeight - 1, Math.floor((camera.y + VIEW_H - 1) / TILE));
  const img = S.canvas;
  const under = kinds.under;
  propCells.length = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * mapWidth + x;
      let k = kinds[i];
      if (isPropKind(k)) { propCells.push(i); k = under[i]; }
      const r = R[KIND_KEYS[k]];
      ctx.drawImage(img, r.x, r.y, TILE, TILE, x * TILE - camera.x, y * TILE - camera.y, TILE, TILE);
    }
  }
  drawLairTrail(x0, y0, x1, y1);
  drawLair();
  drawExit();
  // props one row below the view can rise into it
  if (y1 + 1 < mapHeight) for (let x = x0; x <= x1; x++) if (isPropKind(kinds[(y1 + 1) * mapWidth + x])) propCells.push((y1 + 1) * mapWidth + x);
  const { phase, fps } = kinds;
  for (const i of propCells) {
    const p = kinds[i] - K.cover;
    const rate = fps[(p / PROP_VARIANTS) | 0];
    const r = R[PROP_KEYS[p][rate ? Math.floor(T * rate + phase[i] / 64) % PROP_FRAMES : 0]];
    const x = i % mapWidth;
    const y = (i - x) / mapWidth;
    ctx.drawImage(img, r.x, r.y, r.w, r.h, x * TILE - camera.x, (y + 1) * TILE - camera.y - r.h, r.w, r.h);
  }
  drawLairMood();
  drawGates();
}

// The boss lair wears its floor's own accent colour: a rune circle and spokes across the floor, an edge glow along its walls
// that flares while the doors are sealed (the gates themselves are drawGates). Drawn straight onto the canvas (a few strokes).
function drawLair() {
  const L = game.layout.lair;
  if (!L || game.bossDefeated) return;
  const sx = L.x * TILE - camera.x;
  const sy = L.y * TILE - camera.y;
  const w = L.w * TILE;
  const h = L.h * TILE;
  if (sx > VIEW_W || sy > VIEW_H || sx + w < 0 || sy + h < 0) return;
  const c = lairColor();
  const rgb = `${c[0]},${c[1]},${c[2]}`;
  const locked = !!game.arena;
  const pulse = 0.5 + 0.5 * Math.sin(T * (locked ? 5 : 1.5));
  const cx = (L.cx + 0.5) * TILE - camera.x;
  const cy = (L.cy + 0.5) * TILE - camera.y;
  const r = Math.min(w, h) * 0.36;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(${rgb},${(locked ? 0.55 : 0.28) + 0.12 * pulse})`;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -T * 14;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = (locked ? 0.4 : 0.2) + 0.1 * pulse;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + T * 0.15;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the edge glow, just inside the walls
  ctx.lineWidth = locked ? 4 : 2;
  ctx.strokeStyle = `rgba(${rgb},${(locked ? 0.5 : 0.22) + 0.15 * pulse})`;
  ctx.strokeRect(sx + 1, sy + 1, w - 2, h - 2);
  ctx.restore();
}

// The lair's colour: its boss's own (a deep crimson for the warden), the theme's accent where a boss has none. [r, g, b].
function lairColor() {
  const s = bossDef(themeNow).fx?.lair;
  return s ? s.split(',').map(Number) : paletteOf(themeNow).accent;
}
// A slow double heartbeat, 0 to 1, about one beat a second and a quarter.
function heartbeat(t) {
  const p = (t * 0.8) % 1;
  return Math.exp(-(((p - 0.1) / 0.06) ** 2)) + 0.65 * Math.exp(-(((p - 0.3) / 0.07) ** 2));
}

// The way to the boss: a faint light in the theme's accent colour that seems to spill out of the lair along the halls, brightest next to it
// and gone far away (a hint of which way to go, not a wash), with its pulse running outward from the room. The room itself glows.
// The light is one pixel per tile in a small canvas that is stretched over the view with smoothing on, so it flows softly along the
// halls and bleeds a little into the rock beside them instead of lighting square tiles. Corridors are brighter than rooms. The lair is the
// source: its floor glows evenly and the light spills out through its doorways. It gives way to the room's own look (drawLairMood) when the
// doors drop, and ends when the boss dies. Rebuilt every frame from the steps map
// (about 10 000 pixels), because the pulse moves.
let glowCv = null;
let glowImg = null;
let glowCtx = null;
function drawLairTrail(x0, y0, x1, y1) {
  const steps = game.layout.lairSteps;
  if (!steps || game.bossDefeated || game.arena) return;
  if (!glowCv || glowCv.width !== mapWidth || glowCv.height !== mapHeight) {
    glowCv = makeCanvas(mapWidth, mapHeight);
    glowCtx = glowCv.getContext('2d');
    glowImg = glowCtx.createImageData(mapWidth, mapHeight);
  }
  const cor = game.layout.lairCorridor;
  const L = game.layout.lair;
  const c = lairColor();
  const edge = L ? (L.w + L.h) / 4 : 0; // about how far the room's edge is from its centre, in steps
  const data = glowImg.data;
  const gx0 = Math.max(0, x0 - 2);
  const gx1 = Math.min(mapWidth - 1, x1 + 2);
  const gy0 = Math.max(0, y0 - 2);
  const gy1 = Math.min(mapHeight - 1, y1 + 2);
  const light = (i, x, y, k0) => { // 0..1 light of the open tile i
    const d = steps[i];
    if (d < 0) return 0;
    if (L && x >= L.x - 1 && x <= L.x + L.w && y >= L.y - 1 && y <= L.y + L.h) return k0 * 1.3 * (0.62 + 0.38 * heartbeat(T)); // the room is the source: it glows and throbs like a slow heartbeat
    const e = Math.max(0, d - edge); // measured from the room's edge, so the light is at full strength in the doorway and fades down the halls
    if (e > LAIR.trail) return 0;
    const k = 1 - e / LAIR.trail;
    // brightest at the lair and gone far from it; the pulse runs outward from the room (the phase grows with the distance), so the light
    // seems to spill out of it
    return k0 * k ** 1.35 * (cor?.[i] ? 1.3 : 1) * (0.62 + 0.38 * heartbeat(T - e * 0.035)); // each beat travels out along the halls
  };
  for (let y = gy0; y <= gy1; y++) {
    for (let x = gx0; x <= gx1; x++) {
      const i = y * mapWidth + x;
      let a = 0;
      if (steps[i] >= 0) a = light(i, x, y, 0.34);
      else { // rock: a fainter share of its brightest open neighbour's light
        for (const j of [i - 1, i + 1, i - mapWidth, i + mapWidth]) if (steps[j] >= 0) a = Math.max(a, light(j, x, y, 0.2));
      }
      const o = i * 4;
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2];
      data[o + 3] = Math.min(255, Math.round(a * 255));
    }
  }
  glowCtx.putImageData(glowImg, 0, 0);
  const sw = gx1 - gx0 + 1;
  const sh = gy1 - gy0 + 1;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'lighter'; // additive: the floor glows toward the lair's colour on dark and bright floors alike
  ctx.drawImage(glowCv, gx0, gy0, sw, sh, gx0 * TILE - camera.x, gy0 * TILE - camera.y, sw * TILE, sh * TILE);
  ctx.restore();
}

// The room's own palette. When the doors drop, a wave runs out across the lair from where the player came in: behind its bright front
// the room is darker and washed in the theme's accent colour, with a vignette closing in on the walls. It stays while the boss lives
// and lets go (fades) after it dies.
const MOOD_COLOR = '208,192,218'; // what the room is multiplied by once the wave has passed: a mild dusk, not a blackout
function drawLairMood() {
  const fx = game.lairFx;
  if (!fx) return;
  const L = fx.rect;
  const sx = L.x * TILE - camera.x;
  const sy = L.y * TILE - camera.y;
  const w = L.w * TILE;
  const h = L.h * TILE;
  if (sx > VIEW_W || sy > VIEW_H || sx + w < 0 || sy + h < 0) return;
  const age = T - fx.t0;
  const wipe = Math.min(1, age / LAIR.wipe);
  const out = fx.endT === null ? 1 : Math.max(0, 1 - (T - fx.endT) / LAIR.release);
  if (out <= 0) return;
  const c = lairColor();
  const rgb = `${c[0]},${c[1]},${c[2]}`;
  if (fx.endT === null && age < 1.2) { // entering: the whole view flashes the lair's colour and throbs once more as it fades
    const flash = Math.exp(-age * 5) + 0.45 * Math.exp(-(((age - 0.55) / 0.16) ** 2));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.15, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    fg.addColorStop(0, `rgba(${rgb},${(0.3 * flash).toFixed(3)})`);
    fg.addColorStop(1, `rgba(${rgb},${(0.75 * flash).toFixed(3)})`);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
  const ox = fx.ox - camera.x;
  const oy = fx.oy - camera.y;
  const far = Math.hypot(Math.max(Math.abs(ox - sx), Math.abs(ox - sx - w)), Math.max(Math.abs(oy - sy), Math.abs(oy - sy - h))) + 60;
  const rw = far * (1 - (1 - wipe) * (1 - wipe));
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx, sy, w, h);
  ctx.clip();
  ctx.globalAlpha = out;
  ctx.globalCompositeOperation = 'multiply'; // darken what the wave has passed over
  ctx.fillStyle = `rgb(${MOOD_COLOR})`;
  ctx.beginPath(); ctx.arc(ox, oy, rw, 0, Math.PI * 2); ctx.fill();
  const vg = ctx.createRadialGradient(sx + w / 2, sy + h / 2, Math.min(w, h) * 0.25, sx + w / 2, sy + h / 2, Math.max(w, h) * 0.62);
  vg.addColorStop(0, 'rgba(255,255,255,1)');
  vg.addColorStop(1, 'rgba(156,134,168,1)');
  ctx.globalAlpha = out * wipe;
  ctx.fillStyle = vg; // the vignette (multiply: white leaves the middle alone)
  ctx.fillRect(sx, sy, w, h);
  ctx.globalAlpha = out;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(rw, 1));
  g.addColorStop(0, `rgba(${rgb},0.05)`);
  g.addColorStop(1, `rgba(${rgb},0.2)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(ox, oy, rw, 0, Math.PI * 2); ctx.fill();
  if (wipe < 1) { // the front of the wave
    const f = 1 - wipe;
    ctx.strokeStyle = `rgba(${rgb},${Math.min(1, 1.3 * f).toFixed(3)})`;
    ctx.lineWidth = 16 * f + 3;
    ctx.beginPath(); ctx.arc(ox, oy, rw, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${(0.8 * f).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, rw, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// The doors: a portcullis drops over each doorway (sparks as it comes down, then dust, a flash and a shock where it lands) and rises
// again when the boss dies. Until the gates land the doorway tiles are drawn open (buildKinds), so the gate is what closes them.
function drawGates() {
  const fx = game.lairFx;
  if (!fx) return;
  const P = paletteOf(themeNow);
  const lc = lairColor();
  const rgb = `${lc[0]},${lc[1]},${lc[2]}`;
  const col = (t) => `rgb(${t[0]},${t[1]},${t[2]})`;
  const closeStart = fx.t0 + 0.12;
  const closeEnd = fx.t0 + LAIR.doorClose;
  const opening = fx.endT !== null;
  let frac;
  if (opening) { const o = Math.min(1, (T - fx.endT) / 0.8); frac = 1 - o * o * (3 - 2 * o); } else { const c = Math.max(0, Math.min(1, (T - closeStart) / (closeEnd - closeStart))); frac = c * c; }
  if (frac <= 0) return;
  const age = T - closeEnd; // since landing
  fx.doors.forEach(([tx, ty], n) => {
    const x = tx * TILE - camera.x;
    const y = ty * TILE - camera.y;
    if (x < -TILE || x > VIEW_W || y < -TILE || y > VIEW_H) return;
    const bottom = y + TILE * frac;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, TILE, TILE);
    ctx.clip();
    ctx.fillStyle = 'rgba(10,6,14,0.92)'; // the dark behind the bars
    ctx.fillRect(x, y, TILE, bottom - y);
    for (let b = 0; b < 4; b++) { // the bars: lit on the left, shaded on the right, with a spike at the foot
      const bx = x + 3 + b * 8;
      ctx.fillStyle = col(P.iron2);
      ctx.fillRect(bx, y, 4, bottom - y);
      ctx.fillStyle = col(P.iron3);
      ctx.fillRect(bx, y, 1, bottom - y);
      ctx.fillStyle = col(P.iron1);
      ctx.fillRect(bx + 3, y, 1, bottom - y);
      ctx.beginPath(); ctx.moveTo(bx, bottom); ctx.lineTo(bx + 4, bottom); ctx.lineTo(bx + 2, bottom + 5); ctx.closePath(); ctx.fillStyle = col(P.iron3); ctx.fill();
    }
    for (const cy of [0.22, 0.68]) { // crossbars with studs
      const yy = y + TILE * cy * frac;
      if (yy > bottom) continue;
      ctx.fillStyle = col(P.iron1);
      ctx.fillRect(x, yy, TILE, 4);
      ctx.fillStyle = col(P.iron3);
      ctx.fillRect(x, yy, TILE, 1);
      ctx.fillStyle = col(P.gold2);
      for (let b = 0; b < 4; b++) ctx.fillRect(x + 4 + b * 8, yy + 1, 2, 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (!opening && T < closeEnd) { // a glow at the foot, and sparks, while it falls
      const g = ctx.createLinearGradient(0, bottom - 12, 0, bottom + 6);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(1, `rgba(${rgb},0.7)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, bottom - 12, TILE, 18);
    }
    if (!opening && T >= closeEnd - 0.2) { // after it lands the bars glow with the room's colour
      const pulse = 0.5 + 0.5 * Math.sin(T * 5 + n);
      const flash = Math.max(0, 1 - age / 0.35);
      ctx.fillStyle = `rgba(${rgb},${(0.1 + 0.12 * pulse + 0.5 * flash).toFixed(3)})`;
      ctx.fillRect(x, y, TILE, TILE);
    }
    ctx.restore();
    if (opening) return;
    const seed = tx * 31 + ty * 17;
    if (T < closeEnd) { // sparks thrown off the bars as they drop
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const f = ((T - fx.t0) * 3 + rnd01(seed, i)) % 1;
        ctx.fillStyle = `rgba(255,236,170,${(1 - f).toFixed(3)})`;
        ctx.fillRect(Math.round(x + 4 + rnd01(seed, i + 9) * 24 + (f - 0.5) * 10), Math.round(bottom - f * 10 - 2), 2, 2);
      }
      ctx.restore();
    } else if (age < 0.8) { // landed: dust rolls out along the floor, chips and sparks fly, a shock ring spreads
      const u = age / 0.8;
      ctx.save();
      for (let i = 0; i < 10; i++) {
        const dir = rnd01(seed, i) < 0.5 ? -1 : 1;
        const d = (8 + 30 * u * (0.4 + 0.6 * rnd01(seed, i + 20))) * dir;
        ctx.fillStyle = `rgba(170,160,150,${(0.5 * (1 - u) * (1 - u)).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x + TILE / 2 + d, y + TILE - 2 - u * 8 * rnd01(seed, i + 40), 3 + 8 * u, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI * (0.15 + 0.7 * rnd01(seed, i + 60));
        const sp = 20 + 40 * rnd01(seed, i + 80);
        ctx.fillStyle = `rgba(255,236,170,${(1 - u).toFixed(3)})`;
        ctx.fillRect(Math.round(x + TILE / 2 + Math.cos(a) * sp * u * 1.4), Math.round(y + TILE + Math.sin(a) * sp * u + 40 * u * u), 2, 2);
      }
      ctx.strokeStyle = `rgba(${rgb},${(0.8 * (1 - u)).toFixed(3)})`;
      ctx.lineWidth = 3 * (1 - u) + 1;
      ctx.beginPath(); ctx.ellipse(x + TILE / 2, y + TILE - 2, 10 + 34 * u, 4 + 12 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  });
}
const rnd01 = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// The stairs down: iron-grilled while the boss lives, glowing once it is dead.
function drawExit() {
  const e = game.layout.exit;
  if (!e) return;
  if (game.layout.lair?.vault && !game.bossDefeated) return; // the stairs are hidden in their chamber until the boss dies
  const sx = e.tx * TILE - camera.x;
  const sy = e.ty * TILE - camera.y;
  if (sx < -TILE || sx > VIEW_W || sy < -TILE || sy > VIEW_H) return;
  blit(game.exitUnlocked ? `tile:stairsOpen${frameAt(ANIM.stairsOpen)}` : 'tile:stairsLocked', sx, sy);
}

// ---------- player ----------
function drawPlayer() {
  const sx = Math.round(player.x - camera.x);
  const sy = Math.round(player.y - camera.y);
  const moving = Math.hypot(player.vx, player.vy) > 20;
  const anim = moving ? 'walk' : 'idle';
  const f = frameAt(CREATURE_ANIM.player[anim]);
  const blink = game.iframes > 0 && Math.floor(game.iframes * 20) % 2 === 0;
  const left = Math.cos(player.angle) < 0;
  const suffix = (left ? 'L' : '') + (blink ? 'f' : ''); // mirrored, hurt-blink
  blitCreature(`player:${anim}${f}${suffix ? `:${suffix}` : ''}`, 'player', sx, sy);
  if (game.shield) { // Barrier ready: runes circle the player
    for (let i = 0; i < 8; i++) {
      const a = T * 2 + (i * Math.PI) / 4;
      blitC(`tg_rune:${i % 2}`, sx + Math.cos(a) * 18, sy + Math.sin(a) * 18);
    }
  }
  // Aim marker: a small spark where the shots leave.
  ctx.globalAlpha = 0.85;
  blitC('tg_dot:0', sx + Math.cos(player.angle) * 24, sy + Math.sin(player.angle) * 24);
  ctx.globalAlpha = 1;
}

// ---------- telegraphs ----------
// Ground markings that show an attack coming. They fill as the windup runs out. Areas use the
// hatch pattern from the atlas, lines and rings are made of glyph sprites.
function hatchPattern() {
  S.pattern ??= ctx.createPattern(S.hatch, 'repeat');
  return S.pattern;
}

function dotLine(x, y, angle, len, alpha) {
  ctx.globalAlpha = alpha;
  for (let d = 18; d <= len; d += 14) blitC('tg_dot:0', x + Math.cos(angle) * d, y + Math.sin(angle) * d);
  ctx.globalAlpha = 1;
}

function runeRing(x, y, radius, n, alpha, spin = 0) {
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const a = spin + (i * Math.PI * 2) / n;
    blitC(`tg_rune:${i % 2}`, x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.globalAlpha = 1;
}

function dotRing(x, y, radius, n, alpha) {
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    blitC('tg_dot:0', x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.globalAlpha = 1;
}

function drawTell(e) {
  if (!e.tell || e.tellMax <= 0) return;
  const sx = Math.round(e.x - camera.x);
  const sy = Math.round(e.y - camera.y);
  const p = 1 - Math.max(0, e.stateT) / e.tellMax; // 0 at the start of the windup, 1 at the strike
  const B = e.def ?? BOSS;
  if (e.type === 'boss') {
    const rows = !B.fan ? 1 : e.phase >= 3 ? (B.fan.rows3 ?? 1) : e.phase === 2 ? (B.fan.rows2 ?? 1) : 1;
    if (drawBossTell(ctx, e, B, sx, sy, p, T, { n: B.fan ? fanBolts(B, e.phase) : 0, rows, eels: B.eel ? B.eel.count[Math.min(e.phase, B.eel.count.length) - 1] : 0, lash: B.lash ? lashRays(e, B) : 0 }, { ...fxSprites(B), hands: { img: S.canvas, rects: R } })) return;
  }
  switch (e.tell) {
    case 'sweep': { // the cone the blade will cover: it fills in as the strike nears
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = 0.12 + 0.3 * p;
      ctx.fillStyle = hatchPattern();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, B.sweep.radius, e.aim - B.sweep.arc / 2, e.aim + B.sweep.arc / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      dotLine(sx, sy, e.aim - B.sweep.arc / 2, B.sweep.radius, 0.9);
      dotLine(sx, sy, e.aim + B.sweep.arc / 2, B.sweep.radius, 0.9);
      break;
    }
    case 'slam': {
      const r = B.slam.radius;
      ctx.save();
      ctx.globalAlpha = 0.12 + 0.3 * p;
      ctx.fillStyle = hatchPattern();
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      dotRing(sx, sy, r, 36, 0.9);
      runeRing(sx, sy, r * p, 14, 0.9, T);
      break;
    }
    case 'fan': {
      const n = fanBolts(B, e.phase);
      for (let i = 0; i < n; i++) dotLine(sx, sy, e.aim + B.fan.spread * (n === 1 ? 0 : i / (n - 1) - 0.5), 260, 0.35 + 0.5 * p);
      break;
    }
    case 'charge': {
      const len = (e.type === 'boss' ? B.charge.speed * B.charge.time : ENEMIES.tank.chargeSpeed * ENEMIES.tank.chargeTime);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(e.aim);
      ctx.globalAlpha = 0.15 + 0.3 * p;
      ctx.fillStyle = hatchPattern();
      ctx.fillRect(0, -e.w / 2, len, e.w);
      ctx.globalAlpha = 0.4 + 0.5 * p;
      for (let d = 20; d < len; d += 28) blitC('tg_chevron:0', d, 0, 2);
      ctx.restore();
      break;
    }
    case 'shot': dotLine(sx, sy, e.aim, 280, 0.3 + 0.6 * p); break;
    case 'summon':
    case 'enrage':
    case 'wake': runeRing(sx, sy, e.w * (0.8 + 1.4 * (1 - p)), 10, 0.9, T * 2); break;
    default:
  }
}

// ---------- the boss rig ----------
// An arena boss is drawn part by part (legs, body, off-hand, weapon) from `big:*` atlas rects, each moved and turned by the pose
// (src/bossrig.js), with its phase look on top: a colour wash (cached per part), glowing eyes, flames on the blade, an ember aura and,
// in the last phase, cracks of light across the chest. Everything is drawn straight onto the canvas; only the washes are cached.
const washed = new Map();
function washedPart(key, look) {
  const { tint, a } = look;
  if (look.recolor) return getArt().bossPart(themeNow, key.slice(4), look.recolor); // a boss that is repainted for its phases
  const id = `${themeNow}|${key}|${tint}|${a}`;
  let c = washed.get(id);
  if (!c) {
    const r = R[key];
    c = makeCanvas(r.w, r.h);
    const g = c.getContext('2d');
    g.drawImage(S.canvas, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    g.globalCompositeOperation = 'source-atop'; // only where the part has pixels
    g.fillStyle = `rgba(${tint},${a})`;
    g.fillRect(0, 0, r.w, r.h);
    washed.set(id, c);
  }
  return c;
}

function drawRigParts(design, pose, white, look, oxs, oys) {
  const part = (name, fn) => {
    const p = design.parts[name];
    const key = `big:${name}${white ? ':f' : ''}`;
    const r = R[key];
    const src = look && !white ? washedPart(key, look) : S.canvas;
    const sx = look && !white ? 0 : r.x;
    const sy = look && !white ? 0 : r.y;
    ctx.save();
    if (fn) fn();
    ctx.drawImage(src, sx, sy, r.w, r.h, p.ox * 2, p.oy * 2, r.w, r.h);
    ctx.restore();
  };
  ctx.save();
  ctx.translate(oxs, oys);
  const turn = (name) => {
    const q = pose.parts[name];
    const pv = design.pivots[name];
    ctx.translate((pv[0] + q.dx) * 2, (pv[1] + q.dy) * 2);
    ctx.rotate(q.rot);
    ctx.translate(-pv[0] * 2, -pv[1] * 2);
  };
  if (design.parts[`legs${pose.leg}`]) part(`legs${pose.leg}`); // a boss with procedural tentacles (the hag) has no legs part
  ctx.save();
  turn('body');
  if (design.armsBehind) { part('offhand', () => turn('offhand')); part('weapon', () => turn('weapon')); } // arms that come out from under the body
  part('body');
  if (design.parts.face0 && !white) part(`face${pose.face}`);
  if (design.parts.cap) part('cap', () => turn('cap'));
  if (!design.armsBehind) part('offhand', () => turn('offhand'));
  ctx.restore();
  return () => ctx.restore(); // the caller draws the weapon (it needs ghost copies), then calls this
}

// The hag's tentacles, drawn from the very curves the damage code tests (src/tentacles.js): a dark outline, the body in her violet ramp, a shaded underside, a wet
// highlight along the top and suckers. A tentacle that was just hit flashes; a shot-off one is gone. Drawn under her body.
const tentPts = [];
function drawTentacles(e, pose, white) {
  const P = paletteOf(themeNow);
  const look = e.def.looks?.[e.phase - 1] ?? null;
  const tint = look ? look.tint.split(',').map(Number) : null;
  const mix = (c, a) => (tint ? `rgb(${Math.round(c[0] + (tint[0] - c[0]) * a)},${Math.round(c[1] + (tint[1] - c[1]) * a)},${Math.round(c[2] + (tint[2] - c[2]) * a)})` : `rgb(${c[0]},${c[1]},${c[2]})`);
  const ta = look ? Math.min(0.5, look.a) : 0;
  const energy = tentacleEnergy(e, pose);
  const anchor = tentacleAnchor(e, pose);
  const ink = P.ink;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const lash = game.effects.find((f) => f.kind === 'lashHit');
  const carry = lashCarry(e, lash); // the living tentacles that carry the strike's rays
  // far (outer) ones first so the middle ones overlap them
  const order = e.tentacles.map((_, i) => i).sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4));
  for (const i of order) {
    const t = e.tentacles[i];
    if (!t.alive) continue;
    const girth = tentacleChain(e, i, T, pose.lift * 2, energy, tentPts, anchor, lash, carry);
    const pts = tentPts;
    const hit = white || t.flash > 0;
    const seg = (width, color, dx, dy, from = 0) => {
      ctx.strokeStyle = color;
      for (let k = from; k < SEGMENTS; k++) {
        ctx.lineWidth = Math.max(1.5, width * (tentacleRadius(e, k) * 2) * girth);
        ctx.beginPath();
        ctx.moveTo(pts[k].x - camera.x + dx, pts[k].y - camera.y + dy);
        ctx.lineTo(pts[k + 1].x - camera.x + dx, pts[k + 1].y - camera.y + dy);
        ctx.stroke();
      }
    };
    ctx.globalAlpha = 1;
    seg(1, `rgb(${ink[0]},${ink[1]},${ink[2]})`, 0, 0); // the outline (a wider stroke underneath)
    seg(0.82, hit ? 'rgb(255,248,236)' : mix(P.hagB2, ta), 0, 0);
    seg(0.42, hit ? 'rgb(255,255,255)' : mix(P.hagB1, ta), 1.2, 1.6); // the shaded underside
    seg(0.3, hit ? 'rgb(255,255,255)' : mix(P.hagB3, ta), -1.3, -1.8); // the wet highlight along the top
    for (let k = 3; k < SEGMENTS; k += 2) { // suckers
      const r = tentacleRadius(e, k);
      ctx.fillStyle = hit ? 'rgb(255,255,255)' : `rgb(${P.bone3[0]},${P.bone3[1]},${P.bone3[2]})`;
      ctx.beginPath();
      ctx.arc(pts[k].x - camera.x + 1.5, pts[k].y - camera.y + r * 0.45 + 1, Math.max(1, r * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBoss(e, sx, sy, left, white) {
  const design = bossDesignOf(themeNow);
  const B = e.def;
  const pose = bossPose(e, T);
  const cv = design.canvas ?? BOSS_CANVAS; // a boss may have a canvas of its own
  const ox = Math.round(sx - cv.w);
  const oy = Math.round(sy + e.w / 2 + 2 - cv.h * 2 - pose.lift * 2); // a floating boss is drawn raised, its shadow left on the floor
  const k = e.state === 'transition' ? 1 - Math.max(0, e.stateT) / (e.tellMax || 1) : 1;
  const to = e.phase - 1;
  const from = e.state === 'transition' ? (e.prevPhase ?? e.phase) - 1 : to;
  const lookOf = (i) => B.looks?.[i] ?? null;
  // the ground shadow
  ctx.beginPath();
  const gr = Math.max(0.55, 1 - pose.lift * 0.025); // the shadow shrinks and fades as the figure rises
  ctx.fillStyle = `rgba(0,0,0,${(0.28 * gr).toFixed(3)})`;
  ctx.ellipse(sx, sy + e.w / 2 - 1, (design.shadow ?? 36) * gr, (design.shadow ?? 36) * 0.25 * gr, 0, 0, Math.PI * 2);
  ctx.fill();
  e.faceLeft = left; // the tentacles' root follows the mirrored body
  if (e.tentacles) drawTentacles(e, pose, white); // under her body, in world coordinates (the curves the shots are tested against)
  ctx.save();
  if (left) { ctx.translate(sx, 0); ctx.scale(-1, 1); ctx.translate(-sx, 0); }
  // a repainted boss flickers from one paint job to the next, faster and faster; a tinted one fades
  const passes = from === to ? [[to, 1]] : lookOf(to)?.recolor ? [[Math.sin(k * k * 60) * 0.5 + 0.5 < k ? to : from, 1]] : [[from, 1], [to, k]];
  for (const [i, alpha] of passes) {
    const lk = lookOf(i);
    ctx.globalAlpha = alpha;
    const end = drawRigParts(design, pose, white, lk, ox, oy);
    // weapon, with a ghost trail while it swings
    const w = design.parts.weapon;
    const key = `big:weapon${white ? ':f' : ''}`;
    const r = R[key];
    const src = lk && !white ? washedPart(key, lk) : S.canvas;
    const wx = lk && !white ? 0 : r.x;
    const wy = lk && !white ? 0 : r.y;
    const q = pose.parts.weapon;
    const pv = design.pivots.weapon;
    ctx.save();
    ctx.translate((design.pivots.body[0] + pose.parts.body.dx) * 2, (design.pivots.body[1] + pose.parts.body.dy) * 2);
    ctx.rotate(pose.parts.body.rot);
    ctx.translate(-design.pivots.body[0] * 2, -design.pivots.body[1] * 2);
    const ghosts = pose.swing > 0.05 && e.attack === 'sweep' ? [0.9, 0.45] : [];
    for (const g of ghosts) { // earlier positions of the blade, fading
      ctx.save();
      ctx.globalAlpha = alpha * 0.28 * pose.swing * (g === 0.9 ? 0.6 : 1);
      ctx.translate((pv[0] + q.dx) * 2, (pv[1] + q.dy) * 2);
      ctx.rotate(q.rot + g * 1.4);
      ctx.translate(-pv[0] * 2, -pv[1] * 2);
      ctx.drawImage(src, wx, wy, r.w, r.h, w.ox * 2, w.oy * 2, r.w, r.h);
      ctx.restore();
    }
    ctx.globalAlpha = alpha;
    ctx.translate((pv[0] + q.dx) * 2, (pv[1] + q.dy) * 2);
    ctx.rotate(q.rot);
    ctx.translate(-pv[0] * 2, -pv[1] * 2);
    if (!design.armsBehind) ctx.drawImage(src, wx, wy, r.w, r.h, w.ox * 2, w.oy * 2, r.w, r.h);
    ctx.restore();
    end();
  }
  ctx.globalAlpha = 1;
  // light effects, in the same mirrored space
  const look = lookOf(to);
  const P = (part, pt) => { const p = partPoint(design, pose, part, pt); return [ox + p[0] * 2, oy + p[1] * 2]; };
  ctx.globalCompositeOperation = 'lighter';
  const glow = look?.glow ?? '255,226,140';
  if (look?.recolor) { // spores drift out of the glowing warts, thicker in the last phase
    const n = design.vents.length * look.recolor;
    for (let i = 0; i < n; i++) {
      const f = (T * 0.7 + i * 0.37) % 1;
      const [x, y] = P('cap', design.vents[i % design.vents.length]);
      blitFx(ctx, fxSprites(B), 'spark', (i + Math.floor(T * 7)) % 3, x + Math.sin(T * 2 + i * 2.4) * 9 * f, y - 8 - f * 46, 3, 3, (1 - f) * 0.9);
    }
  } else if (look) { // eyes
    for (const eye of design.eyes) { const [x, y] = P('body', eye); ctx.fillStyle = `rgba(${glow},0.28)`; ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.3); ctx.fill(); ctx.fillStyle = `rgba(${glow},0.7)`; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 6.3); ctx.fill(); }
    if (look.flames) { // the blade burns
      const [gx, gy, len] = design.blade;
      const n = 4 + look.flames * 3;
      for (let i = 0; i < n; i++) {
        const d = 4 + (i / (n - 1)) * (len - 4);
        const [x, y] = P('weapon', [gx, gy + d]);
        const f = 0.5 + 0.5 * Math.sin(T * 17 + i * 1.9);
        ctx.fillStyle = `rgba(${glow},${0.28 + 0.3 * f})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(T * 9 + i) * 1.5, y - 2 - f * (3 + look.flames * 2), 3 + look.flames + f * 2, 0, 6.3); ctx.fill();
      }
    }
    if (look.cracks) { // light splits the armour
      const [cx, cy] = design.chest;
      const pulse = 0.45 + 0.35 * Math.sin(T * 6);
      ctx.strokeStyle = `rgba(${glow},${pulse})`;
      ctx.lineWidth = 2;
      for (const path of [[[0, 0], [-3, 4], [-1, 8], [-5, 12]], [[0, 0], [3, 3], [2, 8], [6, 11]], [[0, 0], [0, -4], [-3, -8]]]) {
        ctx.beginPath();
        path.forEach(([dx, dy], i) => { const [x, y] = P('body', [cx + dx, cy + dy]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.stroke();
      }
    }
  }
  if (pose.cast > 0.02) { // power gathering at the blade tip
    const [gx, gy, len] = design.blade;
    const c = pose.cast;
    for (const [part, px, py] of design.casts?.[e.attack] ?? [['weapon', gx, gy + len]]) {
    const [x, y] = P(part, [px, py]);
    blitFx(ctx, fxSprites(e.def), 'burst', Math.max(0, Math.min(2, Math.floor(c * 2.4 + 0.5 * Math.sin(T * 24)))), x, y, 22, 22, (0.35 + 0.55 * c) * (part === 'cap' ? 0.55 : 1)); // a flickering starburst from the effects atlas
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

// ---------- enemies and effects ----------
// Enemies face the player, with a few pixels of dead zone so one standing right above or below the
// player does not flicker. Render-only state, kept out of the entity.
const facing = new WeakMap();
function facesLeft(e) {
  const dx = player.x - e.x;
  let left = facing.get(e) ?? dx < 0;
  if (dx < -4) left = true;
  else if (dx > 4) left = false;
  facing.set(e, left);
  return left;
}

function drawEnemies() {
  for (const e of game.enemies) {
    const sx = Math.round(e.x - camera.x);
    const sy = Math.round(e.y - camera.y);
    if (sx < -260 || sx > VIEW_W + 260 || sy < -260 || sy > VIEW_H + 260) continue;
    drawTell(e);
  }
  for (const e of game.enemies) {
    const sx = Math.round(e.x - camera.x);
    const sy = Math.round(e.y - camera.y);
    if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
    const look = e.def?.look ?? e.type; // an arena boss draws its own big sprite
    const anims = look === 'big' ? null : CREATURE_ANIM[look];
    const name = e.tell && anims?.tell ? 'tell' : 'walk'; // the telegraph pose while an attack winds up
    const f = anims ? frameAt(anims[name], e.type === 'boss' ? 0 : (e.phase / (Math.PI * 2)) * anims[name].frames) : 0;
    const blink = Math.floor(e.stateT * 16) % 2 === 0;
    // a rig boss tells with its pose; it only flashes white in the last fifth of a windup, when it hurts it and in the phase roar
    const white = look === 'big'
      ? e.flash > 0 || (e.invuln && blink) || (!!e.tell && e.tellMax > 0 && e.stateT < e.tellMax * 0.18 && blink)
      : e.flash > 0 || e.invuln || (e.tell && blink); // blink while telegraphing
    const left = facesLeft(e);
    const suffix = (left ? 'L' : '') + (white ? 'f' : '');
    if (look === 'big') {
      if (e.state === 'attack' && e.attack === 'charge') for (const g of [1, 2]) { // afterimages trail the charge
        ctx.globalAlpha = 0.22 / g;
        const sp = Math.hypot(e.vx, e.vy) || 1;
        drawBoss(e, sx - (e.vx / sp) * g * 24, sy - (e.vy / sp) * g * 24, left, true);
        ctx.globalAlpha = 1;
      }
      if (e.state === 'attack' && e.attack === 'charge') drawDash(ctx, e, sx, sy, T, e.def, fxSprites(e.def));
      drawBoss(e, sx, sy, left, white);
    } else blitCreature(`${look}:${name}${f}${suffix ? `:${suffix}` : ''}`, look, sx, sy);
    const aura = e.type === 'boss' ? (e.def?.looks?.[e.phase - 1]?.aura ?? (e.phase >= 2 ? 6 : 0)) : 0;
    if (aura > 0) { // grown stronger: embers circle the boss
      for (let i = 0; i < aura; i++) {
        const a = T * 3 + (i * Math.PI * 2) / aura;
        if (e.def?.id) { // sparks in its own colours, flattened to the floor so they never pass for shots to dodge
          blitFx(ctx, fxSprites(e.def), 'spark', (i + Math.floor(T * 8)) % 3, sx + Math.cos(a) * e.w, sy + e.w * 0.35 + Math.sin(a) * e.w * 0.4, 3, 3, 0.8);
        } else blitC(`ebolt:${i % 2}`, sx + Math.cos(a) * (e.w * 0.9), sy + Math.sin(a) * (e.w * 0.9));
      }
    }
  }
  for (const fx of game.effects) drawEffect(fx);
}

// Effects that belong on the floor, under the creatures: the hag's tentacle lash slams along the ground and must pass beneath her.
let underPass = false;
function drawUnderEffects() {
  underPass = true;
  for (const fx of game.effects) if (fx.kind === 'lashHit') drawEffect(fx);
  underPass = false;
}

function drawEffect(fx) {
  if (fx.kind === 'lashHit' && !underPass) return; // drawn by drawUnderEffects
  const sx = Math.round(fx.x - camera.x);
  const sy = Math.round(fx.y - camera.y);
  if (sx < -200 || sx > VIEW_W + 200 || sy < -200 || sy > VIEW_H + 200) return;
  const k = fx.t / fx.max; // 1 at the start, 0 at the end
  if (drawBossEffect(ctx, fx, sx, sy, k, T, fx.def ?? game.boss?.def ?? BOSSES.keep, VIEW_W, VIEW_H, fxSprites(fx.def ?? game.boss?.def))) return;
  switch (fx.kind) {
    case 'spark': blitC(`spark:${Math.min(ANIM.spark.frames - 1, Math.floor((1 - k) * ANIM.spark.frames))}`, sx, sy, 1.4); break;
    case 'puff': blitC(`puff:${Math.min(ANIM.puff.frames - 1, Math.floor((1 - k) * ANIM.puff.frames))}`, sx, sy, Math.max(1, fx.r / 16)); break;
    case 'slam':
      ctx.save();
      ctx.globalAlpha = 0.5 * k;
      ctx.fillStyle = hatchPattern();
      ctx.beginPath();
      ctx.arc(sx, sy, fx.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      dotRing(sx, sy, fx.r, 36, k);
      break;
    case 'sweep':
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = 0.55 * k;
      ctx.fillStyle = hatchPattern();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, fx.r, (fx.a ?? 0) - 1.15, (fx.a ?? 0) + 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    case 'bossdeath':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.5;
        const d = fx.r * (1 - k) * 0.9;
        blitC(`puff:${Math.min(ANIM.puff.frames - 1, Math.floor((1 - k) * ANIM.puff.frames))}`, sx + Math.cos(a) * d, sy + Math.sin(a) * d, 2.4);
      }
      break;
    case 'bossspawn': runeRing(sx, sy, fx.r * (0.3 + 0.7 * k), 12, k, T * 3); break;
    default:
  }
}

function drawEnemyProjectiles() {
  for (const b of game.enemyProjectiles) {
    const x = Math.round(b.x - camera.x);
    const y = Math.round(b.y - camera.y);
    if (x < -20 || x > VIEW_W + 20 || y < -20 || y > VIEW_H + 20) continue;
    if (b.style) drawBossBolt(ctx, b, x, y, T, game.boss?.def ?? BOSSES.keep, fxSprites(game.boss?.def));
    else blitC(`ebolt:${frameAt(ANIM.bolt)}`, x, y, wholeScale((b.r + 2) * 2, 12));
  }
}


// ---------- text ----------
// All text is the pixel font in src/art/font.js, drawn at a whole-number scale picked from the
// font size. Each distinct string (with its scale and colour) is rasterised once into a small
// canvas and cached, so a frame draws one image per string. TXT holds the size, colour and
// alignment the way ctx.font, ctx.fillStyle and ctx.textAlign did.
const TXT = { size: 16, color: '#ffffff', align: 'left', slant: false, font: 'main' }; // slant: slanted (quips); font: 'main' | 'small' (FONTS in font.js)
const TEXT_CACHE_MAX = 400; // the clock and score make a new string every second or so; the oldest are dropped one at a time
const textCache = new Map();
export const textCacheSize = () => textCache.size; // tests
let minAsked = Infinity; // the smallest scale any txt() call asked for since the last reset (tests: it must stay at the minimum or above)
export const textScaleAsked = (reset = false) => { const m = minAsked; if (reset) minAsked = Infinity; return m; };
let textCount = 0;
export const textDrawn = () => textCount; // strings drawn in the last frame (tests)
function cssRgb(c) {
  if (c[0] === '#') {
    const h = c.length === 4 ? c.slice(1).split('').map((d) => d + d).join('') : c.slice(1, 7);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const m = c.match(/[\d.]+/g) ?? ['255', '255', '255'];
  return m.slice(0, 3).map(Number);
}
// Set the fill colour for rectangles and text alike.
function fill(c) {
  ctx.fillStyle = c;
  if (typeof c === 'string') TXT.color = c;
}
function txt(value, x, y) {
  const str = String(value);
  const k = Math.max(TEXT_MIN_SCALE, fontScale(TXT.size)); // nothing is drawn below the minimum scale
  if (fontScale(TXT.size) < minAsked) minAsked = fontScale(TXT.size);
  const font = FONTS[TXT.font] ?? FONTS.main;
  const key = `${k}|${TXT.color}|${TXT.font}|${str}`;
  let c = textCache.get(key);
  if (!c) {
    const r = rasterText(str, k, cssRgb(TXT.color), undefined, font);
    const canvas = makeCanvas(r.w, r.h);
    const cx = canvas.getContext('2d');
    const img = cx.createImageData(r.w, r.h);
    img.data.set(r.data);
    cx.putImageData(img, 0, 0);
    if (textCache.size >= TEXT_CACHE_MAX) textCache.delete(textCache.keys().next().value); // evict the least recently drawn string
    c = { canvas, w: r.w - k };
    textCache.set(key, c);
  } else {
    textCache.delete(key); // a hit moves the string to the back, so the strings drawn every frame are never the ones evicted
    textCache.set(key, c);
  }
  let dx = x;
  if (TXT.align === 'center') dx = x - c.w / 2;
  else if (TXT.align === 'right') dx = x - c.w;
  const top = Math.round(y - font.ascent * k);
  if (TXT.slant) { // slanted (the font has no italics): each native pixel row shifts right the higher it sits
    const rows = c.canvas.height / k;
    for (let r = 0; r < rows; r++) {
      const shift = Math.round(((font.ascent - r) * k) / 3);
      ctx.drawImage(c.canvas, 0, r * k, c.canvas.width, k, Math.round(dx) + shift, top + r * k, c.canvas.width, k);
    }
  } else ctx.drawImage(c.canvas, Math.round(dx), top);
  textCount++;
}

// Boss health bar along the bottom of the view while the boss is awake (a flat UI bar).
function drawBossBar() {
  const b = game.boss;
  if (!b) return;
  const w = 360;
  const x = (VIEW_W - w) / 2;
  const y = 88; // top centre, under the timer (the level bar has the bottom)
  fill('rgba(0,0,0,0.6)');
  ctx.fillRect(x - 3, y - 3, w + 6, 20);
  fill(b.phase >= 3 ? '#b01030' : b.phase === 2 ? '#d83a3a' : '#e0b030');
  ctx.fillRect(x, y, w * Math.max(0, b.hp / b.maxHp), 14);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 0.5, y - 0.5, w + 1, 15);
  fill('#fff');
  TXT.size = TEXT.small;
  TXT.align = 'center';
  txt(b.def?.name ?? 'WARDEN', VIEW_W / 2, y - 7);
  TXT.align = 'left';
}

// A glowing, pulsing arrow beside the player that points at the unlocked stairs. It is drawn
// outside the shake offset, so its geometry is exactly what arrow.js computes.
function drawStairsArrow() {
  const a = stairsArrow(player.x, player.y, game.layout.exit, camera, game.exitUnlocked);
  if (!a) return;
  const pulse = 0.5 + 0.5 * Math.sin(game.time * 5);
  ctx.save();
  ctx.shadowColor = '#7fe3ff';
  ctx.shadowBlur = 8 + 14 * pulse;
  ctx.globalAlpha = 0.7 + 0.3 * pulse;
  blitRot('arrow:0', a.x, a.y, a.angle, 1.4 + 0.3 * pulse);
  ctx.restore();
}

// ---------- pickups and shots ----------
function drawOrbs() {
  for (const o of game.orbs) {
    if (o.t < 6 && Math.floor(o.t * 6) % 2 === 0) continue; // blink before it fades
    const x = Math.round(o.x - camera.x);
    const y = Math.round(o.y - camera.y);
    if (x < -10 || y < -10 || x > VIEW_W + 10 || y > VIEW_H + 10) continue;
    blitC(`${o.xp >= 3 ? 'orbBig' : 'orbSmall'}:${frameAt(ANIM.orb, (o.x + o.y) / 40)}`, x, y);
  }
}

const wholeScale = (want, have) => Math.max(1, Math.round(want / have));

// Weapon sprites by weapon colour (a projectile carries its weapon's colour).
const SHOT_KEY = new Map(Object.entries(WEAPONS).map(([id, w]) => [w.color, id === 'scatter' ? 'pellet' : id]));

function drawProjectiles() {
  for (const b of game.projectiles) {
    const x = Math.round(b.x - camera.x);
    const y = Math.round(b.y - camera.y);
    if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) continue;
    const r = b.r ?? 3;
    const kind = SHOT_KEY.get(b.color) ?? 'bolt';
    // whole-number scales only, so pixels stay square: the default radius draws at x1 and a shot
    // grown by the Heavy upgrade steps up to x2 or x3 near the size of its hitbox
    if (kind === 'lance') blitRot(`lance:${frameAt(ANIM.bolt)}`, x, y, Math.atan2(b.vy, b.vx), wholeScale(r * 2 + 6, 20));
    else if (kind === 'pellet') blitC(`pellet:${frameAt(ANIM.bolt)}`, x, y, wholeScale(r * 2 + 2, 8));
    else blitC(`bolt:${frameAt(ANIM.bolt)}`, x, y, wholeScale(r * 2 + 6, 12));
  }
  for (const bl of game.blades) { // orbit weapon
    blitC(`blade:${frameAt(ANIM.blade)}`, Math.round(bl.x - camera.x), Math.round(bl.y - camera.y), wholeScale(bl.r * 2, 14));
  }
}

// ---------- hud ----------
const clock = (sec) => {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const HUD_TIMER_WARN = 5; // s left when the timer starts to flash
const EMBER_COLOR = '#ffb347';

const rgba = (c, a = c[3] / 255) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// The XP bar, bottom centre (owner, 0.2.0): three times the old width, with "Level N" above it, a
// two-tone violet fill, a shimmer that sweeps along the filled part, a soft pulse and sparks at its tip.
export const LEVEL_BAR = { w: 480, h: 14, bottom: 16 };
function drawLevelBar() {
  const need = xpForLevel(build.level);
  const { w, h } = LEVEL_BAR;
  const x = Math.round((VIEW_W - w) / 2);
  const y = VIEW_H - LEVEL_BAR.bottom - h;
  const f = Math.round(Math.min(w, (build.xp / need) * w));
  fill('rgba(12,6,28,0.8)');
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  const pulse = 0.5 + 0.5 * Math.sin(T * 3);
  if (f > 0) {
    fill(`rgba(160,130,255,${(0.12 + 0.12 * pulse).toFixed(3)})`); // the glow round the filled part
    ctx.fillRect(x - 3, y - 3, f + 6, h + 6);
    fill('#6a4ce0');
    ctx.fillRect(x, y, f, h);
    fill('#9c84ff');
    ctx.fillRect(x, y, f, Math.round(h / 2));
    fill('#d6ccff');
    ctx.fillRect(x, y, f, 2);
    const band = 40; // the shimmer, clipped to the filled part
    const sx = x + ((T * 140) % (w + band)) - band;
    const s0 = Math.max(x, sx);
    const s1 = Math.min(x + f, sx + band);
    if (s1 > s0) { fill('rgba(255,255,255,0.28)'); ctx.fillRect(s0, y, s1 - s0, h); }
    for (let i = 0; i < 4; i++) { // sparks rising off the tip
      const p = (T * 1.6 + i / 4) % 1;
      const px = x + f - 2 + Math.round(Math.sin((T + i) * 7) * 4);
      const py = y + h / 2 - Math.round(p * 16);
      fill(i % 2 ? '#fff3c4' : '#c8b8ff');
      ctx.globalAlpha = 1 - p;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = `rgba(190,170,255,${(0.6 + 0.3 * pulse).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
  TXT.size = TEXT.body;
  TXT.align = 'center';
  fill('#e8e0ff');
  txt(`Level ${build.level}`, VIEW_W / 2, y - 8);
  TXT.align = 'left';
}

// The build, left middle (owner, 0.2.0): weapon and upgrade icons in a column centred on the screen's
// height, a second column when it is full, then the active synergies under it.
export const BUILD_COL = { x: 12, w: 72, step: 28, max: 10 };
function drawBuildHud() {
  drawLevelBar();
  const items = [...build.weapons.map((id) => [`w_${id}`, 1]), ...Object.entries(build.upgrades).map(([id, n]) => [`u_${id}`, n])];
  const rows = Math.min(BUILD_COL.max, items.length);
  const top = Math.round(VIEW_H / 2 - (rows * BUILD_COL.step) / 2);
  TXT.size = TEXT.small;
  TXT.align = 'left';
  items.forEach(([key, count], i) => { // 12x12 icons drawn at x2 (24 px)
    const x = BUILD_COL.x + Math.floor(i / BUILD_COL.max) * BUILD_COL.w;
    const y = top + (i % BUILD_COL.max) * BUILD_COL.step;
    blit(`icon:${key}:2`, x, y);
    if (count > 1) { fill('#fff'); txt(`x${count}`, x + 28, y + 18); }
  });
  if (build.active.length) {
    fill('#7fd36b');
    const lines = wrapPx(`Synergy: ${build.active.map((id) => SYNERGIES.find((sy) => sy.id === id).name).join(', ')}`, 200, fontScale(TXT.size));
    lines.forEach((l, n) => txt(l, BUILD_COL.x, top + rows * BUILD_COL.step + 14 + n * 18));
  }
  TXT.size = TEXT.body;
}

const wrapPx = wrapText;

// 9-slice panel from the atlas: 3 native px corners, stretched edges and centre.
function drawPanel(x, y, w, h, key = 'panel:0') {
  const r = R[key];
  const cs = 4 * SCALE; // corner size, in the atlas and on screen
  const c = cs;
  const sw = r.w;
  const sh = r.h;
  const draw = (sx, sy, sW, sH, dx, dy, dW, dH) => ctx.drawImage(S.canvas, r.x + sx, r.y + sy, sW, sH, dx, dy, dW, dH);
  draw(0, 0, cs, cs, x, y, c, c);
  draw(sw - cs, 0, cs, cs, x + w - c, y, c, c);
  draw(0, sh - cs, cs, cs, x, y + h - c, c, c);
  draw(sw - cs, sh - cs, cs, cs, x + w - c, y + h - c, c, c);
  draw(cs, 0, sw - 2 * cs, cs, x + c, y, w - 2 * c, c);
  draw(cs, sh - cs, sw - 2 * cs, cs, x + c, y + h - c, w - 2 * c, c);
  draw(0, cs, cs, sh - 2 * cs, x, y + c, c, h - 2 * c);
  draw(sw - cs, cs, cs, sh - 2 * cs, x + w - c, y + c, c, h - 2 * c);
  draw(cs, cs, sw - 2 * cs, sh - 2 * cs, x + c, y + c, w - 2 * c, h - 2 * c);
}

// The pick screen: three cards, keys 1 to 3, with the auto-pick countdown.
function drawPick() {
  const p = game.pick;
  fill('rgba(0,0,0,0.7)');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  TXT.align = 'center';
  fill(p.reason === 'boss' ? '#ffd86b' : '#fff');
  TXT.size = TEXT.heading;
  txt(p.reason === 'boss' ? 'BOSS REWARD' : `LEVEL ${build.level}`, VIEW_W / 2, 86);
  TXT.size = TEXT.small;
  fill('#ccc');
  wrapPx('Pick: Click/1-3. The first card is taken when time runs out. Run timer paused.', 600, 2).forEach((l, n) => txt(l, VIEW_W / 2, 110 + n * 18));
  const rects = pickCardRects(p.options.length);
  const hover = cardAt(mouse.x, mouse.y, p.options.length);
  p.options.forEach((c, i) => {
    const { x, w: cw } = rects[i];
    const { y, h: ch } = rects[i];
    drawPanel(x, y, cw, ch, c.kind === 'weapon' ? 'panel:1' : 'panel:0'); // weapons get the gold trim
    if (i === hover) {
      ctx.strokeStyle = c.kind === 'weapon' ? '#ffd86b' : '#a8b4ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, y - 3, cw + 6, ch + 6);
      fill('rgba(255,255,255,0.06)');
      ctx.fillRect(x + 8, y + 8, cw - 16, ch - 16);
    }
    const key = c.kind === 'weapon' ? `w_${c.id}` : `u_${c.id}`;
    blitC('socket:0', x + cw / 2, y + 52, 2); // 56 px
    blitC(`icon:${key}:4`, x + cw / 2, y + 52); // 12x12 at x4: 48 px
    fill('#fff');
    TXT.align = 'center';
    TXT.size = TEXT.body;
    txt(cardName(c), x + cw / 2, y + 104);
    TXT.size = TEXT.small;
    fill('#ccc');
    txt(c.kind === 'weapon' ? 'NEW WEAPON' : `Level ${(build.upgrades[c.id] ?? 0) + 1} of ${UPGRADES[c.id].max}`, x + cw / 2, y + 122);
    // effect text, then the synergy line: rows come from pickLayout.js so a test can check they fit
    TXT.size = TEXT.body;
    for (const r of cardTextRows(cardDesc(c), synergiesGained(c), cw)) {
      fill(r.syn ? '#7fd36b' : '#fff');
      txt(r.text, x + cw / 2, y + r.y);
    }
  });
  fill('rgba(255,255,255,0.25)');
  ctx.fillRect(VIEW_W / 2 - 150, 396, 300, 6);
  fill('#ffd86b');
  ctx.fillRect(VIEW_W / 2 - 150, 396, 300 * Math.max(0, p.timeLeft / PICK.timeLimit), 6);
}

function drawHud(colors) {
  const text = rgba(colors.hudText, 1);
  TXT.align = 'left';
  TXT.size = TEXT.body;
  fill(text);
  // hearts, 18 px each, wrapping every 12
  const maxHp = build.stats.maxHp;
  for (let i = 0; i < maxHp; i++) blit(`icon:${i < game.hp ? 'heart' : 'heartEmpty'}:2`, 12 + (i % 12) * 18, 8 + Math.floor(i / 12) * 18);
  const row = 30 + Math.floor((maxHp - 1) / 12) * 18;
  // The run timer, large at top centre. It counts down; past it (Overtime) it counts the time beyond, in red.
  const left = timeLeft();
  if (left <= 0) fill('#ff5a5a');
  else if (left <= HUD_TIMER_WARN) fill(Math.floor(game.time * 4) % 2 === 0 ? '#ff5a5a' : text);
  TXT.align = 'center';
  TXT.size = TEXT.heading;
  txt(clock(left > 0 ? Math.ceil(left) : game.time - game.timeLimit), VIEW_W / 2, 36);
  TXT.size = TEXT.body;
  TXT.align = 'left';
  fill(text);
  blit('icon:skull:2', 12, row);
  txt(String(game.kills), 34, row + 13);
  // Top right: the run's embers with their icon, then the floor (once floors are unlocked) to its left.
  TXT.align = 'right';
  const emberText = String(Math.floor(game.embers));
  fill(EMBER_COLOR);
  txt(emberText, VIEW_W - 12, 22);
  const ex = VIEW_W - 12 - measureText(emberText, 2) - 6 - 16;
  blit('icon:ember:2', ex, 8);
  fill(text);
  if (floorsShown(store.data.ranks)) {
    txt(`Floor ${game.floor}`, ex - 16, 22);
    blit('icon:stairs:2', ex - 16 - measureText(`Floor ${game.floor}`, 2) - 6 - 16, 8);
  }
  if (game.layout.exit) {
    let line = 'Boss slain: stairs open';
    if (game.arena) line = 'Slay the boss: the doors are sealed';
    else if (!game.exitUnlocked) line = 'Find the boss in its lair';
    fill(game.exitUnlocked ? '#8fe3ff' : text);
    txt(line, VIEW_W - 12, 46);
    fill(text);
  }
  TXT.align = 'left';
  drawBuildHud();
  if (game.debug) {
    fill(game.stuckCount ? '#ffb347' : '#9f9');
    const last = game.stuckLog[game.stuckLog.length - 1];
    txt(`stuck rescues ${game.stuckCount}${last ? `  last: ${last.type} at tile ${last.tx},${last.ty}` : ''}`, 12, 90);
    txt(`theme ${debugInfo.theme}  frame ${debugInfo.ms.toFixed(1)} ms  map ${debugInfo.mapMs.toFixed(2)} ms`, 12, 108);
    fill('#fff');
  }
  if (clockTime() > DIFFICULTY.softCap) {
    // Pulse so the player notices the exponential phase has begun.
    fill(Math.floor(game.time * 2) % 2 === 0 ? '#ff5a5a' : '#ffb0b0');
    TXT.align = 'center';
    txt('OVERTIME: x2 embers', VIEW_W / 2, 60);
    TXT.align = 'left';
  }
}

function drawCrosshair() {
  blitC('cursor:0', Math.round(mouse.x), Math.round(mouse.y));
}

// A full-screen mood layer: the theme's dark edge, and the red edge flash after a hit. Both are
// unscaled blits of images baked once at view size.
function drawMood(theme) {
  const t = themeInfo(theme);
  if (t.vignette > 0) {
    ctx.globalAlpha = Math.min(1, t.vignette);
    ctx.drawImage(getArt().vignette('dark', t.vignetteColor), 0, 0);
    ctx.globalAlpha = 1;
  }
  if (game.iframes > 0 && game.state === 'playing') {
    ctx.globalAlpha = Math.min(1, game.iframes) * FLASH.playerHurt;
    ctx.drawImage(getArt().vignette('hurt'), 0, 0);
    ctx.globalAlpha = 1;
  }
}

// Overtime: a faint red pulse on the screen edge (the hit-flash image, so the centre stays clear). Draw only.
function drawOvertime() {
  if (game.state !== 'playing') return;
  const a = overtimeCue(clockTime()).vignette;
  if (a <= 0) return;
  ctx.globalAlpha = a;
  ctx.drawImage(getArt().vignette('hurt'), 0, 0);
  ctx.globalAlpha = 1;
}

// Everything in the world, in draw order, for the sheet already selected with useTheme().
function drawWorld() {
  drawMap();
  drawOrbs();
  if (game.hazards.length) drawHazards(ctx, game.hazards, camera.x, camera.y, T, game.boss?.def ?? bossDef(themeNow), { ...fxSprites(game.boss?.def ?? bossDef(themeNow)), hands: { img: S.canvas, rects: R } });
  drawUnderEffects();
  drawEnemies();
  drawProjectiles();
  drawEnemyProjectiles();
  drawPlayer();
}

// Floor change: everything fades to black, then the floor number shows in white pixel text on the black.
function drawFade() {
  const a = fadeLevel();
  if (a <= 0 || !game.transition) return;
  fill(`rgba(0,0,0,${a})`);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.globalAlpha = a;
  TXT.align = 'center';
  TXT.size = TEXT.title;
  TXT.color = '#ffffff';
  txt(`FLOOR ${game.transition.to}`, VIEW_W / 2, VIEW_H / 2 - 20);
  TXT.size = TEXT.body;
  TXT.align = 'left';
  ctx.globalAlpha = 1;
}

const debugInfo = {
  theme: '', ms: 0, mapMs: 0,
};
const gfx = {
  ctx, txt, TXT, fill, panel: (...a) => drawPanel(...a), VIEW_W, VIEW_H,
};

let warmed = false;

// Screen transitions: on a change of scene, keep the old screen's last frame and fade it out, then
// fade the new screen in from black (src/curtain.js).
const curtain = { scene: null, t0: 0, snap: null };
const nowS = () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
function curtainBefore() {
  const scene = sceneOf(ui);
  if (curtain.scene !== null && scene !== curtain.scene) {
    curtain.snap ??= makeCanvas(VIEW_W, VIEW_H);
    const sc = curtain.snap.getContext('2d');
    sc.drawImage?.(canvas, 0, 0); // the canvas still holds the old screen's last frame
    curtain.t0 = nowS();
    curtain.active = true;
  }
  curtain.scene = scene;
}
function curtainAfter() {
  if (!curtain.active) return;
  const c = curtainAt(nowS() - curtain.t0);
  if (!c) { curtain.active = false; return; }
  if (c.old > 0) ctx.drawImage(curtain.snap, 0, 0);
  if (c.black > 0) { fill(`rgba(0,0,0,${c.black.toFixed(3)})`); ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
}

export function render(paused) {
  curtainBefore();
  renderScene(paused);
  curtainAfter();
}

function renderScene(paused) {
  if (!warmed) { // build the hit-flash image now (about 12 ms) so the first hit does not stutter; a theme's dark edge is built on its first frame, at full black
    warmed = true;
    getArt().vignette('hurt');
  }
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  textCount = 0;
  T = game.time;
  const theme = currentTheme(game.floor);
  debugInfo.theme = theme;
  fill('#000');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const off = shakeOffset(); // the world shakes; the HUD, the arrow and the aim never read this
  ctx.save();
  ctx.translate(off.x, off.y);
  useTheme(theme); // a new floor's sheet is built on the first frame after the swap, at full black
  drawWorld();
  ctx.restore();
  const colors = S.colors;
  if (ui.screen) { // title, how to play or settings: the world is only a dimmed backdrop
    drawMood(theme);
    if (ui.screen === 'title') drawTitle(gfx);
    else if (ui.screen === 'howto') drawHowto(gfx);
    else if (ui.screen === 'history') drawHistory(gfx);
    else if (ui.screen === 'sanctum') drawSanctum(gfx);
    else drawSettings(gfx);
    drawCrosshair();
    if (typeof performance !== 'undefined') debugInfo.ms = debugInfo.ms * 0.9 + (performance.now() - t0) * 0.1;
    return;
  }
  drawStairsArrow();
  drawMood(theme);
  drawOvertime();
  drawBossBar();
  drawHud(colors);
  const mapTimer = typeof performance !== 'undefined' ? performance.now() : 0;
  minimap.setColors(theme, colors);
  minimap.track(game.mapVersion, game.layout, Math.floor(player.x / TILE), Math.floor(player.y / TILE));
  if (!ui.mapOpen && game.state === 'playing' && game.rules.map) minimap.draw(ctx, player, game.enemies); // MAP unlocks it
  debugInfo.mapMs = debugInfo.mapMs * 0.9 + ((typeof performance !== 'undefined' ? performance.now() : 0) - mapTimer) * 0.1;
  if (ui.hint.active && !game.pick && !paused && game.state === 'playing') drawHint(gfx);
  if (game.pick && game.state === 'playing') drawPick();
  if (ui.mapOpen && game.state === 'playing') { // Tab: the whole floor, explored tiles only; the game keeps running
    fill('rgba(0,0,0,0.45)');
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const r = minimap.drawFull(ctx, VIEW_W, player);
    if (r) drawMapCaptions(gfx, r);
  }
  drawFade();
  drawCrosshair();

  if (game.state === 'dead') {
    fill(game.endReason === 'time' ? 'rgba(40,24,0,0.7)' : 'rgba(80,0,0,0.65)');
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const r = runSummary();
    fill('#fff');
    TXT.align = 'center';
    TXT.size = TEXT.title;
    txt(r.endReason === 'time' ? "TIME'S UP" : 'YOU DIED', VIEW_W / 2, VIEW_H / 2 - 70);
    TXT.size = TEXT.body;
    // One centred line per stat (owner, 0.2.0).
    const rows = [
      `Embers: +${ui.banked}   (bank ${store.data.embers})`,
      `Survived: ${clock(r.time)}`,
      `Kills: ${r.kills}`,
      `Level: ${build.level}`,
    ];
    if (floorsShown(store.data.ranks)) rows.push(`Floor: ${game.floor}`);
    if (r.reachedOvertime) rows.push(`Overtime: ${clock(r.overtime)}`);
    TXT.align = 'center';
    rows.forEach((line, i) => txt(line, VIEW_W / 2, VIEW_H / 2 - 40 + i * 22));
    const b = store.data.best;
    const nb = ui.newBest;
    if (nb && (nb.embers || nb.time || nb.kills)) {
      fill('#ffd86b');
      txt(`New best: ${[nb.embers && 'embers', nb.time && 'time', nb.kills && 'kills'].filter(Boolean).join(', ')}`, VIEW_W / 2, VIEW_H / 2 + 98);
    }
    fill('#ccc');
    TXT.size = TEXT.body;
    txt(`Most embers: ${b.embers}   Best time: ${clock(b.time)}   Most kills: ${b.kills}`, VIEW_W / 2, VIEW_H / 2 + 126);
    fill('#fff');
    txt('Continue: R/Enter/Esc/Click', VIEW_W / 2, VIEW_H / 2 + 158);
    drawCrosshair();
  }

  if (context() === 'pause') drawPause(gfx);
  if (typeof performance !== 'undefined') debugInfo.ms = debugInfo.ms * 0.9 + (performance.now() - t0) * 0.1;
}
