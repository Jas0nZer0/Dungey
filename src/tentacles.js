// A boss's tentacles (T7, the Sea Hag): each one an individual object with its own hit points, drawn and hit-tested from the same geometry.
// Pure functions of the boss, the clock and the pose: the renderer draws these curves, the damage code tests shots against them.
//
// A tentacle leaves the boss under its body and runs out and down to the floor. Its shape is made by turning a chain of short segments: it has a resting bend
// (the outer ones sweep wide, the middle ones hang down), and a wave runs down it from the base to the tip, growing toward the tip, so it flows like something
// in water. Moving drags the tips behind it; an attack makes them thrash (`energy`).

import { lashTimeline, lashRayPoint } from './hagfx.js';

const TAU = Math.PI * 2;
export const SEGMENTS = 16;

// u in -1..1: where a tentacle sits across the fan (0 is the middle).
export const tentacleU = (i, n) => (n <= 1 ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2));

// How many tentacles a boss still has.
export const aliveCount = (e) => (e.tentacles ? e.tentacles.filter((t) => t.alive).length : 0);

// The speed multiplier from lost tentacles: 1 with all of them, `floor` with none (the owner's rule: the fewer she has, the slower she gets).
export function tentacleSpeed(e) {
  const c = e.def?.tentacle;
  if (!c || !e.tentacles) return 1;
  const f = aliveCount(e) / e.tentacles.length;
  return c.slowFloor + (1 - c.slowFloor) * f;
}

// Fill `out` (an array reused between calls) with the SEGMENTS + 1 points of tentacle `i`, in world pixels, at clock `T` (s).
// `lift` is how far the boss is raised above the floor (px) and `energy` how hard the tentacles are thrashing (1 at rest, up to about 3).
export function tentaclePoints(e, i, T, lift = 0, energy = 1, out = [], anchor = null) {
  const c = e.def.tentacle;
  const n = e.tentacles.length;
  const u = tentacleU(i, n);
  const au = Math.abs(u);
  const ox = e.x + u * 26 + (anchor ? anchor.x : 0);
  const oy = e.y - c.originDy - lift + (anchor ? anchor.y : 0); // under her body, and carried with it when it leans, rears or shakes
  const length = c.length[0] + (c.length[1] - c.length[0]) * au;
  // the resting bend: the outer ones leave almost sideways and curve down, the middle ones hang
  const theta0 = Math.PI / 2 - u * c.splay;
  const settle = Math.PI / 2 - theta0; // how far it still has to turn to point straight down
  const seg = length / SEGMENTS;
  const ph = i * 1.7;
  const speed = Math.hypot(e.vx ?? 0, e.vy ?? 0);
  // dragging: the tips trail behind the way she is going
  const dragX = speed > 1 ? -(e.vx / speed) : 0;
  const dragY = speed > 1 ? -(e.vy / speed) : 0;
  const drag = Math.min(1, speed / 90) * c.drag;
  let x = ox;
  let y = oy;
  out.length = SEGMENTS + 1;
  out[0] = { x, y };
  for (let k = 1; k <= SEGMENTS; k++) {
    const s = k / SEGMENTS;
    // the wave: runs from the base to the tip (the phase falls with s), small near the base and large at the tip
    const wave = Math.sin(T * c.waveRate * (0.85 + 0.3 * Math.sin(ph)) - s * c.waveLength + ph) * c.waveAmp * energy * (0.12 + 0.88 * s * s);
    const sway = Math.sin(T * 0.9 + ph * 1.3) * c.sway * s; // a slow swell of the whole tentacle
    const theta = theta0 + settle * c.curl * s + wave + sway;
    x += Math.cos(theta) * seg + dragX * drag * s * s * seg * 0.9;
    y += Math.sin(theta) * seg + dragY * drag * s * s * seg * 0.5;
    const p = out[k] ?? (out[k] = {});
    p.x = x;
    p.y = y;
  }
  return out;
}

// Where the tentacles are rooted: the bottom of her mantle, which moves with the body part (it leans, rears up and shakes in her poses, and the
// sprite is mirrored when she faces left). Returns the offset (px) from the resting root.
const ANCHOR = { x: 0, y: 0 };
export function tentacleAnchor(e, pose) {
  const b = pose?.parts?.body;
  if (!b) { ANCHOR.x = 0; ANCHOR.y = 0; return ANCHOR; }
  const drop = 8 * 2; // the skirt hangs 8 design px below the body's pivot
  const dx = b.dx * 2 - drop * Math.sin(b.rot);
  ANCHOR.x = e.faceLeft ? -dx : dx;
  ANCHOR.y = b.dy * 2 + drop * (Math.cos(b.rot) - 1);
  return ANCHOR;
}

// A lash in flight (the `lashHit` effect `lash`): the strike's rays are carried by her own living tentacles, spread across the fan, left rays on
// left tentacles. Returns a Map tentacle index -> { ray, tl } (empty with no lash).
export function lashCarry(e, lash) {
  const carry = new Map();
  if (!lash) return carry;
  const n0 = lash.n ?? 6;
  const tl = lashTimeline(lash, lash.t / lash.max);
  const alive = e.tentacles.map((t, i) => (t.alive ? i : -1)).filter((i) => i >= 0);
  const n = Math.min(n0, alive.length);
  const rays = Array.from({ length: n }, (_, j) => j).sort((p, q) => Math.cos(lash.a + p * (TAU / n0)) - Math.cos(lash.a + q * (TAU / n0)));
  rays.forEach((ray, j) => carry.set(alive[n === 1 ? 0 : Math.round((j * (alive.length - 1)) / (n - 1))], { ray, tl }));
  return carry;
}

// The chain of tentacle `i` as it is drawn and hit: its resting sway, blended along its ray while it carries part of a lash. Fills `out` and
// returns the girth factor (1 at rest, up to 1.8 fully out: it reaches as far as it needs but only fattens a little).
export function tentacleChain(e, i, T, lift, energy, out, anchor, lash, carry = lash ? lashCarry(e, lash) : null) {
  tentaclePoints(e, i, T, lift, energy, out, anchor);
  const c = carry?.get(i);
  if (!c || c.tl.ext <= 0.001) return 1;
  const w = c.tl.ext;
  const r0 = lashRayPoint(lash, c.ray, 0, T, c.tl);
  for (let k = 0; k <= SEGMENTS; k++) {
    const q = lashRayPoint(lash, c.ray, k / SEGMENTS, T, c.tl);
    const fix = (1 - k / SEGMENTS) ** 2; // the ray's root is pulled onto this tentacle's own root
    out[k].x += (lash.x + q[0] + (out[0].x - (lash.x + r0[0])) * fix - out[k].x) * w;
    out[k].y += (lash.y + q[1] + (out[0].y - (lash.y + r0[1])) * fix - out[k].y) * w;
  }
  return 1 + 0.8 * w;
}

// How hard the tentacles thrash: 1 at rest, more while she winds up a tentacle lash and just after it lands.
export const tentacleEnergy = (e, pose) => 1 + (e.attack === 'lash' ? 1.8 * (pose?.cast ?? 0) + 0.8 * (pose?.swing ?? 0) : 0) + (e.state === 'transition' ? 1.2 * (pose?.cast ?? 0) : 0);

// The radius (px) of tentacle `i` at point k, the width of the stroke and the size of the thing a shot must touch.
export const tentacleRadius = (e, k) => {
  const c = e.def.tentacle;
  return c.radius[0] + (c.radius[1] - c.radius[0]) * (k / SEGMENTS);
};

// Does a shot of radius `r` at (x, y) touch tentacle `i`? Returns true when it is within the tentacle's radius (plus a little forgiveness) of any point.
export function touchesTentacle(e, i, x, y, r, T, lift = 0, energy = 1, scratch = [], anchor = null, lash = null) {
  const girth = tentacleChain(e, i, T, lift, energy, scratch, anchor, lash);
  for (let k = 0; k <= SEGMENTS; k++) {
    const rad = tentacleRadius(e, k) * girth + r + e.def.tentacle.forgive;
    const dx = scratch[k].x - x;
    const dy = scratch[k].y - y;
    if (dx * dx + dy * dy <= rad * rad) return true;
  }
  return false;
}

export { TAU as TENTACLE_TAU };
