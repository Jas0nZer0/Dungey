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
  assert.deepEqual(rulesFrom({}), { timeLimit: 20, overtime: false, emberMul: 1, map: false, pullRadius: 0 });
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

test('timer: it is paused while a pick is open, and runs out once the pick is made', () => {
  arena(rulesFrom({}));
  game.time = 19.9;
  game.pick = { reason: 'level', options: [], timeLeft: 100 };
  run(60);
  assert.equal(game.state, 'playing');
  assert.equal(game.time, 19.9);
  game.pick = null;
  run(10);
  assert.equal(game.endReason, 'time');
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

// ---------- storage v2: the bank, ranks and the v1 migration ----------

import * as S from '../src/storage.js';

function stub(items = {}) {
  const store = { ...items };
  return {
    store,
    getItem: (k) => (k in store ? store[k] : null),
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; },
  };
}

// A save exactly as 0.1.1 wrote it.
const V1_SAVE = {
  v: 1,
  best: { score: 4321, time: 612.5, kills: 288 },
  runs: [
    { time: 612.5, kills: 288, score: 4321, floor: 3, overtime: true, seed: 99 },
    { time: 301, kills: 120, score: 1500, floor: 2, overtime: false, seed: 5 },
  ],
  settings: { master: 0.4, music: 0.2, sfx: 0.7, muted: true, fullscreen: true, shake: 0.5 },
  hintSeen: true,
};

test('storage v2: a version 1 save migrates with nothing lost', () => {
  const backing = stub({ 'dungey.v1': JSON.stringify(V1_SAVE) });
  const s = S.createStore({ getStorage: () => backing });
  assert.deepEqual(s.data.best, { ...V1_SAVE.best, embers: 0 });
  assert.deepEqual(s.settings, V1_SAVE.settings);
  assert.equal(s.data.hintSeen, true);
  assert.equal(s.data.runs.length, 2);
  for (let i = 0; i < 2; i++) {
    const { embers, timeUp, ...old } = s.data.runs[i];
    assert.deepEqual(old, V1_SAVE.runs[i]);
    assert.equal(embers, 0);
    assert.equal(timeUp, false);
  }
  assert.equal(s.data.embers, 0);
  assert.equal(s.data.lifetimeEmbers, 0);
  assert.deepEqual(s.data.ranks, {});
  // the first save writes version 2 under the same key, still holding the old data
  s.markHintSeen();
  s.updateSettings({ sfx: 0.6 });
  const saved = JSON.parse(backing.store['dungey.v1']);
  assert.equal(saved.v, 2);
  assert.deepEqual(saved.best, { ...V1_SAVE.best, embers: 0 });
  assert.equal(saved.runs.length, 2);
  // and it reads back the same
  const again = S.createStore({ getStorage: () => backing });
  assert.deepEqual(again.data.best, { ...V1_SAVE.best, embers: 0 });
  assert.equal(again.settings.sfx, 0.6);
});

test('storage v2: a run banks its embers; buying a rank spends them and persists', () => {
  const backing = stub();
  const s = S.createStore({ getStorage: () => backing });
  s.recordRun({ time: 20, kills: 9, score: 30, floor: 1, seed: 1, embers: 14, timeUp: true });
  assert.equal(s.data.embers, 14);
  assert.equal(s.data.runs[0].timeUp, true);
  assert.equal(s.buyRank('hourglass', 10), true);
  assert.equal(s.buyRank('hourglass', 25), false, 'too poor: nothing changes');
  assert.equal(s.data.embers, 4);
  assert.equal(s.rank('hourglass'), 1);
  assert.equal(s.rank('shooters'), 0);
  s.recordRun({ time: 30, kills: 20, score: 60, floor: 1, seed: 2, embers: 21 });
  assert.equal(s.data.lifetimeEmbers, 35);
  const again = S.createStore({ getStorage: () => backing });
  assert.equal(again.data.embers, 25);
  assert.equal(again.rank('hourglass'), 1);
  assert.equal(again.data.lifetimeEmbers, 35);
});

test('storage v2: bad bank and rank data is cleaned on read', () => {
  const raw = {
    v: 2,
    embers: -5,
    lifetimeEmbers: 'lots',
    ranks: { hourglass: 3.7, kindling: -1, 'Bad Id': 2, __proto__x: 1, toolong_id_that_goes_on_and_on: 1, lore: 'x', whetstone: 1e9 },
  };
  const s = S.createStore({ getStorage: () => stub({ 'dungey.v1': JSON.stringify(raw) }) });
  assert.equal(s.data.embers, 0);
  assert.equal(s.data.lifetimeEmbers, 0);
  assert.deepEqual(s.data.ranks, { hourglass: 3, whetstone: 99, skilltree: 1 }, 'a save that owns ranks gets the later root node free');
  assert.equal(s.buyRank('Bad Id', 0), false);
});

test('0.2.0 owner pass: floors show once FLOOR 2 is owned; most embers is a best, taken from old runs', async () => {
  const T = await import('../src/tree.js');
  assert.equal(T.floorsShown({}), false);
  assert.equal(T.floorsShown({ stairs: 1 }), false);
  assert.equal(T.floorsShown({ floor2: 1 }), true);
  const run = (embers) => ({ time: 30, kills: 1, score: 5, floor: 1, seed: 1, embers });
  const backing = stub({ 'dungey.v1': JSON.stringify({ v: 2, best: { score: 5, time: 30, kills: 1 }, runs: [run(12), run(40)] }) });
  const s = S.createStore({ getStorage: () => backing });
  assert.equal(s.data.best.embers, 40);
  assert.deepEqual(s.recordRun(run(41)), { score: false, time: false, kills: false, embers: true });
  assert.equal(s.data.best.embers, 41);
});
