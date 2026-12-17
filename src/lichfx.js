// The Crypt Lich's attack effects (T7): telegraphs, the grave hands, soul wisps, blinking. Drawing only, in the same soft style as the other bosses: gradient fills,
// stacked translucent strokes (src/fxkit.js `soft`), no crisp outlines, his own green-and-bone colours (`fx` in BOSSES.crypt).
// Every telegraph draws the very numbers its attack then uses (`e.plan`, the wisps' weave), so what is covered is exactly what is shown.
import {
  TAU, rgba, clamp01, easeOut, rnd, soft, fxOf, blit, arcRing, zone, dashLine, dotPath,
} from './fxkit.js';

const byPhase = (list, e) => list[Math.min(e.phase, list.length) - 1];

// A circle of runes on the floor: the pixel-art rune circle from the effects atlas (`rune46:0..3`, four frames with the glyphs and the star turning), drawn with strength `k`
// (its opacity). `r` is the circle's radius in px: the sprite's ring is 46 px, so it is drawn at its own size for the grave hands and scaled for a larger circle.
function runeCircle(ctx, x, y, r, k, T, F, seed = 0, sprites = null) {
  const rc = sprites?.rects?.[`rune46:${Math.floor(T * 8 + seed) % 4}`];
  if (!rc || !sprites.img) return;
  const s = r / 46;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * clamp01(k);
  ctx.drawImage(sprites.img, rc.x, rc.y, rc.w, rc.h, Math.round(x - (rc.w / 2) * s), Math.round(y - (rc.h / 2) * s), Math.round(rc.w * s), Math.round(rc.h * s));
  ctx.globalAlpha = prev;
}

// ---------- telegraphs ----------

// The soul wisps: a dotted weaving line for every wisp, the very curve it will follow, fading with distance.
export function soulsTell(ctx, sx, sy, e, B, p, T, fxs = null) {
  const S = B.souls;
  const n = byPhase(S.count, e);
  for (let i = 0; i < n; i++) {
    const a = e.aim + S.spread * (n === 1 ? 0 : i / (n - 1) - 0.5);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const phase = (i % 2) * Math.PI;
    const len = Math.min(380, S.speed * S.life);
    const pts = [];
    for (let s = 1; s <= 24; s++) {
      const d = (s / 24) * len;
      const o = S.amp * Math.sin(S.freq * (d / S.speed) + phase);
      pts.push([sx + ux * d - uy * o, sy + uy * d + ux * o]);
    }
    dotPath(ctx, fxs, pts, 0.7 + 0.3 * p, 0.1, Math.floor(T * 6));
  }
}

// The graves: a circle of runes at every spot, filling in as the attack nears; the later ones are a little fainter (they open later).
export function handsTell(ctx, sx, sy, e, B, p, T, sprites = null) {
  const pl = e.plan;
  if (!pl) return;
  const F = fxOf(B);
  const ox = sx - e.x;
  const oy = sy - e.y;
  ctx.save();
  pl.spots.forEach((s, i) => runeCircle(ctx, s.x + ox, s.y + oy, pl.radius, (0.35 + 0.65 * p) * (1 - 0.04 * i), T, F, i * 1.3, sprites));
  ctx.restore();
}

// The bone ring: a ring of dashes swelling round him over a dithered disc, and a dashed ray out through every gap, which is where to stand.
export function novaTell(ctx, sx, sy, e, B, p, T, fxs = null) {
  const N = B.nova;
  const per = N.bolts / N.gaps;
  const R = 40 + 150 * easeOut(p);
  zone(ctx, fxs, 'd12:danger', 0.25 + 0.25 * p, (c) => c.arc(sx, sy, R, 0, TAU));
  arcRing(ctx, fxs, sx, sy, R * 0.9, 0.5 + 0.4 * p, T * 0.8, 0);
  for (let gi = 0; gi < N.gaps; gi++) { // the safe gaps
    const a = e.aim + ((gi * per) / N.bolts) * TAU;
    dashLine(ctx, fxs, sx + Math.cos(a) * 30, sy + Math.sin(a) * 30, sx + Math.cos(a) * 330, sy + Math.sin(a) * 330, 0.55 + 0.35 * p, 0.05, gi, 38);
    blit(ctx, fxs, 'spark', Math.floor(T * 8) % 3, sx + Math.cos(a) * (R * 0.9), sy + Math.sin(a) * (R * 0.9), 3, 3, 1);
  }
}

// The blink: a ring gathering on him and a circle of runes with a column of light where he will step out.
export function blinkTell(ctx, sx, sy, e, B, p, T, sprites = null) {
  const pl = e.plan;
  if (!pl) return;
  const F = fxOf(B);
  const ox = sx - e.x;
  const oy = sy - e.y;
  arcRing(ctx, sprites, sx, sy, e.w * (1.2 - 0.8 * p), 0.4 + 0.5 * p, -T * 2, 0); // here: a ring contracting on him
  const dx = pl.x + ox; // there: runes, and a column of light that strengthens
  const dy = pl.y + oy;
  runeCircle(ctx, dx, dy, e.w * 0.85, 0.3 + 0.7 * p, T, F, 2, sprites);
  blit(ctx, sprites, 'column', Math.floor(T * 14) % 4, dx, dy + 6, 13, 96, 0.2 + 0.6 * p);
}

// ---------- the grave hands (hazards) ----------

// Called from drawHazards (src/hagfx.js) for a `hand` hazard. Until its delay is up it shows its circle (the same as the telegraph); then a pixel-art hand
// (the atlas frames `big:hand0..4`, painted in src/art/bosses.js) rises out of the grave, opens, and closes on whatever is in the circle. The rune ring
// stays drawn, fainter, for as long as the hand is out: it is the area the hand grabs (radius h.r round the grave), so what is shown is what hurts.
const HAND_FRAMES = 5;
export function handHazard(ctx, h, camX, camY, T, def, sprites) {
  const F = fxOf(def);
  const x = h.x - camX;
  const y = h.y - camY;
  ctx.save();
  if (h.delay > 0) {
    runeCircle(ctx, x, y, h.r, 1, T, F, h.seed, sprites);
    ctx.restore();
    return;
  }
  const total = h.erupt + h.linger;
  const fade = h.t < total - 0.3 ? 1 : clamp01((total - h.t) / 0.3);
  // the ring: the grave's reach
  runeCircle(ctx, x, y, h.r, (h.t < h.erupt ? 0.9 : 0.55) * fade, T, F, h.seed, sprites);
  if (h.t < h.erupt + 0.12) { // the burst: a ring of dashes flying out
    const f = clamp01(h.t / (h.erupt + 0.12));
    arcRing(ctx, sprites, x, y, h.r * (0.5 + 0.7 * f), (1 - f) * 0.9, f * 2, 0);
  }
  ctx.globalCompositeOperation = 'source-over';
  // the hand: one of five frames by how far the burst has got; the last frame (closed) holds for the linger, then it sinks and fades
  const E = h.erupt;
  const idx = h.t < 0.2 * E ? 0 : h.t < 0.5 * E ? 1 : h.t < 0.8 * E ? 2 : h.t < E ? 3 : 4;
  const hs = sprites?.hands; // the grave hands are in the theme sheet (big:hand0..4)
  const r = hs?.rects?.[`big:hand${Math.min(HAND_FRAMES - 1, idx)}`];
  if (r && hs.img) {
    const sink = fade < 1 ? (1 - fade) * 22 : 0;
    ctx.globalAlpha = fade;
    ctx.drawImage(hs.img, r.x, r.y, r.w, r.h, Math.round(x - 24 * 2), Math.round(y - 56 * 2 + sink), r.w, r.h); // the sprite's ground point is its native (24, 56)
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 6; i++) { // soul motes drifting up
    const f = (T * 0.8 + rnd(h.seed, i)) % 1;
    blit(ctx, sprites, 'spark', (i + Math.floor(T * 6)) % 3, x + (rnd(h.seed + 4, i) - 0.5) * h.r * 1.2, y - f * 70, 3, 3, (1 - f) * fade);
  }
  ctx.restore();
}

// ---------- bolts ----------

// ---------- sprites ----------
// The wisp, the cast flare and the blink are pixel-art sprites from the effects atlas (src/art/fxsheet.js, painted in the lich's colours), drawn rotated, faded and
// placed each frame: a few drawImage calls and no gradients.

// A soul wisp: a pale-green orb with a tiny skull face and a flickering tail, the sprite turned to face where it is going, with fading ghosts of the orb along
// the weaving line it has just swum. A wobbling one (b.wob) follows its sine; a plain one runs straight.
export function drawSoulBolt(ctx, b, x, y, T, def, fxs = null) {
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const pts = [];
  for (let k = 0; k <= 9; k++) {
    const tau = k * 0.03;
    const t = (b.t ?? 0) - tau;
    if (t < 0) break;
    const off = b.wob ? b.wob.amp * Math.sin(b.wob.freq * t + b.wob.phase) : 0;
    pts.push([(b.bx ?? b.x) - b.vx * tau - (b.vy / sp) * off - (b.x - x), (b.by ?? b.y) - b.vy * tau + (b.vx / sp) * off - (b.y - y)]);
  }
  // the heading follows the weave: from the point just behind to the head
  const hx = pts.length > 2 ? x - pts[2][0] : b.vx;
  const hy = pts.length > 2 ? y - pts[2][1] : b.vy;
  for (let k = 8; k >= 3; k -= 2) if (pts[k]) blit(ctx, fxs, 'ghost', 0, pts[k][0], pts[k][1], 4, 4, 0.55 - k * 0.045);
  const ang = Math.atan2(hy, hx);
  blit(ctx, fxs, 'wisp', Math.floor(T * 12 + b.x * 0.05) % 4, x, y, 16, 7, 1, ang, Math.abs(ang) > Math.PI / 2);
}

// ---------- impacts ----------

// A cast: a ring of green light flying out round him and sparks thrown up.
export function soulBurst(ctx, fx, sx, sy, k, T, def, fxs = null) {
  const u = 1 - k;
  arcRing(ctx, fxs, sx, sy, fx.r * (0.3 + 1.4 * easeOut(u)), k * 0.9, u * 3);
  for (let i = 0; i < 8; i++) {
    const a = rnd(fx.seed ?? 3, i) * TAU;
    const d = fx.r * (0.4 + 1.2 * easeOut(u)) * (0.5 + 0.5 * rnd(fx.seed ?? 3, i + 20));
    blit(ctx, fxs, 'spark', Math.floor(u * 6 + i) % 3, sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.7 - u * 26, 3, 3, k);
  }
}

// He leaves: a column of light, grave smoke puffing out and drifting, a ring collapsing.
export function blinkOut(ctx, fx, sx, sy, k, T, def, fxs = null) {
  const u = 1 - k;
  blit(ctx, fxs, 'column', Math.floor(T * 14) % 4, sx, sy + 30, 13, 96, k * 0.85);
  for (let i = 0; i < 7; i++) { // smoke puffs
    const a = rnd(fx.seed ?? 5, i) * TAU;
    const d = 12 + 46 * easeOut(u) * (0.4 + 0.6 * rnd(fx.seed ?? 5, i + 9));
    blit(ctx, fxs, 'smoke', Math.min(4, Math.floor(u * 5 + rnd(i, 4) * 0.8)), sx + Math.cos(a) * d, sy - 30 + Math.sin(a) * d * 0.6 - u * 30, 17, 17, k * 1.1);
  }
  arcRing(ctx, fxs, sx, sy, fx.r * (1.1 - 0.7 * easeOut(u)), k * 0.8, -u * 3);
}

// He arrives: a column of light, a ring bursting outward and sparks drifting up.
export function blinkIn(ctx, fx, sx, sy, k, T, def, fxs = null) {
  const u = 1 - k;
  blit(ctx, fxs, 'column', Math.floor(T * 14) % 4, sx, sy + 30, 13, 96, k);
  arcRing(ctx, fxs, sx, sy, fx.r * (0.4 + 1.4 * easeOut(u)), k * 0.9, u * 3);
  for (let i = 0; i < 10; i++) {
    const a = rnd(fx.seed ?? 7, i) * TAU;
    const d = fx.r * (0.3 + 1.1 * easeOut(u)) * (0.5 + 0.5 * rnd(fx.seed ?? 7, i + 30));
    blit(ctx, fxs, 'spark', Math.floor(u * 6 + i) % 3, sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.5 - u * 34, 3, 3, k);
  }
}
