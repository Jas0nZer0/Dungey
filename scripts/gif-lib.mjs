// Small GIF89a encoder (no dependency): one global palette of up to 255 colours (index 255 is
// transparent), frames stored as differences from the previous frame (unchanged pixels are
// transparent, only the changed rectangle is written), LZW per frame. Used by make-page-assets.mjs.

// frames: array of Uint8ClampedArray RGBA, all w*h. Returns { palette: [r,g,b][], indices: Uint8Array[] }.
export function quantize(frames, maxColors = 255) {
  const counts = new Map();
  for (const f of frames) for (let i = 0; i < f.length; i += 4) { const k = (f[i] << 16) | (f[i + 1] << 8) | f[i + 2]; counts.set(k, (counts.get(k) ?? 0) + 1); }
  let boxes = [[...counts.entries()].map(([k, n]) => ({ r: k >> 16, g: (k >> 8) & 255, b: k & 255, n }))];
  while (boxes.length < maxColors) {
    let bi = -1; let best = -1; let axis = 'r';
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (const a of ['r', 'g', 'b']) { let lo = 255; let hi = 0; for (const c of b) { lo = Math.min(lo, c[a]); hi = Math.max(hi, c[a]); } const span = (hi - lo) * Math.sqrt(b.reduce((s, c) => s + c.n, 0)); if (span > best) { best = span; bi = i; axis = a; } }
    });
    if (bi < 0 || best <= 0) break;
    const b = boxes[bi].sort((p, q) => p[axis] - q[axis]);
    const total = b.reduce((s, c) => s + c.n, 0);
    let run = 0; let cut = 1;
    for (let i = 0; i < b.length - 1; i++) { run += b[i].n; if (run >= total / 2) { cut = i + 1; break; } cut = i + 1; }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }
  const palette = boxes.map((b) => { const t = b.reduce((s, c) => s + c.n, 0); return [Math.round(b.reduce((s, c) => s + c.r * c.n, 0) / t), Math.round(b.reduce((s, c) => s + c.g * c.n, 0) / t), Math.round(b.reduce((s, c) => s + c.b * c.n, 0) / t)]; });
  const lut = new Map();
  boxes.forEach((b, i) => { for (const c of b) lut.set((c.r << 16) | (c.g << 8) | c.b, i); });
  const indices = frames.map((f) => { const o = new Uint8Array(f.length / 4); for (let i = 0, j = 0; i < f.length; i += 4, j++) o[j] = lut.get((f[i] << 16) | (f[i + 1] << 8) | f[i + 2]); return o; });
  return { palette, indices };
}

function lzw(pixels) {
  const min = 8; const clear = 1 << min; const eoi = clear + 1;
  const bytes = []; let cur = 0; let bits = 0;
  const emit = (code, size) => { cur |= code << bits; bits += size; while (bits >= 8) { bytes.push(cur & 255); cur >>>= 8; bits -= 8; } };
  let size = min + 1; let next = eoi + 1; let dict = new Map();
  emit(clear, size);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i]; const key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    emit(prefix, size);
    prefix = k;
    if (next === 4096) { emit(clear, size); next = eoi + 1; size = min + 1; dict = new Map(); }
    else { if (next >= (1 << size)) size++; dict.set(key, next++); }
  }
  emit(prefix, size); emit(eoi, size);
  if (bits > 0) bytes.push(cur & 255);
  return bytes;
}

// delays: centiseconds per frame. Returns a Buffer.
export function encodeGif(w, h, frames, delays) {
  const { palette, indices } = quantize(frames);
  const T = 255;
  const out = [];
  const u16 = (v) => out.push(v & 255, (v >> 8) & 255);
  out.push(...Buffer.from('GIF89a'));
  u16(w); u16(h); out.push(0xf7, 0, 0);
  for (let i = 0; i < 256; i++) out.push(...(i < palette.length && i < T ? palette[i] : [0, 0, 0]));
  out.push(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
  let prev = null;
  indices.forEach((cur, n) => {
    let x0 = 0; let y0 = 0; let x1 = w - 1; let y1 = h - 1;
    let px = cur;
    if (prev) {
      x0 = w; y0 = h; x1 = -1; y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cur[y * w + x] !== prev[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
      const cw = x1 - x0 + 1; const ch = y1 - y0 + 1;
      px = new Uint8Array(cw * ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const a = cur[(y0 + y) * w + x0 + x]; px[y * cw + x] = a === prev[(y0 + y) * w + x0 + x] ? T : a; }
    }
    const cw = x1 - x0 + 1; const ch = y1 - y0 + 1;
    out.push(0x21, 0xf9, 4, (1 << 2) | (prev ? 1 : 0)); u16(delays[n] ?? 7); out.push(T, 0);
    out.push(0x2c); u16(x0); u16(y0); u16(cw); u16(ch); out.push(0, 8);
    const data = lzw(px);
    for (let i = 0; i < data.length; i += 255) { const part = data.slice(i, i + 255); out.push(part.length, ...part); }
    out.push(0);
    prev = cur;
  });
  out.push(0x3b);
  return Buffer.from(out);
}
