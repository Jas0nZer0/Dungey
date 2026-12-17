// Small helpers shared by the boss effect modules (src/bossfx.js, src/hagfx.js): drawing only.
export const TAU = Math.PI * 2;
export const rgba = (c, a) => `rgba(${c},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const easeOut = (x) => 1 - (1 - x) * (1 - x);
// A stable pseudo-random number in [0, 1) from two integers.
export function rnd(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const DEFAULT_FX = { danger: '255,84,48', light: '255,236,170', dust: '168,156,140' };
export const fxOf = (def) => ({ ...DEFAULT_FX, ...(def?.fx ?? {}) });

// A soft line: three translucent strokes, wide and faint to narrow and stronger, so the line has a blurred glow instead of a hard edge.
// `path(ctx)` adds the path (moveTo / lineTo / arc ...). Draw it with 'lighter' on for a glow.
export function soft(ctx, col, width, alpha, path) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [m, a] of [[1, 0.1], [0.6, 0.2], [0.3, 0.36]]) {
    ctx.lineWidth = width * m;
    ctx.strokeStyle = rgba(col, alpha * a);
    ctx.beginPath();
    path(ctx);
    ctx.stroke();
  }
}

// ---------- sprites (the effects atlas, src/art/fxsheet.js) ----------
// `fxs` is { img, rects } of the boss's effect sheet; a frame's key is `<name>:<i>`. Drawing does nothing when it is missing (a test without a canvas).

// Draw frame `i` of sprite `name` with its native pixel (ax, ay) at (x, y), at opacity `a`, turned by `rot` about that point (and mirrored top to bottom when
// `flip`, so a sprite heading left is not upside down). `crop` shows only the bottom `crop` native rows.
export function blit(ctx, fxs, name, i, x, y, ax, ay, a = 1, rot = 0, flip = false, crop = 0) {
  const r = fxs?.rects?.[`${name}:${i}`];
  if (!r || !fxs.img || a <= 0.01) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * clamp01(a);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (rot) ctx.rotate(rot);
  if (flip) ctx.scale(1, -1);
  const ch = crop ? Math.min(r.h, crop * 2) : r.h;
  ctx.drawImage(fxs.img, r.x, r.y + (r.h - ch), r.w, ch, -ax * 2, -ay * 2 + (r.h - ch), r.w, ch);
  ctx.restore();
  ctx.globalAlpha = prev;
}

// A ring of any radius laid out of short bright dashes (the `arc` sprite, 20 native px long, facing right) turned to run along the circle. `squash` < 1 makes it
// an ellipse lying on the ground (its height is radius * squash).
export function arcRing(ctx, fxs, x, y, R, a, phase = 0, frame = 0, squash = 1) {
  if (R < 8 || a <= 0.01) return;
  const n = Math.max(8, Math.ceil((TAU * R * (0.5 + 0.5 * squash)) / 36));
  for (let i = 0; i < n; i++) {
    const t = phase + (i / n) * TAU;
    const dx = -Math.sin(t) * R;
    const dy = Math.cos(t) * R * squash;
    blit(ctx, fxs, 'arc', (frame + i) % 3, x + Math.cos(t) * R, y + Math.sin(t) * R * squash, 10, 4, a, Math.atan2(dy, dx));
  }
}

// Dashes of sprite `name` laid along the arc of radius R from angle t0 to t1 (each facing along the direction of travel, t0 -> t1), their opacity running from
// `a0` at the start to `a1` at the end.
export function arcSpan(ctx, fxs, name, x, y, R, t0, t1, ax, ay, step, a0, a1, frame = 0) {
  const n = Math.min(200, Math.max(1, Math.ceil((Math.abs(t1 - t0) * R) / Math.max(4, step))));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const t = t0 + (t1 - t0) * f;
    blit(ctx, fxs, name, (frame + i) % 3, x + Math.cos(t) * R, y + Math.sin(t) * R, ax, ay, a0 + (a1 - a0) * f, t + (t1 >= t0 ? Math.PI / 2 : -Math.PI / 2));
  }
}

// Fill the shape `pathFn` draws with a pixel-art dither tile (`tile` is a key of fxs.tiles such as 'd25:danger'; the patterns are cached on the tile's canvas) at opacity `a`.
// This is how the area an attack covers is shown: the exact geometry of the hit, filled with sprite art rather than a gradient.
export function zone(ctx, fxs, tile, a, pathFn) {
  const t = fxs?.tiles?.[tile];
  if (!t || a <= 0.01) return;
  if (!t._pat || t._ctx !== ctx) { t._pat = ctx.createPattern(t, 'repeat'); t._ctx = ctx; }
  const prev = ctx.globalAlpha;
  ctx.save();
  ctx.globalAlpha = prev * clamp01(a);
  ctx.fillStyle = t._pat;
  ctx.beginPath();
  pathFn(ctx);
  ctx.fill();
  ctx.restore();
}

// Dashes of the `arc` sprite laid end to end along the segment (x0, y0) -> (x1, y1), opacity running from a0 to a1: a pixel-art line.
export function dashLine(ctx, fxs, x0, y0, x1, y1, a0, a1, frame = 0, step = 34) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 4) return;
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const n = Math.max(1, Math.round(len / step));
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    blit(ctx, fxs, 'arc', (frame + i) % 3, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 10, 4, a0 + (a1 - a0) * f, ang);
  }
}

// Dots (the `spark` sprite) along a path given as points [x, y], fading out toward the end.
export function dotPath(ctx, fxs, pts, a0, a1, frame = 0) {
  pts.forEach((p, i) => blit(ctx, fxs, 'spark', (frame + i) % 3, p[0], p[1], 3, 3, a0 + (a1 - a0) * (i / Math.max(1, pts.length - 1))));
}
