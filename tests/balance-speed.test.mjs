// Cleanup item 4: late-game walkers keep a clear margin under the player's speed. Charges are the
// only thing allowed to be faster, and only after a telegraph (that rule is tested in enemies.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';

const { PLAYER_SPEED } = await import('../src/config.js');
const { MAX_WALK_SPEED, ENEMIES } = await import('../src/enemies.config.js');
const { DIFFICULTY } = await import('../src/difficulty.config.js');
const { directorAt } = await import('../src/director.js');
const { makeEnemy } = await import('../src/enemies.js');

test('walker speed cap and director speed max leave a margin under the player', () => {
  assert.ok(MAX_WALK_SPEED <= PLAYER_SPEED * 0.85 + 1e-9, `cap ${MAX_WALK_SPEED}`);
  assert.ok(DIFFICULTY.enemySpeed.max <= PLAYER_SPEED * 0.8, `director max ${DIFFICULTY.enemySpeed.max}`);
});

test('at any run time, depth or overtime, every enemy type walks at least 15% slower than the player', () => {
  for (const t of [0, 300, 600, 1200, 3600, 20000]) {
    const base = directorAt(t);
    for (const type of Object.keys(ENEMIES)) {
      const e = makeEnemy(type, 100, 100, base);
      assert.ok(e.speed <= PLAYER_SPEED * 0.85 + 1e-9, `${type} at ${t}s walks ${e.speed.toFixed(1)} px/s`);
    }
  }
});
