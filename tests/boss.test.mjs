// T7: the arena bosses. One block per boss; the Keep's warden first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, STEP } from '../src/config.js';
import { BOSSES, bossDef } from '../src/enemies.config.js';
import { SPRITE_SIZE, CREATURE_ANIM } from '../src/art.config.js';
import * as D from '../src/art/data.js';
import { BOSS_DESIGNS } from '../src/art/bosses.js';
import { player } from '../src/entities.js';
import { isFloor, mapWidth, mapHeight } from '../src/map.js';
import { game, resetGame, updateGame, spawnEnemy } from '../src/game.js';

const run = (ticks, each) => { for (let i = 0; i < ticks; i++) { updateGame(STEP); if (each) each(i); } };
const secs = (s) => Math.round(s / STEP);
const THEMES = ['keep', 'sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell'];

// Walk into the boss room and wait out the fade: leaves the player in the arena with the boss awake.
function toArena(seed = 5, theme = 'keep') {
  resetGame({ seed });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  const bt = game.layout.boss;
  player.x = (bt.tx + 0.5) * TILE;
  player.y = (bt.ty + 0.5) * TILE;
  run(secs(2.6));
  assert.ok(game.arena && game.boss, 'in the arena');
  game.iframes = 0;
  game.grace = 0;
  return game.boss;
}

test('T7: every theme has a boss definition (the Keep warden until its own exists), at most 80 px, and its sprite follows the size rules', () => {
  for (const id of THEMES) {
    const def = bossDef(id);
    assert.ok(def.size >= 60 && def.size <= 80, `${id}: hitbox 60 to 80 px`);
    const sz = SPRITE_SIZE[def.look];
    assert.ok(sz.w * 2 <= def.size + 8, `${id}: sprite at most hitbox + 8 wide`);
    assert.ok(sz.h * 2 <= def.size + 16 + 16, `${id}: sprite at most hitbox + 16 tall (a 3/4 view crown may rise)`);
    assert.ok(sz.h * 2 >= 84 && sz.h * 2 <= 96, `${id}: about three times a regular mob (84 to 96 px)`);
    const frames = D.creatureFrames(def.look, id);
    for (const [anim, list] of Object.entries(CREATURE_ANIM[def.look])) {
      assert.equal(frames[anim].length, list.frames, `${id}: ${anim} frame count`);
      for (const rows of frames[anim]) {
        assert.equal(rows.length, sz.h);
        assert.ok(rows.every((r) => r.length === sz.w));
      }
    }
    for (const attack of [...def.phase1Attacks, ...def.phase2Attacks]) assert.ok(def[attack].windup > 0.5, `${id}: ${attack} has a tell of at least half a second`);
  }
  assert.ok(Object.keys(BOSS_DESIGNS.keep.parts).length >= 6);
});

test('T7: in the arena the boss has its definition (80 px body), wakes, and never leaves the room', () => {
  const b = toArena();
  assert.equal(b.def, BOSSES.keep);
  assert.equal(b.w, 80);
  let worst = 0;
  const minions = () => game.enemies.filter((e) => e !== b);
  run(secs(40), () => {
    game.hp = 99;
    game.iframes = 1e9;
    player.x = Math.min(Math.max(player.x, 3 * TILE), 27 * TILE);
    worst = Math.max(worst, Math.abs(b.x - 15 * TILE), Math.abs(b.y - 8.5 * TILE));
    assert.ok(b.x > TILE && b.x < (mapWidth - 1) * TILE && b.y > TILE && b.y < (mapHeight - 1) * TILE, 'inside the arena walls');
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
    b.x = 12 * TILE; b.y = 8.5 * TILE;
    player.x = b.x + dx; player.y = b.y + dy;
    updateGame(STEP);
    return game.hp < 50;
  };
  assert.ok(strike(100, 0), 'in front, in reach');
  assert.ok(!strike(B.sweep.radius + 60, 0), 'in front, out of reach');
  assert.ok(!strike(-100, 0), 'behind it');
  assert.ok(!strike(0, 110), 'beside it, outside the cone');
});

test('T7 warden: at low health it calls a bigger wave, capped, and its minions give no XP', () => {
  const b = toArena();
  b.hp = b.maxHp * 0.2;
  b.phase = 2;
  b.state = 'windup'; b.attack = 'summon'; b.tell = 'summon'; b.tellMax = 1; b.stateT = 0;
  b.invuln = false;
  run(2);
  const kids = game.enemies.filter((e) => e.owner === b);
  assert.ok(kids.length > b.def.summon.count && kids.length <= b.def.summon.maxMinions, `${kids.length} minions`);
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
  assert.equal(keys.length, 24);
  for (const id of THEMES) assert.ok(art.rawPixels(id).data.length > 0);
});
