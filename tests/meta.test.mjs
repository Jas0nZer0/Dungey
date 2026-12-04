// 0.2.0 P1: run rules from the skill tree, the run timer, and embers earned during a run.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { TILE, STEP } from '../src/config.js';
import { player } from '../src/entities.js';
import {
  game, resetGame, spawnEnemy, spawnBoss, updateGame, descend, endRun, timeLeft, runSummary,
} from '../src/game.js';
import { FULL, rulesFrom, MAX_HOURGLASS } from '../src/meta.js';
import { HOURGLASS, EMBERS } from '../src/meta.config.js';

const run = (ticks) => { for (let i = 0; i < ticks; i++) updateGame(STEP); };

function arena(rules) {
  resetGame({ arena: true, rules });
  game.spawnCd = 1e9; // no random spawns
  game.hp = 1e6; // nothing in these tests should end the run by damage
  player.x = 4.5 * TILE;
  player.y = 12.5 * TILE;
}

// Kill one enemy in place and let reapDead count it.
function kill(e) {
  e.hp = 0;
  updateGame(STEP);
}

beforeEach(() => arena(FULL));

// ---------- rules ----------

test('rules: nothing bought is a 20 s run with no overtime', () => {
  assert.deepEqual(rulesFrom({}), { timeLimit: 20, overtime: false, emberMul: 1 });
  assert.deepEqual(rulesFrom(), rulesFrom({}));
  assert.equal(HOURGLASS[0], 20);
});

test('rules: each Hourglass rank raises the timer, ending at 10:00', () => {
  for (let r = 1; r <= MAX_HOURGLASS; r++) assert.ok(rulesFrom({ hourglass: r }).timeLimit > rulesFrom({ hourglass: r - 1 }).timeLimit);
  assert.equal(rulesFrom({ hourglass: MAX_HOURGLASS }).timeLimit, 600);
});

test('rules: Overtime only counts with the last Hourglass rank', () => {
  assert.equal(rulesFrom({ overtime: 1 }).overtime, false);
  assert.equal(rulesFrom({ hourglass: MAX_HOURGLASS - 1, overtime: 1 }).overtime, false);
  assert.equal(rulesFrom({ hourglass: MAX_HOURGLASS, overtime: 1 }).overtime, true);
});

test('rules: bad and out-of-range ranks clamp, unknown ids are ignored', () => {
  assert.equal(rulesFrom({ hourglass: 99 }).timeLimit, 600);
  assert.equal(rulesFrom({ hourglass: -3 }).timeLimit, 20);
  assert.equal(rulesFrom({ hourglass: 'x', nonsense: 4 }).timeLimit, 20);
  assert.equal(rulesFrom({ kindling: 2.9 }).emberMul, 1 + 2 * EMBERS.kindlingPerRank);
  assert.equal(rulesFrom({ kindling: 50 }).emberMul, 1 + 3 * EMBERS.kindlingPerRank);
});

test('rules: FULL is the 0.1.1 run shape (10:00, then overtime) and is the default', () => {
  assert.equal(FULL.timeLimit, 600);
  assert.equal(FULL.overtime, true);
  resetGame({ arena: true });
  assert.equal(game.rules, FULL);
});

// ---------- the timer ----------

test('timer: the run ends exactly at the limit with endReason time', () => {
  arena(rulesFrom({}));
  run(Math.round(19.5 / STEP));
  assert.equal(game.state, 'playing');
  assert.ok(timeLeft() > 0.4 && timeLeft() < 0.6);
  run(60);
  assert.equal(game.state, 'dead');
  assert.equal(game.endReason, 'time');
  assert.equal(game.time, 20);
  assert.equal(timeLeft(), 0);
  assert.equal(runSummary().endReason, 'time');
});

test('timer: it keeps running while a pick is open, and a pick does not survive the end', () => {
  arena(rulesFrom({}));
  game.time = 19.9;
  game.pick = { reason: 'level', options: [], timeLeft: 100 };
  run(10);
  assert.equal(game.endReason, 'time');
  assert.equal(game.pick, null);
});

test('timer: with Overtime the run goes on past the limit', () => {
  arena({ timeLimit: 1, overtime: true, emberMul: 1 });
  run(Math.round(2 / STEP));
  assert.equal(game.state, 'playing');
  assert.equal(timeLeft(), 0);
});

test('timer: under FULL rules a run is still playing after 10:00', () => {
  game.time = 600.5;
  run(5);
  assert.equal(game.state, 'playing');
});

test('end reasons: death and quit', () => {
  game.hp = 1;
  game.iframes = 0;
  const e = spawnEnemy(player.x, player.y);
  e.attackCd = 0;
  run(30);
  assert.equal(game.state, 'dead');
  assert.equal(game.endReason, 'death');
  arena(FULL);
  endRun('quit');
  assert.equal(game.endReason, 'quit');
  endRun('time'); // ignored once the run is over
  assert.equal(game.endReason, 'quit');
});

// ---------- embers ----------

test('embers: kills pay by type, minions pay nothing', () => {
  for (const [type, pay] of Object.entries(EMBERS.perKill)) {
    arena(FULL);
    kill(spawnEnemy(20 * TILE, 20 * TILE, type));
    assert.equal(game.embers, pay, type);
  }
  arena(FULL);
  const m = spawnEnemy(20 * TILE, 20 * TILE);
  m.owner = { minions: 1 };
  kill(m);
  assert.equal(game.kills, 1);
  assert.equal(game.embers, 0);
});

test('embers: the boss pays its own amount', () => {
  kill(spawnBoss(20 * TILE, 20 * TILE));
  assert.equal(game.embers, EMBERS.boss);
});

test('embers: past the timer (Overtime) they count double', () => {
  arena({ timeLimit: 1, overtime: true, emberMul: 1 });
  kill(spawnEnemy(20 * TILE, 20 * TILE));
  assert.equal(game.embers, 1);
  game.time = 2;
  kill(spawnEnemy(20 * TILE, 20 * TILE));
  assert.equal(game.embers, 1 + EMBERS.overtimeMul);
});

test('embers: Kindling multiplies, and the summary floors the total', () => {
  arena(rulesFrom({ kindling: 3 }));
  kill(spawnEnemy(20 * TILE, 20 * TILE, 'swarmer'));
  assert.ok(Math.abs(game.embers - 0.5 * 1.3) < 1e-9);
  assert.equal(runSummary().embers, 0);
});

test('embers: reaching a new floor pays perFloor', () => {
  resetGame({ seed: 7 });
  descend();
  assert.equal(game.floor, 2);
  assert.equal(game.embers, EMBERS.perFloor);
});
