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

// [{ key, only, rows, w, h }] for every frame, in a fixed order; with `set`, only the frames that boss's sheet holds. Keys are `<name>:<frame>`.
export function fxEntries(set = null) {
  const out = [];
  for (const [name, sp] of Object.entries(FX_ART)) if (!set || !sp.only || sp.only === set) sp.frames.forEach((rows, i) => out.push({ key: `${name}:${i}`, only: sp.only ?? null, rows, w: rows[0].length * SCALE, h: rows.length * SCALE }));
  return out;
}

// Shelf packing, tallest first. Each boss has its own layout, without the sprites that belong to another boss.
const layouts = new Map();
export function fxLayout(set = 'keep') {
  if (layouts.has(set)) return layouts.get(set);
  const rects = {};
  let x = 0;
  let y = 0;
  let rowH = 0;
  for (const e of [...fxEntries(set)].sort((a, b) => b.h - a.h || (a.key < b.key ? -1 : 1))) {
    if (x + e.w > ATLAS_W) { x = 0; y += rowH; rowH = 0; }
    rects[e.key] = { x, y, w: e.w, h: e.h };
    x += e.w;
    rowH = Math.max(rowH, e.h);
  }
  const lay = { rects, width: ATLAS_W, height: y + rowH };
  layouts.set(set, lay);
  return lay;
}

// Tileable patterns for filling zones (the area an attack covers) in pixel art: dithers of three densities and a water ripple, 8x8 native pixels each, in the
// boss's accent (`danger`), highlight (`light`) and floor-track (`track`) colours. Drawn by `zone` in src/fxkit.js with the exact shape of the hit area.
const TILE = 8;
const TILE_DEFS = {
  d50: (x, y) => (x + y) % 2 === 0,
  d25: (x, y) => x % 2 === 0 && y % 2 === 0,
  d12: (x, y) => (x % 4 === 0 && y % 4 === 0) || (x % 4 === 2 && y % 4 === 2),
  wave: (x, y) => y === 2 + Math.round(1.4 * Math.sin((x * Math.PI) / 4)) || (y === 6 + Math.round(1.4 * Math.sin(((x + 2) * Math.PI) / 4)) && x % 2 === 0),
};
function buildTiles(makeCanvas, legend) {
  const tiles = {};
  for (const [colour, token] of [['danger', 3], ['light', 5], ['track', 3], ['tent', 'q']]) {
    const c = parse(legend[token]);
    for (const [name, fn] of Object.entries(TILE_DEFS)) {
      const canvas = makeCanvas(TILE * SCALE, TILE * SCALE);
      const ctx = canvas.getContext('2d');
      const img = ctx.createImageData(TILE * SCALE, TILE * SCALE);
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
        if (!fn(x, y)) continue;
        for (let yy = 0; yy < SCALE; yy++) for (let xx = 0; xx < SCALE; xx++) {
          const i = ((y * SCALE + yy) * TILE * SCALE + x * SCALE + xx) * 4;
          img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      tiles[`${name}:${colour}`] = canvas;
    }
  }
  return tiles;
}

// Paint the atlas of boss `set`: { set, canvas, rects, tiles }.
export function buildFxSheet(makeCanvas, set = 'keep') {
  if (!FX_SETS.includes(set)) set = 'keep'; // a boss without a set of its own yet
  const lay = fxLayout(set);
  const legend = fxLegend(set);
  const colors = Object.fromEntries(Object.entries(legend).map(([c, hex]) => [c, parse(hex)]));
  const canvas = makeCanvas(lay.width, lay.height);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(lay.width, lay.height);
  for (const e of fxEntries(set)) {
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
  return { set, canvas, rects: lay.rects, tiles: buildTiles(makeCanvas, legend) };
}
