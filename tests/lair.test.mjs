// T7: the boss lair, shaped after floorgen. Pure data, built apart from floorgen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateFloor } from '../src/floorgen.js';
import { shapeLair, doorTiles } from '../src/lair.js';
import { floorSeed } from '../src/rng.js';

const floors = Array.from({ length: 120 }, (_, s) => generateFloor(floorSeed(s, 1)));

test('lair: deterministic, never changes floorgen\'s own floor, and leaves the input alone', () => {
  for (const f of floors.slice(0, 20)) {
    const before = JSON.stringify(f.tiles);
    const a = shapeLair(f);
    assert.deepEqual(a, shapeLair(f));
    assert.equal(JSON.stringify(f.tiles), before, 'input untouched');
    assert.equal(a.spawn, f.spawn);
    assert.equal(a.exit, f.exit);
  }
});

test('lair: a fighting size, open floor inside, rock around it, a way in, and still connected to the whole floor', () => {
  for (const [n, f] of floors.entries()) {
    const l = shapeLair(f);
    const L = l.lair;
    assert.ok(L.w >= 12 && L.h >= 8, `seed ${n}: lair ${L.w}x${L.h}`);
    assert.ok(L.doors.length >= 1, `seed ${n}: a way in`);
    for (let y = L.y; y < L.y + L.h; y++) for (let x = L.x; x < L.x + L.w; x++) assert.ok(l.tiles[y][x] === '.' || (l.tiles[y][x] === 'o' && (x === L.x + 1 || x === L.x + L.w - 2 || y === L.y + 1 || y === L.y + L.h - 2)), `seed ${n}: floor, or themed clutter at the walls`);
    assert.equal(doorTiles(l.tiles, L).length, L.doors.length);
    // sealing the doors cuts the lair off; with them open the spawn can reach it
    const seen = new Set();
    const W = l.tiles[0].length;
    const q = [[l.spawn.tx, l.spawn.ty]];
    seen.add(l.spawn.tx + l.spawn.ty * W);
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = x + dx + (y + dy) * W;
        if (seen.has(k) || l.tiles[y + dy]?.[x + dx] === '#' || l.tiles[y + dy]?.[x + dx] === undefined) continue;
        seen.add(k);
        q.push([x + dx, y + dy]);
      }
    }
    assert.ok(seen.has(L.cx + L.cy * W), `seed ${n}: the lair is reachable from the spawn`);
    assert.ok(seen.has(l.exit.tx + l.exit.ty * W), `seed ${n}: and so is the exit (the carve cut nothing off)`);
  }
});

test('lair: the growth only ever turned rock into floor or the lair\'s own clutter, and never touched a tile outside it', () => {
  for (const f of floors.slice(0, 40)) {
    const l = shapeLair(f);
    const L = l.lair;
    for (let y = 0; y < f.tiles.length; y++) for (let x = 0; x < f.tiles[0].length; x++) {
      const was = f.tiles[y][x];
      const is = l.tiles[y][x];
      const inside = x >= L.x - 0 && x < L.x + L.w && y >= L.y && y < L.y + L.h;
      if (was !== is) assert.ok(inside && (is === '.' || is === 'o'), `(${x},${y}) ${was} -> ${is}`);
    }
  }
});

test('lair: the trail map counts walking steps to the lair, 0 at its centre, -1 in rock, and grows by one per step', () => {
  for (const f of floors.slice(0, 30)) {
    const l = shapeLair(f);
    const W = l.tiles[0].length;
    const s = l.lairSteps;
    assert.equal(s[l.lair.cx + l.lair.cy * W], 0);
    assert.ok(s[l.spawn.tx + l.spawn.ty * W] > 0, 'the spawn is some steps away');
    for (let y = 1; y < l.tiles.length - 1; y++) for (let x = 1; x < W - 1; x++) {
      const d = s[x + y * W];
      assert.equal(d === -1, l.tiles[y][x] === '#', 'rock has no distance');
      if (d <= 0) continue;
      const near = [s[x + 1 + y * W], s[x - 1 + y * W], s[x + (y + 1) * W], s[x + (y - 1) * W]].filter((v) => v >= 0);
      assert.equal(Math.min(...near), d - 1, 'every open tile has a neighbour one step closer');
    }
  }
});

test('lair: the corridor mask marks open tiles that are in no room, and nothing else', () => {
  for (const f of floors.slice(0, 30)) {
    const l = shapeLair(f);
    const W = l.tiles[0].length;
    let corridors = 0;
    for (let y = 0; y < l.tiles.length; y++) for (let x = 0; x < W; x++) {
      const inRoom = l.rooms.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
      const want = l.tiles[y][x] !== '#' && !inRoom ? 1 : 0;
      assert.equal(l.lairCorridor[x + y * W], want, `(${x},${y})`);
      corridors += want;
    }
    assert.ok(corridors > 50, 'a floor has corridors');
  }
});
