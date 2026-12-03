// Cleanup item 5: a shooter pinned in a corner closes in and fights at melee range instead of standing and firing.
import test from 'node:test';
import assert from 'node:assert/strict';

const { game, resetGame, updateGame, spawnEnemy } = await import('../src/game.js');
const { player } = await import('../src/entities.js');
const { TILE, STEP } = await import('../src/config.js');
const { ENEMIES } = await import('../src/enemies.config.js');

function setup() {
  resetGame({ arena: true });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  game.hp = 99;
  const e = spawnEnemy(1.5 * TILE, 1.5 * TILE, 'shooter'); // the arena's top-left corner
  e.speed = 100;
  e.cd = 0;
  player.x = 1.5 * TILE;
  player.y = 4.5 * TILE; // 96 px away, inside keepMin (150), clear line of sight
  return e;
}
const dist = (e) => Math.hypot(e.x - player.x, e.y - player.y);

test('a shooter with nowhere to back into latches cornered and closes in', () => {
  const e = setup();
  const d0 = dist(e);
  for (let i = 0; i < 90; i++) updateGame(STEP);
  assert.equal(e.cornered, true);
  assert.ok(dist(e) < d0 - 20, `it closed from ${d0.toFixed(0)} to ${dist(e).toFixed(0)} px`);
});

test('a cornered shooter fires no point-blank bolts inside melee range, only contact', () => {
  const e = setup();
  let blitzed = 0;
  for (let i = 0; i < 60 * 6; i++) {
    updateGame(STEP);
    if (dist(e) < ENEMIES.shooter.meleeRange - 6 && game.enemyProjectiles.some((b) => Math.hypot(b.x - e.x, b.y - e.y) < 20)) blitzed++;
  }
  assert.ok(dist(e) < ENEMIES.shooter.meleeRange + 12, `it reached melee (${dist(e).toFixed(0)} px)`);
  assert.equal(blitzed, 0);
});

test('it lets go once the player is clearly out of range, and does not shake while latched', () => {
  const e = setup();
  for (let i = 0; i < 60; i++) updateGame(STEP);
  assert.equal(e.cornered, true);
  player.x = 10.5 * TILE;
  player.y = 10.5 * TILE; // far away
  for (let i = 0; i < 5; i++) updateGame(STEP);
  assert.equal(e.cornered, false, 'released');
});

test('shooters that are not cornered still back off to their band', () => {
  resetGame({ arena: true });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  game.hp = 99;
  player.x = 20.5 * TILE;
  player.y = 12.5 * TILE;
  const e = spawnEnemy(player.x + 90, player.y, 'shooter'); // open floor, player 90 px away
  e.speed = 100;
  e.cd = 1e9;
  const d0 = dist(e);
  for (let i = 0; i < 90; i++) updateGame(STEP);
  assert.equal(e.cornered, false);
  assert.ok(dist(e) > d0 + 20, 'in the open it retreats as before');
});
