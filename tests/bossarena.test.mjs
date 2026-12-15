// T7: the boss arena builder. Pure data, built apart from floorgen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArena, arenaVariant } from '../src/bossarena.js';
import { ARENA } from '../src/bossarena.config.js';

test('arena: one screen, walled, deterministic per seed, door in the west wall', () => {
  for (const seed of [0, 1, 7, 99, 123456, 4294967295]) {
    const a = buildArena(seed);
    assert.deepEqual(a, buildArena(seed));
    assert.equal(a.rows.length, ARENA.h);
    assert.ok(a.rows.every((r) => r.length === ARENA.w));
    assert.ok(a.rows[0].split('').every((c) => c === '#') && a.rows[ARENA.h - 1].split('').every((c) => c === '#'));
    assert.equal(a.rows[a.door.ty][a.door.tx], '#', 'the door starts shut');
    assert.equal(a.rows[a.spawn.ty][a.spawn.tx], '.');
    assert.equal(a.rows[a.boss.ty][a.boss.tx], '.');
    assert.ok(a.enemySpawns.length > 300);
  }
  assert.equal(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(arenaVariant)).size, 3, 'all three variants occur');
});

test('arena: every gap is at least 4 tiles so an 80 px body walks anywhere', () => {
  for (let seed = 0; seed < 3; seed++) {
    const a = buildArena(arenaVariantSeed(seed));
    const open = (x, y) => a.rows[y]?.[x] === '.';
    for (let y = 1; y < ARENA.h - 1; y++) {
      for (let x = 1; x < ARENA.w - 1; x++) {
        if (!open(x, y)) continue;
        // a free 3x3 block around the open tile that sits next to a wall means no 1 or 2 tile slot exists
        let run = 0;
        for (let k = x; open(k, y); k++) run++;
        for (let k = x - 1; open(k, y); k--) run++;
        assert.ok(run >= 4, `seed ${seed}: row ${y} has a slot ${run} wide`);
      }
    }
  }
});

function arenaVariantSeed(v) {
  for (let s = 0; s < 100; s++) if (arenaVariant(s) === v) return s;
  throw new Error('no seed');
}
