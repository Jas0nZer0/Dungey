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
