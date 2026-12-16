// The Crypt Lich's attack effects (T7): telegraphs, the grave hands, soul wisps, blinking. Drawing only, in the same soft style as the other bosses: gradient fills,
// stacked translucent strokes (src/fxkit.js `soft`), no crisp outlines, his own green-and-bone colours (`fx` in BOSSES.crypt).
// Every telegraph draws the very numbers its attack then uses (`e.plan`, the wisps' weave), so what is covered is exactly what is shown.
import {
  TAU, rgba, clamp01, easeOut, rnd, soft, fxOf,
} from './fxkit.js';

const byPhase = (list, e) => list[Math.min(e.phase, list.length) - 1];

// A circle of runes on the floor: a dark pool inside, a soft green rim, a turning ring of glyph ticks and a five-pointed star. `k` is its strength (0..1).
function runeCircle(ctx, x, y, r, k, T, F, seed = 0) {
  const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, rgba(F.void ?? '8,24,16', 0.5 * k));
  g.addColorStop(0.7, rgba(F.danger, 0.1 + 0.2 * k));
  g.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  soft(ctx, F.danger, 8, 0.3 + 0.5 * k, (c) => c.arc(x, y, r * 0.94, 0, TAU));
  soft(ctx, F.soul ?? F.light, 5, 0.2 + 0.4 * k, (c) => c.arc(x, y, r * 0.66, 0, TAU));
  const spin = T * 0.8 + seed;
  for (let i = 0; i < 12; i++) { // glyph ticks between the two rings
    const a = spin + (i / 12) * TAU;
    const r0 = r * (0.72 + 0.05 * (i % 2));
    soft(ctx, F.light, 4, 0.25 + 0.4 * k, (c) => { c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88); });
  }
  soft(ctx, F.soul ?? F.light, 4, 0.15 + 0.35 * k, (c) => { // the star
    for (let i = 0; i <= 5; i++) { const a = -spin * 0.6 + ((i * 2) % 5) * (TAU / 5) - Math.PI / 2; const px = x + Math.cos(a) * r * 0.6; const py = y + Math.sin(a) * r * 0.6; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); }
  });
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- telegraphs ----------

// The soul wisps: a faint weaving line for every wisp, the very curve it will follow, fading with distance.
export function soulsTell(ctx, sx, sy, e, B, p, T) {
  const F = fxOf(B);
  const S = B.souls;
  const n = byPhase(S.count, e);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = e.aim + S.spread * (n === 1 ? 0 : i / (n - 1) - 0.5);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const phase = (i % 2) * Math.PI;
    const len = Math.min(380, S.speed * S.life);
    for (let s = 0; s < 28; s++) {
      const d0 = (s / 28) * len;
      const d1 = ((s + 1) / 28) * len;
      const o0 = S.amp * Math.sin(S.freq * (d0 / S.speed) + phase);
      const o1 = S.amp * Math.sin(S.freq * (d1 / S.speed) + phase);
      const f = 1 - s / 28;
      soft(ctx, s % 2 ? F.danger : (F.soul ?? F.light), 5 + 3 * f, (0.1 + 0.45 * p) * f, (c) => { c.moveTo(sx + ux * d0 - uy * o0, sy + uy * d0 + ux * o0); c.lineTo(sx + ux * d1 - uy * o1, sy + uy * d1 + ux * o1); });
    }
  }
  ctx.restore();
}

// The graves: a circle of runes at every spot, filling in as the attack nears; the later ones are a little fainter (they open later).
export function handsTell(ctx, sx, sy, e, B, p, T) {
  const pl = e.plan;
  if (!pl) return;
  const F = fxOf(B);
  const ox = sx - e.x;
  const oy = sy - e.y;
  ctx.save();
  pl.spots.forEach((s, i) => runeCircle(ctx, s.x + ox, s.y + oy, pl.radius, (0.35 + 0.65 * p) * (1 - 0.04 * i), T, F, i * 1.3));
  ctx.restore();
}

// The bone ring: a ring swelling round him and a soft ray out through every gap, which is where to stand.
export function novaTell(ctx, sx, sy, e, B, p, T) {
  const F = fxOf(B);
  const N = B.nova;
  const per = N.bolts / N.gaps;
  ctx.save();
  const R = 40 + 150 * easeOut(p);
  const g = ctx.createRadialGradient(sx, sy, R * 0.4, sx, sy, R);
  g.addColorStop(0, rgba(F.danger, 0));
  g.addColorStop(0.85, rgba(F.danger, 0.1 + 0.18 * p));
  g.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  soft(ctx, F.soul ?? F.light, 9, 0.25 + 0.4 * p, (c) => c.arc(sx, sy, R * 0.9, 0, TAU));
  for (let gi = 0; gi < N.gaps; gi++) { // the safe gaps
    const a = e.aim + (gi * per / N.bolts) * TAU;
    for (let s = 0; s < 14; s++) {
      const d0 = 30 + s * 22;
      soft(ctx, F.light, 8, (0.45 * (1 - s / 14)) * (0.4 + 0.6 * p), (c) => { c.moveTo(sx + Math.cos(a) * d0, sy + Math.sin(a) * d0); c.lineTo(sx + Math.cos(a) * (d0 + 22), sy + Math.sin(a) * (d0 + 22)); });
    }
  }
  ctx.restore();
}

// The blink: smoke gathering round him and a circle of runes where he will step out.
export function blinkTell(ctx, sx, sy, e, B, p, T) {
  const pl = e.plan;
  if (!pl) return;
  const F = fxOf(B);
  const ox = sx - e.x;
  const oy = sy - e.y;
  ctx.save();
  // here: a ring contracting on him
  const rr = e.w * (1.2 - 0.8 * p);
  ctx.globalCompositeOperation = 'lighter';
  soft(ctx, F.soul ?? F.light, 9, 0.3 + 0.5 * p, (c) => c.arc(sx, sy, rr, 0, TAU));
  // there: runes, and a column of light that thickens
  const dx = pl.x + ox;
  const dy = pl.y + oy;
  ctx.globalCompositeOperation = 'source-over';
  runeCircle(ctx, dx, dy, e.w * 0.85, 0.3 + 0.7 * p, T, F, 2);
  ctx.globalCompositeOperation = 'lighter';
  const col = ctx.createLinearGradient(0, dy - 150, 0, dy);
  col.addColorStop(0, rgba(F.light, 0));
  col.addColorStop(1, rgba(F.soul ?? F.light, 0.28 * p));
  ctx.fillStyle = col;
  ctx.fillRect(dx - 16 - 8 * p, dy - 150, 32 + 16 * p, 150);
  ctx.restore();
}

// ---------- the grave hands (hazards) ----------

// A skeletal hand rising from the floor: bone fingers with joints, a glowing palm, and a pool of darkness round it. `kk` 0..1 is how far it has risen, `fade` its opacity.
function bonyHand(ctx, x, y, r, kk, fade, T, F, seed) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const side = (i - (n - 1) / 2) / ((n - 1) / 2);
    const base = [x + side * r * 0.42, y + Math.abs(side) * 4];
    const h = (30 + 24 * (1 - Math.abs(side) * 0.55)) * kk;
    const curl = 0.35 + 0.2 * Math.sin(T * 4 + seed + i);
    const pts = [base];
    let px = base[0];
    let py = base[1];
    for (let s = 1; s <= 3; s++) {
      const a = -Math.PI / 2 + side * 0.5 + (s * curl * 0.45 * (side >= 0 ? 1 : -1)) * kk;
      px += Math.cos(a) * h / 3;
      py += Math.sin(a) * h / 3;
      pts.push([px, py]);
    }
    for (let s = 0; s < 3; s++) { // each bone: dark edge, bone body, a pale highlight
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba('8,24,16', 0.5 * fade);
      ctx.lineWidth = 7 - s * 1.2;
      ctx.beginPath(); ctx.moveTo(pts[s][0], pts[s][1]); ctx.lineTo(pts[s + 1][0], pts[s + 1][1]); ctx.stroke();
      ctx.strokeStyle = rgba(F.bone ?? '236,226,196', 0.92 * fade);
      ctx.lineWidth = 4.6 - s * 0.9;
      ctx.beginPath(); ctx.moveTo(pts[s][0], pts[s][1]); ctx.lineTo(pts[s + 1][0], pts[s + 1][1]); ctx.stroke();
      ctx.fillStyle = rgba('255,250,230', 0.8 * fade);
      ctx.beginPath(); ctx.arc(pts[s + 1][0], pts[s + 1][1], 2.6 - s * 0.4, 0, TAU); ctx.fill(); // the joint
    }
  }
  ctx.fillStyle = rgba(F.bone ?? '236,226,196', 0.9 * fade); // the palm / wrist
  ctx.beginPath(); ctx.ellipse(x, y + 5, r * 0.5, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba('8,24,16', 0.5 * fade);
  ctx.beginPath(); ctx.ellipse(x, y + 9, r * 0.5, 4, 0, 0, TAU); ctx.fill();
}

// Called from drawHazards (src/hagfx.js) for a `hand` hazard. Until its delay is up it shows its circle (the same as the telegraph); then it bursts out.
export function handHazard(ctx, h, camX, camY, T, def) {
  const F = fxOf(def);
  const x = h.x - camX;
  const y = h.y - camY;
  ctx.save();
  if (h.delay > 0) {
    runeCircle(ctx, x, y, h.r, 1, T, F, h.seed);
    ctx.restore();
    return;
  }
  const total = h.erupt + h.linger;
  const fade = h.t < total - 0.3 ? 1 : clamp01((total - h.t) / 0.3);
  const rise = easeOut(clamp01(h.t / (h.erupt * 0.8)));
  // the grave: a pool of darkness with a ragged green rim
  const g = ctx.createRadialGradient(x, y, 0, x, y, h.r);
  g.addColorStop(0, rgba('4,14,10', 0.85 * fade));
  g.addColorStop(0.75, rgba(F.void ?? '8,24,16', 0.55 * fade));
  g.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, h.r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  soft(ctx, F.danger, 8, 0.5 * fade * (h.t < h.erupt ? 1 : 0.6), (c) => c.arc(x, y, h.r * 0.95, 0, TAU));
  if (h.t < h.erupt + 0.12) { // the burst: a ring flying out and sparks
    const f = clamp01(h.t / (h.erupt + 0.12));
    soft(ctx, F.light, 6 * (1 - f) + 2, (1 - f) * 0.7, (c) => c.arc(x, y, h.r * (0.5 + 0.7 * f), 0, TAU));
  }
  ctx.globalCompositeOperation = 'source-over';
  bonyHand(ctx, x, y, h.r, rise, fade, T, F, h.seed);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { // soul motes drifting up
    const f = (T * 0.8 + rnd(h.seed, i)) % 1;
    ctx.fillStyle = rgba(F.soul ?? F.light, 0.6 * (1 - f) * fade);
    ctx.beginPath(); ctx.arc(x + (rnd(h.seed + 4, i) - 0.5) * h.r * 1.2, y - f * 60, 2.2 * (1 - f) + 0.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- bolts ----------

// A soul wisp: a pale-green orb with a small skull face, a long weaving tail of fading light. A wobbling one (b.wob) follows its sine; a plain one runs straight.
export function drawSoulBolt(ctx, b, x, y, T, def) {
  const F = fxOf(def);
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp;
  const uy = b.vy / sp;
  const pts = [];
  for (let k = 0; k <= 9; k++) {
    const tau = k * 0.03;
    const t = (b.t ?? 0) - tau;
    if (t < 0) break;
    const off = b.wob ? b.wob.amp * Math.sin(b.wob.freq * t + b.wob.phase) : 0;
    pts.push([(b.bx ?? b.x) - b.vx * tau - uy * off - (b.x - x), (b.by ?? b.y) - b.vy * tau + ux * off - (b.y - y)]);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let k = pts.length - 1; k > 0; k--) {
    const f = 1 - k / pts.length;
    soft(ctx, k % 2 ? F.danger : (F.soul ?? F.light), 4 + 9 * f, 0.2 + 0.5 * f, (g) => { g.moveTo(pts[k][0], pts[k][1]); g.lineTo(pts[k - 1][0], pts[k - 1][1]); });
  }
  const pulse = 0.85 + 0.15 * Math.sin(T * 14 + b.x * 0.07);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 13 * pulse);
  glow.addColorStop(0, rgba('255,255,255', 0.9));
  glow.addColorStop(0.35, rgba(F.light, 0.7));
  glow.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 13 * pulse, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgba('8,24,16', 0.75); // the face
  ctx.beginPath(); ctx.arc(x - 2 * uy + ux, y + 2 * ux + uy * 0 - 1, 1.1, 0, TAU); ctx.arc(x + 2 * uy + ux, y - 2 * ux - 1, 1.1, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------- impacts ----------

// A cast: a soft ring of green light flying out and motes thrown up round him.
export function soulBurst(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const u = 1 - k;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  soft(ctx, F.soul ?? F.light, 10 * k + 2, k * 0.7, (c) => c.arc(sx, sy, fx.r * (0.3 + 1.4 * easeOut(u)), 0, TAU));
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, fx.r * 0.9);
  g.addColorStop(0, rgba(F.light, 0.45 * k * k));
  g.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, fx.r * 0.9, 0, TAU); ctx.fill();
  for (let i = 0; i < 10; i++) {
    const a = rnd(fx.seed ?? 3, i) * TAU;
    const d = fx.r * (0.4 + 1.2 * easeOut(u)) * (0.5 + 0.5 * rnd(fx.seed ?? 3, i + 20));
    ctx.fillStyle = rgba(F.soul ?? F.light, 0.7 * k);
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.7 - u * 26, 2.4 * k + 0.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// He leaves: a column of light and green smoke thrown out and drifting, a ring collapsing.
export function blinkOut(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const u = 1 - k;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const col = ctx.createLinearGradient(0, sy - 150, 0, sy + 30);
  col.addColorStop(0, rgba(F.light, 0));
  col.addColorStop(0.6, rgba(F.soul ?? F.light, 0.35 * k));
  col.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = col;
  ctx.fillRect(sx - 30 * k - 6, sy - 150, 60 * k + 12, 180);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 9; i++) { // smoke puffs
    const a = rnd(fx.seed ?? 5, i) * TAU;
    const d = 12 + 46 * easeOut(u) * (0.4 + 0.6 * rnd(fx.seed ?? 5, i + 9));
    const g = ctx.createRadialGradient(sx + Math.cos(a) * d, sy - 30 + Math.sin(a) * d * 0.6 - u * 30, 0, sx + Math.cos(a) * d, sy - 30 + Math.sin(a) * d * 0.6 - u * 30, 22 + 14 * u);
    g.addColorStop(0, rgba(F.void ?? '8,24,16', 0.5 * k));
    g.addColorStop(1, rgba(F.danger, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy - 30 + Math.sin(a) * d * 0.6 - u * 30, 22 + 14 * u, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  soft(ctx, F.soul ?? F.light, 8 * k + 2, k * 0.6, (c) => c.arc(sx, sy, fx.r * (1.1 - 0.7 * easeOut(u)), 0, TAU));
  ctx.restore();
}

// He arrives: a column of light that thins, a ring bursting outward, and drifting motes.
export function blinkIn(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const u = 1 - k;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const col = ctx.createLinearGradient(0, sy - 170, 0, sy + 30);
  col.addColorStop(0, rgba(F.light, 0));
  col.addColorStop(0.5, rgba(F.soul ?? F.light, 0.5 * k));
  col.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = col;
  const w = 8 + 34 * k;
  ctx.fillRect(sx - w / 2, sy - 170, w, 200);
  soft(ctx, F.light, 8 * k + 2, k * 0.8, (c) => c.arc(sx, sy, fx.r * (0.4 + 1.4 * easeOut(u)), 0, TAU));
  for (let i = 0; i < 12; i++) {
    const a = rnd(fx.seed ?? 7, i) * TAU;
    const d = fx.r * (0.3 + 1.1 * easeOut(u)) * (0.5 + 0.5 * rnd(fx.seed ?? 7, i + 30));
    ctx.fillStyle = rgba(F.soul ?? F.light, 0.7 * k);
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.5 - u * 34, 2.2 * k + 0.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
