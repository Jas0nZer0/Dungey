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

// The stairs chamber (the vault): a small room carved into the rock behind the lair, walled off from everything (a ring of rock all
// round it, including the lair's own wall), with a two-tile passage that stays rock until the boss dies. The stairs go inside it, so the
// only way down is through the boss. Tries the side of the lair farthest from its doorways first, then the others, at two sizes.
// Returns { x, y, w, h, passage: [[x, y], [x, y]], exit: { tx, ty } } with the chamber already carved, or null when nothing fits.
export function carveVault(tiles, L, doors) {
  const H = tiles.length;
  const W = tiles[0].length;
  let dx = 0;
  let dy = 0;
  for (const [x, y] of doors) { dx += x - L.cx; dy += y - L.cy; }
  // a side's preference: how far it points away from the doorways
  const sides = [
    { s: 'n', v: -dy, nx: 0, ny: -1 }, { s: 's', v: dy, nx: 0, ny: 1 }, { s: 'w', v: -dx, nx: -1, ny: 0 }, { s: 'e', v: dx, nx: 1, ny: 0 },
  ].sort((a, b) => a.v - b.v);
  for (const [wide, deep] of LAIR.vaultSizes) {
    for (const sd of sides) {
      const horiz = sd.nx === 0; // a chamber above or below runs wide along x
      const w = horiz ? wide : deep;
      const h = horiz ? deep : wide;
      for (const off of LAIR.vaultOffsets) { // slid along the lair's wall when the middle is taken
      const px0 = (horiz ? L.cx : L.cy) + off; // where along the wall the passage is centred
      if (horiz ? px0 - 1 < L.x || px0 > L.x + L.w - 1 : px0 - 1 < L.y || px0 > L.y + L.h - 1) continue;
      let x;
      let y;
      if (sd.s === 'n') { x = px0 - (w >> 1); y = L.y - 1 - h; } else if (sd.s === 's') { x = px0 - (w >> 1); y = L.y + L.h + 1; } else if (sd.s === 'w') { x = L.x - 1 - w; y = px0 - (h >> 1); } else { x = L.x + L.w + 1; y = px0 - (h >> 1); }
      // every tile of the chamber and of the ring around it must be solid rock, two tiles clear of the map edge
      let ok = x >= 3 && y >= 3 && x + w + 2 < W && y + h + 2 < H;
      for (let yy = y - 1; ok && yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (tiles[yy][xx] !== '#') { ok = false; break; }
      if (!ok) continue;
      const passage = sd.s === 'n' ? [[px0 - 1, L.y - 1], [px0, L.y - 1]] : sd.s === 's' ? [[px0 - 1, L.y + L.h], [px0, L.y + L.h]] : sd.s === 'w' ? [[L.x - 1, px0 - 1], [L.x - 1, px0]] : [[L.x + L.w, px0 - 1], [L.x + L.w, px0]];
      // the passage must be rock between the lair floor and the chamber floor, with floor on both sides of it
      if (passage.some(([px, py]) => tiles[py][px] !== '#' || (horiz ? px < x || px >= x + w : py < y || py >= y + h))) continue;
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) tiles[yy][xx] = '.';
      // the chamber's floor touches the passage (its edge is the passage's far side), and the passage lies in the shared wall
      const exit = { tx: x + (w >> 1), ty: y + (h >> 1) };
      return { x, y, w, h, passage, exit };
      }
    }
  }
  return null;
}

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
  const scored = [];
  for (const i of cands) {
    const room = layout.rooms[i];
    const grown = growRoom(tiles, { x: room.x, y: room.y, w: room.w, h: room.h });
    const reach = far(i) >= LAIR.minPath ? 1 : 0; // rooms near the spawn only when nothing else is big enough
    // prefer floorgen's pick on ties so most floors keep the room the layout already chose
    const score = Math.min(area(grown), LAIR.goodArea) * 10 + reach * 100000 + (i === layout.boss.room ? 50 : 0) + Math.min(far(i), 400) / 1000;
    scored.push({ i, grown, score });
  }
  scored.sort((a, b) => b.score - a.score);
  // the best room that can also have the stairs chamber behind it; the best room alone only if none can
  let pick = null;
  for (const cand of scored) {
    const t = tiles.map((r) => r.slice());
    const g = cand.grown;
    for (let y = g.y; y < g.y + g.h; y++) for (let x = g.x; x < g.x + g.w; x++) t[y][x] = '.';
    const dr = doorTiles(t, g);
    const probe = { ...g, cx: g.x + (g.w >> 1), cy: g.y + (g.h >> 1) };
    if (carveVault(t, probe, dr)) { pick = cand; break; }
  }
  const { i, grown } = pick ?? scored[0];
  // carve: the grown rectangle becomes floor, its one-tile ring stays rock where it was rock
  for (let y = grown.y; y < grown.y + grown.h; y++) for (let x = grown.x; x < grown.x + grown.w; x++) tiles[y][x] = '.';
  const doors = doorTiles(tiles, grown);
  const cx = grown.x + (grown.w >> 1);
  const cy = grown.y + (grown.h >> 1);
  const lair = { ...grown, cx, cy, doors };
  const vault = carveVault(tiles, lair, doors); // the stairs chamber behind the lair (null only if no room has the rock for one: the stairs then stay where floorgen put them)
  // Themed clutter: the floor's own prop set (picked by tiles.js) stands in the four corners and in pairs along the long
  // walls, never within two tiles of a doorway, so the room reads as a place of its own and the boss still has open floor.
  const spots = [[1, 1], [grown.w - 2, 1], [1, grown.h - 2], [grown.w - 2, grown.h - 2]];
  for (const q of [0.28, 0.72]) for (const row of [1, grown.h - 2]) spots.push([Math.round((grown.w - 1) * q), row]);
  for (const [dx, dy] of spots) {
    const x = grown.x + dx;
    const y = grown.y + dy;
    if (doors.some(([a, b]) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2)) continue;
    if (vault && vault.passage.some(([a, b]) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2)) continue; // keep the way to the stairs clear
    tiles[y][x] = 'o';
  }
  const rows = tiles.map((r) => r.join(''));
  const rooms = layout.rooms.map((r, k) => (k === i ? { ...r, ...grown, cx, cy, style: 'lair' } : r)); // so its floor gets the room decals
  return {
    ...layout,
    tiles: rows,
    rooms,
    exit: vault ? vault.exit : layout.exit, // the way down is in the chamber, behind the boss
    boss: { tx: cx, ty: cy, room: i },
    lair: { ...lair, vault },
    lairSteps: stepsFrom(tiles, cx, cy).dist, // walking steps to the lair from every open tile (-1: rock), for the trail that leads to it
    lairCorridor: corridorMask(tiles, vault ? [...rooms, vault] : rooms), // 1 on open tiles outside every room: the corridors glow brighter
  };
}
