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

// The charge: the whole lane it will run, with chevrons marching down it and a bar where it stops.
function chargeTell(ctx, sx, sy, e, B, p, T, F) {
  const len = B.charge.speed * B.charge.time;
  const half = e.w / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(e.aim);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, rgba(F.danger, 0.08 + 0.16 * p));
  g.addColorStop(1, rgba(F.danger, 0.22 + 0.22 * p));
  ctx.fillStyle = g;
  ctx.fillRect(0, -half, len, e.w);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(F.light, 0.35 + 0.5 * p);
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -half); ctx.lineTo(len, -half); ctx.moveTo(0, half); ctx.lineTo(len, half); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = rgba(F.danger, 0.4 + 0.4 * p);
  ctx.beginPath(); ctx.moveTo(len, -half); ctx.lineTo(len, half); ctx.stroke(); // where it stops
  ctx.strokeStyle = rgba(F.light, 0.35 + 0.45 * p);
  ctx.lineWidth = 3;
  const gap = 34;
  const off = (T * 260) % gap;
  for (let d = gap + off; d < len - 8; d += gap) { // chevrons run away from the boss
    ctx.beginPath();
    ctx.moveTo(d - 8, -half * 0.55); ctx.lineTo(d + 4, 0); ctx.lineTo(d - 8, half * 0.55);
    ctx.stroke();
  }
  if (p > 0.8) { ctx.fillStyle = rgba('255,255,255', (p - 0.8) * 0.9); ctx.fillRect(0, -half, len, e.w); }
  ctx.restore();
}

// Calling the squires: a rune circle on the ground under the boss, turning, with sparks rising off it.
function summonTell(ctx, sx, sy, e, B, p, T, F) {
  const rx = e.w * 1.5;
  const ry = rx * 0.5;
  const cy = sy + e.w * 0.3;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [k, dir, a] of [[1, 1, 0.5], [0.66, -1, 0.4]]) {
    ctx.strokeStyle = rgba(F.light, (0.2 + 0.5 * p) * a * 2);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sx, cy, rx * k, ry * k, 0, 0, TAU); ctx.stroke();
    for (let i = 0; i < 12; i++) { // sigils
      const ang = dir * T * 0.9 + (i * TAU) / 12;
      const x = sx + Math.cos(ang) * rx * k;
      const y = cy + Math.sin(ang) * ry * k;
      ctx.fillStyle = rgba(F.light, (0.3 + 0.6 * p) * (0.6 + 0.4 * Math.sin(T * 6 + i)));
      ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill();
    }
  }
  for (let i = 0; i < 14; i++) { // motes lifting off the ring
    const ang = (i * TAU) / 14 + rnd(3, i) * 0.4;
    const f = (T * 0.8 + rnd(4, i)) % 1;
    ctx.fillStyle = rgba(F.light, (1 - f) * (0.3 + 0.6 * p));
    ctx.beginPath(); ctx.arc(sx + Math.cos(ang) * rx * 0.85, cy + Math.sin(ang) * ry * 0.85 - f * 70, 2 + (1 - f) * 1.5, 0, TAU); ctx.fill();
  }
  const g = ctx.createRadialGradient(sx, cy, 0, sx, cy, rx);
  g.addColorStop(0, rgba(F.light, 0.12 * p));
  g.addColorStop(1, rgba(F.light, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(sx, cy, rx, ry, 0, 0, TAU); ctx.fill();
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

// Draws the tell of boss `e`; returns false for a tell this module does not own (the caller falls back).
export function drawBossTell(ctx, e, B, sx, sy, p, T, fanCount) {
  const F = fxOf(B);
  switch (e.tell) {
    case 'sweep': sweepTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'slam': slamTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'fan': fanTell(ctx, sx, sy, e, B, p, T, F, fanCount.n, fanCount.rows); return true;
    case 'charge': chargeTell(ctx, sx, sy, e, B, p, T, F); return true;
    case 'summon': summonTell(ctx, sx, sy, e, B, p, T, F); return true;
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

// Dust kicked up behind a boss that is charging (called every frame while it runs, from its position and heading).
export function drawDash(ctx, e, sx, sy, T, def) {
  const F = fxOf(def);
  const sp = Math.hypot(e.vx, e.vy) || 1;
  const ux = e.vx / sp;
  const uy = e.vy / sp;
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const f = (T * 5 + rnd(20, i)) % 1;
    const d = 30 + f * 130;
    const side = (rnd(21, i) - 0.5) * e.w * 0.9;
    const x = sx - ux * d - uy * side;
    const y = sy + e.w * 0.3 - uy * d + ux * side;
    ctx.fillStyle = rgba(F.dust, 0.4 * (1 - f));
    ctx.beginPath(); ctx.arc(x, y - f * 8, 5 + f * 11, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { // speed streaks
    const side = (i - 2.5) * (e.w / 6);
    const d = 40 + rnd(22, i) * 60;
    glowLine(ctx, sx - ux * 14 - uy * side, sy - uy * 14 + ux * side, sx - ux * d - uy * side, sy - uy * d + ux * side, F.light, 1.4, 0.5);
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
    case 'roar': roar(ctx, fx, sx, sy, k, T, F, W, H); return true;
    case 'bossdeath': death(ctx, fx, sx, sy, k, T, F); return true;
    default: return false;
  }
}
