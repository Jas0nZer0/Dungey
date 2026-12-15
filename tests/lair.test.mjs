// T7: the boss lair and the stairs chamber behind it, shaped after floorgen. Pure data, built apart from floorgen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateFloor } from '../src/floorgen.js';
import { shapeLair, doorTiles } from '../src/lair.js';
import { floorSeed } from '../src/rng.js';

const floors = Array.from({ length: 120 }, (_, s) => generateFloor(floorSeed(s, 1)));
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

// The tiles reachable from `from` over everything that is not rock.
function reach(l, from, open = []) {
  const W = l.tiles[0].length;
  const seen = new Set([from.tx + from.ty * W]);
  const q = [[from.tx, from.ty]];
  const opened = new Set(open.map(([x, y]) => x + y * W));
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = nx + ny * W;
      const t = l.tiles[ny]?.[nx];
      if (seen.has(k) || t === undefined || (t === '#' && !opened.has(k))) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

test('lair: deterministic, never changes floorgen\'s own floor, and leaves the input alone', () => {
  for (const f of floors.slice(0, 20)) {
    const before = JSON.stringify(f.tiles);
    const a = shapeLair(f);
    assert.deepEqual(a, shapeLair(f));
    assert.equal(JSON.stringify(f.tiles), before, 'input untouched');
    assert.equal(a.spawn, f.spawn);
  }
});

test('lair: a fighting size, open floor inside, rock around it, a way in, and reachable from the spawn', () => {
  for (const [n, f] of floors.entries()) {
    const l = shapeLair(f);
    const L = l.lair;
    assert.ok(L.w >= 12 && L.h >= 8, `seed ${n}: lair ${L.w}x${L.h}`);
    assert.ok(L.doors.length >= 1, `seed ${n}: a way in`);
    for (let y = L.y; y < L.y + L.h; y++) for (let x = L.x; x < L.x + L.w; x++) assert.ok(l.tiles[y][x] === '.' || (l.tiles[y][x] === 'o' && (x === L.x + 1 || x === L.x + L.w - 2 || y === L.y + 1 || y === L.y + L.h - 2)), `seed ${n}: floor, or themed clutter at the walls`);
    assert.equal(doorTiles(l.tiles, L).length, L.doors.length);
    assert.ok(reach(l, l.spawn).has(L.cx + L.cy * l.tiles[0].length), `seed ${n}: the lair is reachable from the spawn`);
  }
});

test('stairs chamber: every floor has one behind the lair, the stairs are in it, and it cannot be reached until its passage opens', () => {
  for (const [n, f] of floors.entries()) {
    const l = shapeLair(f);
    const L = l.lair;
    const V = L.vault;
    assert.ok(V, `seed ${n}: a chamber`);
    assert.ok(V.w >= 4 && V.h >= 4 && V.w * V.h >= 20, `seed ${n}: chamber ${V.w}x${V.h}`);
    assert.deepEqual(l.exit, V.exit, 'the stairs are in the chamber');
    assert.ok(inRect(V, l.exit.tx, l.exit.ty));
    assert.equal(l.tiles[l.exit.ty][l.exit.tx], '.', 'on open floor');
    for (let y = V.y; y < V.y + V.h; y++) for (let x = V.x; x < V.x + V.w; x++) assert.equal(l.tiles[y][x], '.');
    for (const [x, y] of V.passage) assert.equal(l.tiles[y][x], '#', 'the passage is rock until the boss dies');
    // a ring of rock all round the chamber, except the passage itself
    for (let y = V.y - 1; y <= V.y + V.h; y++) for (let x = V.x - 1; x <= V.x + V.w; x++) {
      if (inRect(V, x, y) || V.passage.some(([a, b]) => a === x && b === y)) continue;
      assert.equal(l.tiles[y][x], '#', `seed ${n}: (${x},${y}) beside the chamber is rock`);
    }
    // the passage lies in the lair's own wall, with lair floor on one side and chamber floor on the other
    for (const [x, y] of V.passage) {
      const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]);
      assert.ok(sides.some(([a, b]) => inRect(L, a, b)), 'next to the lair');
      assert.ok(sides.some(([a, b]) => inRect(V, a, b)), 'and to the chamber');
    }
    assert.ok(V.passage.every(([x, y]) => !L.doors.some(([a, b]) => a === x && b === y)), 'not a doorway');
    // sealed: nothing walks in from the spawn; opened: the stairs are reachable, and only through the lair
    const W = l.tiles[0].length;
    assert.ok(!reach(l, l.spawn).has(l.exit.tx + l.exit.ty * W), `seed ${n}: the stairs are unreachable while the boss lives`);
    assert.ok(reach(l, l.spawn, V.passage).has(l.exit.tx + l.exit.ty * W), `seed ${n}: and reachable once the passage opens`);
    const seal = reach(l, l.spawn).size;
    assert.ok(seal > 500, 'the rest of the floor is still one connected piece');
  }
});

test('lair: the carve only ever turned rock into floor, or clutter at the lair walls, inside the lair or the chamber', () => {
  for (const f of floors.slice(0, 40)) {
    const l = shapeLair(f);
    const L = l.lair;
    const V = L.vault;
    for (let y = 0; y < f.tiles.length; y++) for (let x = 0; x < f.tiles[0].length; x++) {
      const was = f.tiles[y][x];
      const is = l.tiles[y][x];
      if (was !== is) assert.ok((inRect(L, x, y) || (V && inRect(V, x, y))) && (is === '.' || is === 'o'), `(${x},${y}) ${was} -> ${is}`);
    }
  }
});

test('lair: the trail map counts walking steps to the lair, 0 at its centre, -1 in rock and in the sealed chamber, and grows by one per step', () => {
  for (const f of floors.slice(0, 30)) {
    const l = shapeLair(f);
    const W = l.tiles[0].length;
    const s = l.lairSteps;
    const V = l.lair.vault;
    assert.equal(s[l.lair.cx + l.lair.cy * W], 0);
    assert.ok(s[l.spawn.tx + l.spawn.ty * W] > 0, 'the spawn is some steps away');
    for (let y = 1; y < l.tiles.length - 1; y++) for (let x = 1; x < W - 1; x++) {
      const d = s[x + y * W];
      assert.equal(d === -1, l.tiles[y][x] === '#' || inRect(V, x, y), 'rock and the sealed chamber have no distance');
      if (d <= 0) continue;
      const near = [s[x + 1 + y * W], s[x - 1 + y * W], s[x + (y + 1) * W], s[x + (y - 1) * W]].filter((v) => v >= 0);
      assert.equal(Math.min(...near), d - 1, 'every open tile has a neighbour one step closer');
    }
  }
});

test('lair: the corridor mask marks open tiles that are in no room (the lair and the chamber count as rooms), and nothing else', () => {
  for (const f of floors.slice(0, 30)) {
    const l = shapeLair(f);
    const W = l.tiles[0].length;
    const V = l.lair.vault;
    let corridors = 0;
    for (let y = 0; y < l.tiles.length; y++) for (let x = 0; x < W; x++) {
      const inRoom = l.rooms.some((r) => inRect(r, x, y)) || inRect(V, x, y);
      const want = l.tiles[y][x] !== '#' && !inRoom ? 1 : 0;
      assert.equal(l.lairCorridor[x + y * W], want, `(${x},${y})`);
      corridors += want;
    }
    assert.ok(corridors > 50, 'a floor has corridors');
  }
});
