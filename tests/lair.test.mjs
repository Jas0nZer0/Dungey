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
    for (let y = L.y; y < L.y + L.h; y++) for (let x = L.x; x < L.x + L.w; x++) assert.equal(l.tiles[y][x], '.', `seed ${n}: clutter cleared`);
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

test('lair: the growth only ever turned rock into floor, and clutter inside the lair into floor', () => {
  for (const f of floors.slice(0, 40)) {
    const l = shapeLair(f);
    for (let y = 0; y < f.tiles.length; y++) for (let x = 0; x < f.tiles[0].length; x++) {
      const was = f.tiles[y][x];
      const is = l.tiles[y][x];
      if (was !== is) assert.ok((was === '#' || was === 'o') && is === '.', `(${x},${y}) ${was} -> ${is}`);
    }
  }
});
