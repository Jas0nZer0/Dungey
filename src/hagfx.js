// The Sea Hag's attack effects (T7): telegraphs, the water she conjures and the strike of her tentacles. Drawing only. In the warden's soft style: gradient
// fills with soft edges and stacked translucent strokes (src/fxkit.js `soft`) rather than crisp outlines, her own water-and-violet colours rather than white.
// Every telegraph draws the very numbers its attack then uses (`e.plan`, the lash strips, the eels' curve), so what is covered is exactly what is shown.
import {
  TAU, rgba, clamp01, easeOut, rnd, soft, fxOf,
} from './fxkit.js';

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
    ctx.globalCompositeOperation = 'lighter'; // a few soft chevrons drifting the way it will go
    const gap = 78;
    const off = (T * 70) % gap;
    for (let d = off; d < a1 - a0; d += gap) {
      const al = pl.dir > 0 ? a0 + d : a1 - d;
      const k = (l0 + l1) / 2;
      soft(ctx, F.light, 7, 0.3 * (0.3 + 0.7 * p), (g) => {
        if (horiz) { g.moveTo(al - 9 * pl.dir + ox, k - 12 + oy); g.lineTo(al + 5 * pl.dir + ox, k + oy); g.lineTo(al - 9 * pl.dir + ox, k + 12 + oy); } else { g.moveTo(k - 12 + ox, al - 9 * pl.dir + oy); g.lineTo(k + ox, al + 5 * pl.dir + oy); g.lineTo(k + 12 + ox, al - 9 * pl.dir + oy); }
      });
    }
    ctx.globalCompositeOperation = 'source-over';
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
  const ox = sx - e.x;
  const oy = sy - e.y;
  ctx.save();
  for (const s of pl.spots) {
    const x = s.x + ox;
    const y = s.y + oy;
    const g = ctx.createRadialGradient(x, y, pl.core * 0.5, x, y, pl.pullR);
    g.addColorStop(0, rgba('4,24,34', 0.22 * p));
    g.addColorStop(0.3, rgba(W, 0.1 + 0.22 * p));
    g.addColorStop(1, rgba(W, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, pl.pullR, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    soft(ctx, W, 9, 0.35 + 0.4 * p, (c) => c.arc(x, y, pl.pullR * 0.96, 0, TAU)); // the reach of the pull
    soft(ctx, F.light, 7, 0.3 + 0.45 * p, (c) => c.arc(x, y, pl.core, 0, TAU)); // the core that hurts
    for (let k = 0; k < 4; k++) { // arms, turning
      soft(ctx, W, 6, 0.3 + 0.4 * p, (c) => {
        for (let r = 10; r <= pl.pullR * (0.4 + 0.6 * p); r += 7) { const a = k * (TAU / 4) + r * 0.045 - T * (2 + 4 * p); if (r === 10) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      });
    }
    ctx.globalCompositeOperation = 'source-over';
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
export function drawHazards(ctx, list, camX, camY, T, def) {
  const F = fxOf(def);
  const W = F.water ?? F.danger;
  const foam = F.foam ?? F.light;
  for (const h of list) {
    if (h.kind === 'tide') {
      if (h.delay > 0) continue;
      const horiz = h.axis === 'x';
      const lo = h.dir > 0 ? h.pos - h.thick : h.pos;
      const gaps = [...h.gaps].sort((a, b) => a[0] - b[0]);
      const spans = [];
      let c = h.from;
      for (const [g0, g1] of gaps) { if (g0 > c) spans.push([c, g0]); c = g1; }
      if (c < h.to) spans.push([c, h.to]);
      ctx.save();
      const roomLo = Math.min(h.e0 ?? h.pos, h.e1); // it comes out of the wall: clipped to the room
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
        g.addColorStop(0, rgba(W, 0));
        g.addColorStop(0.55, rgba(W, 0.5));
        g.addColorStop(0.9, rgba(foam, 0.5));
        g.addColorStop(1, rgba(foam, 0.2));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, hh);
        ctx.globalCompositeOperation = 'lighter';
        const cg = horiz ? ctx.createLinearGradient(h.pos - camX - 22 * h.dir, 0, h.pos - camX + 14 * h.dir, 0) : ctx.createLinearGradient(0, h.pos - camY - 22 * h.dir, 0, h.pos - camY + 14 * h.dir); // a soft foaming crest
        cg.addColorStop(0, rgba(foam, 0));
        cg.addColorStop(0.6, rgba(foam, 0.42));
        cg.addColorStop(1, rgba(foam, 0));
        ctx.fillStyle = cg;
        if (horiz) ctx.fillRect(h.pos - camX - 22, y, 36, hh); else ctx.fillRect(x, h.pos - camY - 22, w, 36);
        for (let k = 0; k < Math.floor((s1 - s0) / 16); k++) { // spray
          const f = (T * 1.8 + rnd(s0 | 0, k)) % 1;
          ctx.fillStyle = rgba(foam, 0.4 * (1 - f));
          const ac = s0 + (s1 - s0) * rnd((s0 | 0) + 3, k + 40);
          const al = h.pos + h.dir * (4 + 20 * f);
          ctx.beginPath(); ctx.arc((horiz ? al : ac) - camX, (horiz ? ac : al) - camY - f * 8, 2.6 * (1 - f) + 0.8, 0, TAU); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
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
      g.addColorStop(0, 'rgba(2,12,20,0.85)');
      g.addColorStop(Math.min(0.9, h.core / R + 0.08), rgba(W, 0.32));
      g.addColorStop(1, rgba(W, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) { // the arms, spiralling in, as soft as the water
        soft(ctx, k % 2 ? W : foam, 7, 0.34 * fade, (c) => {
          for (let r = h.core * 0.6; r <= R; r += 6) {
            const a = k * (TAU / 5) + r * 0.05 - T * 3.2;
            if (r <= h.core * 0.6 + 0.01) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          }
        });
      }
      soft(ctx, foam, 9, 0.28 * fade, (c) => c.arc(x, y, h.core, 0, TAU));
      ctx.restore();
    }
  }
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
export function lashHit(ctx, fx, sx, sy, k, T, def) {
  const F = fxOf(def);
  const u = 1 - k;
  const tent = F.tent ?? F.danger;
  const tentL = F.tentLight ?? F.light;
  const n = fx.n ?? 6;
  const ext = u < 0.16 ? easeOut(u / 0.16) : u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 1.6;
  const wavy = u < 0.16 ? 1 - u / 0.16 : u > 0.5 ? (u - 0.5) / 0.5 : 0;
  // The tentacle reaches as far as it needs but only fattens a little: its girth is the resting tentacle's (about 14 px at the root) plus up to 60% while fully out, nothing like the length of the strip it strikes.
  const girth = (def?.tentacle ? def.tentacle.radius[0] * 2 : 14) * (1 + 0.6 * ext);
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
      const rise = (fx.rise ?? 0) * (1 - t) ** 1.6; // rooted at her body, easing down to the floor where it strikes
      pts.push([sx + ux * L * t - uy * off, sy + uy * L * t + ux * off - rise]);
    }
    const seg = (width, col, alpha, dx = 0, dy = 0) => {
      for (let s = 0; s < pts.length - 1; s++) {
        const t = s / (pts.length - 1);
        ctx.strokeStyle = rgba(col, alpha);
        ctx.lineWidth = Math.max(2, width * (1 - 0.7 * t));
        ctx.beginPath(); ctx.moveTo(pts[s][0] + dx, pts[s][1] + dy); ctx.lineTo(pts[s + 1][0] + dx, pts[s + 1][1] + dy); ctx.stroke();
      }
    };
    seg(girth * 1.1, '10,4,20', 0.3, 0, 4); // the soft shadow it casts on the floor
    seg(girth, tent, 0.95);
    seg(girth * 0.42, tentL, 0.32, -1.2, -2); // a soft sheen along the top
    for (let s = 2; s < pts.length - 2; s += 2) { // suckers along the underside
      const t = s / (pts.length - 1);
      ctx.fillStyle = rgba(tentL, 0.45 * (1 - 0.6 * t));
      ctx.beginPath(); ctx.arc(pts[s][0] + 2, pts[s][1] + 4 * (1 - t * 0.5), girth * 0.13 * (1 - 0.6 * t) + 0.5, 0, TAU); ctx.fill();
    }
    const tip = pts[pts.length - 1];
    const hit = clamp01((u - 0.12) / 0.4); // the slam at the tip
    if (hit > 0 && hit < 1) {
      ctx.globalCompositeOperation = 'lighter';
      soft(ctx, F.water ?? tentL, 9 * (1 - hit) + 3, (1 - hit) * 0.7, (c) => c.ellipse(tip[0], tip[1] + 4, 10 + 30 * hit, 4 + 11 * hit, 0, 0, TAU));
      for (let d = 0; d < 7; d++) {
        const ang = rnd(fx.seed ?? 3, i * 9 + d) * TAU;
        ctx.fillStyle = rgba(F.foam ?? F.light, (1 - hit) * 0.5);
        ctx.beginPath(); ctx.arc(tip[0] + Math.cos(ang) * 22 * hit, tip[1] + Math.sin(ang) * 10 * hit - Math.sin(hit * Math.PI) * 14, 2.2 * (1 - hit) + 0.6, 0, TAU); ctx.fill();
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
