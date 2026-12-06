// Trial (owner, 2026-12-06): the Keep drawn at 1x native, behind the ?hires URL flag. A 1x grid is
// twice the 2x grid in each direction and fills the same atlas rectangle, so every on-screen size,
// hitbox and layout stays as it is; anything not drawn here keeps its 2x art. Off by default; the
// signed-off floors and every other theme are untouched.
//
// HIRES[theme] = {
//   creatures: { name: { ramp, parts, anims } }  same shape as CREATURES in data.js, at 2x the grid size,
//   tiles(propSet, tileSet) -> { tileKey: [layer rows...] }  32 px grids for any tile keys it redraws,
// }
import { SPRITE_SIZE } from '../art.config.js';
import { KEEP_CREATURES } from './hires-keep.js';

export const HIRES = {
  keep: { creatures: KEEP_CREATURES, tiles: () => ({}) },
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
