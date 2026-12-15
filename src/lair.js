// The boss lair (T7), shaped after floorgen.js has made the floor and never inside it, so seeds and layouts keep their
// RNG order. Pure functions of the generated layout: no randomness, the same floor always gives the same lair.
//   1. pick the room: the one floorgen chose when it can be grown to a fighting size, otherwise the best other room;
//   2. grow it by carving solid rock around it (never into another room or corridor, and always leaving a wall ring);
//   3. clear its clutter, and find its doorways (corridor mouths) so the game can seal them while the boss lives.
import { LAIR } from './lair.config.js';

const solid = (tiles, x, y) => tiles[y]?.[x] === '#';

// Can the line of tiles from (x0, y0) to (x1, y1) (inclusive) and the ring of wall one step beyond it all be rock?
function lineIsRock(tiles, x0, y0, x1, y1, dx, dy, w, h) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x < 2 || y < 2 || x > w - 3 || y > h - 3) return false; // keep two tiles from the map edge
      if (!solid(tiles, x, y) || !solid(tiles, x + dx, y + dy)) return false;
    }
  }
  return true;
}

// Grow a rectangle { x, y, w, h } (interior tiles) toward the target, one row or column at a time, only into rock.
export function growRoom(tiles, rect, target = LAIR) {
  const H = tiles.length;
  const W = tiles[0].length;
  const r = { ...rect };
  let stuck = 0;
  const sides = ['w', 'e', 'n', 's'];
  for (let i = 0; stuck < 4 && (r.w < target.w || r.h < target.h); i++) {
    const side = sides[i % 4];
    let ok = false;
    if (side === 'w' && r.w < target.w) {
      ok = lineIsRock(tiles, r.x - 1, r.y - 1, r.x - 1, r.y + r.h, -1, 0, W, H);
      if (ok) { r.x--; r.w++; }
    } else if (side === 'e' && r.w < target.w) {
      ok = lineIsRock(tiles, r.x + r.w, r.y - 1, r.x + r.w, r.y + r.h, 1, 0, W, H);
      if (ok) r.w++;
    } else if (side === 'n' && r.h < target.h) {
      ok = lineIsRock(tiles, r.x - 1, r.y - 1, r.x + r.w, r.y - 1, 0, -1, W, H);
      if (ok) { r.y--; r.h++; }
    } else if (side === 's' && r.h < target.h) {
      ok = lineIsRock(tiles, r.x - 1, r.y + r.h, r.x + r.w, r.y + r.h, 0, 1, W, H);
      if (ok) r.h++;
    }
    stuck = ok ? 0 : stuck + 1;
  }
  return r;
}

// The walkable tiles in the one-tile ring just outside the lair: the corridor mouths. Sealing them locks the room.
export function doorTiles(tiles, rect) {
  const out = [];
  for (let x = rect.x - 1; x <= rect.x + rect.w; x++) {
    for (const y of [rect.y - 1, rect.y + rect.h]) if (tiles[y]?.[x] !== '#') out.push([x, y]);
  }
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (const x of [rect.x - 1, rect.x + rect.w]) if (tiles[y]?.[x] !== '#') out.push([x, y]);
  }
  return out;
}

// Walking steps from the spawn tile to every open tile (a breadth-first search over floor and clutter-free tiles).
function stepsFrom(tiles, sx, sy) {
  const H = tiles.length;
  const W = tiles[0].length;
  const dist = new Int32Array(W * H).fill(-1);
  const queue = [sx + sy * W];
  dist[sx + sy * W] = 0;
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi];
    const x = c % W;
    const y = (c - x) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || dist[nx + ny * W] >= 0 || tiles[ny][nx] === '#') continue;
      dist[nx + ny * W] = dist[x + y * W] + 1;
      queue.push(nx + ny * W);
    }
  }
  return { dist, W };
}

const area = (r) => r.w * r.h;

// 1 on every open tile that is in no room (a corridor), 0 elsewhere.
function corridorMask(tiles, rooms) {
  const H = tiles.length;
  const W = tiles[0].length;
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tiles[y][x] !== '#') m[x + y * W] = 1;
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) m[x + y * W] = 0;
  return m;
}

// Returns a copy of the layout with the lair carved and `lair: { x, y, w, h, cx, cy, doors }` and `boss` pointing at its
// centre. The input is not changed.
export function shapeLair(layout) {
  const tiles = layout.tiles.map((row) => (typeof row === 'string' ? row : row.join('')).split(''));
  const { dist, W } = stepsFrom(tiles, layout.spawn.tx, layout.spawn.ty);
  const far = (i) => dist[layout.rooms[i].cx + layout.rooms[i].cy * W] ?? -1;
  const cands = layout.rooms.map((_, i) => i).filter((i) => i !== layout.spawnRoom && i !== layout.exitRoom && far(i) > 0);
  let best = null;
  for (const i of cands) {
    const room = layout.rooms[i];
    const grown = growRoom(tiles, { x: room.x, y: room.y, w: room.w, h: room.h });
    const reach = far(i) >= LAIR.minPath ? 1 : 0; // rooms near the spawn only when nothing else is big enough
    // prefer floorgen's pick on ties so most floors keep the room the layout already chose
    const score = Math.min(area(grown), LAIR.goodArea) * 10 + reach * 100000 + (i === layout.boss.room ? 50 : 0) + Math.min(far(i), 400) / 1000;
    if (!best || score > best.score) best = { i, grown, score };
  }
  const { i, grown } = best;
  // carve: the grown rectangle becomes floor, its one-tile ring stays rock where it was rock
  for (let y = grown.y; y < grown.y + grown.h; y++) for (let x = grown.x; x < grown.x + grown.w; x++) tiles[y][x] = '.';
  const doors = doorTiles(tiles, grown);
  const cx = grown.x + (grown.w >> 1);
  const cy = grown.y + (grown.h >> 1);
  // Themed clutter: the floor's own prop set (picked by tiles.js) stands in the four corners and in pairs along the long
  // walls, never within two tiles of a doorway, so the room reads as a place of its own and the boss still has open floor.
  const spots = [[1, 1], [grown.w - 2, 1], [1, grown.h - 2], [grown.w - 2, grown.h - 2]];
  for (const q of [0.28, 0.72]) for (const row of [1, grown.h - 2]) spots.push([Math.round((grown.w - 1) * q), row]);
  for (const [dx, dy] of spots) {
    const x = grown.x + dx;
    const y = grown.y + dy;
    if (doors.some(([a, b]) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2)) continue;
    tiles[y][x] = 'o';
  }
  const rows = tiles.map((r) => r.join(''));
  const rooms = layout.rooms.map((r, k) => (k === i ? { ...r, ...grown, cx, cy, style: 'lair' } : r)); // so its floor gets the room decals
  return {
    ...layout,
    tiles: rows,
    rooms,

    boss: { tx: cx, ty: cy, room: i },
    lair: { ...grown, cx, cy, doors },
    lairSteps: stepsFrom(tiles, cx, cy).dist, // walking steps to the lair from every open tile (-1: rock), for the trail that leads to it
    lairCorridor: corridorMask(tiles, rooms), // 1 on open tiles outside every room: the corridors glow brighter
  };
}
