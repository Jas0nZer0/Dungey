// T7: the arena bosses. One block per boss; the Keep's warden first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, STEP } from '../src/config.js';
import { BOSSES, bossDef } from '../src/enemies.config.js';
import { BOSS_SLOTS } from '../src/art.config.js';
import * as D from '../src/art/data.js';
import { BOSS_DESIGNS, BOSS_CANVAS } from '../src/art/bosses.js';
import { player } from '../src/entities.js';
import { isFloor } from '../src/map.js';
import { game, resetGame, updateGame, spawnEnemy } from '../src/game.js';

const run = (ticks, each) => { for (let i = 0; i < ticks; i++) { updateGame(STEP); if (each) each(i); } };
const secs = (s) => Math.round(s / STEP);
const THEMES = ['keep', 'sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell'];

// Walk into the boss lair: leaves the player in the sealed room with the boss awake.
function toArena(seed = 5) {
  resetGame({ seed });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  const r = game.layout.lair;
  player.x = (r.x + 3.5) * TILE;
  player.y = (r.cy + 0.5) * TILE;
  run(secs(0.3));
  assert.ok(game.arena && game.boss, 'locked in with the boss');
  game.iframes = 0;
  game.grace = 0;
  return game.boss;
}

test('T7: every theme has a boss definition (the Keep warden until its own exists), at most 80 px, and its rig fits the size rules', () => {
  for (const id of THEMES) {
    const def = bossDef(id);
    assert.ok(def.size >= 60 && def.size <= 80, `${id}: hitbox 60 to 80 px`);
    const design = D.bossDesignOf(id);
    let x0 = 99; let y0 = 99; let x1 = 0; let y1 = 0;
    for (const [name, slot] of Object.entries(BOSS_SLOTS)) {
      const p = design.parts[name];
      assert.ok(p.rows.length <= slot.h && p.rows.every((r) => r.length <= slot.w), `${id}: ${name} fits its atlas slot`);
      x0 = Math.min(x0, p.ox); y0 = Math.min(y0, p.oy);
      x1 = Math.max(x1, p.ox + Math.max(...p.rows.map((r) => r.length))); y1 = Math.max(y1, p.oy + p.rows.length);
    }
    assert.ok(x1 <= BOSS_CANVAS.w && y1 <= BOSS_CANVAS.h, `${id}: inside the 44x48 canvas`);
    assert.ok((x1 - x0) * 2 <= def.size + 8, `${id}: at most hitbox + 8 wide (${(x1 - x0) * 2} px)`);
    const tall = (y1 - y0) * 2;
    assert.ok(tall >= 84 && tall <= 96, `${id}: about three times a regular mob (${tall} px tall)`);
    for (const piv of ['body', 'offhand', 'weapon']) assert.equal(design.pivots[piv].length, 2);
    for (const attack of def.attacks.flat()) assert.ok(def[attack].windup > 0.5, `${id}: ${attack} has a tell of at least half a second`);
    assert.equal(def.looks.length, 3, `${id}: a look per phase`);
  }
  assert.deepEqual(Object.keys(BOSS_DESIGNS.keep.parts).sort(), Object.keys(BOSS_SLOTS).sort());
});

test('T7: in the arena the boss has its definition (80 px body), wakes, and never leaves the lair', () => {
  const b = toArena();
  assert.equal(b.def, BOSSES.keep);
  assert.equal(b.w, 80);
  const r = game.layout.lair;
  const minions = () => game.enemies.filter((e) => e !== b);
  run(secs(40), () => {
    game.hp = 99;
    game.iframes = 1e9;
    assert.ok(b.x > r.x * TILE && b.x < (r.x + r.w) * TILE && b.y > r.y * TILE && b.y < (r.y + r.h) * TILE, 'inside the lair walls');
    assert.ok(isFloor(Math.floor(b.x / TILE), Math.floor(b.y / TILE)), 'on open floor');
  });
  assert.ok(game.enemies.includes(b));
  assert.ok(minions().every((e) => e.owner === b), 'only its own minions share the room');
});

test('T7 warden: every attack has a tell, and no damage lands before the windup ends', () => {
  const b = toArena();
  game.rng = () => 0.5;
  const seen = new Set();
  let dmgBeforeStrike = 0;
  for (let t = 0; t < secs(90) && seen.size < 5; t++) {
    const hp0 = game.hp;
    game.iframes = 0;
    player.x = b.x - 110; // inside the sweep, slam and charge ranges, so every attack is eligible
    player.y = b.y;
    game.hp = 50;
    const wasTell = b.state === 'windup';
    updateGame(STEP);
    if (b.state === 'windup' && b.tell) seen.add(b.attack);
    if (wasTell && b.state === 'windup' && game.hp < 50) dmgBeforeStrike++;
    b.hp = Math.max(b.hp, b.maxHp * 0.6);
    void hp0;
  }
  assert.equal(dmgBeforeStrike, 0, 'a windup never hurts');
  for (const a of ['fan', 'sweep', 'slam']) assert.ok(seen.has(a), `${a} shows a tell`);
});

test('T7 warden: the sweep hits only inside its cone', () => {
  const b = toArena();
  const B = b.def;
  const strike = (dx, dy) => { // the player's offset from the boss, in px
    game.iframes = 0;
    game.grace = 0;
    game.hp = 50;
    b.state = 'windup'; b.attack = 'sweep'; b.tell = 'sweep'; b.tellMax = 1; b.stateT = 0; b.aim = 0; b.invuln = false;
    b.x = (game.layout.lair.cx + 0.5) * TILE; b.y = (game.layout.lair.cy + 0.5) * TILE;
    player.x = b.x + dx; player.y = b.y + dy;
    updateGame(STEP);
    return game.hp < 50;
  };
  assert.ok(strike(100, 0), 'in front, in reach');
  assert.ok(!strike(B.sweep.radius + 60, 0), 'in front, out of reach');
  assert.ok(!strike(-100, 0), 'behind it');
  assert.ok(!strike(0, 110), 'beside it, outside the cone');
});

test('T7 warden: in its last phase it calls a bigger wave, capped, and its minions give no XP', () => {
  const b = toArena();
  b.hp = b.maxHp * 0.2;
  b.phase = 3;
  b.state = 'windup'; b.attack = 'summon'; b.tell = 'summon'; b.tellMax = 1; b.stateT = 0;
  b.invuln = false;
  run(2);
  const kids = game.enemies.filter((e) => e.owner === b);
  assert.ok(kids.length >= 10 && kids.length <= b.def.summon.maxMinions, `${kids.length} minions: a big wave`);
  assert.ok(kids.every((m) => m.w <= 30), 'minions keep the 30 px cap');
  void spawnEnemy;
});

test('T7: every theme sheet carries the same big:* keys', async () => {
  const { installFakeCanvas } = await import('./helpers/fake-canvas.mjs');
  const fake = installFakeCanvas();
  const Sheet = await import('../src/art/sheet.js');
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const lay = Sheet.layout();
  const keys = Object.keys(lay.rects).filter((k) => k.startsWith('big:'));
  assert.equal(keys.length, 12, '6 parts, each with a flash silhouette');
  for (const id of THEMES) assert.ok(art.rawPixels(id).data.length > 0);
});

test('T7: the doors close and open on a clock: gates land after LAIR.doorClose with one thump, and let go after the boss dies', async () => {
  const { on } = await import('../src/fx.js');
  const { LAIR } = await import('../src/lair.config.js');
  let thumps = 0;
  on('slam', () => { thumps++; });
  const b = toArena();
  assert.ok(game.lairFx && !game.lairFx.landed && game.lairFx.endT === null, 'the gates start to drop at the lock');
  assert.equal(game.lairFx.rect, game.layout.lair);
  const t0 = game.lairFx.t0;
  while (game.time - t0 < LAIR.doorClose - 0.1) updateGame(STEP);
  assert.ok(!game.lairFx.landed, 'still falling');
  thumps = 0;
  run(secs(0.3));
  assert.ok(game.lairFx.landed, 'landed');
  assert.ok(game.time - t0 >= LAIR.doorClose);
  assert.equal(thumps, 1, 'one thump, when they land');
  b.hp = 0;
  run(2);
  assert.ok(game.lairFx && game.lairFx.endT !== null, 'the boss died: the gates start to rise');
  game.pick = null;
  game.pickQueue.length = 0;
  run(secs(LAIR.release + 0.3));
  assert.equal(game.lairFx, null, 'and the lair lets go');
});

test('T7: the stairs are hidden in a chamber behind the lair: sealed while the boss lives, open to walk to once it dies', async () => {
  const { createFlowField } = await import('../src/flowfield.js');
  const { mapWidth, mapHeight } = await import('../src/map.js');
  const b = toArena(7);
  const V = game.layout.lair.vault;
  const ex = game.layout.exit;
  assert.ok(V && ex.tx >= V.x && ex.tx < V.x + V.w, 'the stairs are in the chamber');
  const ff = createFlowField();
  ff.rebuild(mapWidth, mapHeight, Math.floor(player.x / TILE), Math.floor(player.y / TILE));
  assert.equal(ff.at(ex.tx, ex.ty), -1, 'nothing can walk to the stairs from the lair while the boss lives');
  for (const [x, y] of V.passage) assert.ok(!isFloor(x, y), 'the passage is wall');
  assert.equal(game.exitUnlocked, false);
  b.hp = 0;
  run(2);
  game.pick = null;
  game.pickQueue.length = 0;
  for (const [x, y] of V.passage) assert.ok(isFloor(x, y), 'the passage opened');
  assert.equal(game.exitUnlocked, 'boss');
  ff.rebuild(mapWidth, mapHeight, Math.floor(player.x / TILE), Math.floor(player.y / TILE));
  assert.ok(ff.at(ex.tx, ex.ty) > 0, 'and the stairs can be walked to');
  assert.ok(game.effects.some((e) => e.kind === 'portal'), 'a light marks the stairs');
  // walking onto them descends
  player.x = (ex.tx + 0.5) * TILE;
  player.y = (ex.ty + 0.5) * TILE;
  run(3);
  assert.ok(game.transition, 'the floor change starts');
});
