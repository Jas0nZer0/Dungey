// Trial (owner, 2026-12-06): the Keep drawn at 1x native, behind the ?hires URL flag. A 1x grid is
// twice the 2x grid in each direction and fills the same atlas rectangle, so every on-screen size,
// hitbox and layout stays as it is; anything not drawn here keeps its 2x art. Off by default; the
// signed-off floors and every other theme are untouched.
//
// HIRES[theme] = {
//   creatures: { name: { ramp, parts, anims } }  same shape as CREATURES in data.js, at 2x the grid size,
//   tiles(propSet, tileSet) -> { tileKey: [{ rows, legend }...] }  32 px layers for any tile keys it redraws,
// }
import { SPRITE_SIZE } from '../art.config.js';
import { KEEP_CREATURES, KEEP_TILE_IMAGES } from './hires-keep.js';
import { PROP_SETS, PROP_VARIANTS, PROP_FRAMES, PROP_H } from './props.js';

// ---------- the Keep's 1x tiles (PixelLab pilot) ----------
// Each override is a list of layers { rows, legend }: an imported image (its own #hex legend) plus,
// where the game needs it, an overlay drawn here in palette tokens.
const EDGE_LEGEND = { o: 'ink', 7: 'rim1', 8: 'rim2', 9: 'rim3', D: 'wl5', C: 'wl4', B: 'wl2' };
const SHADE_LEGEND = { x: 'shadow', y: 'shadow2' };
const grid32 = (h = 32) => Array.from({ length: h }, () => Array(32).fill('.'));
const rowsOf = (g) => g.map((r) => r.join(''));
const SHADE1X = {
  N: Array.from({ length: 32 }, (_, y) => (y < 6 ? 'x' : (y < 10 ? 'y' : '.')).repeat(32)),
  W: Array.from({ length: 32 }, () => `xxxxxxyyyy${'.'.repeat(22)}`),
};
SHADE1X.NW = SHADE1X.N.map((r, y) => [...r].map((c, x) => (c !== '.' ? c : SHADE1X.W[y][x])).join(''));

// Ink outline and lit rim where a wall top meets floor (mask bits as wallTopTile in data.js).
function topEdge(mask) {
  const g = grid32();
  const N = mask & 1; const E = mask & 2; const W = mask & 4;
  if (N) for (let x = 0; x < 32; x++) { g[0][x] = 'o'; g[1][x] = '9'; g[2][x] = '9'; g[3][x] = '8'; g[4][x] = '7'; }
  if (W) for (let y = 0; y < 32; y++) { g[y][0] = 'o'; g[y][1] = '9'; g[y][2] = '9'; g[y][3] = '7'; }
  if (E) for (let y = 0; y < 32; y++) { g[y][31] = 'o'; g[y][30] = '8'; g[y][29] = '8'; g[y][28] = '7'; }
  if (N && W) { g[0][0] = '.'; g[1][1] = 'o'; }
  if (N && E) { g[0][31] = '.'; g[1][30] = 'o'; }
  if ((mask & 8) && !N && !E) { g[0][31] = 'o'; g[0][30] = 'o'; g[1][31] = 'o'; g[0][29] = '8'; g[1][30] = '9'; g[2][31] = '8'; }
  if ((mask & 16) && !N && !W) { g[0][0] = 'o'; g[0][1] = 'o'; g[1][0] = 'o'; g[0][2] = '9'; g[1][1] = '9'; g[2][0] = '8'; }
  return rowsOf(g);
}
// End caps on a wall face where the wall stops (mask bits: 1 west, 2 east).
function faceCap(mask) {
  const g = grid32();
  for (let y = 0; y < 32; y++) {
    if (mask & 1) { g[y][0] = 'o'; g[y][1] = y < 4 ? 'D' : 'C'; g[y][2] = y < 4 ? 'D' : 'C'; }
    if (mask & 2) { g[y][31] = 'o'; g[y][30] = y < 4 ? 'C' : 'B'; g[y][29] = y < 4 ? 'C' : 'B'; }
  }
  return rowsOf(g);
}

function keepTiles(propSet, tileSet) {
  const T = KEEP_TILE_IMAGES;
  if (propSet !== 'keep' || tileSet !== 'classic') return {};
  const out = {};
  const img = (t) => ({ rows: t.rows, legend: t.legend });
  if (T.floor) {
    for (let c = 0; c < 16; c++) {
      out[`floor${c}`] = [img(T.floor)];
      out[`floorD${c}`] = [img(T.floor)];
      for (const side of ['N', 'W', 'NW']) out[`floorShade${side}${c}`] = [img(T.floor), { rows: SHADE1X[side], legend: SHADE_LEGEND }];
    }
  }
  if (T.walltop) for (let mask = 0; mask < 32; mask++) out[`wallTop${mask}`] = [img(T.walltop), { rows: topEdge(mask), legend: EDGE_LEGEND }];
  for (let v = 0; v < 5; v++) {
    const f = T[`wallface_${v}`];
    if (f) for (let mask = 0; mask < 4; mask++) out[`wallFace${v}_${mask}`] = [img(f), { rows: faceCap(mask), legend: EDGE_LEGEND }];
  }
  PROP_SETS.keep.forEach((kind, slot) => {
    for (let v = 0; v < PROP_VARIANTS; v++) {
      for (let fr = 0; fr < PROP_FRAMES; fr++) {
        const t = T[`prop_${kind.name}_${v}_${fr}`] ?? T[`prop_${kind.name}_${v}_0`];
        if (!t) continue;
        const pad = PROP_H * 2 - t.rows.length; // a 32 px image sits at the bottom of the 40 px prop slot
        out[`prop${slot}_${v}_${fr}`] = [{ rows: [...Array(pad).fill('.'.repeat(32)), ...t.rows], legend: t.legend }];
      }
    }
  });
  return out;
}

export const HIRES = {
  keep: { creatures: KEEP_CREATURES, tiles: keepTiles },
};

// Every 2x pixel as a 2x2 block: the 2x art at 1x, pixel-identical on screen.
export const doubleRows = (rows) => rows.flatMap((r) => { const d = [...r].map((c) => c + c).join(''); return [d, d]; });

function paint(g, rows, dx, dy) {
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const gy = y + dy; const gx = x + dx;
      if (r[x] !== '.' && gy >= 0 && gy < g.length && gx >= 0 && gx < g[0].length) g[gy][gx] = r[x];
    }
  });
}

// Frames of a 1x creature: { anim: [rows...] }, each (2w x 2h) for SPRITE_SIZE[name] = w x h.
export function hiresFrames(name, theme) {
  const c = HIRES[theme]?.creatures?.[name];
  if (!c) return null;
  const w = SPRITE_SIZE[name].w * 2; const h = SPRITE_SIZE[name].h * 2;
  const out = {};
  for (const [anim, frames] of Object.entries(c.anims)) {
    out[anim] = frames.map((layers) => {
      const g = Array.from({ length: h }, () => Array(w).fill('.'));
      for (const [part, dx, dy] of layers) paint(g, c.parts[part], dx, dy);
      return g.map((r) => r.join(''));
    });
  }
  return out;
}
