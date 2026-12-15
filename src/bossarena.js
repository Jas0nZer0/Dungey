// The boss arena (T7): one screen-sized room, built apart from floorgen.js so seeds and floors never change.
// Pure data, no RNG module: the variant comes from a hash of the floor seed, so a seed always gives the same room.
// Rows use the same tile letters as every map: '#' wall, '.' floor. The door is a wall tile in the west wall
// while the fight runs; opening it turns that tile into floor and the player leaves through it.
import { ARENA } from './bossarena.config.js';

const { w: W, h: H } = ARENA;

// Pillar sets (top-left tile of 2x2 blocks). Every gap between pillars and walls is at least 4 tiles so
// a boss body of up to 80 px (2.5 tiles) walks between them.
const VARIANTS = [
  [[9, 4], [9, 11], [19, 4], [19, 11]],
  [[10, 7], [20, 7], [15, 3], [15, 12]],
  [[8, 3], [8, 12], [21, 3], [21, 12]],
];

export function arenaVariant(seed) {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) % VARIANTS.length;
}

export function buildArena(seed) {
  const grid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.')));
  for (const [px, py] of VARIANTS[arenaVariant(seed)]) for (let y = py; y < py + 2; y++) for (let x = px; x < px + 2; x++) grid[y][x] = '#';
  const door = { tx: 0, ty: ARENA.doorY };
  const spawn = { tx: 2, ty: ARENA.doorY };
  const boss = { tx: W - 6, ty: ARENA.doorY };
  const enemySpawns = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (grid[y][x] === '.') enemySpawns.push([x, y]);
  return {
    rows: grid.map((r) => r.join('')), width: W, height: H, door, spawn, boss, enemySpawns,
  };
}
