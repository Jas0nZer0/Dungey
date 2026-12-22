// The Mother Cap's attack effects (T7, Fungal Caverns): the fairy rings that mark where her spore bombs land, the bombs and the poison they leave, and the roots that run out
// from her. Drawing only, and all of it sprites from her effects atlas (src/art/fxsheet.js) and dither zones. Everything shown is the attack's own geometry (`e.plan`, `h.r`).
import {
  TAU, clamp01, easeOut, rnd, blit, arcRing, zone, dashLine,
} from './fxkit.js';

const disc = (x, y, r) => (c) => c.arc(x, y, r, 0, TAU);

// A fairy ring: toadstools sprouting round the very edge of the cloud to come, over a dithered disc. `k` 0..1 is how far it has grown.
function fairyRing(ctx, fxs, x, y, r, k, T, seed) {
  zone(ctx, fxs, 'd25:danger', 0.2 + 0.35 * k, disc(x, y, r));
  arcRing(ctx, fxs, x, y, r, 0.35 + 0.4 * k, T * 0.3 + seed, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + seed;
    const g = clamp01(k * 1.6 - rnd(seed * 10 | 0, i) * 0.5); // they come up one after another
    if (g > 0.05) blit(ctx, fxs, 'toad', Math.min(2, Math.floor(g * 3)), x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 9, 1);
  }
}

export function sporesTell(ctx, sx, sy, e, p, T, fxs) {
  if (!e.plan) return;
  e.plan.spots.forEach((s, i) => fairyRing(ctx, fxs, s.x + sx - e.x, s.y + sy - e.y, e.plan.radius, p, T, i * 0.7));
}

// The roots: every spot that will break open, joined by a dashed line along its ray; a pulse runs outward the way the wave will.
export function rootsTell(ctx, sx, sy, e, p, T, fxs) {
  const pl = e.plan;
  if (!pl) return;
  const ox = sx - e.x;
  const oy = sy - e.y;
  for (let k = 0; k < pl.n; k++) {
    const a = pl.base + (k / pl.n) * TAU;
    dashLine(ctx, fxs, sx + Math.cos(a) * (pl.start - 30), sy + Math.sin(a) * (pl.start - 30), sx + Math.cos(a) * pl.length, sy + Math.sin(a) * pl.length, 0.6 + 0.35 * p, 0.25, k);
  }
  const span = Math.max(...pl.points.map((q) => q.delay)) || 1;
  const run = (T * 1.4) % 1.25;
  for (const q of pl.points) {
    const near = 1 - Math.min(1, Math.abs(q.delay / span - run) * 5);
    zone(ctx, fxs, near > 0.4 ? 'd50:danger' : 'd25:danger', 0.3 + 0.35 * p + 0.3 * near, disc(q.x + ox, q.y + oy, pl.radius));
    if (p > 0.55) blit(ctx, fxs, 'root', 0, q.x + ox, q.y + oy, 13, 37, (p - 0.55) * 2); // the floor starts to crack
  }
}

// A spore bomb in the air, then the poison it leaves.
export function cloudHazard(ctx, h, camX, camY, T, fxs) {
  const x = h.x - camX;
  const y = h.y - camY;
  if (h.delay > 0) {
    fairyRing(ctx, fxs, x, y, h.r, 1, T, h.seed);
    const f = 1 - h.delay / h.flight;
    if (f < 0) return; // still waiting its turn
    const bx = h.from.x + (h.x - h.from.x) * f - camX;
    const by = h.from.y + (h.y - h.from.y) * f - camY - Math.sin(f * Math.PI) * 110;
    blit(ctx, fxs, 'bomb', Math.floor(T * 14 + h.seed) % 4, bx, by, 7, 7, 1);
    return;
  }
  const grow = easeOut(clamp01(h.t / 0.35));
  const fade = clamp01(h.life / 0.7);
  zone(ctx, fxs, 'd50:danger', 0.35 * fade, disc(x, y, h.r)); // exactly where it hurts
  arcRing(ctx, fxs, x, y, h.r, 0.55 * fade, -T * 0.4 + h.seed, 1);
  for (let i = 0; i < 7; i++) { // the puffs roll slowly round inside the ring
    const a = (i / 6) * TAU + h.seed + T * 0.25;
    const d = i === 6 ? 0 : h.r * 0.52 * grow;
    blit(ctx, fxs, 'cloud', (Math.floor(T * 5) + i) % 4, x + Math.cos(a) * d, y + Math.sin(a) * d - 4, 17, 17, 0.42 * fade * grow);
  }
  for (let i = 0; i < 5; i++) { // spores drifting up out of it
    const f = (T * 0.5 + rnd(h.seed, i)) % 1;
    blit(ctx, fxs, 'spark', (i + Math.floor(T * 5)) % 3, x + (rnd(h.seed + 2, i) - 0.5) * h.r * 1.5, y - f * 54, 3, 3, (1 - f) * fade);
  }
  if (h.t < 0.3) blit(ctx, fxs, 'burst', Math.min(4, Math.floor((h.t / 0.3) * 5)), x, y, 22, 22, 1);
}

// One root of the wave: its spot until the wave comes, then it breaks out, stands and sinks back.
export function rootHazard(ctx, h, camX, camY, T, fxs) {
  const x = h.x - camX;
  const y = h.y - camY;
  if (h.delay > 0) {
    zone(ctx, fxs, 'd50:danger', 0.6, disc(x, y, h.r));
    blit(ctx, fxs, 'root', 0, x, y, 13, 37, 1);
    return;
  }
  const left = h.erupt + h.linger - h.t;
  const out = left < 0.2; // going back down
  const fr = h.t < h.erupt * 0.5 ? 1 : h.t < h.erupt ? 2 : out ? (left < 0.1 ? 1 : 2) : h.t < h.erupt + h.linger * 0.45 ? 3 : 4;
  if (!out) zone(ctx, fxs, 'd25:danger', 0.45, disc(x, y, h.r));
  blit(ctx, fxs, 'root', fr, x, y, 13, 37, out ? clamp01(left / 0.15) : 1);
  const f = clamp01(h.t / 0.45);
  if (f < 1) for (let i = 0; i < 4; i++) { // earth thrown up
    const a = rnd(h.seed, i) * TAU;
    blit(ctx, fxs, 'chip', i % 3, x + Math.cos(a) * 26 * f, y + Math.sin(a) * 12 * f - Math.sin(f * Math.PI) * 22, 3, 3, 1 - f);
  }
}

// She casts: spores puffing out of her gills.
export function sporeBurst(ctx, fx, sx, sy, k, T, fxs) {
  const u = 1 - k;
  arcRing(ctx, fxs, sx, sy, fx.r * (0.4 + 1.1 * easeOut(u)), k * 0.8, u * 2, 0, 0.5);
  for (let i = 0; i < 10; i++) {
    const a = rnd(fx.seed ?? 3, i) * TAU;
    const d = fx.r * (0.4 + easeOut(u)) * (0.5 + 0.5 * rnd(fx.seed ?? 3, i + 20));
    if (i < 5) blit(ctx, fxs, 'cloud', (i + Math.floor(T * 6)) % 4, sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.5 - u * 18, 17, 17, k * 0.45);
    else blit(ctx, fxs, 'spark', i % 3, sx + Math.cos(a) * d * 1.3, sy + Math.sin(a) * d * 0.7 - u * 34, 3, 3, k);
  }
}
