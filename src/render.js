// Canvas setup, resize scaling and drawing. Every body, tile, projectile, pickup, telegraph and
// effect is drawn from the sprite atlas (src/art/sheet.js) with drawImage. What stays flat on
// purpose: HUD and card panel backgrounds, the XP and boss bars, full-screen dim and tint
// overlays, the pause and death screens, and text (monospace). tests/art.test.mjs enforces that no
// entity body is drawn with fillRect.
import { TILE, VIEW_W, VIEW_H } from './config.js';
import { map, mapWidth, mapHeight } from './map.js';
import { player } from './entities.js';
import { camera } from './camera.js';
import { mouse } from './input.js';
import { game, runSummary, clockTime, bossTimeLeft } from './game.js';
import { DIFFICULTY } from './difficulty.config.js';
import { ENEMIES, BOSS } from './enemies.config.js';
import { stairsArrow } from './arrow.js';
import { build, xpForLevel, cardName, cardDesc, synergiesGained } from './build.js';
import { UPGRADES } from './upgrades.config.js';
import { WEAPONS } from './weapons.config.js';
import { SYNERGIES } from './synergies.config.js';
import { PICK } from './build.config.js';
import { pickCardRects, cardAt } from './pickLayout.js';
import {
  SCALE, SPRITE_SIZE, ANIM, THEME, FLASH,
} from './art.config.js';
import { createArt, levelOf } from './art/sheet.js';
import { OBSTACLE_NAMES, FREE_OBSTACLES } from './art/data.js';
import { currentBlend, themeSplit } from './theme.js';
import { shakeOffset } from './shake.js';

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
}
const getArt = () => (art ??= createArt({ makeCanvas: (w, h) => makeCanvas(w, h) }));

// The sheet in use for the world being drawn: S.canvas is the atlas, R the rectangle table.
let S = null;
let R = null;
let T = 0; // animation clock: game.time, so a pause freezes every animation

function useLevel(level) {
  S = getArt().sheet(level);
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

// A creature sprite. The atlas rect has one spare native row on top (for the bob), so the sprite
// at rest is centred on (sx, sy) shifted up 2 px: feet land near the bottom of the hitbox.
function blitCreature(key, name, sx, sy) {
  const sz = SPRITE_SIZE[name];
  blit(key, sx - (sz.w * SCALE) / 2, sy - (sz.h * SCALE) / 2 - SCALE - 2);
}

// Fit the canvas to the window, keeping 16:9. Use whole-number scale at 1x and above.
export function resize() {
  let scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  if (scale >= 1) scale = Math.floor(scale);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

// Client (window) coordinates to game-space coordinates.
export function clientToGame(cx, cy) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((cx - r.left) / r.width) * VIEW_W,
    y: ((cy - r.top) / r.height) * VIEW_H,
  };
}

export function initRender() {
  resize();
  window.addEventListener('resize', resize);
}

// ---------- tiles ----------
// Each map cell gets a tile kind once per loaded map: floor variants (hash of position), floor in a
// wall's shadow, wall face (floor to the south), wall top, wall top with a lit edge (floor to the
// north), and cover (a wall tile inside a room rectangle). The cache holds indices into KIND_KEYS.
export const KIND_KEYS = [
  'tile:floor0', 'tile:floor1', 'tile:floor2', 'tile:floor3', 'tile:floorShade',
  ...OBSTACLE_NAMES.map((n) => `tile:cover_${n}`), // 5..10: one kind of room obstacle each
  ...[0, 1].flatMap((v) => [0, 1, 2, 3].map((m) => `tile:wallFace${v}_${m}`)), // 11..18: variant * 4 + side mask
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((m) => `tile:wallTop${m}`), // 19..26: side mask
];
const K = {
  floor: 0, floorShade: 4, cover: 5, face: 5 + OBSTACLE_NAMES.length, top: 13 + OBSTACLE_NAMES.length,
};
let kinds = null;
let kindsFor = null;

const hash2 = (x, y) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0; // unsigned, so shifts of it must be >>> too

// Tile kind (an index into KIND_KEYS) for every cell of a w x h map. `wall(x, y)` is true for '#' and out of
// bounds; `prop(x, y)` is true for a clutter 'o'. Props are never walls, so walls, faces and ceilings are
// computed from walls alone.
export function computeKinds(wall, w, h, rooms, prop) {
  const cover = new Uint8Array(w * h); // clutter props ('o'), separate from walls
  const inRoom = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (prop(x, y)) cover[y * w + x] = 1;
  for (const r of rooms ?? []) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) inRoom[y * w + x] = 1;
  // Each connected block of cover is one kind of obstacle (stone, barrel, rubble, books, altar, tomb),
  // chosen by a hash of its first cell, so a row of tiles reads as one long bookshelf or a stack of barrels.
  const kindOf = new Int8Array(w * h).fill(-1);
  const stack = [];
  for (let y0 = 0; y0 < h; y0++) {
    for (let x0 = 0; x0 < w; x0++) {
      if (!cover[y0 * w + x0] || kindOf[y0 * w + x0] >= 0) continue;
      const cells = [];
      let touchesWall = false; // standing against a wall, as opposed to free in the room
      kindOf[y0 * w + x0] = 0;
      stack.push(x0, y0);
      while (stack.length) {
        const cy = stack.pop();
        const cx = stack.pop();
        cells.push(cy * w + cx);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          // against a wall, or on the room's edge (where a doorway may open instead of wall)
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !inRoom[ny * w + nx]) touchesWall = true;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !cover[ny * w + nx] || kindOf[ny * w + nx] >= 0) continue;
          kindOf[ny * w + nx] = 0;
          stack.push(nx, ny);
        }
      }
      // Clutter against a wall is any kind; a free-standing piece is small organic mess, rubble or an urn.
      const hk = hash2(x0, y0) >>> 5;
      const kind = touchesWall ? hk % OBSTACLE_NAMES.length : FREE_OBSTACLES[hk % FREE_OBSTACLES.length];
      for (const c of cells) kindOf[c] = kind;
    }
  }
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hs = hash2(x, y);
      let k;
      if (prop(x, y)) k = K.cover + kindOf[y * w + x];
      else if (!wall(x, y)) k = wall(x, y - 1) ? K.floorShade : K.floor + (hs % 4); // only real walls shade the floor
      else if (!wall(x, y + 1)) k = K.face + ((hs >>> 3) % 2) * 4 + (wall(x - 1, y) ? 0 : 1) + (wall(x + 1, y) ? 0 : 2);
      else k = K.top + (wall(x, y - 1) ? 0 : 1) + (wall(x + 1, y) ? 0 : 2) + (wall(x - 1, y) ? 0 : 4);
      out[y * w + x] = k;
    }
  }
  return out;
}

function buildKinds() {
  return computeKinds((x, y) => (map[y]?.[x] ?? '#') === '#', mapWidth, mapHeight, game.layout.rooms, (x, y) => map[y]?.[x] === 'o');
}

function drawMap() {
  if (!kinds || kindsFor.version !== game.mapVersion || kindsFor.w !== mapWidth || kindsFor.h !== mapHeight || kindsFor.layout !== game.layout) {
    kinds = buildKinds();
    kindsFor = {
      version: game.mapVersion, w: mapWidth, h: mapHeight, layout: game.layout,
    };
  }
  const x0 = Math.max(0, Math.floor(camera.x / TILE));
  const y0 = Math.max(0, Math.floor(camera.y / TILE));
  const x1 = Math.min(mapWidth - 1, Math.floor((camera.x + VIEW_W - 1) / TILE));
  const y1 = Math.min(mapHeight - 1, Math.floor((camera.y + VIEW_H - 1) / TILE));
  const img = S.canvas;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const r = R[KIND_KEYS[kinds[y * mapWidth + x]]];
      ctx.drawImage(img, r.x, r.y, TILE, TILE, x * TILE - camera.x, y * TILE - camera.y, TILE, TILE);
    }
  }
  drawExit();
}

// The stairs down: iron-grilled while the boss lives, glowing once it is dead.
function drawExit() {
  const e = game.layout.exit;
  if (!e) return;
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
  const f = moving ? frameAt(ANIM.playerWalk) : frameAt(ANIM.playerIdle) * 2; // idle bobs between frames 0 and 2
  const blink = game.iframes > 0 && Math.floor(game.iframes * 20) % 2 === 0;
  const left = Math.cos(player.angle) < 0;
  const suffix = (left ? 'L' : '') + (blink ? 'f' : ''); // mirrored, hurt-blink
  blitCreature(suffix ? `player:${f}:${suffix}` : `player:${f}`, 'player', sx, sy);
  if (game.shield) { // Barrier ready: runes circle the player
    for (let i = 0; i < 8; i++) {
      const a = T * 2 + (i * Math.PI) / 4;
      blitC(`tg_rune:${i % 2}`, sx + Math.cos(a) * 18, sy + Math.sin(a) * 18, 0.7);
    }
  }
  // Aim marker: a small spark where the shots leave.
  ctx.globalAlpha = 0.85;
  blitC('tg_dot:0', sx + Math.cos(player.angle) * 24, sy + Math.sin(player.angle) * 24, 0.75);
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
  for (let d = 18; d <= len; d += 14) blitC('tg_dot:0', x + Math.cos(angle) * d, y + Math.sin(angle) * d, 0.75);
  ctx.globalAlpha = 1;
}

function runeRing(x, y, radius, n, alpha, spin = 0) {
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const a = spin + (i * Math.PI * 2) / n;
    blitC(`tg_rune:${i % 2}`, x + Math.cos(a) * radius, y + Math.sin(a) * radius, 0.8);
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
  switch (e.tell) {
    case 'slam': {
      const r = BOSS.slam.radius;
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
      const n = e.phase === 2 ? BOSS.fan.phase2Bolts : BOSS.fan.bolts;
      for (let i = 0; i < n; i++) dotLine(sx, sy, e.aim + BOSS.fan.spread * (n === 1 ? 0 : i / (n - 1) - 0.5), 260, 0.35 + 0.5 * p);
      break;
    }
    case 'charge': {
      const len = (e.type === 'boss' ? BOSS.charge.speed * BOSS.charge.time : ENEMIES.tank.chargeSpeed * ENEMIES.tank.chargeTime);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(e.aim);
      ctx.globalAlpha = 0.15 + 0.3 * p;
      ctx.fillStyle = hatchPattern();
      ctx.fillRect(0, -e.w / 2, len, e.w);
      ctx.globalAlpha = 0.4 + 0.5 * p;
      for (let d = 20; d < len; d += 28) blitC('tg_chevron:0', d, 0, 1.5);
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

// ---------- enemies and effects ----------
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
    const anim = e.type === 'boss' ? ANIM.boss : (e.type === 'swarmer' ? ANIM.swarmerFlap : ANIM.enemyWalk);
    const f = frameAt(anim, e.type === 'boss' ? 0 : (e.phase / (Math.PI * 2)) * anim.frames);
    const white = e.flash > 0 || e.invuln || (e.tell && Math.floor(e.stateT * 16) % 2 === 0); // blink while telegraphing
    blitCreature(`${e.type}:${f}${white ? ':f' : ''}`, e.type, sx, sy);
    if (e.type === 'boss' && e.phase === 2) { // enraged: embers circle the boss
      for (let i = 0; i < 6; i++) {
        const a = T * 3 + (i * Math.PI) / 3;
        blitC(`ebolt:${i % 2}`, sx + Math.cos(a) * 28, sy + Math.sin(a) * 28, 0.7);
      }
    }
  }
  for (const fx of game.effects) drawEffect(fx);
}

function drawEffect(fx) {
  const sx = Math.round(fx.x - camera.x);
  const sy = Math.round(fx.y - camera.y);
  if (sx < -200 || sx > VIEW_W + 200 || sy < -200 || sy > VIEW_H + 200) return;
  const k = fx.t / fx.max; // 1 at the start, 0 at the end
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
    blitC(`ebolt:${frameAt(ANIM.bolt)}`, x, y, ((b.r + 2) * 2) / 12);
  }
}

// Boss health bar along the bottom of the view while the boss is awake (a flat UI bar).
function drawBossBar() {
  const b = game.boss;
  if (!b) return;
  const w = 360;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - 34;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 3, y - 3, w + 6, 20);
  ctx.fillStyle = b.phase === 2 ? '#d83a3a' : '#e0b030';
  ctx.fillRect(x, y, w * Math.max(0, b.hp / b.maxHp), 14);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 0.5, y - 0.5, w + 1, 15);
  ctx.fillStyle = '#fff';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WARDEN', VIEW_W / 2, y - 7);
  ctx.textAlign = 'left';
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

// Weapon sprites by weapon colour (a projectile carries its weapon's colour).
const SHOT_KEY = new Map(Object.entries(WEAPONS).map(([id, w]) => [w.color, id === 'scatter' ? 'pellet' : id]));

function drawProjectiles() {
  for (const b of game.projectiles) {
    const x = Math.round(b.x - camera.x);
    const y = Math.round(b.y - camera.y);
    if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) continue;
    const r = b.r ?? 3;
    const kind = SHOT_KEY.get(b.color) ?? 'bolt';
    if (kind === 'lance') blitRot(`lance:${frameAt(ANIM.bolt)}`, x, y, Math.atan2(b.vy, b.vx), (r * 2 + 2) / 10);
    else if (kind === 'pellet') blitC(`pellet:${frameAt(ANIM.bolt)}`, x, y, (r * 2 + 2) / 8);
    else blitC(`bolt:${frameAt(ANIM.bolt)}`, x, y, (r * 2 + 3) / 12);
  }
  for (const bl of game.blades) { // orbit weapon
    blitC(`blade:${frameAt(ANIM.blade)}`, Math.round(bl.x - camera.x), Math.round(bl.y - camera.y), (bl.r * 2) / 12);
  }
}

// ---------- hud ----------
const clock = (sec) => {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const rgba = (c, a = c[3] / 255) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Level, XP bar and the build, bottom left: weapon and upgrade icons with their stack counts.
function drawBuildHud() {
  const need = xpForLevel(build.level);
  const w = 160;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(12, VIEW_H - 22, w, 8);
  ctx.fillStyle = '#7fd36b';
  ctx.fillRect(12, VIEW_H - 22, Math.min(w, (build.xp / need) * w), 8);
  ctx.fillStyle = '#fff';
  ctx.font = '12px monospace';
  ctx.fillText(`Lv ${build.level}`, 12 + w + 8, VIEW_H - 14);
  let x = 12;
  let y = VIEW_H - 46;
  const icon = (key, count) => {
    if (x > 520) { x = 12; y -= 20; }
    blit(`icon:${key}:2`, x, y);
    x += 18;
    if (count > 1) {
      ctx.font = '11px monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText(`x${count}`, x - 2, y + 14);
      x += 22;
    }
  };
  for (const id of build.weapons) icon(`w_${id}`, 1);
  for (const [id, n] of Object.entries(build.upgrades)) icon(`u_${id}`, n);
  if (build.active.length) {
    ctx.font = '12px monospace';
    ctx.fillStyle = '#7fd36b';
    ctx.fillText(`Synergy: ${build.active.map((id) => SYNERGIES.find((sy) => sy.id === id).name).join(', ')}`, 12, y - 6);
  }
  ctx.font = '16px monospace';
}

// Break `text` into lines of at most `max` characters, at spaces.
function wrapText(text, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > max) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

// 9-slice panel from the atlas: 3 native px corners, stretched edges and centre.
function drawPanel(x, y, w, h) {
  const r = R['panel:0'];
  const cs = 3 * SCALE; // corner size, in the atlas and on screen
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
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = p.reason === 'boss' ? '#ffd86b' : '#fff';
  ctx.font = '32px monospace';
  ctx.fillText(p.reason === 'boss' ? 'BOSS REWARD' : `LEVEL ${build.level}`, VIEW_W / 2, 86);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#ccc';
  ctx.fillText('Click a card or press 1, 2 or 3. The first card is taken when the timer runs out. The clock keeps running.', VIEW_W / 2, 110);
  const rects = pickCardRects(p.options.length);
  const hover = cardAt(mouse.x, mouse.y, p.options.length);
  p.options.forEach((c, i) => {
    const { x, w: cw } = rects[i];
    const { y, h: ch } = rects[i];
    drawPanel(x, y, cw, ch);
    ctx.strokeStyle = c.kind === 'weapon' ? '#ffd86b' : '#8fa0ff';
    ctx.lineWidth = i === hover ? 4 : 2;
    ctx.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
    if (i === hover) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 6, y + 6, cw - 12, ch - 12);
    }
    const key = c.kind === 'weapon' ? `w_${c.id}` : `u_${c.id}`;
    blitC(`icon:${key}:4`, x + cw / 2, y + 48, 1.5);
    ctx.fillStyle = '#fff';
    ctx.font = '16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`[${i + 1}]`, x + 14, y + 28);
    ctx.textAlign = 'center';
    ctx.font = '18px monospace';
    ctx.fillText(cardName(c), x + cw / 2, y + 108);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#ccc';
    ctx.fillText(c.kind === 'weapon' ? 'NEW WEAPON' : `Level ${(build.upgrades[c.id] ?? 0) + 1} of ${UPGRADES[c.id].max}`, x + cw / 2, y + 130);
    ctx.fillStyle = '#fff';
    wrapText(cardDesc(c), 29).forEach((l, n) => ctx.fillText(l, x + cw / 2, y + 160 + n * 16));
    const syn = synergiesGained(c);
    if (syn.length) {
      ctx.fillStyle = '#7fd36b';
      wrapText(`Synergy: ${syn.join(', ')}`, 29).forEach((l, n) => ctx.fillText(l, x + cw / 2, y + 204 + n * 16));
    }
  });
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(VIEW_W / 2 - 150, 396, 300, 6);
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(VIEW_W / 2 - 150, 396, 300 * Math.max(0, p.timeLeft / PICK.timeLimit), 6);
}

function drawHud(colors) {
  const text = rgba(colors.hudText, 1);
  ctx.textAlign = 'left';
  ctx.font = '16px monospace';
  ctx.fillStyle = text;
  // hearts, 18 px each, wrapping every 12
  const maxHp = build.stats.maxHp;
  for (let i = 0; i < maxHp; i++) blit(`icon:${i < game.hp ? 'heart' : 'heartEmpty'}:2`, 12 + (i % 12) * 18, 8 + Math.floor(i / 12) * 18);
  const row = 30 + Math.floor((maxHp - 1) / 12) * 18;
  blit('icon:clock:2', 12, row);
  ctx.fillText(clock(game.time), 34, row + 13);
  blit('icon:skull:2', 92, row);
  ctx.fillText(String(game.kills), 114, row + 13);
  blit('icon:coin:2', 172, row);
  ctx.fillText(String(Math.floor(game.score)), 194, row + 13);
  ctx.textAlign = 'right';
  blit('icon:stairs:2', VIEW_W - 12 - 16, 8);
  ctx.fillText(`Floor ${game.floor}   Seed ${game.seed}`, VIEW_W - 36, 22);
  if (game.layout.exit) {
    let line = 'Boss slain: stairs open';
    if (!game.exitUnlocked) line = game.boss ? 'Kill the boss to unlock the stairs' : `The boss appears in ${clock(Math.ceil(bossTimeLeft()))}`;
    ctx.fillStyle = game.exitUnlocked ? '#8fe3ff' : text;
    ctx.fillText(line, VIEW_W - 12, 46);
    ctx.fillStyle = text;
  }
  ctx.textAlign = 'left';
  drawBuildHud();
  if (game.debug) {
    ctx.fillStyle = game.stuckCount ? '#ffb347' : '#9f9';
    const last = game.stuckLog[game.stuckLog.length - 1];
    ctx.fillText(`stuck rescues ${game.stuckCount}${last ? `  last: ${last.type} at tile ${last.tx},${last.ty}` : ''}`, 12, 90);
    ctx.fillText(`theme ${debugInfo.blend.toFixed(2)} (level ${debugInfo.level})  frame ${debugInfo.ms.toFixed(1)} ms`, 12, 108);
    ctx.fillStyle = '#fff';
  }
  if (clockTime() > DIFFICULTY.softCap) {
    // Pulse so the player notices the exponential phase has begun.
    ctx.fillStyle = Math.floor(game.time * 2) % 2 === 0 ? '#ff5a5a' : '#ffb0b0';
    ctx.fillText('OVERTIME: the dark is closing in', 12, 68);
  }
}

function drawCrosshair() {
  blitC('cursor:0', Math.round(mouse.x), Math.round(mouse.y));
}

// A full-screen mood layer: the gothic vignette, and the red edge flash after a hit. Both are
// unscaled blits of images baked once at view size.
function drawMood(blend) {
  if (THEME.vignette > 0 && blend > 0.02) {
    ctx.globalAlpha = Math.min(1, THEME.vignette * blend);
    ctx.drawImage(getArt().vignette('dark'), 0, 0);
    ctx.globalAlpha = 1;
  }
  if (game.iframes > 0 && game.state === 'playing') {
    ctx.globalAlpha = Math.min(1, game.iframes) * FLASH.playerHurt;
    ctx.drawImage(getArt().vignette('hurt'), 0, 0);
    ctx.globalAlpha = 1;
  }
}

// Everything in the world, in draw order, for the sheet already selected with useLevel().
function drawWorld() {
  drawMap();
  drawOrbs();
  drawEnemies();
  drawProjectiles();
  drawEnemyProjectiles();
  drawPlayer();
}

const debugInfo = { blend: 0, level: 0, ms: 0 };

let warmed = false;

export function render(paused) {
  if (!warmed) { // build the edge images now (about 12 ms each) so the first hit or gothic frame does not stutter
    warmed = true;
    getArt().vignette('dark');
    getArt().vignette('hurt');
  }
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  T = game.time;
  const blend = currentBlend(clockTime(), game.floor);
  const level = levelOf(blend);
  debugInfo.blend = blend;
  debugInfo.level = level;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const off = shakeOffset(); // the world shakes; the HUD, the arrow and the aim never read this
  ctx.save();
  ctx.translate(off.x, off.y);
  if (themeSplit()) { // ?theme=split: left half fantasy, right half gothic
    for (const [x0, x1, lv] of [[0, VIEW_W / 2, 0], [VIEW_W / 2, VIEW_W, THEME.steps]]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 - off.x, -off.y, x1 - x0, VIEW_H);
      ctx.clip();
      useLevel(lv);
      drawWorld();
      ctx.restore();
    }
  } else {
    useLevel(level);
    drawWorld();
  }
  ctx.restore();
  useLevel(level);
  const colors = S.colors;
  drawStairsArrow();
  drawMood(themeSplit() ? 0.5 : blend);
  drawBossBar();
  drawHud(colors);
  if (game.pick && game.state === 'playing') drawPick();
  drawCrosshair();

  if (game.state === 'dead') {
    ctx.fillStyle = 'rgba(80,0,0,0.65)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const r = runSummary();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '40px monospace';
    ctx.fillText('YOU DIED', VIEW_W / 2, VIEW_H / 2 - 70);
    ctx.font = '16px monospace';
    const rows = [
      ['Survived', clock(r.time)],
      ['Kills', String(r.kills)],
      ['Score', String(r.score)],
      ['Level', String(build.level)],
    ];
    if (r.reachedOvertime) rows.push(['Overtime', clock(r.overtime)]);
    rows.forEach(([k, v], i) => {
      const y = VIEW_H / 2 - 28 + i * 24;
      ctx.textAlign = 'right';
      ctx.fillText(k, VIEW_W / 2 - 10, y);
      ctx.textAlign = 'left';
      ctx.fillText(v, VIEW_W / 2 + 10, y);
    });
    ctx.textAlign = 'center';
    ctx.fillText('Press R or Enter to restart', VIEW_W / 2, VIEW_H / 2 + 96);
    drawCrosshair();
  }

  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = '32px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '16px monospace';
    ctx.fillText('Press Esc to resume', VIEW_W / 2, VIEW_H / 2 + 32);
  }
  if (typeof performance !== 'undefined') debugInfo.ms = debugInfo.ms * 0.9 + (performance.now() - t0) * 0.1;
}
