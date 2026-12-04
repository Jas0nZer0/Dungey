// Which atlas tile each map cell draws. Pure data and logic (no DOM), so tests and the preview
// scripts can use it. render.js computes the kinds once per loaded map and draws one tile per cell,
// plus a prop sprite over the floor on clutter cells.
import {
  FLOOR_CELLS, FACE_VARIANTS, PROP_SLOTS, PROP_VARIANTS, PROP_FRAMES, propSetInfo,
} from './art/data.js';
import { THEMES } from './art.config.js';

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
  // clutter: slot * PROP_VARIANTS + variant, frame 0 (PROP_KEYS has every frame)
  ...Array.from({ length: PROP_SLOTS * PROP_VARIANTS }, (_, i) => `tile:prop${Math.floor(i / PROP_VARIANTS)}_${i % PROP_VARIANTS}_0`),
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
  face: CELLS * 5 + PROP_SLOTS * PROP_VARIANTS,
  top: CELLS * 5 + PROP_SLOTS * PROP_VARIANTS + FACE_VARIANTS * 4,
};
export const isPropKind = (k) => k >= K.cover && k < K.face;
// Atlas keys of every frame of a prop kind: PROP_KEYS[kind - K.cover][frame].
export const PROP_KEYS = Array.from({ length: PROP_SLOTS * PROP_VARIANTS }, (_, i) => Array.from(
  { length: PROP_FRAMES }, (_, f) => `tile:prop${Math.floor(i / PROP_VARIANTS)}_${i % PROP_VARIANTS}_${f}`,
));
// The prop set a theme's floor draws its clutter from.
export const propSetOf = (theme) => THEMES[theme]?.props ?? 'keep';

// The 24 orders of the four variants; a cell tries them in the order its hash picks.
const PERMS = [];
(function perms(rest, acc) {
  if (!rest.length) { PERMS.push(acc); return; }
  rest.forEach((v, i) => perms([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, v]));
}([0, 1, 2, 3], []));

const hash2 = (x, y) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0; // unsigned, so shifts of it must be >>> too

// Face variant by weight: plain (two kinds) most of the time, growth or decay 1 in 4, torch and
// banner 1 in 16 each.
const FACE_PICK = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 2, 2, 2, 2, 3, 4];

// Tile kind (an index into KIND_KEYS) for every cell of a w x h map. `wall(x, y)` is true for '#' and out of
// bounds; `prop(x, y)` is true for a clutter 'o'. Props are never walls, so walls, faces and ceilings are
// computed from walls alone. `theme` picks the clutter set (THEMES[theme].props). The result also carries
// `under`: for a prop cell, the floor kind drawn beneath it; `phase`: for a prop cell, its animation offset
// in 64ths of a frame; `fps`: per slot, the frame rate of that kind (0 for a still one). Everything comes
// from hashes of the cell position: no random draws, so a seed's floor never changes.
export function computeKinds(wall, w, h, rooms, prop, theme = 'keep') {
  const info = propSetInfo(propSetOf(theme));
  const free = info.map((k, i) => (k.free ? i : -1)).filter((i) => i >= 0);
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
      const kind = touchesWall ? hk % info.length : free[hk % free.length];
      for (const c of cells) kindOf[c] = kind;
    }
  }
  const variant = pickVariants(kindOf, w, h);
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
  const phase = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hs = hash2(x, y);
      let k;
      if (prop(x, y)) {
        const v = variant[y * w + x];
        k = K.cover + kindOf[y * w + x] * PROP_VARIANTS + v;
        under[y * w + x] = floorKind(x, y, hs);
        phase[y * w + x] = v * 64 + ((hs >>> 13) & 63); // touching tiles of a kind differ in variant, so in phase too
      } else if (!wall(x, y)) k = floorKind(x, y, hs);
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
  out.phase = phase;
  out.fps = Float32Array.from({ length: PROP_SLOTS }, (_, i) => info[i]?.fps ?? 0);
  return out;
}

// A variant for every clutter cell (kindOf >= 0) so that no two cells of one kind that touch, by a side
// or a corner, share one. Cells of one kind that touch form a group; a group is filled in reading order,
// each cell taking the first variant in its hash's order that no earlier neighbour has. If a cell finds
// all four taken, the whole group uses a 2x2 pattern instead (the four cells of any 2x2 square differ,
// so it never repeats), its order also picked by hash. Groups never touch each other, so this holds
// across the map.
export function pickVariants(kindOf, w, h) {
  const variant = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const done = new Uint8Array(w * h);
  const stack = [];
  const cells = [];
  for (let i0 = 0; i0 < w * h; i0++) {
    if (kindOf[i0] < 0 || seen[i0]) continue;
    const kind = kindOf[i0];
    cells.length = 0;
    seen[i0] = 1;
    stack.push(i0);
    while (stack.length) {
      const i = stack.pop();
      cells.push(i);
      const x = i % w;
      const y = (i - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (!seen[n] && kindOf[n] === kind) { seen[n] = 1; stack.push(n); }
        }
      }
    }
    cells.sort((a, b) => a - b);
    let ok = true;
    for (const i of cells) {
      const x = i % w;
      const y = (i - x) / w;
      let used = 0;
      for (const [dx, dy] of [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (done[n] && kindOf[n] === kind) used |= 1 << variant[n];
      }
      const order = PERMS[(hash2(x, y) >>> 9) % 24];
      const v = order.find((c) => !(used & (1 << c)));
      if (v === undefined) { ok = false; break; }
      variant[i] = v;
      done[i] = 1;
    }
    if (!ok) {
      const order = PERMS[(hash2(cells[0] % w, Math.floor(cells[0] / w)) >>> 9) % 24];
      for (const i of cells) {
        const x = i % w;
        const y = (i - x) / w;
        variant[i] = order[(x & 1) + 2 * (y & 1)];
        done[i] = 1;
      }
    } else for (const i of cells) done[i] = 1;
  }
  return variant;
}
