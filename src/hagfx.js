// The Sea Hag's attack effects (T7): telegraphs, the water she conjures and the strike of her tentacles. Drawing only. In the warden's soft style: gradient
// fills with soft edges and stacked translucent strokes (src/fxkit.js `soft`) rather than crisp outlines, her own water-and-violet colours rather than white.
// Every telegraph draws the very numbers its attack then uses (`e.plan`, the lash strips, the eels' curve), so what is covered is exactly what is shown.
import {
  TAU, rgba, clamp01, easeOut, rnd, soft, fxOf,
} from './fxkit.js';
import { handHazard } from './lichfx.js';

// ---------- telegraphs ----------

// The tide: the whole sweep of the wall of water. The danger lanes fade in from their sides, the gaps are soft lit lanes, a surge swells at the starting edge.
export function tideTell(ctx, sx, sy, e, B, p, T) {
  const pl = e.plan;
  if (!pl) return;
  const F = fxOf(B);
  const W = F.water ?? F.danger;
  const ox = sx - e.x;
  const oy = sy - e.y;
  const horiz = pl.axis === 'x';
  const a0 = Math.min(pl.e0, pl.e1);
  const a1 = Math.max(pl.e0, pl.e1);
  const pulse = 0.5 + 0.5 * Math.sin(T * 7);
  const rect = (al0, al1, ac0, ac1) => (horiz ? [al0 + ox, ac0 + oy, al1 - al0, ac1 - ac0] : [ac0 + ox, al0 + oy, ac1 - ac0, al1 - al0]);
  // a fill that is solid in the middle of its lane and fades to nothing at the sides
  const across = (x, y, w, h, col, mid, edge = 0) => {
    const g = horiz ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, rgba(col, edge));
    g.addColorStop(0.2, rgba(col, mid * 0.8));
    g.addColorStop(0.5, rgba(col, mid));
    g.addColorStop(0.8, rgba(col, mid * 0.8));
    g.addColorStop(1, rgba(col, edge));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  };
  ctx.save();
  const gaps = [...pl.bands[0].gaps].sort((a, b) => a[0] - b[0]);
  const lanes = [];
  let c = pl.from;
  for (const [g0, g1] of gaps) { if (g0 > c) lanes.push([c, g0]); c = g1; }
  if (c < pl.to) lanes.push([c, pl.to]);
  for (const [l0, l1] of lanes) {
    const [x, y, w, h] = rect(a0, a1, l0, l1);
    across(x, y, w, h, W, 0.16 + 0.2 * p, 0.03);
  }
  ctx.globalCompositeOperation = 'lighter'; // the gaps: soft, lit, safe lanes
  pl.bands.forEach((band, bi) => {
    for (const [g0, g1] of band.gaps) {
      const [x, y, w, h] = rect(a0, a1, g0, g1);
      across(x, y, w, h, F.light, (bi === 0 ? 0.14 : 0.05) + (bi === 0 ? 0.07 * pulse : 0), 0);
    }
  });
  // the surge swelling at the starting edge
  const sw = pl.thick * 1.6;
  const [ex, ey, ew, eh] = horiz ? [pl.dir > 0 ? pl.e0 + ox : pl.e0 + ox - sw, pl.from + oy, sw, pl.to - pl.from] : [pl.from + ox, pl.dir > 0 ? pl.e0 + oy : pl.e0 + oy - sw, pl.to - pl.from, sw];
  const sg = horiz ? ctx.createLinearGradient(pl.dir > 0 ? ex : ex + ew, 0, pl.dir > 0 ? ex + ew : ex, 0) : ctx.createLinearGradient(0, pl.dir > 0 ? ey : ey + eh, 0, pl.dir > 0 ? ey + eh : ey);
  sg.addColorStop(0, rgba(F.foam ?? F.light, 0.12 + 0.3 * p));
  sg.addColorStop(1, rgba(F.foam ?? F.light, 0));
  ctx.fillStyle = sg;
  ctx.fillRect(ex, ey, ew, eh);
  ctx.restore();
}

// The tentacle lash: every strip the tentacles will slam along, from her to the full length, fading in from its sides and out toward the tip; from phase 2 the second
// sweep (turned half a gap) is a fainter set, so the "safe" gap can be seen turning into a ray. `n` is how many tentacles she still has to lash with.
export function lashTell(ctx, sx, sy, e, B, p, T, n) {
  const F = fxOf(B);
  const Lh = B.lash;
  const again = Lh.again[Math.min(e.phase, Lh.again.length) - 1];
  const gap = TAU / n;
  const base = e.aim + gap / 2;
  const tent = F.tent ?? F.danger;
  ctx.save();
  ctx.translate(sx, sy);
  const strip = (a, strength) => {
    ctx.save();
    ctx.rotate(a);
    const cross = ctx.createLinearGradient(0, -Lh.width / 2, 0, Lh.width / 2); // soft sides
    cross.addColorStop(0, rgba(tent, 0));
    cross.addColorStop(0.5, rgba(tent, strength));
    cross.addColorStop(1, rgba(tent, 0));
    ctx.fillStyle = cross;
    ctx.fillRect(0, -Lh.width / 2, Lh.length, Lh.width);
    const fade = ctx.createLinearGradient(0, 0, Lh.length, 0); // and the tip fades away
    fade.addColorStop(0, rgba(F.tentLight ?? F.light, strength * 0.35));
    fade.addColorStop(1, rgba(F.tentLight ?? F.light, 0));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = fade;
    ctx.fillRect(0, -Lh.width * 0.3, Lh.length, Lh.width * 0.6);
    const d = (T * (240 + 280 * p)) % Lh.length; // a soft glow travelling out along it
    const pg = ctx.createRadialGradient(d, 0, 0, d, 0, 18);
    pg.addColorStop(0, rgba(F.tentLight ?? F.light, strength * 0.9));
    pg.addColorStop(1, rgba(F.tentLight ?? F.light, 0));
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(d, 0, 18, 0, TAU); ctx.fill();
    ctx.restore();
  };
  for (let k = 0; k < n; k++) strip(base + k * gap, 0.34 + 0.32 * p);
  if (again > 0) for (let k = 0; k < n; k++) strip(base + gap / 2 + k * gap, 0.1 + 0.1 * p);
  if (p > 0.85) { // the strike is about to land: the whole thing swells
    const f = (p - 0.85) * 4;
    for (let k = 0; k < n; k++) {
      ctx.save();
      ctx.rotate(base + k * gap);
      ctx.fillStyle = rgba(tent, 0.25 * f);
      ctx.fillRect(0, -Lh.width / 2, Lh.length, Lh.width);
      ctx.restore();
    }
  }
  ctx.restore();
}

// The whirlpools: the pull reach as a soft ring, a soft dark core, and arms turning faster as they near opening.
export function whirlTell(ctx, sx, sy, e, B, p, T) {
  const pl = e.plan;
  if (!pl) return;
  const F = fxOf(B);
  const W = F.water ?? F.danger;
  const foam = F.foam ?? '235,255,250';
  const ox = sx - e.x;
  const oy = sy - e.y;
  ctx.save();
  for (const s of pl.spots) { // the pool as it will be, swelling and filling in as the attack nears
    const k = 0.35 + 0.65 * p;
    whirlpool(ctx, { x: s.x + ox, y: s.y + oy, pullR: pl.pullR, core: pl.core, t: 0.6 * Math.min(1, 0.45 + 0.55 * p), life: 0.6 * k }, 0, 0, T, F, W, foam, p);
  }
  ctx.restore();
}

// The eels: a soft wavy line for every eel, the very curve it will swim, fading with distance.
export function eelTell(ctx, sx, sy, e, B, p, T, n) {
  const F = fxOf(B);
  const E = B.eel;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = e.aim + E.spread * (n === 1 ? 0 : i / (n - 1) - 0.5);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const ph = (i % 2) * Math.PI;
    let px = sx;
    let py = sy;
    for (let t = 0.06; t <= 1.1; t += 0.06) {
      const off = E.amp * Math.sin(E.freq * t + ph);
      const x = sx + ux * E.speed * t - uy * off;
      const y = sy + uy * E.speed * t + ux * off;
      const fade = 1 - t / 1.1;
      const x0 = px;
      const y0 = py;
      soft(ctx, t < 0.5 ? F.light : F.danger, 6, (0.2 + 0.4 * p) * fade, (c) => { c.moveTo(x0, y0); c.lineTo(x, y); });
      px = x;
      py = y;
    }
  }
  ctx.restore();
}

// ---------- the water and the lash on the floor ----------

// The lasting dangers, drawn under the creatures: tides (a wall of water with a soft foaming crest, gaps left clear) and whirlpools.
export function drawHazards(ctx, list, camX, camY, T, def, sprites = null) {
  const F = fxOf(def);
  const W = F.water ?? F.danger;
  const foam = F.foam ?? '235,255,250';
  for (const h of list) {
    if (h.kind === 'tide') {
      if (h.delay > 0) continue; // not yet moving: the surge is shown by the telegraph's last frames and the first frames of the band at the edge
      const horiz = h.axis === 'x';
      const wake = Math.max(h.thick * 3, 360); // the drawn water trails far behind the part that hurts (h.thick), fading to nothing
      const lo = h.dir > 0 ? h.pos - wake : h.pos;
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
        const w = horiz ? wake : s1 - s0;
        const hh = horiz ? s1 - s0 : wake;
        const g = horiz ? ctx.createLinearGradient(h.dir > 0 ? x : x + w, 0, h.dir > 0 ? x + w : x, 0) : ctx.createLinearGradient(0, h.dir > 0 ? y : y + hh, 0, h.dir > 0 ? y + hh : y);
        g.addColorStop(0, rgba(W, 0));
        g.addColorStop(0.3, rgba(W, 0.14));
        g.addColorStop(0.65, rgba(W, 0.4));
        g.addColorStop(0.93, rgba(W, 0.62));
        g.addColorStop(1, rgba(foam, 0.9));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, hh);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(F.light, 0.5); // glints running through the water
        ctx.lineWidth = 2;
        for (let k = 0; k < 14; k++) {
          const f = (T * 0.8 + rnd((s0 | 0) + 5, k)) % 1;
          const al = lo + f * wake;
          const ac = s0 + (s1 - s0) * rnd((s0 | 0) + 9, k + 20);
          ctx.beginPath();
          if (horiz) { ctx.moveTo(al - camX, ac - camY); ctx.lineTo(al - camX + 10 * h.dir, ac - camY); } else { ctx.moveTo(ac - camX, al - camY); ctx.lineTo(ac - camX, al - camY + 10 * h.dir); }
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        // the foaming crest at the leading edge, with spray
        ctx.strokeStyle = rgba(foam, 0.95);
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let k = 0; k <= s1 - s0; k += 4) {
          const wob = Math.sin(k * 0.35 + T * 9) * 3;
          const al = h.pos + wob * h.dir;
          const ac = s0 + k;
          if (k === 0) ctx.moveTo(horiz ? al - camX : ac - camX, horiz ? ac - camY : al - camY); else ctx.lineTo(horiz ? al - camX : ac - camX, horiz ? ac - camY : al - camY);
        }
        ctx.stroke();
        for (let k = 0; k < Math.floor((s1 - s0) / 14); k++) {
          const f = (T * 2.2 + rnd(s0 | 0, k)) % 1;
          ctx.fillStyle = rgba(foam, 0.8 * (1 - f));
          const ac = s0 + (s1 - s0) * rnd((s0 | 0) + 3, k + 40);
          const al = h.pos + h.dir * (4 + 18 * f);
          ctx.beginPath(); ctx.arc((horiz ? al : ac) - camX, (horiz ? ac : al) - camY - f * 8, 2.4 * (1 - f) + 0.6, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    } else if (h.kind === 'whirl') {
      whirlpool(ctx, h, camX, camY, T, F, W, foam);
    } else if (h.kind === 'hand') {
      handHazard(ctx, h, camX, camY, T, def, sprites); // the lich's grave hands (pixel-art sprites from the atlas)
    }
  }
}

// A whirlpool as heavy, moving water, drawn from SPRITES: the layers are painted once per (colours, size) into small offscreen canvases and then only
// rotated, scaled and faded each frame (a handful of drawImage calls), instead of building thousands of path segments and gradients every frame, which cost
// real frame time. The look: a wide funnel, deep in the middle and lit at the rim, with a steep spiral of dark and bright water bands running into the eye,
// foam along their leading edges, ripples closing in, a wobbling foam shore and a dark eye. The inner swirl turns fast and the outer one slowly, and the two
// fade into each other, so the water seems to turn faster toward the middle. `tel` is the telegraph's strength when this draws the warning (the shore is dashed).
const whirlCache = new Map();
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function buildWhirl(F, W, foam, R, core) {
  const S = Math.ceil(R * 2 + 8);
  const C = S / 2;
  const dark = '2,22,46';
  const layer = (draw) => { const cv = mkCanvas(S, S); const c = cv.getContext('2d'); c.translate(C, C); draw(c); return cv; };
  const ARMS = 6;
  const arms = (c, phase) => { // the spiral bands with their foam, at rest
    const steps = [];
    for (let r = core * 0.55; r <= R; r += 3) steps.push(r);
    const ang = (a0, r) => a0 + phase + r * 0.075;
    for (let k = 0; k < ARMS; k++) {
      const a0 = k * (TAU / ARMS);
      const wid = (r) => 0.3 * (1 - r / R) + 0.1;
      c.beginPath();
      steps.forEach((r, i) => { const a = ang(a0, r) + wid(r); if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); });
      for (let i = steps.length - 1; i >= 0; i--) { const r = steps[i]; const a = ang(a0, r) - wid(r); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath();
      const sg = c.createRadialGradient(0, 0, core * 0.55, 0, 0, R);
      if (k % 2) { sg.addColorStop(0, rgba(F.light, 0.55)); sg.addColorStop(0.5, rgba(W, 0.55)); sg.addColorStop(1, rgba(W, 0)); } else { sg.addColorStop(0, rgba(dark, 0.7)); sg.addColorStop(0.6, rgba(dark, 0.32)); sg.addColorStop(1, rgba(dark, 0)); }
      c.fillStyle = sg;
      c.fill();
      c.lineCap = 'round';
      for (let i = 1; i < steps.length; i++) { // foam along the leading edge, finer and fainter toward the rim
        const t = i / steps.length;
        const a_0 = ang(a0, steps[i - 1]) + wid(steps[i - 1]);
        const a_1 = ang(a0, steps[i]) + wid(steps[i]);
        c.strokeStyle = rgba(foam, (k % 2 ? 0.85 : 0.5) * (1 - t) ** 1.1);
        c.lineWidth = (k % 2 ? 3.6 : 2.2) * (1 - t) + 0.6;
        c.beginPath(); c.moveTo(Math.cos(a_0) * steps[i - 1], Math.sin(a_0) * steps[i - 1]); c.lineTo(Math.cos(a_1) * steps[i], Math.sin(a_1) * steps[i]); c.stroke();
      }
      for (let d = 0; d < 9; d++) { // bubbles and flecks of foam
        const f = rnd(k * 5 + 1, d);
        const r = core + (R - core) * f;
        const a = ang(a0, r) + (rnd(k * 5 + 2, d) * 2 - 1) * wid(r);
        c.fillStyle = rgba(foam, 0.7 * Math.sin(f * Math.PI));
        c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 1.4 + 1.8 * (1 - f), 0, TAU); c.fill();
      }
    }
  };
  const masked = (phase, from, to, fadeIn) => layer((c) => { // the arms, faded out toward one end so two of them can overlap
    arms(c, phase);
    c.globalCompositeOperation = 'destination-in';
    const m = c.createRadialGradient(0, 0, R * from, 0, 0, R * to);
    m.addColorStop(0, rgba('0,0,0', fadeIn ? 0 : 1));
    m.addColorStop(1, rgba('0,0,0', fadeIn ? 1 : 0));
    c.fillStyle = m;
    c.fillRect(-C, -C, S, S);
  });
  const base = layer((c) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, 'rgba(1,10,24,0.96)');
    g.addColorStop(Math.min(0.8, core / R + 0.05), rgba(dark, 0.82));
    g.addColorStop(0.55, rgba(W, 0.62));
    g.addColorStop(0.9, rgba(W, 0.4));
    g.addColorStop(1, rgba(W, 0));
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  });
  const shore = (dashed) => layer((c) => {
    c.strokeStyle = rgba(foam, 0.5);
    c.lineWidth = 3;
    if (dashed) c.setLineDash([14, 10]);
    c.beginPath();
    for (let a = 0; a <= TAU + 0.05; a += 0.15) { const rr = R * 0.97 + Math.sin(a * 9) * 2.5; if (a === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.stroke();
  });
  const eye = layer((c) => {
    const eg = c.createRadialGradient(0, 0, 0, 0, 0, core);
    eg.addColorStop(0, 'rgba(0,6,16,0.98)');
    eg.addColorStop(0.7, 'rgba(2,24,48,0.9)');
    eg.addColorStop(1, rgba(W, 0.5));
    c.fillStyle = eg;
    c.beginPath(); c.arc(0, 0, core, 0, TAU); c.fill();
    c.strokeStyle = rgba(foam, 0.85);
    c.lineWidth = 2.6;
    c.beginPath();
    for (let a = 0; a <= TAU + 0.01; a += 0.2) { const rr = core + Math.sin(a * 5) * 2.4; if (a === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.stroke();
  });
  return { S, base, inner: masked(0, 0.3, 0.72, false), outer: masked(0.6, 0.25, 0.6, true), shoreSolid: shore(false), shoreDash: shore(true), eye };
}

function whirlpool(ctx, h, camX, camY, T, F, W, foam, tel = null) {
  if (typeof document === 'undefined') return; // no canvas to paint the sprites on (a test without a DOM)
  const key = `${W}|${foam}|${F.light}|${Math.round(h.pullR)}|${Math.round(h.core)}`;
  let sp = whirlCache.get(key);
  if (!sp) { sp = buildWhirl(F, W, foam, h.pullR, h.core); whirlCache.set(key, sp); }
  const grow = Math.min(1, h.t / 0.6);
  const fade = Math.min(1, h.life / 0.6);
  const k = 0.25 + 0.75 * easeOut(grow); // the pool swells from a quarter of its size
  const x = h.x - camX;
  const y = h.y - camY;
  const half = sp.S / 2;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.drawImage(sp.base, -half, -half);
  ctx.save(); ctx.rotate(-T * 2.4); ctx.drawImage(sp.inner, -half, -half); ctx.restore(); // the inside turns fast
  ctx.save(); ctx.rotate(-T * 0.9); ctx.drawImage(sp.outer, -half, -half); ctx.restore(); // the outside slowly
  ctx.lineWidth = 1.6 / k;
  for (let i = 0; i < 4; i++) { // ripples running in
    const f = (T * 0.6 + i / 4) % 1;
    const rr = h.core + (h.pullR - h.core) * (1 - f);
    ctx.strokeStyle = rgba(F.light, 0.4 * Math.sin(f * Math.PI));
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
  }
  ctx.save(); ctx.rotate(T * 0.5); ctx.drawImage(tel != null ? sp.shoreDash : sp.shoreSolid, -half, -half); ctx.restore();
  ctx.rotate(T * 1.3);
  ctx.drawImage(sp.eye, -half, -half);
  ctx.restore();
}

// ---------- impacts ----------

// She casts: soft water rings and droplets thrown up round her.
export function splash(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const u = 1 - k;
  const seed = fx.seed ?? 5;
  const W = F.water ?? F.danger;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const f = clamp01(u * 1.3 - i * 0.2);
    if (f <= 0 || f >= 1) continue;
    soft(ctx, i ? W : F.light, 10 * (1 - f) + 3, (1 - f) * 0.7, (c) => c.ellipse(sx, sy + fx.r * 0.45, fx.r * (0.5 + easeOut(f)), fx.r * (0.25 + 0.5 * easeOut(f)), 0, 0, TAU));
  }
  for (let i = 0; i < 22; i++) { // droplets
    const a = -Math.PI / 2 + (rnd(seed, i) - 0.5) * 2.4;
    const f = clamp01((u - rnd(seed, i + 40) * 0.15) / 0.8);
    if (f <= 0 || f >= 1) continue;
    const sp = 60 + 110 * rnd(seed, i + 80);
    ctx.fillStyle = rgba(F.foam ?? F.light, (1 - f) * 0.55);
    ctx.beginPath(); ctx.arc(fx.x === undefined ? sx : sx + Math.cos(a) * sp * f, sy + fx.r * 0.3 + Math.sin(a) * sp * f + 220 * f * f, 2.6 * (1 - f) + 0.8, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// The lash lands: a tentacle whips out along each strip (wavy while it extends, straight when it slams down, then it drags back). Drawn under the boss. Violet body with
// a soft highlight and suckers, a soft splash and dust where each tip hits.
// The timeline of a lash strike: how far the tentacles are out (0..1) and how much they still ripple. Shared by the splash and by the body's
// own tentacles (render.js), which are the ones that stretch out: there are no extra tentacles.
export function lashTimeline(fx, k) {
  const u = 1 - k;
  const ext = u < 0.16 ? easeOut(u / 0.16) : u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 1.6;
  const wavy = u < 0.16 ? 1 - u / 0.16 : u > 0.5 ? (u - 0.5) / 0.5 : 0;
  return { u, ext, wavy };
}

// Point `t` (0..1) along ray `i` of a lash strike, relative to the strike's origin on the floor, with the rise toward the body at the root.
export function lashRayPoint(fx, i, t, T, tl) {
  const n = fx.n ?? 6;
  const a = (fx.a ?? 0) + i * (TAU / n);
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const L = fx.r * tl.ext;
  const off = Math.sin(t * 9 + i * 1.7 + T * 16) * fx.w * 0.45 * tl.wavy * t;
  return [ux * L * t - uy * off, uy * L * t + ux * off - (fx.rise ?? 0) * (1 - t) ** 1.6, a];
}

// The slap of the tentacle tips on the floor. The tentacles themselves are drawn with the body (drawTentacles), stretched along the rays.
export function lashHit(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const tentL = F.tentLight ?? F.light;
  const tl = lashTimeline(fx, k);
  const n = fx.n ?? 6;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = (fx.a ?? 0) + i * (TAU / n);
    const L = fx.r * tl.ext;
    if (L < 4) continue;
    const tipx = sx + Math.cos(a) * L;
    const tipy = sy + Math.sin(a) * L;
    const hit = clamp01((tl.u - 0.12) / 0.4); // the slam at the tip
    if (hit > 0 && hit < 1) {
      ctx.globalCompositeOperation = 'lighter';
      soft(ctx, F.water ?? tentL, 9 * (1 - hit) + 3, (1 - hit) * 0.7, (c) => c.ellipse(tipx, tipy + 4, 10 + 30 * hit, 4 + 11 * hit, 0, 0, TAU));
      for (let d = 0; d < 7; d++) {
        const ang = rnd(fx.seed ?? 3, i * 9 + d) * TAU;
        ctx.fillStyle = rgba(F.foam ?? F.light, (1 - hit) * 0.5);
        ctx.beginPath(); ctx.arc(tipx + Math.cos(ang) * 22 * hit, tipy + Math.sin(ang) * 10 * hit - Math.sin(hit * Math.PI) * 14, 2.2 * (1 - hit) + 0.6, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

// A tentacle is shot off: a burst of violet ink and water, soft rings, drifting droplets.
export function sever(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const u = 1 - k;
  const seed = fx.seed ?? 5;
  const tent = F.tent ?? F.danger;
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const a = rnd(seed, i) * TAU;
    const f = clamp01(u / 0.85);
    const d = (14 + 52 * rnd(seed, i + 30)) * easeOut(f);
    ctx.fillStyle = rgba(tent, 0.6 * (1 - f));
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8 + 26 * f * f, 3 + 5 * (1 - f) * rnd(seed, i + 60), 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  const f = clamp01(u / 0.6);
  soft(ctx, F.tentLight ?? F.light, 12 * (1 - f) + 3, (1 - f) * 0.6, (c) => c.arc(sx, sy, 8 + 40 * easeOut(f), 0, TAU));
  ctx.restore();
}

// The eel bolt: a tapering body following the path the head took, in her water colours, with a small bright eye.
export function drawEelBolt(ctx, b, x, y, T, def) {
  const F = fxOf(def);
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp;
  const uy = b.vy / sp;
  const pts = [];
  for (let k = 0; k <= 9; k++) {
    const tau = k * 0.03;
    const t = b.t - tau;
    if (t < 0) break;
    const off = b.wob.amp * Math.sin(b.wob.freq * t + b.wob.phase);
    pts.push([b.bx - b.vx * tau - (b.vy / sp) * off - (b.x - x), b.by - b.vy * tau + (b.vx / sp) * off - (b.y - y)]);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let k = pts.length - 1; k > 0; k--) {
    const f = 1 - k / pts.length;
    const a = pts[k];
    const c = pts[k - 1];
    soft(ctx, k % 2 ? F.danger : F.light, 4 + 8 * f, 0.25 + 0.5 * f, (g) => { g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); });
  }
  const eye = ctx.createRadialGradient(x + ux * 2, y + uy * 2, 0, x + ux * 2, y + uy * 2, 6);
  eye.addColorStop(0, rgba(F.light, 0.8));
  eye.addColorStop(1, rgba(F.light, 0));
  ctx.fillStyle = eye;
  ctx.beginPath(); ctx.arc(x + ux * 2, y + uy * 2, 6, 0, TAU); ctx.fill();
  ctx.restore();
}
