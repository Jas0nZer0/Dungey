// Which atlas tile each map cell draws. Pure data and logic (no DOM), so tests and the preview
// scripts can use it. render.js computes the kinds once per loaded map and draws one tile per cell,
// plus a prop sprite over the floor on clutter cells.
import { OBSTACLE_NAMES, FREE_OBSTACLES, FLOOR_CELLS, FACE_VARIANTS } from './art/data.js';

const CELLS = FLOOR_CELLS * FLOOR_CELLS;
const cellKeys = (prefix) => Array.from({ length: CELLS }, (_, c) => `tile:${prefix}${c}`);

// Tile kinds in index order. Floors use one seamless 4x4-tile pattern: a cell draws the tile at
// (x mod 4, y mod 4), plain, with a decal, or in a wall's shade (north, west or both).
export const KIND_KEYS = [
  ...cellKeys('floor'), // 0..15
  ...cellKeys('floorD'), // 16..31 the same with a decal
  ...cellKeys('floorShadeN'), // 32..47 wall to the north
  ...cellKeys('floorShadeW'), // 48..63 wall to the west
  ...cellKeys('floorShadeNW'), // 64..79 both
  ...OBSTACLE_NAMES.map((n) => `tile:cover_${n}`), // one kind of clutter prop each
  ...Array.from({ length: FACE_VARIANTS }, (_, v) => [0, 1, 2, 3].map((m) => `tile:wallFace${v}_${m}`)).flat(), // variant * 4 + side mask
  ...Array.from({ length: 32 }, (_, m) => `tile:wallTop${m}`), // edge mask
];
export const K = {
  floor: 0,
  floorD: CELLS,
  shadeN: CELLS * 2,
  shadeW: CELLS * 3,
  shadeNW: CELLS * 4,
  cover: CELLS * 5,
  face: CELLS * 5 + OBSTACLE_NAMES.length,
  top: CELLS * 5 + OBSTACLE_NAMES.length + FACE_VARIANTS * 4,
};
export const isPropKind = (k) => k >= K.cover && k < K.face;

const hash2 = (x, y) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0; // unsigned, so shifts of it must be >>> too

// Face variant by weight: plain (two kinds) most of the time, growth or decay 1 in 4, torch and
// banner 1 in 16 each.
const FACE_PICK = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 2, 2, 2, 2, 3, 4];

// Tile kind (an index into KIND_KEYS) for every cell of a w x h map. `wall(x, y)` is true for '#' and out of
// bounds; `prop(x, y)` is true for a clutter 'o'. Props are never walls, so walls, faces and ceilings are
// computed from walls alone. The result also carries `under`: for a prop cell, the floor kind drawn beneath it.
export function computeKinds(wall, w, h, rooms, prop) {
  const cover = new Uint8Array(w * h); // clutter props ('o'), separate from walls
  const inRoom = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (prop(x, y)) cover[y * w + x] = 1;
  for (const r of rooms ?? []) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) inRoom[y * w + x] = 1;
  // Each connected block of clutter is one kind of prop, chosen by a hash of its first cell, so a row of
  // tiles reads as one long bookshelf or a stack of barrels.
  const kindOf = new Int8Array(w * h).fill(-1);
  const stack = [];
  for (let y0 = 0; y0 < h; y0++) {
    for (let x0 = 0; x0 < w; x0++) {
      if (!cover[y0 * w + x0] || kindOf[y0 * w + x0] >= 0) continue;
      const cells = [];
      let touchesWall = false; // standing against a wall, as opposed to free in the room
      kindOf[y0 * w + x0] = 0;
      stack.push(x0, y0);
      while (stack.length) {
        const cy = stack.pop();
        const cx = stack.pop();
        cells.push(cy * w + cx);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          // against a wall, or on the room's edge (where a doorway may open instead of wall)
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !inRoom[ny * w + nx]) touchesWall = true;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !cover[ny * w + nx] || kindOf[ny * w + nx] >= 0) continue;
          kindOf[ny * w + nx] = 0;
          stack.push(nx, ny);
        }
      }
      // Clutter against a wall is any kind; a free-standing piece is small organic mess, rubble or an urn.
      const hk = hash2(x0, y0) >>> 5;
      const kind = touchesWall ? hk % OBSTACLE_NAMES.length : FREE_OBSTACLES[hk % FREE_OBSTACLES.length];
      for (const c of cells) kindOf[c] = kind;
    }
  }
  const floorKind = (x, y, hs) => {
    const c = (x % FLOOR_CELLS) + (y % FLOOR_CELLS) * FLOOR_CELLS;
    const n = wall(x, y - 1); // only real walls shade the floor
    const wv = wall(x - 1, y);
    if (n && wv) return K.shadeNW + c;
    if (n) return K.shadeN + c;
    if (wv) return K.shadeW + c;
    return ((hs >>> 7) % 6 === 0 ? K.floorD : K.floor) + c;
  };
  const out = new Uint8Array(w * h);
  const under = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hs = hash2(x, y);
      let k;
      if (prop(x, y)) { k = K.cover + kindOf[y * w + x]; under[y * w + x] = floorKind(x, y, hs); } else if (!wall(x, y)) k = floorKind(x, y, hs);
      else if (!wall(x, y + 1)) k = K.face + FACE_PICK[(hs >>> 3) % FACE_PICK.length] * 4 + (wall(x - 1, y) ? 0 : 1) + (wall(x + 1, y) ? 0 : 2);
      else {
        const n = !wall(x, y - 1);
        const e = !wall(x + 1, y);
        const wv = !wall(x - 1, y);
        const ne = !n && !e && !wall(x + 1, y - 1);
        const nw = !n && !wv && !wall(x - 1, y - 1);
        k = K.top + (n ? 1 : 0) + (e ? 2 : 0) + (wv ? 4 : 0) + (ne ? 8 : 0) + (nw ? 16 : 0);
      }
      out[y * w + x] = k;
    }
  }
  out.under = under;
  return out;
}
