// Boss attack effects (T7): the telegraphs that show where an attack will land, the impacts, the bolts and the big moments (a phase
// roar, a death). Drawing only, and all of it from pixel-art sprites (the per-boss effects atlas, src/art/fxsheet.js, with the zone
// tiles and helpers of src/fxkit.js): no gradients or strokes, so it keeps the art style of the rest of the game. No particle pool and no state: every
// particle is computed from the effect's seed and its progress, so a pause freezes it and the simulation never sees it.
//
// Fairness: a telegraph is drawn with exactly the geometry the attack uses (the same radius, arc, lane width and bolt angles), and
// it only ever grows more visible as the strike nears. Impacts are drawn after the damage is dealt and never show an area the attack
// did not cover. Colours come from the boss's `fx` (BOSSES in enemies.config.js): `danger` for the threatened area, `light` for the
// bright edge and sparks, `dust` for the ground.

import {
  blit, arcRing, arcSpan, zone, dashLine, dotPath,
} from './fxkit.js';
import {
  tideTell, lashTell, whirlTell, eelTell, splash, lashHit, sever, drawEelBolt,
} from './hagfx.js';
import {
  soulsTell, handsTell, novaTell, blinkTell, drawSoulBolt, soulBurst, blinkOut, blinkIn,
} from './lichfx.js';
import { sporesTell, rootsTell, sporeBurst } from './fungfx.js';

export { drawHazards } from './hagfx.js';

const TAU = Math.PI * 2;
const rgba = (c, a) => `rgba(${c},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (x) => 1 - (1 - x) * (1 - x);
// A stable pseudo-random number in [0, 1) from two integers.
export function rnd(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const DEFAULT_FX = { danger: '255,84,48', light: '255,238,176', dust: '168,156,140' };
const fxOf = (def) => ({ ...DEFAULT_FX, ...(def?.fx ?? {}) });

// ---------- telegraphs ----------
// Every telegraph is drawn from sprites: the exact shape of the hit area is filled with a pixel-art dither tile (`zone`) and outlined with dashes (the `arc` sprite),
// with ticks, sparks and flares from the effects atlas (src/art/fxsheet.js). No gradients and no strokes, so it keeps the art style of the rest of the game.

const wedgePath = (x, y, r, a0, a1) => (c) => { c.moveTo(x, y); c.arc(x, y, r, a0, a1); c.closePath(); };
const discPath = (x, y, r) => (c) => c.arc(x, y, r, 0, TAU);

// The sweep: the cone fills in from one edge to the other as the windup runs; the strike lands when it is full.
function sweepTell(ctx, sx, sy, e, B, p, T, F, fxs) {
  const R = B.sweep.radius;
  const a0 = e.aim - B.sweep.arc / 2;
  const a1 = e.aim + B.sweep.arc / 2;
  const aP = a0 + (a1 - a0) * p;
  zone(ctx, fxs, 'd25:danger', 0.45 + 0.3 * p, wedgePath(sx, sy, R, a0, a1));
  if (p > 0.01) zone(ctx, fxs, 'd50:danger', 0.55 + 0.35 * p, wedgePath(sx, sy, R, a0, aP)); // the part the blade has covered so far
  arcSpan(ctx, fxs, 'arc', sx, sy, R, a0, a1, 10, 4, 34, 0.5 + 0.4 * p, 0.5 + 0.4 * p, Math.floor(T * 6)); // the rim
  for (const a of [a0, a1]) dashLine(ctx, fxs, sx + Math.cos(a) * 44, sy + Math.sin(a) * 44, sx + Math.cos(a) * R, sy + Math.sin(a) * R, 0.75, 0.75, 1); // the edges
  dashLine(ctx, fxs, sx + Math.cos(aP) * 44, sy + Math.sin(aP) * 44, sx + Math.cos(aP) * R, sy + Math.sin(aP) * R, 1, 1, Math.floor(T * 10)); // the scan line
  for (let a = a0 + 0.08; a < a1; a += 0.22) blit(ctx, fxs, 'spark', Math.floor(T * 6 + a * 9) % 3, sx + Math.cos(a) * (R - 8), sy + Math.sin(a) * (R - 8), 3, 3, 0.5 + 0.4 * p); // ticks inside the rim
  if (p > 0.82) zone(ctx, fxs, 'd50:light', (p - 0.82) * 2.2, wedgePath(sx, sy, R, a0, a1));
}

// The slam: a disc grows out from the boss to the full radius; rune ticks turn on the rim and cracks spread from its feet.
function slamTell(ctx, sx, sy, e, B, p, T, F, fxs) {
  const R = B.slam.radius;
  const rp = R * (0.12 + 0.88 * p);
  zone(ctx, fxs, 'd25:danger', 0.5 + 0.3 * p, discPath(sx, sy, rp));
  arcRing(ctx, fxs, sx, sy, R, 0.55 + 0.4 * p, T * 0.7, 0); // the full reach
  arcRing(ctx, fxs, sx, sy, rp, 0.5 * p + 0.2, -T * 0.5, 1); // the front of the growing disc
  for (let i = 0; i < 20; i++) { // rune ticks turning on the rim
    const a = T * 0.7 + (i * TAU) / 20;
    blit(ctx, fxs, 'spark', (i + Math.floor(T * 6)) % 3, sx + Math.cos(a) * (R - 8), sy + Math.sin(a) * (R - 8), 3, 3, 0.7);
  }
  for (let i = 0; i < 5; i++) { // cracks creep out from under it
    const a = rnd(11, i) * TAU;
    blit(ctx, fxs, 'crack', i % 3, sx + Math.cos(a) * R * 0.4 * p, sy + Math.sin(a) * R * 0.4 * p, 18, 18, p * 0.9, rnd(11, i + 9) * TAU);
  }
  if (p > 0.85) zone(ctx, fxs, 'd50:light', (p - 0.85) * 1.8, discPath(sx, sy, R));
}

// The volley: a dotted ray for every bolt, brightening toward the shot, and a flare gathering at the boss.
function fanTell(ctx, sx, sy, e, B, p, T, F, n, rows, fxs) {
  const step = n === 1 ? 0 : B.fan.spread / (n - 1);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) {
      const a = e.aim + B.fan.spread * (n === 1 ? 0 : i / (n - 1) - 0.5) + (r % 2 ? step / 2 : 0);
      const len = 270 * (1 - 0.24 * r);
      dashLine(ctx, fxs, sx + Math.cos(a) * (e.w / 2), sy + Math.sin(a) * (e.w / 2), sx + Math.cos(a) * len, sy + Math.sin(a) * len, (0.4 + 0.5 * p) * (r ? 0.6 : 1), 0.05, r, 40);
      const d = (T * 220 + i * 37 + r * 61) % len; // a pulse running down the ray
      if (d > e.w / 2) blit(ctx, fxs, 'spark', Math.floor(T * 8 + i) % 3, sx + Math.cos(a) * d, sy + Math.sin(a) * d, 3, 3, 0.5 * p + 0.3);
    }
  }
  blit(ctx, fxs, 'burst', Math.min(4, Math.floor(p * 4.99)), sx + Math.cos(e.aim) * (e.w / 2 + 4), sy + Math.sin(e.aim) * (e.w / 2 + 4), 22, 22, 0.3 + 0.7 * p);
}

// The charge: two tramlines of dashes on the floor along the line it will run, from the boss to the wall or object it will stop at (`e.chargeLen`, worked out from
// the real path), over a faint dithered lane. They are brightest at the boss and fade with distance, and pulse while it winds up, faster and harder as the strike
// nears. Dust is kicked up behind its heels and a ring marks where it will stop.
function chargeTell(ctx, sx, sy, e, B, p, T, F, fxs) {
  const len = e.chargeLen ?? (B.charge.speed * (B.charge.time ?? 0.6));
  const half = (e.w / 2) * 0.92;
  const pulse = 0.5 + 0.5 * Math.sin(T * (13 + 9 * p));
  const strength = (0.55 + 0.45 * pulse) * (0.65 + 0.35 * p);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(e.aim);
  zone(ctx, fxs, 'd12:track', 0.55 * strength, (c) => c.rect(e.w * 0.2, -half, len - e.w * 0.2, half * 2)); // the lane between the rails
  for (const side of [-1, 1]) for (let row = 0; row < 2; row++) dashLine(ctx, fxs, e.w * 0.2, side * (half + row * 5 - 2), len, side * (half + row * 5 - 2), strength * (row ? 0.55 : 0.95), 0, Math.floor(T * 8) + row, 36);
  arcRing(ctx, fxs, len, 0, half * 1.1, 0.5 * strength, T, 2); // where it will stop
  ctx.restore();
  const ux = Math.cos(e.aim);
  const uy = Math.sin(e.aim);
  const fy = sy + e.w * 0.3;
  for (let i = 0; i < 6; i++) { // dust behind its heels
    const f = (T * 1.6 + rnd(30, i)) % 1;
    const side = (rnd(31, i) - 0.5) * e.w * 0.9;
    blit(ctx, fxs, 'smoke', Math.min(4, Math.floor(f * 4)), sx - ux * (e.w * 0.3 + f * 40) - uy * side, fy - uy * (e.w * 0.3 + f * 40) + ux * side - f * 10, 17, 17, 0.6 * (1 - f) * (0.4 + 0.6 * p));
  }
}

// Calling the squires: the pixel-art rune circle (effects atlas `rune64`, turning) centred on the boss where they will appear, with sparks rising off it.
function summonTell(ctx, sx, sy, e, B, p, T, F, fxs) {
  const f = Math.floor(T * 8) % 4;
  blit(ctx, fxs, 'rune64', f, sx, sy, 37, 37, 0.3 + 0.7 * p);
  for (let i = 0; i < 10; i++) { // sparks lifting off the ring
    const ang = (i * TAU) / 10 + rnd(3, i) * 0.4;
    const t = (T * 0.9 + rnd(4, i)) % 1;
    const r = (e.w / 2 + 24) * (1.1 - 0.5 * t);
    blit(ctx, fxs, 'spark', (Math.floor(T * 6) + i) % 3, sx + Math.cos(ang) * r, sy + Math.sin(ang) * r - t * 26, 3, 3, (1 - t) * (0.3 + 0.6 * p));
  }
}

// The phase roar and the wake: rings of light drawing in toward the boss, made of arc sprites.
function gatherTell(ctx, sx, sy, e, B, p, T, F, fxs) {
  for (let i = 0; i < 3; i++) {
    const f = (T * 1.4 + i / 3) % 1;
    arcRing(ctx, fxs, sx, sy, e.w * (0.5 + 1.6 * (1 - f)), (1 - f) * (0.35 + 0.55 * p), T * 0.6 + i, i);
  }
}

// Draws the tell of boss `e`; returns false for a tell this module does not own (the caller falls back).
export function drawBossTell(ctx, e, B, sx, sy, p, T, fanCount, sprites = null) {
  const F = fxOf(B);
  switch (e.tell) {
    case 'sweep': sweepTell(ctx, sx, sy, e, B, p, T, F, sprites); return true;
    case 'slam': slamTell(ctx, sx, sy, e, B, p, T, F, sprites); return true;
    case 'fan': fanTell(ctx, sx, sy, e, B, p, T, F, fanCount.n, fanCount.rows, sprites); return true;
    case 'charge': chargeTell(ctx, sx, sy, e, B, p, T, F, sprites); return true;
    case 'summon': summonTell(ctx, sx, sy, e, B, p, T, F, sprites); return true;
    case 'tide': tideTell(ctx, sx, sy, e, B, p, T, sprites); return true;
    case 'lash': lashTell(ctx, sx, sy, e, B, p, T, fanCount.lash ?? B.lash.rays[Math.min(e.phase, B.lash.rays.length) - 1], sprites); return true;
    case 'whirl': whirlTell(ctx, sx, sy, e, B, p, T, sprites); return true;
    case 'eel': eelTell(ctx, sx, sy, e, B, p, T, fanCount.eels ?? 5, sprites); return true;
    case 'souls': soulsTell(ctx, sx, sy, e, B, p, T, sprites); return true;
    case 'hands': handsTell(ctx, sx, sy, e, B, p, T, sprites); return true;
    case 'spores': sporesTell(ctx, sx, sy, e, p, T, sprites); return true;
    case 'roots': rootsTell(ctx, sx, sy, e, p, T, sprites); return true;
    case 'nova': novaTell(ctx, sx, sy, e, B, p, T, sprites); return true;
    case 'blink': blinkTell(ctx, sx, sy, e, B, p, T, sprites); return true;
    case 'enrage': case 'wake': gatherTell(ctx, sx, sy, e, B, p, T, F, sprites); return true;
    default: return false;
  }
}

// ---------- the boss's own bolts ----------

// A quarrel or an orb with a glowing trail. `b` is an enemy projectile with a `style` ('quarrel' or 'orb').
export function drawBossBolt(ctx, b, x, y, T, def, fxs = null) {
  if (b.style === 'eel') { drawEelBolt(ctx, b, x, y, T, def, fxs); return; } // the hag's own, in src/hagfx.js
  if (b.style === 'soul') { drawSoulBolt(ctx, b, x, y, T, def, fxs); return; } // the lich's, in src/lichfx.js
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp;
  const uy = b.vy / sp;
  if (b.style === 'orb') { // a glowing orb with a short tail of fading ghosts
    for (let i = 4; i >= 1; i--) blit(ctx, fxs, 'ghost', 0, x - ux * i * 6, y - uy * i * 6, 4, 4, 0.5 / i + 0.1);
    blit(ctx, fxs, 'orb', Math.floor(T * 12 + b.x * 0.05) % 4, x, y, 8, 8, 1);
  } else { // the warden's thrown sword (style 'quarrel'), point first, turned to face where it flies, with ghosts of light behind it
    const ang = Math.atan2(b.vy, b.vx);
    for (let i = 3; i >= 1; i--) blit(ctx, fxs, 'ghost', 0, x - ux * (16 + i * 10), y - uy * (16 + i * 10), 4, 4, 0.5 / i);
    blit(ctx, fxs, 'sword', Math.floor(T * 12 + b.x * 0.1) % 3, x, y, 30, 6, 1, ang, Math.abs(ang) > Math.PI / 2);
  }
}

// ---------- impacts and big moments ----------

// The slash: a crescent sweeping across the cone, a white-hot core, sparks and a faint shock beyond the reach.
function sweepHit(ctx, fx, sx, sy, k, T, F, fxs) {
  const u = 1 - k;
  const half = (fx.w || 2.2) / 2;
  const a0 = (fx.a ?? 0) - half;
  const a1 = (fx.a ?? 0) + half;
  const R = fx.r;
  const head = a0 + (a1 - a0) * Math.min(1, u / 0.3);
  const tail = a0 + (a1 - a0) * clamp01((u - 0.12) / 0.75);
  if (head > tail + 0.02) { // the crescent: three arcs of slash sprites, brightest at the head and thinning to the tail
    for (const [r, a] of [[0.74, 0.7], [0.87, 0.9], [1, 1]]) arcSpan(ctx, fxs, 'slash', sx, sy, R * r, tail, head, 15, 6, 38, 0.1 * a * k, a * k, Math.floor(T * 14));
    blit(ctx, fxs, 'burst', Math.min(4, Math.floor(u / 0.3 * 2)), sx + Math.cos(head) * R * 0.95, sy + Math.sin(head) * R * 0.95, 22, 22, k * 0.9); // a flare at the blade's edge
  }
  for (let i = 0; i < 16; i++) { // sparks thrown off the edge
    const a = a0 + (a1 - a0) * rnd(fx.seed ?? 0, i);
    const born = 0.05 + 0.3 * rnd(fx.seed ?? 0, i + 50);
    const f = clamp01((u - born) / 0.55);
    if (f <= 0 || f >= 1) continue;
    const d = 70 * easeOut(f) * (0.5 + rnd(fx.seed ?? 0, i + 90));
    const dir = a + (rnd(fx.seed ?? 0, i + 130) - 0.5) * 0.8;
    blit(ctx, fxs, 'spark', (i + Math.floor(u * 8)) % 3, sx + Math.cos(a) * R * 0.95 + Math.cos(dir) * d, sy + Math.sin(a) * R * 0.95 + Math.sin(dir) * d + f * f * 16, 3, 3, 1 - f);
  }
}

// The slam: a shockwave of arc dashes, a flare, dust puffs and flying chips, and cracks in the floor that stay and fade.
function slamHit(ctx, fx, sx, sy, k, T, F, fxs) {
  const u = 1 - k;
  const R = fx.r;
  const seed = fx.seed ?? 7;
  const ring = easeOut(clamp01(u / 0.4));
  const ringA = 1 - clamp01((u - 0.1) / 0.5);
  const crackA = clamp01(k * 1.6);
  const reach = R * (0.3 + 0.7 * easeOut(clamp01(u * 4)));
  for (let i = 0; i < 7; i++) { // the scar in the floor
    const a = rnd(seed, i) * TAU;
    const d = reach * (0.35 + 0.45 * rnd(seed, i + 9));
    blit(ctx, fxs, 'crack', i % 3, sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8, 18, 18, crackA * 0.95, rnd(seed, i + 20) * TAU);
  }
  blit(ctx, fxs, 'crack', 0, sx, sy, 18, 18, crackA, 0.5);
  if (ringA > 0) {
    arcRing(ctx, fxs, sx, sy, R * (0.35 + 0.65 * ring), ringA * 0.95, u * 4, 0);
    arcRing(ctx, fxs, sx, sy, R * (0.28 + 0.6 * ring), ringA * 0.6, -u * 3, 1);
  }
  if (u < 0.3) blit(ctx, fxs, 'burst', Math.min(4, Math.floor(u / 0.3 * 5)), sx, sy, 22, 22, 1 - u / 0.45);
  const f = clamp01((u - 0.02) / 0.7);
  for (let i = 0; i < 14; i++) { // dust rolling out
    const a = rnd(seed, i) * TAU;
    const d = R * 0.9 * easeOut(f) * (0.45 + 0.55 * rnd(seed, i + 30));
    blit(ctx, fxs, 'smoke', Math.min(4, Math.floor(f * 5 + rnd(seed, i + 50) * 0.8)), sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8 - f * 16, 17, 17, 0.75 * (1 - f) * (1 - f));
  }
  const fc = clamp01(u / 0.8);
  for (let i = 0; i < 10; i++) { // chips of floor thrown up
    const a = rnd(seed, i + 100) * TAU;
    const sp = 60 + 110 * rnd(seed, i + 120);
    blit(ctx, fxs, 'chip', i % 3, sx + Math.cos(a) * sp * fc * 0.8, sy + Math.sin(a) * sp * fc * 0.5 - Math.sin(fc * Math.PI) * (30 + 50 * rnd(seed, i + 140)), 3, 3, 1 - fc);
  }
}

// A squire arrives: a ring on the ground (the elliptical ring sprites growing), a column of light and a burst of motes.
function portal(ctx, fx, sx, sy, k, T, F, fxs) {
  const u = 1 - k;
  const seed = fx.seed ?? 3;
  blit(ctx, fxs, 'ringE', Math.min(4, Math.floor(clamp01(u * 1.6) * 5)), sx, sy + 6, 40, 22, 0.9 * k);
  blit(ctx, fxs, 'column', Math.floor(T * 14) % 4, sx, sy + 6, 13, 96, 0.8 * k, 0, false, 48);
  for (let i = 0; i < 8; i++) {
    const a = rnd(seed, i) * TAU;
    const f = clamp01(u * 1.3 - rnd(seed, i + 9) * 0.3);
    blit(ctx, fxs, 'spark', (Math.floor(T * 8) + i) % 3, sx + Math.cos(a) * 26 * 0.9, sy + 6 + Math.sin(a) * 13 - f * 40, 3, 3, (1 - f) * k);
  }
}

// The phase roar: rings of arc sprites and streaks of force leaving the boss, and a flash across the whole view.
function roar(ctx, fx, sx, sy, k, T, F, W, H, fxs) {
  const u = 1 - k;
  for (let i = 0; i < 3; i++) {
    const f = clamp01(u * 1.4 - i * 0.16);
    if (f <= 0 || f >= 1) continue;
    arcRing(ctx, fxs, sx, sy, fx.r * easeOut(f), (1 - f) * 0.95, i * 0.7 + f * 2, i);
  }
  const f = clamp01(u * 1.3);
  for (let i = 0; i < 28; i++) { // streaks of force
    const a = (i * TAU) / 28 + rnd(5, i) * 0.2;
    const d0 = fx.r * 0.25 * easeOut(f);
    const d1 = fx.r * (0.35 + 0.7 * rnd(6, i)) * easeOut(f);
    const m = (d0 + d1) / 2;
    blit(ctx, fxs, 'streak', i % 3, sx + Math.cos(a) * m, sy + Math.sin(a) * m, 14, 2, (1 - f) * 0.85, a);
  }
  zone(ctx, fxs, 'd25:danger', 0.5 * k * k, (c) => c.rect(0, 0, W, H)); // the screen flashes, in dither
}

// The boss dies: a flash of starbursts, rings, a column of light, a fountain of sparks and slow embers, all sprites.
function death(ctx, fx, sx, sy, k, T, F, fxs) {
  const u = 1 - k;
  const flash = 1 - clamp01(u / 0.22);
  if (flash > 0) for (let i = 0; i < 4; i++) blit(ctx, fxs, 'burst', Math.min(4, Math.floor(u * 22)), sx + (rnd(8, i) - 0.5) * fx.r * 0.5, sy + (rnd(9, i) - 0.5) * fx.r * 0.4, 22, 22, flash);
  for (let i = 0; i < 3; i++) {
    const f = clamp01((u - i * 0.12) / 0.6);
    if (f <= 0 || f >= 1) continue;
    arcRing(ctx, fxs, sx, sy, fx.r * 1.6 * easeOut(f), (1 - f) * 0.95, i * 0.8 + f * 2, i);
  }
  blit(ctx, fxs, 'column', Math.floor(T * 14) % 4, sx, sy, 13, 96, 0.9 * (1 - clamp01(u * 1.1)), 0, false, 96);
  blit(ctx, fxs, 'column', Math.floor(T * 14 + 1) % 4, sx, sy - 160, 13, 96, 0.6 * (1 - clamp01(u * 1.1)), 0, false, 96);
  for (let i = 0; i < 30; i++) { // the fountain
    const born = rnd(9, i) * 0.25;
    const f = clamp01((u - born) / 0.7);
    if (f <= 0 || f >= 1) continue;
    const a = -Math.PI / 2 + (rnd(10, i) - 0.5) * 1.9;
    const sp = 90 + 200 * rnd(11, i);
    blit(ctx, fxs, 'spark', (i + Math.floor(u * 10)) % 3, sx + Math.cos(a) * sp * f, sy + Math.sin(a) * sp * f + 340 * f * f, 3, 3, 1 - f);
  }
  for (let i = 0; i < 12; i++) { // embers that hang and drift up
    const f = clamp01((u - 0.1 - rnd(12, i) * 0.3) / 0.7);
    if (f <= 0 || f >= 1) continue;
    blit(ctx, fxs, 'drop', i % 3, sx + Math.cos(rnd(13, i) * TAU) * fx.r * 0.9 * rnd(14, i), sy + Math.sin(rnd(13, i) * TAU) * fx.r * 0.4 - 30 * f - rnd(15, i) * 40 * f, 3, 4, (1 - f) * 0.9);
  }
}

// A boss that is charging: dust sprayed off its feet, embers torn off the floor, speed streaks and the pressure front ahead of its shield, all sprites. Called every
// frame while it runs, from its position and heading.
export function drawDash(ctx, e, sx, sy, T, def, fxs = null) {
  const sp = Math.hypot(e.vx, e.vy) || 1;
  const ux = e.vx / sp;
  const uy = e.vy / sp;
  const nx = -uy;
  const ny = ux;
  const fy = sy + e.w * 0.3;
  const ang = Math.atan2(uy, ux);
  for (let i = 0; i < 14; i++) { // dust sprayed off to both sides
    const f = (T * 4.5 + rnd(20, i)) % 1;
    const d = 20 + f * 150;
    const side = (rnd(21, i) < 0.5 ? -1 : 1) * (e.w * 0.35 + f * 26 * rnd(23, i));
    blit(ctx, fxs, 'smoke', Math.min(4, Math.floor(f * 5)), sx - ux * d + nx * side, fy - uy * d + ny * side - f * 8, 17, 17, 0.8 * (1 - f));
  }
  for (let i = 0; i < 14; i++) { // embers torn off the floor
    const f = (T * 3.2 + rnd(24, i)) % 1;
    const d = 30 + f * 160;
    const side = (rnd(25, i) - 0.5) * e.w;
    blit(ctx, fxs, 'spark', (i + Math.floor(T * 8)) % 3, sx - ux * d + nx * side, fy - uy * d + ny * side - Math.sin(f * Math.PI) * 14, 3, 3, 1 - f);
  }
  for (let i = 0; i < 6; i++) { // speed streaks
    const side = (i - 2.5) * (e.w / 6);
    const d = 50 + rnd(22, i) * 80;
    blit(ctx, fxs, 'streak', i % 3, sx - ux * (20 + d) / 2 + nx * side, sy - uy * (20 + d) / 2 + ny * side, 14, 2, 0.6, ang);
  }
  for (let i = 0; i < 3; i++) { // the pressure front: nested arcs ahead of the shield
    const f = (T * 3 + i / 3) % 1;
    arcSpan(ctx, fxs, 'arc', sx, sy, e.w * (0.62 + 0.5 * f), ang - 0.8, ang + 0.8, 10, 4, 36, (1 - f) * 0.8, (1 - f) * 0.8, i);
  }
}

// The boss lands at the end of a charge: dust thrown out, chips of floor and a flare at its feet, all sprites. No ring: nothing is hit here.
function stomp(ctx, fx, sx, sy, k, T, F, fxs) {
  const u = 1 - k;
  const seed = fx.seed ?? 9;
  const fy = sy + fx.r * 0.3;
  const f = clamp01(u / 0.8);
  for (let i = 0; i < 16; i++) {
    const a = rnd(seed, i) * TAU;
    const d = fx.r * (0.5 + 1.1 * rnd(seed, i + 30)) * easeOut(f);
    blit(ctx, fxs, 'smoke', Math.min(4, Math.floor(f * 5 + rnd(seed, i + 60) * 0.8)), sx + Math.cos(a) * d * 1.3, fy + Math.sin(a) * d * 0.75 - f * 14, 17, 17, 0.9 * (1 - f) * (1 - f));
  }
  if (u < 0.3) blit(ctx, fxs, 'burst', Math.min(4, Math.floor((u / 0.3) * 5)), sx, fy, 22, 22, 1 - u / 0.4);
  const fc = clamp01(u / 0.7);
  for (let i = 0; i < 8; i++) {
    const a = rnd(seed, i + 100) * TAU;
    const sp = 40 + 90 * rnd(seed, i + 120);
    blit(ctx, fxs, 'chip', i % 3, sx + Math.cos(a) * sp * fc, fy + Math.sin(a) * sp * fc * 0.5 - Math.sin(fc * Math.PI) * (20 + 36 * rnd(seed, i + 140)), 3, 3, 1 - fc);
  }
}

// A charge ends in a wall or an object: rubble, dust and sparks thrown back along the line it came in on and a flare at the impact, all sprites.
function crash(ctx, fx, sx, sy, k, T, F, fxs) {
  const u = 1 - k;
  const seed = fx.seed ?? 11;
  const a = fx.a ?? 0;
  const back = Math.atan2(-Math.sin(a), -Math.cos(a));
  const f = clamp01(u / 0.8);
  for (let i = 0; i < 14; i++) { // dust sprayed back and sideways
    const ang = back + (rnd(seed, i) - 0.5) * 2.2;
    const d = (30 + 120 * rnd(seed, i + 30)) * easeOut(f);
    blit(ctx, fxs, 'smoke', Math.min(4, Math.floor(f * 5 + rnd(seed, i + 60) * 0.8)), sx + Math.cos(ang) * d, sy + Math.sin(ang) * d - f * 12, 17, 17, 0.85 * (1 - f) * (1 - f));
  }
  const fc = clamp01(u / 0.75);
  for (let i = 0; i < 10; i++) { // chips of the wall
    const ang = back + (rnd(seed, i + 100) - 0.5) * 1.6;
    const sp = 60 + 130 * rnd(seed, i + 120);
    blit(ctx, fxs, 'chip', i % 3, sx + Math.cos(ang) * sp * fc, sy + Math.sin(ang) * sp * fc - Math.sin(fc * Math.PI) * (16 + 30 * rnd(seed, i + 140)) + 60 * fc * fc, 3, 3, 1 - fc);
  }
  if (u < 0.3) blit(ctx, fxs, 'burst', Math.min(4, Math.floor((u / 0.3) * 5)), sx, sy, 22, 22, 1 - u / 0.4);
  const fs = clamp01((u - 0.02) / 0.5);
  if (fs < 1) for (let i = 0; i < 10; i++) { // sparks
    const ang = back + (rnd(seed, i + 200) - 0.5) * 2.4;
    const d = (40 + 110 * rnd(seed, i + 220)) * easeOut(fs);
    blit(ctx, fxs, 'spark', (i + Math.floor(u * 9)) % 3, sx + Math.cos(ang) * d, sy + Math.sin(ang) * d, 3, 3, 1 - fs);
  }
}

// Draws one boss effect; returns false for a kind this module does not own.
export function drawBossEffect(ctx, fx, sx, sy, k, T, def, W, H, fxs = null) {
  const F = fxOf(def);
  switch (fx.kind) {
    case 'sweepHit': sweepHit(ctx, fx, sx, sy, k, T, F, fxs); return true;
    case 'slamHit': slamHit(ctx, fx, sx, sy, k, T, F, fxs); return true;
    case 'portal': portal(ctx, fx, sx, sy, k, T, F, fxs); return true;
    case 'stomp': stomp(ctx, fx, sx, sy, k, T, F, fxs); return true;
    case 'crash': crash(ctx, fx, sx, sy, k, T, F, fxs); return true;
    case 'splash': splash(ctx, fx, sx, sy, k, T, def, fxs); return true;
    case 'lashHit': lashHit(ctx, fx, sx, sy, k, T, def, fxs); return true;
    case 'sever': sever(ctx, fx, sx, sy, k, T, def, fxs); return true;
    case 'sporeBurst': sporeBurst(ctx, fx, sx, sy, k, T, fxs); return true;
    case 'soulBurst': soulBurst(ctx, fx, sx, sy, k, T, def, fxs); return true;
    case 'blinkOut': blinkOut(ctx, fx, sx, sy, k, T, def, fxs); return true;
    case 'blinkIn': blinkIn(ctx, fx, sx, sy, k, T, def, fxs); return true;
    case 'roar': roar(ctx, fx, sx, sy, k, T, F, W, H, fxs); return true;
    case 'bossdeath': death(ctx, fx, sx, sy, k, T, F, fxs); return true;
    default: return false;
  }
}
