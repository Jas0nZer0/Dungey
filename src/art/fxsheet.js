// The effects atlas (T7+): small canvases holding every effect sprite of src/art/fxdata.js, one per boss (the same shapes painted in that boss's colours), shared by every
// theme and built the first time that boss's effects are drawn. Pure of the DOM except the injected `makeCanvas(w, h)`, like src/art/sheet.js.
import { SCALE } from '../art.config.js';
import { FX_ART, FX_SETS, fxLegend } from './fxdata.js';

const ATLAS_W = 1024;
const parse = (hex) => {
  const h = hex.replace('#', '');
  const n = h.length === 8 ? h : `${h}ff`;
  return [0, 2, 4, 6].map((i) => parseInt(n.slice(i, i + 2), 16));
};

// [{ key, only, rows, w, h }] for every frame, in a fixed order. Keys are `<name>:<frame>`.
export function fxEntries() {
  const out = [];
  for (const [name, sp] of Object.entries(FX_ART)) sp.frames.forEach((rows, i) => out.push({ key: `${name}:${i}`, only: sp.only ?? null, rows, w: rows[0].length * SCALE, h: rows.length * SCALE }));
  return out;
}

// Shelf packing, tallest first. The layout is the same for every boss (a sprite that is not painted for a boss is left blank).
let layoutCache = null;
export function fxLayout() {
  if (layoutCache) return layoutCache;
  const rects = {};
  let x = 0;
  let y = 0;
  let rowH = 0;
  for (const e of [...fxEntries()].sort((a, b) => b.h - a.h || (a.key < b.key ? -1 : 1))) {
    if (x + e.w > ATLAS_W) { x = 0; y += rowH; rowH = 0; }
    rects[e.key] = { x, y, w: e.w, h: e.h };
    x += e.w;
    rowH = Math.max(rowH, e.h);
  }
  layoutCache = { rects, width: ATLAS_W, height: y + rowH };
  return layoutCache;
}

// Paint the atlas of boss `set`: { set, canvas, rects }.
export function buildFxSheet(makeCanvas, set = 'keep') {
  const lay = fxLayout();
  const legend = fxLegend(FX_SETS.includes(set) ? set : 'keep');
  const colors = Object.fromEntries(Object.entries(legend).map(([c, hex]) => [c, parse(hex)]));
  const canvas = makeCanvas(lay.width, lay.height);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(lay.width, lay.height);
  for (const e of fxEntries()) {
    if (e.only && e.only !== set) continue;
    const r = lay.rects[e.key];
    e.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const c = colors[row[x]];
        if (!c || c[3] === 0) continue;
        for (let yy = 0; yy < SCALE; yy++) {
          for (let xx = 0; xx < SCALE; xx++) {
            const i = ((r.y + y * SCALE + yy) * lay.width + r.x + x * SCALE + xx) * 4;
            img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = c[3];
          }
        }
      }
    });
  }
  ctx.putImageData(img, 0, 0);
  return { set, canvas, rects: lay.rects };
}
