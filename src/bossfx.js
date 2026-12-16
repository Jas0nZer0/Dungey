// Boss attack effects (T7): the telegraphs that show where an attack will land, the impacts, the bolts and the big moments (a phase
// roar, a death). Drawing only, straight onto the canvas with gradients and strokes: no atlas art, no particle pool, no state. Every
// particle is computed from the effect's seed and its progress, so a pause freezes it and the simulation never sees it.
//
// Fairness: a telegraph is drawn with exactly the geometry the attack uses (the same radius, arc, lane width and bolt angles), and
// it only ever grows more visible as the strike nears. Impacts are drawn after the damage is dealt and never show an area the attack
// did not cover. Colours come from the boss's `fx` (BOSSES in enemies.config.js): `danger` for the threatened area, `light` for the
// bright edge and sparks, `dust` for the ground.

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

function wedge(ctx, x, y, r, a0, a1) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, a0, a1);
  ctx.closePath();
}

// A glowing line: a wide faint stroke, a narrower one and a white-hot core.
function glowLine(ctx, x0, y0, x1, y1, col, width, alpha) {
  ctx.lineCap = 'round';
  for (const [w, a, c] of [[width * 3, alpha * 0.18, col], [width * 1.6, alpha * 0.45, col], [width * 0.6, alpha, '255,255,255']]) {
    ctx.strokeStyle = rgba(c, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

// ---------- telegraphs ----------

// The sweep: the cone fills in from one edge to the other as the windup runs; the strike lands when it is full.
function sweepTell(ctx, sx, sy, e, B, p, T, F) {
  const R = B.sweep.radius;
  const a0 = e.aim - B.sweep.arc / 2;
  const a1 = e.aim + B.sweep.arc / 2;
  const aP = a0 + (a1 - a0) * p;
  ctx.save();
  const g = ctx.createRadialGradient(sx, sy, R * 0.25, sx, sy, R);
  g.addColorStop(0, rgba(F.danger, 0));
  g.addColorStop(1, rgba(F.danger, 0.1 + 0.12 * p));
  ctx.fillStyle = g;
  wedge(ctx, sx, sy, R, a0, a1);
  ctx.fill();
  if (p > 0.01) { // the part the blade has "covered" so far
    const h = ctx.createRadialGradient(sx, sy, R * 0.2, sx, sy, R);
    h.addColorStop(0, rgba(F.danger, 0.04));
    h.addColorStop(1, rgba(F.danger, 0.2 + 0.28 * p));
    ctx.fillStyle = h;
    wedge(ctx, sx, sy, R, a0, aP);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(F.light, 0.18 + 0.2 * p); // the rim
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(sx, sy, R, a0, a1); ctx.stroke();
  ctx.strokeStyle = rgba(F.light, 0.55 + 0.4 * p);
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(sx, sy, R, a0, a1); ctx.stroke();
  for (const a of [a0, a1]) glowLine(ctx, sx + Math.cos(a) * 44, sy + Math.sin(a) * 44, sx + Math.cos(a) * R, sy + Math.sin(a) * R, F.danger, 2, 0.5 + 0.3 * p);
  glowLine(ctx, sx + Math.cos(aP) * 44, sy + Math.sin(aP) * 44, sx + Math.cos(aP) * R, sy + Math.sin(aP) * R, F.light, 2.5, 0.9); // the scan line
  ctx.strokeStyle = rgba(F.light, 0.5);
  ctx.lineWidth = 2;
  for (let a = a0 + 0.06; a < a1; a += 0.11) { // tick marks inside the rim
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * (R - 9), sy + Math.sin(a) * (R - 9));
    ctx.lineTo(sx + Math.cos(a) * (R - 2), sy + Math.sin(a) * (R - 2));
    ctx.stroke();
  }
  if (p > 0.82) { ctx.fillStyle = rgba('255,255,255', (p - 0.82) * 1.1); wedge(ctx, sx, sy, R, a0, a1); ctx.fill(); }
  ctx.restore();
}

// The slam: a disc grows out from the boss to the full radius; rune ticks turn on the rim and cracks spread from its feet.
function slamTell(ctx, sx, sy, e, B, p, T, F) {
  const R = B.slam.radius;
  ctx.save();
  const rp = R * (0.12 + 0.88 * p);
  const g = ctx.createRadialGradient(sx, sy, rp * 0.3, sx, sy, rp);
  g.addColorStop(0, rgba(F.danger, 0.04));
  g.addColorStop(1, rgba(F.danger, 0.16 + 0.3 * p));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, rp, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(F.danger, 0.22 + 0.2 * p);
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba(F.light, 0.55 + 0.4 * p);
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba('255,255,255', 0.5 * p); // the front of the growing disc
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, rp, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba(F.light, 0.6);
  ctx.lineWidth = 2;
  for (let i = 0; i < 28; i++) { // rune ticks turning on the rim
    const a = T * 0.7 + (i * TAU) / 28;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * (R - 11), sy + Math.sin(a) * (R - 11));
    ctx.lineTo(sx + Math.cos(a) * (R - 3), sy + Math.sin(a) * (R - 3));
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(F.light, 0.55 * p); // cracks creep out from under it
  ctx.lineWidth = 2;
  crackLines(ctx, sx, sy, R * 0.5 * p, 8, 11);
  if (p > 0.85) { ctx.fillStyle = rgba('255,255,255', (p - 0.85) * 0.9); ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// Jagged lines radiating from (x, y), the same on every frame for one `seed`.
function crackLines(ctx, x, y, len, n, seed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(seed, i) * 0.5;
    const L = len * (0.55 + 0.45 * rnd(seed + 1, i));
    ctx.beginPath();
    ctx.moveTo(x, y);
    let cx = x; let cy = y; let ca = a;
    for (let s = 1; s <= 4; s++) {
      ca += (rnd(seed + 2, i * 7 + s) - 0.5) * 0.7;
      cx += Math.cos(ca) * (L / 4);
      cy += Math.sin(ca) * (L / 4);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
}

// The volley: a ray for every bolt, brightening toward the shot, and a muzzle flare gathering at the boss.
function fanTell(ctx, sx, sy, e, B, p, T, F, n, rows) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const step = n === 1 ? 0 : B.fan.spread / (n - 1);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) {
      const a = e.aim + B.fan.spread * (n === 1 ? 0 : i / (n - 1) - 0.5) + (r % 2 ? step / 2 : 0);
      const len = 270 * (1 - 0.24 * r);
      const x0 = sx + Math.cos(a) * (e.w / 2);
      const y0 = sy + Math.sin(a) * (e.w / 2);
      const x1 = sx + Math.cos(a) * len;
      const y1 = sy + Math.sin(a) * len;
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, rgba(F.light, (0.35 + 0.5 * p) * (r ? 0.6 : 1)));
      g.addColorStop(1, rgba(F.danger, 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = r ? 1.5 : 2.2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      const d = ((T * 220 + i * 37 + r * 61) % len);
      if (d > e.w / 2) { // a pulse running down the ray
        ctx.fillStyle = rgba(F.light, 0.5 * p + 0.15);
        ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d, 2.4, 0, TAU); ctx.fill();
      }
    }
  }
  const mx = sx + Math.cos(e.aim) * (e.w / 2 + 4);
  const my = sy + Math.sin(e.aim) * (e.w / 2 + 4);
  const rad = 10 + 26 * p;
  const g = ctx.createRadialGradient(mx, my, 0, mx, my, rad);
  g.addColorStop(0, rgba('255,255,255', 0.85 * p));
  g.addColorStop(0.4, rgba(F.light, 0.5 * p));
  g.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(mx, my, rad, 0, TAU); ctx.fill();
  ctx.restore();
}

// The charge: two blurred red tramlines on the floor along the line it will run, from the boss to the wall or object it will stop at
// (`e.chargeLen`, worked out from the real path). They are brightest at the boss and fade away with distance, and they pulse while it
// winds up, a little faster and harder as the strike nears. A little dust is kicked up behind its heels.
function chargeTell(ctx, sx, sy, e, B, p, T, F) {
  const len = e.chargeLen ?? (B.charge.speed * (B.charge.time ?? 0.6));
  const half = e.w / 2 * 0.92; // the rails run along the edges of its body
  const track = F.track ?? F.danger;
  const pulse = 0.5 + 0.5 * Math.sin(T * (13 + 9 * p));
  const strength = (0.55 + 0.45 * pulse) * (0.65 + 0.35 * p);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(e.aim);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'butt';
  for (const side of [-1, 1]) {
    for (const [w, a] of [[34, 0.16], [24, 0.22], [16, 0.3], [9, 0.45], [4, 0.8]]) { // stacked strokes: a soft, blurred edge
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, rgba(track, a * strength));
      g.addColorStop(0.4, rgba(track, a * strength * 0.7));
      g.addColorStop(0.75, rgba(track, a * strength * 0.3));
      g.addColorStop(1, rgba(track, 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(e.w * 0.2, side * half);
      ctx.lineTo(len, side * half);
      ctx.stroke();
    }
  }
  const end = ctx.createRadialGradient(len, 0, 0, len, 0, half * 1.2); // a faint glow where it will stop
  end.addColorStop(0, rgba(track, 0.2 * strength));
  end.addColorStop(1, rgba(track, 0));
  ctx.fillStyle = end;
  ctx.beginPath(); ctx.arc(len, 0, half * 1.2, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); // dust behind its heels
  const ux = Math.cos(e.aim);
  const uy = Math.sin(e.aim);
  const fy = sy + e.w * 0.3;
  for (let i = 0; i < 8; i++) {
    const f = (T * 1.6 + rnd(30, i)) % 1;
    const side = (rnd(31, i) - 0.5) * e.w * 0.9;
    ctx.fillStyle = rgba(F.dust, 0.3 * (1 - f) * (0.4 + 0.6 * p));
    ctx.beginPath(); ctx.arc(sx - ux * (e.w * 0.3 + f * 40) - uy * side, fy - uy * (e.w * 0.3 + f * 40) + ux * side - f * 10, 4 + f * 8, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Calling the squires: a rune circle around the boss, centred on it, drawn where they will appear. Two rings turn against each
// other with sigils on them, and sparks rise from the ring toward the boss.
function summonTell(ctx, sx, sy, e, B, p, T, F) {
  const R = e.w / 2 + 24; // the radius the squires arrive at (src/enemies.js summonMinions)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const fill = ctx.createRadialGradient(sx, sy, R * 0.3, sx, sy, R * 1.15);
  fill.addColorStop(0, rgba(F.light, 0));
  fill.addColorStop(0.85, rgba(F.light, 0.1 + 0.14 * p));
  fill.addColorStop(1, rgba(F.light, 0));
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(sx, sy, R * 1.15, 0, TAU); ctx.fill();
  for (const [k, dir, n, a] of [[1.12, 1, 14, 0.9], [0.78, -1, 10, 0.7]]) {
    const r = R * k;
    ctx.strokeStyle = rgba(F.light, (0.28 + 0.5 * p) * a);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke();
    for (let i = 0; i < n; i++) { // sigils
      const ang = dir * T * 0.8 + (i * TAU) / n;
      const x = sx + Math.cos(ang) * r;
      const y = sy + Math.sin(ang) * r;
      ctx.fillStyle = rgba(F.light, (0.35 + 0.6 * p) * (0.6 + 0.4 * Math.sin(T * 6 + i)));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3.2, 0); ctx.lineTo(0, 5); ctx.lineTo(-3.2, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  ctx.strokeStyle = rgba(F.light, (0.12 + 0.3 * p)); // a star joining the outer sigils
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const ang = T * 0.8 + (i * TAU) / 6; const x = sx + Math.cos(ang) * R * 1.12; const y = sy + Math.sin(ang) * R * 1.12; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.closePath();
  ctx.stroke();
  for (let i = 0; i < 16; i++) { // sparks lifting off the ring
    const ang = (i * TAU) / 16 + rnd(3, i) * 0.4;
    const f = (T * 0.9 + rnd(4, i)) % 1;
    const r = R * (1.12 - 0.5 * f);
    ctx.fillStyle = rgba(F.light, (1 - f) * (0.3 + 0.6 * p));
    ctx.beginPath(); ctx.arc(sx + Math.cos(ang) * r, sy + Math.sin(ang) * r - f * 26, 2 + (1 - f) * 1.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// The phase roar and the wake: power rings drawing in toward the boss.
function gatherTell(ctx, sx, sy, e, B, p, T, F) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const f = (T * 1.4 + i / 3) % 1;
    ctx.strokeStyle = rgba(F.light, (1 - f) * (0.25 + 0.4 * p));
    ctx.lineWidth = 2 + 3 * (1 - f);
    ctx.beginPath(); ctx.arc(sx, sy, e.w * (0.5 + 1.6 * (1 - f)), 0, TAU); ctx.stroke(); // rings shrink onto the boss
  }
  ctx.restore();
}

// ---------- the Sea Hag ----------
// Her telegraphs draw `e.plan`, the very numbers the attack then uses (src/enemies.js planTide, planWhirl).

// The tide: the whole sweep of the wall of water. The danger lanes are filled and hatched with arrows running the way it will move; the gaps are
// clear, lit, safe lanes; a surge builds at the edge it starts from. A second band's gaps (phase 2 and 3) are shown as dotted outlines.
function tideTell(ctx, sx, sy, e, B, p, T, F) {
  const pl = e.plan;
  if (!pl) return;
  const ox = sx - e.x;
  const oy = sy - e.y;
  const horiz = pl.axis === 'x';
  const a0 = Math.min(pl.e0, pl.e1);
  const a1 = Math.max(pl.e0, pl.e1);
  const W = F.water ?? F.danger;
  const pulse = 0.5 + 0.5 * Math.sin(T * 9);
  const rect = (along0, along1, across0, across1) => (horiz ? [along0 + ox, across0 + oy, along1 - along0, across1 - across0] : [across0 + ox, along0 + oy, across1 - across0, along1 - along0]);
  ctx.save();
  // the danger lanes, between and beside the gaps of the first band
  const gaps = [...pl.bands[0].gaps].sort((a, b) => a[0] - b[0]);
  const lanes = [];
  let c = pl.from;
  for (const [g0, g1] of gaps) { if (g0 > c) lanes.push([c, g0]); c = g1; }
  if (c < pl.to) lanes.push([c, pl.to]);
  for (const [l0, l1] of lanes) {
    const [x, y, w, h] = rect(a0, a1, l0, l1);
    const g = horiz ? ctx.createLinearGradient(pl.dir > 0 ? x : x + w, 0, pl.dir > 0 ? x + w : x, 0) : ctx.createLinearGradient(0, pl.dir > 0 ? y : y + h, 0, pl.dir > 0 ? y + h : y);
    g.addColorStop(0, rgba(W, 0.22 + 0.2 * p));
    g.addColorStop(1, rgba(W, 0.05 + 0.08 * p));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(F.light, 0.18 + 0.3 * p); // arrows running the way it will go
    ctx.lineWidth = 2;
    const gap = 44;
    const off = (T * 90) % gap;
    for (let d = off; d < a1 - a0; d += gap) {
      const al = pl.dir > 0 ? a0 + d : a1 - d;
      for (let k = (l0 + 18); k < l1 - 10; k += 40) {
        ctx.beginPath();
        if (horiz) { ctx.moveTo(al - 6 * pl.dir + ox, k - 7 + oy); ctx.lineTo(al + 4 * pl.dir + ox, k + oy); ctx.lineTo(al - 6 * pl.dir + ox, k + 7 + oy); } else { ctx.moveTo(k - 7 + ox, al - 6 * pl.dir + oy); ctx.lineTo(k + ox, al + 4 * pl.dir + oy); ctx.lineTo(k + 7 + ox, al - 6 * pl.dir + oy); }
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = rgba(F.light, 0.35 + 0.4 * p);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
  }
  // the gaps: safe lanes
  ctx.globalCompositeOperation = 'lighter';
  pl.bands.forEach((band, bi) => {
    for (const [g0, g1] of band.gaps) {
      const [x, y, w, h] = rect(a0, a1, g0, g1);
      if (bi === 0) {
        const gl = horiz ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0);
        gl.addColorStop(0, rgba('255,255,255', 0));
        gl.addColorStop(0.5, rgba('255,255,255', 0.1 + 0.08 * pulse));
        gl.addColorStop(1, rgba('255,255,255', 0));
        ctx.fillStyle = gl;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = rgba('255,255,255', 0.5 + 0.3 * pulse);
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
      } else {
        ctx.setLineDash?.([8, 8]);
        ctx.strokeStyle = rgba('255,255,255', 0.28);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash?.([]);
      }
    }
  });
  // the surge gathering at the starting edge
  const [ex, ey, ew, eh] = horiz ? [pl.e0 + ox - (pl.dir > 0 ? 0 : pl.thick), pl.from + oy, pl.thick, pl.to - pl.from] : [pl.from + ox, pl.e0 + oy - (pl.dir > 0 ? 0 : pl.thick), pl.to - pl.from, pl.thick];
  ctx.fillStyle = rgba(F.foam ?? F.light, 0.1 + 0.3 * p);
  ctx.fillRect(ex, ey, ew, eh);
  ctx.restore();
}

// The tentacle lash: every strip the tentacles will slam along, from her to the full length. The ones about to land are filled and outlined; from phase 2 the
// second sweep (turned half a gap) is shown as dotted outlines, so the "safe" gap can be seen turning into a ray. Same numbers as the attack: `n` strips, `width`, `length`.
function lashTell(ctx, sx, sy, e, B, p, T, F) {
  const Lh = B.lash;
  const n = Lh.rays[Math.min(e.phase, Lh.rays.length) - 1];
  const again = Lh.again[Math.min(e.phase, Lh.again.length) - 1];
  const gap = TAU / n;
  const base = e.aim + gap / 2;
  const tent = F.tent ?? F.danger;
  ctx.save();
  ctx.translate(sx, sy);
  const strip = (a, fill, dotted) => {
    ctx.save();
    ctx.rotate(a);
    if (fill) {
      const g = ctx.createLinearGradient(0, 0, Lh.length, 0);
      g.addColorStop(0, rgba(tent, 0.3 + 0.3 * p));
      g.addColorStop(1, rgba(tent, 0.08 + 0.14 * p));
      ctx.fillStyle = g;
      ctx.fillRect(0, -Lh.width / 2, Lh.length, Lh.width);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (dotted) { ctx.setLineDash?.([7, 7]); ctx.lineDashOffset = -T * 30; }
    ctx.strokeStyle = rgba(F.light, dotted ? 0.28 : 0.4 + 0.45 * p);
    ctx.lineWidth = dotted ? 1.5 : 2.5;
    ctx.strokeRect(0, -Lh.width / 2, Lh.length, Lh.width);
    if (!dotted) {
      ctx.setLineDash?.([]);
      ctx.fillStyle = rgba(F.light, 0.35 + 0.4 * p); // a pulse running out along the strip, where the tentacle will go
      const d = (T * (260 + 300 * p)) % Lh.length;
      ctx.beginPath(); ctx.arc(d, 0, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba('255,255,255', (p > 0.85 ? (p - 0.85) * 3 : 0)); // the flash at the strike
      ctx.fillRect(0, -Lh.width / 2, Lh.length, Lh.width);
    }
    ctx.setLineDash?.([]);
    ctx.restore();
  };
  for (let k = 0; k < n; k++) strip(base + k * gap, true, false);
  if (again > 0) for (let k = 0; k < n; k++) strip(base + gap / 2 + k * gap, false, true);
  ctx.restore();
}

// The whirlpools: a ring at the pull radius, a ring at the hurting core, and arms turning faster as they near opening.
function whirlTell(ctx, sx, sy, e, B, p, T, F) {
  const pl = e.plan;
  if (!pl) return;
  const ox = sx - e.x;
  const oy = sy - e.y;
  const W = F.water ?? F.danger;
  ctx.save();
  for (const s of pl.spots) {
    const x = s.x + ox;
    const y = s.y + oy;
    const g = ctx.createRadialGradient(x, y, pl.core, x, y, pl.pullR);
    g.addColorStop(0, rgba(W, 0.05 + 0.2 * p));
    g.addColorStop(1, rgba(W, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, pl.pullR, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.setLineDash?.([10, 9]);
    ctx.lineDashOffset = -T * 40;
    ctx.strokeStyle = rgba(F.light, 0.3 + 0.4 * p);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, pl.pullR, 0, TAU); ctx.stroke(); // the reach of the pull
    ctx.setLineDash?.([]);
    ctx.strokeStyle = rgba('255,255,255', 0.5 + 0.4 * p);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, pl.core, 0, TAU); ctx.stroke(); // the core that hurts
    ctx.strokeStyle = rgba(F.light, 0.35 + 0.4 * p);
    ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) { // arms, turning
      ctx.beginPath();
      for (let r = 8; r <= pl.pullR * (0.4 + 0.6 * p); r += 6) { const a = k * (TAU / 4) + r * 0.045 - T * (2 + 4 * p); if (r === 8) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// The eels: a wavy line for every eel, the very curve it will swim.
function eelTell(ctx, sx, sy, e, B, p, T, F, n) {
  const E = B.eel;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = e.aim + E.spread * (n === 1 ? 0 : i / (n - 1) - 0.5);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const ph = (i % 2) * Math.PI;
    const g = ctx.createLinearGradient(sx, sy, sx + ux * 250, sy + uy * 250);
    g.addColorStop(0, rgba(F.light, 0.35 + 0.5 * p));
    g.addColorStop(1, rgba(F.danger, 0));
    ctx.strokeStyle = g;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let t = 0; t <= 1.1; t += 0.03) {
      const off = E.amp * Math.sin(E.freq * t + ph);
      const x = sx + ux * E.speed * t - uy * off;
      const y = sy + uy * E.speed * t + ux * off;
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// The lasting dangers on the floor, drawn under the creatures: tides (a wall of water with a foaming crest, gaps left clear) and whirlpools.
export function drawHazards(ctx, list, camX, camY, T, def) {
  const F = fxOf(def);
  const W = F.water ?? F.danger;
  for (const h of list) {
    if (h.kind === 'tide') {
      if (h.delay > 0) continue; // not yet moving: the surge is shown by the telegraph's last frames and the first frames of the band at the edge
      const horiz = h.axis === 'x';
      const lo = h.dir > 0 ? h.pos - h.thick : h.pos;
      const hi = lo + h.thick;
      const a0 = Math.min(h.pos - h.dir * 0, h.e1) - 0;
      const gaps = [...h.gaps].sort((a, b) => a[0] - b[0]);
      const spans = [];
      let c = h.from;
      for (const [g0, g1] of gaps) { if (g0 > c) spans.push([c, g0]); c = g1; }
      if (c < h.to) spans.push([c, h.to]);
      ctx.save();
      // keep it inside the room: it comes out of the wall
      const roomLo = Math.min(h.e0 ?? h.pos, h.e1);
      const roomHi = Math.max(h.e0 ?? h.pos, h.e1);
      ctx.beginPath();
      if (horiz) ctx.rect(roomLo - camX, h.from - camY, roomHi - roomLo, h.to - h.from); else ctx.rect(h.from - camX, roomLo - camY, h.to - h.from, roomHi - roomLo);
      ctx.clip();
      for (const [s0, s1] of spans) {
        const x = horiz ? lo - camX : s0 - camX;
        const y = horiz ? s0 - camY : lo - camY;
        const w = horiz ? h.thick : s1 - s0;
        const hh = horiz ? s1 - s0 : h.thick;
        const g = horiz ? ctx.createLinearGradient(h.dir > 0 ? x : x + w, 0, h.dir > 0 ? x + w : x, 0) : ctx.createLinearGradient(0, h.dir > 0 ? y : y + hh, 0, h.dir > 0 ? y + hh : y);
        g.addColorStop(0, rgba(W, 0.1));
        g.addColorStop(0.7, rgba(W, 0.62));
        g.addColorStop(1, rgba(F.foam ?? '235,255,250', 0.9));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, hh);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(F.light, 0.5); // glints running through the water
        ctx.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const f = (T * 0.8 + rnd(h.t * 0 + (s0 | 0) + 5, k)) % 1;
          const al = lo + f * h.thick;
          const ac = s0 + (s1 - s0) * rnd((s0 | 0) + 9, k + 20);
          ctx.beginPath();
          if (horiz) { ctx.moveTo(al - camX, ac - camY); ctx.lineTo(al - camX + 10 * h.dir, ac - camY); } else { ctx.moveTo(ac - camX, al - camY); ctx.lineTo(ac - camX, al - camY + 10 * h.dir); }
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        // the foaming crest at the leading edge, with spray
        ctx.strokeStyle = rgba(F.foam ?? '235,255,250', 0.95);
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let k = 0; k <= (horiz ? s1 - s0 : s1 - s0); k += 4) {
          const wob = Math.sin(k * 0.35 + T * 9) * 3;
          const al = h.pos + wob * h.dir;
          const ac = s0 + k;
          if (k === 0) ctx.moveTo(horiz ? al - camX : ac - camX, horiz ? ac - camY : al - camY); else ctx.lineTo(horiz ? al - camX : ac - camX, horiz ? ac - camY : al - camY);
        }
        ctx.stroke();
        for (let k = 0; k < Math.floor((s1 - s0) / 14); k++) {
          const f = (T * 2.2 + rnd((s0 | 0), k)) % 1;
          ctx.fillStyle = rgba(F.foam ?? '235,255,250', 0.8 * (1 - f));
          const ac = s0 + (s1 - s0) * rnd((s0 | 0) + 3, k + 40);
          const al = h.pos + h.dir * (4 + 18 * f);
          ctx.beginPath(); ctx.arc((horiz ? al : ac) - camX, (horiz ? ac : al) - camY - f * 8, 2.4 * (1 - f) + 0.6, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    } else if (h.kind === 'whirl') {
      const grow = Math.min(1, h.t / 0.6);
      const fade = Math.min(1, h.life / 0.6);
      const R = h.pullR * (0.25 + 0.75 * easeOut(grow));
      const x = h.x - camX;
      const y = h.y - camY;
      ctx.save();
      ctx.globalAlpha = fade;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, 'rgba(2,14,22,0.92)');
      g.addColorStop(Math.min(0.95, h.core / R + 0.1), rgba(W, 0.35));
      g.addColorStop(1, rgba(W, 0.04));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
      ctx.lineCap = 'round';
      for (let k = 0; k < 5; k++) { // the arms, spiralling in
        ctx.strokeStyle = rgba(F.foam ?? '235,255,250', 0.55 * fade);
        ctx.lineWidth = 3 - (k % 2);
        ctx.beginPath();
        for (let r = h.core * 0.6; r <= R; r += 5) {
          const a = k * (TAU / 5) + r * 0.05 - T * 3.2;
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (r <= h.core * 0.6 + 0.01) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba('255,255,255', 0.7 * fade);
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, h.core, 0, TAU); ctx.stroke(); // the core
      ctx.strokeStyle = rgba(F.light, 0.25 * fade);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }
}

// The lash lands: a tentacle whips out along each strip (wavy while it extends, straight when it slams down, then it drags back), with suckers, a wet highlight,
// a splash and a ring of dust where each tip hits.
function lashHit(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const tent = F.tent ?? F.danger;
  const tentL = F.tentLight ?? F.light;
  const n = fx.n ?? 6;
  const ext = u < 0.16 ? easeOut(u / 0.16) : u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 1.6; // out fast, hold, drag back
  const wavy = u < 0.16 ? 1 - u / 0.16 : u > 0.5 ? (u - 0.5) / 0.5 : 0; // how much it still undulates
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const a = (fx.a ?? 0) + i * (TAU / n);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const L = fx.r * ext;
    if (L < 4) continue;
    const pts = [];
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const off = Math.sin(t * 9 + i * 1.7 + T * 16) * fx.w * 0.45 * wavy * t;
      pts.push([sx + ux * L * t - uy * off, sy + uy * L * t + ux * off]);
    }
    const seg = (width, col, alpha, dx = 0, dy = 0) => {
      for (let s = 0; s < pts.length - 1; s++) {
        const t = s / (pts.length - 1);
        ctx.strokeStyle = rgba(col, alpha);
        ctx.lineWidth = Math.max(2, width * (1 - 0.8 * t));
        ctx.beginPath(); ctx.moveTo(pts[s][0] + dx, pts[s][1] + dy); ctx.lineTo(pts[s + 1][0] + dx, pts[s + 1][1] + dy); ctx.stroke();
      }
    };
    seg(fx.w * 0.95, '14,6,24', 0.55, 0, 3); // the shadow it casts
    seg(fx.w * 0.9, tent, 1);
    seg(fx.w * 0.4, tentL, 0.55, -2, -3); // a wet highlight along the top
    for (let s = 2; s < pts.length - 2; s += 2) { // suckers along the underside
      const t = s / (pts.length - 1);
      ctx.fillStyle = rgba(F.light, 0.7 * (1 - 0.6 * t));
      ctx.beginPath(); ctx.arc(pts[s][0] - uy * 0 + 2, pts[s][1] + 4 * (1 - t * 0.5), 2.2 * (1 - 0.6 * t) + 0.6, 0, TAU); ctx.fill();
    }
    const tip = pts[pts.length - 1];
    const hit = clamp01((u - 0.12) / 0.4); // the slam at the tip
    if (hit > 0 && hit < 1) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(F.light, (1 - hit) * 0.8);
      ctx.lineWidth = 2 + 5 * (1 - hit);
      ctx.beginPath(); ctx.ellipse(tip[0], tip[1] + 4, 10 + 30 * hit, 4 + 11 * hit, 0, 0, TAU); ctx.stroke();
      for (let d = 0; d < 7; d++) {
        const ang = rnd(fx.seed ?? 3, i * 9 + d) * TAU;
        ctx.fillStyle = rgba(F.foam ?? F.light, (1 - hit) * 0.9);
        ctx.beginPath(); ctx.arc(tip[0] + Math.cos(ang) * 22 * hit, tip[1] + Math.sin(ang) * 10 * hit - Math.sin(hit * Math.PI) * 14, 2.2 * (1 - hit) + 0.6, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

// She casts: water rings and droplets thrown up round her.
function splash(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const seed = fx.seed ?? 5;
  const W = F.water ?? F.danger;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const f = clamp01(u * 1.3 - i * 0.2);
    if (f <= 0 || f >= 1) continue;
    ctx.strokeStyle = rgba(i ? W : F.light, (1 - f) * 0.8);
    ctx.lineWidth = 2 + 6 * (1 - f);
    ctx.beginPath(); ctx.ellipse(sx, sy + fx.r * 0.45, fx.r * (0.5 + easeOut(f)), fx.r * (0.25 + 0.5 * easeOut(f)), 0, 0, TAU); ctx.stroke();
  }
  for (let i = 0; i < 22; i++) { // droplets
    const a = -Math.PI / 2 + (rnd(seed, i) - 0.5) * 2.4;
    const f = clamp01((u - rnd(seed, i + 40) * 0.15) / 0.8);
    if (f <= 0 || f >= 1) continue;
    const sp = 60 + 110 * rnd(seed, i + 80);
    ctx.fillStyle = rgba(F.foam ?? F.light, (1 - f) * 0.9);
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * sp * f, sy + fx.r * 0.3 + Math.sin(a) * sp * f + 220 * f * f, 2.6 * (1 - f) + 0.8, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Draws the tell of boss `e`; returns false for a tell this module does not own (the caller falls back).
export function drawBossTell(ctx, e, B, sx, sy, p, T, fanCount) {
  const F = fxOf(B);
  switch (e.tell) {
    case 'sweep': sweepTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'slam': slamTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'fan': fanTell(ctx, sx, sy, e, B, p, T, F, fanCount.n, fanCount.rows); return true;
    case 'charge': chargeTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'summon': summonTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'tide': tideTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'lash': lashTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'whirl': whirlTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'eel': eelTell(ctx, sx, sy, e, B, p, T, F, fanCount.eels ?? 5); return true;
    case 'enrage': case 'wake': gatherTell(ctx, sx, sy, e, B, p, T, F); return true;
    default: return false;
  }
}

// ---------- the boss's own bolts ----------

// A quarrel or an orb with a glowing trail. `b` is an enemy projectile with a `style` ('quarrel' or 'orb').
export function drawBossBolt(ctx, b, x, y, T, def) {
  const F = fxOf(def);
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp;
  const uy = b.vy / sp;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  if (b.style === 'eel') { // a sinuous body following the path the head took, tapering to the tail, with a bright eye
    const pts = [];
    for (let k = 0; k <= 9; k++) {
      const tau = k * 0.03;
      const t = b.t - tau;
      if (t < 0) break;
      const off = b.wob.amp * Math.sin(b.wob.freq * t + b.wob.phase);
      pts.push([b.bx - b.vx * tau - (b.vy / sp) * off - (b.x - x), b.by - b.vy * tau + (b.vx / sp) * off - (b.y - y)]);
    }
    for (let k = pts.length - 1; k > 0; k--) {
      const f = 1 - k / pts.length;
      ctx.strokeStyle = rgba(k % 2 ? F.danger : F.light, 0.25 + 0.65 * f);
      ctx.lineWidth = 2 + 5 * f;
      ctx.beginPath(); ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k - 1][0], pts[k - 1][1]); ctx.stroke();
    }
    ctx.fillStyle = rgba('255,255,255', 0.95);
    ctx.beginPath(); ctx.arc(x + ux * 2, y + uy * 2, 2.6, 0, TAU); ctx.fill();
    ctx.restore();
    return;
  }
  if (b.style === 'orb') {
    const pulse = 0.8 + 0.2 * Math.sin(T * 20 + b.x * 0.05);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 12 * pulse);
    g.addColorStop(0, rgba('255,255,255', 0.95));
    g.addColorStop(0.35, rgba(F.light, 0.7));
    g.addColorStop(1, rgba(F.danger, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 12 * pulse, 0, TAU); ctx.fill();
    for (let i = 1; i <= 4; i++) { ctx.fillStyle = rgba(F.danger, 0.4 / i); ctx.beginPath(); ctx.arc(x - ux * i * 5, y - uy * i * 5, 4.5 - i * 0.7, 0, TAU); ctx.fill(); }
  } else {
    const tail = 30;
    const g = ctx.createLinearGradient(x - ux * tail, y - uy * tail, x, y);
    g.addColorStop(0, rgba(F.danger, 0));
    g.addColorStop(1, rgba(F.light, 0.85));
    ctx.strokeStyle = g;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - ux * tail, y - uy * tail); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = rgba('255,255,255', 0.95);
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - ux * 12, y - uy * 12); ctx.lineTo(x + ux * 3, y + uy * 3); ctx.stroke();
    const h = ctx.createRadialGradient(x, y, 0, x, y, 9);
    h.addColorStop(0, rgba('255,255,255', 0.9));
    h.addColorStop(1, rgba(F.danger, 0));
    ctx.fillStyle = h;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- impacts and big moments ----------

// The slash: a crescent sweeping across the cone, a white-hot core, sparks and a faint shock beyond the reach.
function sweepHit(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const half = (fx.w || 2.2) / 2;
  const a0 = (fx.a ?? 0) - half;
  const a1 = (fx.a ?? 0) + half;
  const R = fx.r;
  const head = a0 + (a1 - a0) * Math.min(1, u / 0.3);
  const tail = a0 + (a1 - a0) * clamp01((u - 0.12) / 0.75);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (head > tail) {
    ctx.beginPath();
    ctx.arc(sx, sy, R, tail, head);
    ctx.arc(sx, sy, R * 0.62, head, tail, true);
    ctx.closePath();
    const g = ctx.createRadialGradient(sx, sy, R * 0.6, sx, sy, R);
    g.addColorStop(0, rgba(F.danger, 0.1 * k));
    g.addColorStop(0.7, rgba(F.light, 0.55 * k));
    g.addColorStop(1, rgba('255,255,255', 0.95 * k));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba('255,255,255', 0.95 * k);
    ctx.lineWidth = 4 * k + 1;
    ctx.beginPath(); ctx.arc(sx, sy, R * 0.97, tail, head); ctx.stroke();
    ctx.strokeStyle = rgba(F.light, 0.5 * k);
    ctx.lineWidth = 12 * k;
    ctx.beginPath(); ctx.arc(sx, sy, R * 0.94, tail, head); ctx.stroke();
  }
  for (let i = 0; i < 22; i++) { // sparks thrown off the edge
    const a = a0 + (a1 - a0) * rnd(fx.seed ?? 0, i);
    const born = 0.05 + 0.3 * rnd(fx.seed ?? 0, i + 50);
    const f = clamp01((u - born) / 0.55);
    if (f <= 0 || f >= 1) continue;
    const d = R * 0.95 + 70 * easeOut(f) * (0.5 + rnd(fx.seed ?? 0, i + 90));
    const dir = a + (rnd(fx.seed ?? 0, i + 130) - 0.5) * 0.8;
    const x = sx + Math.cos(a) * R * 0.95 + Math.cos(dir) * (d - R * 0.95);
    const y = sy + Math.sin(a) * R * 0.95 + Math.sin(dir) * (d - R * 0.95) + f * f * 16;
    glowLine(ctx, x, y, x - Math.cos(dir) * 7 * (1 - f), y - Math.sin(dir) * 7 * (1 - f), F.light, 1.4, 1 - f);
  }
  ctx.strokeStyle = rgba(F.danger, 0.3 * k);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sx, sy, R * (1 + 0.3 * easeOut(u)), a0, a1); ctx.stroke();
  ctx.restore();
}

// The slam: a shockwave ring, a flash, dust and flying chips, and cracks that stay and fade.
function slamHit(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const R = fx.r;
  const seed = fx.seed ?? 7;
  ctx.save();
  const ring = easeOut(clamp01(u / 0.4));
  const ringA = 1 - clamp01((u - 0.1) / 0.5);
  if (ringA > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * (0.35 + 0.65 * ring));
    g.addColorStop(0, rgba(F.light, 0.5 * ringA));
    g.addColorStop(1, rgba(F.danger, 0.05 * ringA));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, R * (0.35 + 0.65 * ring), 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba('255,255,255', 0.9 * ringA);
    ctx.lineWidth = 3 + 9 * ringA;
    ctx.beginPath(); ctx.arc(sx, sy, R * (0.35 + 0.65 * ring), 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(F.light, 0.5 * ringA);
    ctx.lineWidth = 16 * ringA;
    ctx.beginPath(); ctx.arc(sx, sy, R * (0.3 + 0.65 * ring), 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  const crackA = clamp01(k * 1.6);
  ctx.strokeStyle = rgba('10,6,12', 0.8 * crackA); // the scar in the floor: dark, with a hot seam
  ctx.lineWidth = 5;
  crackLines(ctx, sx, sy, R * (0.3 + 0.7 * easeOut(clamp01(u * 4))), 9, seed);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(F.danger, 0.8 * crackA * crackA);
  ctx.lineWidth = 2;
  crackLines(ctx, sx, sy, R * (0.3 + 0.7 * easeOut(clamp01(u * 4))), 9, seed);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 24; i++) { // dust rolling out
    const a = rnd(seed, i) * TAU;
    const f = clamp01((u - 0.02) / 0.7);
    const d = R * 0.9 * easeOut(f) * (0.45 + 0.55 * rnd(seed, i + 30));
    ctx.fillStyle = rgba(F.dust, 0.42 * (1 - f) * (1 - f));
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8 - f * 16, 4 + 10 * f * rnd(seed, i + 60), 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 12; i++) { // chips of floor thrown up
    const a = rnd(seed, i + 100) * TAU;
    const f = clamp01(u / 0.8);
    const sp = 60 + 110 * rnd(seed, i + 120);
    const x = sx + Math.cos(a) * sp * f * 0.8;
    const y = sy + Math.sin(a) * sp * f * 0.5 - Math.sin(f * Math.PI) * (30 + 50 * rnd(seed, i + 140));
    ctx.fillStyle = rgba('40,30,36', 1 - f);
    ctx.fillRect(Math.round(x), Math.round(y), 4, 4);
    ctx.fillStyle = rgba(F.light, (1 - f) * 0.7);
    ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
  ctx.restore();
}

// A squire arrives: a ring on the ground, a column of light and a burst of motes.
function portal(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const seed = fx.seed ?? 3;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const r = 12 + 26 * easeOut(clamp01(u * 1.6));
  ctx.strokeStyle = rgba(F.light, 0.8 * k);
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(sx, sy + 6, r, r * 0.5, 0, 0, TAU); ctx.stroke();
  const col = ctx.createLinearGradient(0, sy + 6 - 96, 0, sy + 6);
  col.addColorStop(0, rgba(F.light, 0));
  col.addColorStop(1, rgba(F.light, 0.85 * k));
  ctx.fillStyle = col;
  const w = 14 * (1 - u * 0.6);
  ctx.fillRect(sx - w, sy + 6 - 96, w * 2, 96);
  for (let i = 0; i < 9; i++) {
    const a = rnd(seed, i) * TAU;
    const f = clamp01(u * 1.3 - rnd(seed, i + 9) * 0.3);
    ctx.fillStyle = rgba(F.light, (1 - f) * 0.9 * k);
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * r * 0.9, sy + 6 + Math.sin(a) * r * 0.45 - f * 40, 2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// The phase roar: rings and streaks leaving the boss, and a flash across the whole view.
function roar(ctx, fx, sx, sy, k, T, F, W, H) {
  const u = 1 - k;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const f = clamp01(u * 1.4 - i * 0.16);
    if (f <= 0 || f >= 1) continue;
    ctx.strokeStyle = rgba(i ? F.danger : F.light, (1 - f) * 0.85);
    ctx.lineWidth = 3 + 14 * (1 - f);
    ctx.beginPath(); ctx.arc(sx, sy, fx.r * easeOut(f), 0, TAU); ctx.stroke();
  }
  const f = clamp01(u * 1.3);
  ctx.lineCap = 'round';
  for (let i = 0; i < 28; i++) { // streaks of force
    const a = (i * TAU) / 28 + rnd(5, i) * 0.2;
    const d0 = fx.r * 0.25 * easeOut(f);
    const d1 = fx.r * (0.35 + 0.7 * rnd(6, i)) * easeOut(f);
    glowLine(ctx, sx + Math.cos(a) * d0, sy + Math.sin(a) * d0, sx + Math.cos(a) * d1, sy + Math.sin(a) * d1, F.danger, 1.6, (1 - f) * 0.8);
  }
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, fx.r * 0.7);
  g.addColorStop(0, rgba(F.light, 0.6 * k * k));
  g.addColorStop(1, rgba(F.danger, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, fx.r * 0.7, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgba(F.danger, 0.2 * k * k); // the screen flashes
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// The boss dies: a white flash, rings, a column of light, a fountain of sparks and slow embers.
function death(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flash = 1 - clamp01(u / 0.18);
  if (flash > 0) {
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, fx.r * 1.2);
    g.addColorStop(0, rgba('255,255,255', flash));
    g.addColorStop(1, rgba(F.light, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, fx.r * 1.2, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const f = clamp01((u - i * 0.12) / 0.6);
    if (f <= 0 || f >= 1) continue;
    ctx.strokeStyle = rgba(i === 1 ? F.danger : F.light, (1 - f) * 0.9);
    ctx.lineWidth = 3 + 12 * (1 - f);
    ctx.beginPath(); ctx.arc(sx, sy, fx.r * 1.6 * easeOut(f), 0, TAU); ctx.stroke();
  }
  const col = ctx.createLinearGradient(0, sy - 220, 0, sy);
  col.addColorStop(0, rgba(F.light, 0));
  col.addColorStop(1, rgba(F.light, 0.5 * (1 - clamp01(u * 1.1))));
  ctx.fillStyle = col;
  const w = 26 * (1 - u * 0.7);
  ctx.fillRect(sx - w, sy - 220, w * 2, 220);
  for (let i = 0; i < 46; i++) { // the fountain
    const born = rnd(9, i) * 0.25;
    const f = clamp01((u - born) / 0.7);
    if (f <= 0 || f >= 1) continue;
    const a = -Math.PI / 2 + (rnd(10, i) - 0.5) * 1.9;
    const sp = 90 + 200 * rnd(11, i);
    const x = sx + Math.cos(a) * sp * f;
    const y = sy + Math.sin(a) * sp * f + 340 * f * f;
    ctx.fillStyle = rgba(i % 3 ? F.light : F.danger, (1 - f) * 0.95);
    ctx.beginPath(); ctx.arc(x, y, 2.5 * (1 - f) + 0.8, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 18; i++) { // embers that hang and drift up
    const f = clamp01((u - 0.1 - rnd(12, i) * 0.3) / 0.7);
    if (f <= 0 || f >= 1) continue;
    const a = rnd(13, i) * TAU;
    ctx.fillStyle = rgba(F.danger, (1 - f) * 0.8);
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * fx.r * 0.9 * rnd(14, i), sy + Math.sin(a) * fx.r * 0.4 - 30 * f - rnd(15, i) * 40 * f, 2.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// A boss that is charging: a wall of pressure in front of it, a trail of embers and scorched floor behind, dust sprayed off its
// feet and speed streaks. Called every frame while it runs, from its position and heading.
export function drawDash(ctx, e, sx, sy, T, def) {
  const F = fxOf(def);
  const sp = Math.hypot(e.vx, e.vy) || 1;
  const ux = e.vx / sp;
  const uy = e.vy / sp;
  const nx = -uy;
  const ny = ux;
  const fy = sy + e.w * 0.3;
  ctx.save();
  // the scorched path behind, fading away from the boss
  const tx = sx - ux * 170;
  const ty = fy - uy * 170;
  const path = ctx.createLinearGradient(sx, fy, tx, ty);
  path.addColorStop(0, rgba('20,10,10', 0.4));
  path.addColorStop(1, rgba('20,10,10', 0));
  ctx.strokeStyle = path;
  ctx.lineWidth = e.w * 0.7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, fy); ctx.lineTo(tx, ty); ctx.stroke();
  for (let i = 0; i < 20; i++) { // dust sprayed off to both sides
    const f = (T * 4.5 + rnd(20, i)) % 1;
    const d = 20 + f * 150;
    const side = (rnd(21, i) < 0.5 ? -1 : 1) * (e.w * 0.35 + f * 26 * rnd(23, i));
    ctx.fillStyle = rgba(F.dust, 0.42 * (1 - f));
    ctx.beginPath(); ctx.arc(sx - ux * d + nx * side, fy - uy * d + ny * side - f * 8, 5 + f * 12, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) { // embers torn off the floor
    const f = (T * 3.2 + rnd(24, i)) % 1;
    const d = 30 + f * 160;
    const side = (rnd(25, i) - 0.5) * e.w;
    ctx.fillStyle = rgba(i % 3 ? F.light : F.danger, (1 - f) * 0.9);
    ctx.beginPath(); ctx.arc(sx - ux * d + nx * side, fy - uy * d + ny * side - Math.sin(f * Math.PI) * 14, 2.2 * (1 - f) + 0.6, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 7; i++) { // speed streaks
    const side = (i - 3) * (e.w / 7);
    const d = 50 + rnd(22, i) * 80;
    glowLine(ctx, sx - ux * 20 + nx * side, sy - uy * 20 + ny * side, sx - ux * d + nx * side, sy - uy * d + ny * side, F.light, 1.4, 0.55);
  }
  for (let i = 0; i < 3; i++) { // the pressure front: nested arcs ahead of the shield
    const f = (T * 3 + i / 3) % 1;
    const ang = Math.atan2(uy, ux);
    ctx.strokeStyle = rgba(F.light, (1 - f) * 0.7);
    ctx.lineWidth = 3 - f * 2;
    ctx.beginPath(); ctx.arc(sx, sy, e.w * (0.62 + 0.5 * f), ang - 0.8, ang + 0.8); ctx.stroke();
  }
  ctx.restore();
}

// The boss lands at the end of a charge: dust thrown out, chips of floor and a flash at its feet. No ring: nothing is hit here.
function stomp(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const seed = fx.seed ?? 9;
  const fy = sy + fx.r * 0.3;
  ctx.save();
  for (let i = 0; i < 30; i++) {
    const a = rnd(seed, i) * TAU;
    const f = clamp01(u / 0.8);
    const d = fx.r * (0.5 + 1.1 * rnd(seed, i + 30)) * easeOut(f);
    ctx.fillStyle = rgba(F.dust, 0.85 * (1 - f) * (1 - f));
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d * 1.3, fy + Math.sin(a) * d * 0.75 - f * 14, 7 + 15 * f * rnd(seed, i + 60), 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  const flash = 1 - clamp01(u / 0.25);
  if (flash > 0) {
    const g = ctx.createRadialGradient(sx, fy, 0, sx, fy, fx.r);
    g.addColorStop(0, rgba(F.light, 0.55 * flash));
    g.addColorStop(1, rgba(F.danger, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, fy, fx.r, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 10; i++) {
    const a = rnd(seed, i + 100) * TAU;
    const f = clamp01(u / 0.7);
    const sp = 40 + 90 * rnd(seed, i + 120);
    ctx.fillStyle = rgba(F.light, (1 - f) * 0.9);
    ctx.fillRect(Math.round(sx + Math.cos(a) * sp * f), Math.round(fy + Math.sin(a) * sp * f * 0.5 - Math.sin(f * Math.PI) * (20 + 36 * rnd(seed, i + 140))), 3, 3);
  }
  ctx.restore();
}

// A charge ends in a wall or an object: rubble and sparks thrown back along the line it came in on, a hot flash and a ring of dust.
function crash(ctx, fx, sx, sy, k, T, F) {
  const u = 1 - k;
  const seed = fx.seed ?? 11;
  const a = fx.a ?? 0;
  const bx = -Math.cos(a);
  const by = -Math.sin(a);
  ctx.save();
  for (let i = 0; i < 26; i++) { // dust and rubble sprayed back and sideways
    const spread = (rnd(seed, i) - 0.5) * 2.2;
    const ang = Math.atan2(by, bx) + spread;
    const f = clamp01(u / 0.8);
    const d = (30 + 120 * rnd(seed, i + 30)) * easeOut(f);
    ctx.fillStyle = rgba(F.dust, 0.7 * (1 - f) * (1 - f));
    ctx.beginPath(); ctx.arc(sx + Math.cos(ang) * d, sy + Math.sin(ang) * d - f * 12, 5 + 12 * f * rnd(seed, i + 60), 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 12; i++) { // chips of the wall
    const ang = Math.atan2(by, bx) + (rnd(seed, i + 100) - 0.5) * 1.6;
    const f = clamp01(u / 0.75);
    const sp = 60 + 130 * rnd(seed, i + 120);
    const x = sx + Math.cos(ang) * sp * f;
    const y = sy + Math.sin(ang) * sp * f - Math.sin(f * Math.PI) * (16 + 30 * rnd(seed, i + 140)) + 60 * f * f;
    ctx.fillStyle = rgba('40,30,36', 1 - f);
    ctx.fillRect(Math.round(x), Math.round(y), 5, 5);
  }
  ctx.globalCompositeOperation = 'lighter';
  const flash = 1 - clamp01(u / 0.3);
  if (flash > 0) {
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, fx.r * 1.1);
    g.addColorStop(0, rgba('255,255,255', 0.8 * flash));
    g.addColorStop(0.4, rgba(F.light, 0.5 * flash));
    g.addColorStop(1, rgba(F.danger, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, fx.r * 1.1, 0, TAU); ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) { // sparks
    const ang = Math.atan2(by, bx) + (rnd(seed, i + 200) - 0.5) * 2.4;
    const f = clamp01((u - 0.02) / 0.5);
    if (f >= 1) continue;
    const d = (40 + 110 * rnd(seed, i + 220)) * easeOut(f);
    glowLine(ctx, sx + Math.cos(ang) * d, sy + Math.sin(ang) * d, sx + Math.cos(ang) * (d - 9), sy + Math.sin(ang) * (d - 9), F.light, 1.4, 1 - f);
  }
  ctx.restore();
}

// Draws one boss effect; returns false for a kind this module does not own.
export function drawBossEffect(ctx, fx, sx, sy, k, T, def, W, H) {
  const F = fxOf(def);
  switch (fx.kind) {
    case 'sweepHit': sweepHit(ctx, fx, sx, sy, k, T, F); return true;
    case 'slamHit': slamHit(ctx, fx, sx, sy, k, T, F); return true;
    case 'portal': portal(ctx, fx, sx, sy, k, T, F); return true;
    case 'stomp': stomp(ctx, fx, sx, sy, k, T, F); return true;
    case 'crash': crash(ctx, fx, sx, sy, k, T, F); return true;
    case 'splash': splash(ctx, fx, sx, sy, k, T, F); return true;
    case 'lashHit': lashHit(ctx, fx, sx, sy, k, T, F); return true;
    case 'roar': roar(ctx, fx, sx, sy, k, T, F, W, H); return true;
    case 'bossdeath': death(ctx, fx, sx, sy, k, T, F); return true;
    default: return false;
  }
}
