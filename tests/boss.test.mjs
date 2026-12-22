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
      if (!p) { assert.ok(/^(hand|cap|face)/.test(name) || design.tentacles || design.legless, `${id}: only a boss with procedural tentacles or no legs may leave a part out (the grave hands are the lich's)`); continue; }
      assert.ok(p.rows.length <= slot.h && p.rows.every((r) => r.length <= slot.w), `${id}: ${name} fits its atlas slot`);
      x0 = Math.min(x0, p.ox); y0 = Math.min(y0, p.oy);
      x1 = Math.max(x1, p.ox + Math.max(...p.rows.map((r) => r.length))); y1 = Math.max(y1, p.oy + p.rows.length);
    }
    const cv = design.canvas ?? BOSS_CANVAS;
    assert.ok(x1 <= cv.w && y1 <= cv.h, `${id}: inside its canvas (${cv.w}x${cv.h})`);
    const tall = (y1 - y0) * 2;
    assert.ok(tall >= 84, `${id}: at least about three times a regular mob (${tall} px tall)`);
    if (!design.canvas) { // the default canvas keeps the old guideline; a boss with a canvas of its own may be as big as its design needs
      assert.ok((x1 - x0) * 2 <= def.size + 8, `${id}: at most hitbox + 8 wide (${(x1 - x0) * 2} px)`);
      assert.ok(tall <= 96, `${id}: at most 96 px tall`);
    } else {
      assert.ok((x1 - x0) * 2 <= 240 && tall <= 220, `${id}: still a sane size (${(x1 - x0) * 2}x${tall} px)`);
    }
    for (const piv of ['body', 'offhand', 'weapon']) assert.equal(design.pivots[piv].length, 2);
    for (const attack of def.attacks.flat()) assert.ok(def[attack].windup > 0.5, `${id}: ${attack} has a tell of at least half a second`);
    assert.equal(def.looks.length, 3, `${id}: a look per phase`);
  }
  assert.deepEqual(Object.keys(BOSS_DESIGNS.keep.parts).sort(), Object.keys(BOSS_SLOTS).filter((k) => !/^(hand|cap|face)/.test(k)).sort());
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
  assert.equal(keys.length, 22, '6 parts with a flash silhouette each, the Mother Cap\'s cap with its flash and 3 faces, and the lich\'s 5 grave-hand frames (no flash)');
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

// ---------- the charge runs until it meets a wall or the player ----------

function setCharge(b, x, y, aim) {
  b.x = x;
  b.y = y;
  b.aim = aim;
  b.invuln = false;
  b.phase = 1;
  b.attack = 'charge';
  b.state = 'attack';
  b.stateT = b.def.charge.maxTime;
  b.chargeBlocked = 0;
  b.lastX = b.x;
  b.lastY = b.y;
  b.tell = null;
}

test('T7 charge: it runs on until it hits a wall, is stunned there, and the telegraph ends at the same spot', async () => {
  const { chargeReach } = await import('../src/enemies.js');
  const b = toArena();
  const L = game.layout.lair;
  game.hp = 99;
  b.x = (L.x + 3) * TILE;
  b.y = (L.cy + 0.5) * TILE;
  b.aim = 0;
  const reach = chargeReach(b);
  const wallX = (L.x + L.w) * TILE - b.w / 2; // where an 80 px body stops against the east wall
  assert.ok(Math.abs(b.x + reach - wallX) <= 10, `the telegraph ends at the wall: ${b.x + reach} vs ${wallX}`);
  player.x = (L.x + 3) * TILE; // out of its line
  player.y = (L.y + 2) * TILE;
  setCharge(b, b.x, b.y, 0);
  let t = 0;
  while (b.state === 'attack' && t < 6) { game.hp = 99; game.iframes = 1e9; updateGame(STEP); t += STEP; }
  assert.ok(t > 0.9, `it ran for more than the old fixed 0.6 s (${t.toFixed(2)} s)`);
  assert.ok(t < b.def.charge.maxTime, 'and stopped by itself, not on the failsafe');
  assert.ok(Math.abs(b.x - wallX) <= 12, `it stopped at the wall (${b.x} vs ${wallX})`);
  assert.equal(b.state, 'recover');
  assert.ok(b.stateT > b.def.charge.recover, 'stunned by the wall for longer than a normal recovery');
  assert.ok(game.effects.some((e) => e.kind === 'crash'), 'with a crash');
});

test('T7 charge: it stops on the player and hurts them', () => {
  const b = toArena();
  const L = game.layout.lair;
  b.x = (L.x + 3) * TILE;
  b.y = (L.cy + 0.5) * TILE;
  player.x = b.x + 300;
  player.y = b.y;
  setCharge(b, b.x, b.y, 0);
  game.iframes = 0;
  game.grace = 0;
  game.hp = 5;
  let t = 0;
  while (b.state === 'attack' && t < 6) { updateGame(STEP); t += STEP; }
  assert.ok(game.hp <= 3, `the player was hit for 2 (hp ${game.hp})`);
  assert.ok(b.x < (L.x + L.w - 3) * TILE, 'and it stopped well short of the wall');
  assert.ok(Math.abs(b.x - player.x) < 80, 'right at the player');
  assert.equal(b.state, 'recover');
  assert.ok(game.effects.every((e) => e.kind !== 'crash'), 'no wall crash');
});

test('T7 charge: an object in the way stops it too, and the telegraph shows where', async () => {
  const { chargeReach } = await import('../src/enemies.js');
  const { map } = await import('../src/map.js');
  const b = toArena();
  const L = game.layout.lair;
  const px = L.x + 12;
  map[L.cy][px] = 'o'; // a prop in its path
  game.mapVersion++;
  b.x = (L.x + 3) * TILE;
  b.y = (L.cy + 0.5) * TILE;
  b.aim = 0;
  const reach = chargeReach(b);
  assert.ok(b.x + reach + b.w / 2 <= px * TILE + 1, 'the telegraph ends at the prop');
  assert.ok(b.x + reach + b.w / 2 >= px * TILE - 12);
  map[L.cy][px] = '.';
});

// ---------- the camera holds the boss room ----------

test('T7 camera: it holds the whole room in view for the fight, and eases back to the player when the boss dies', async () => {
  const { camera } = await import('../src/camera.js');
  const { updateEntities } = await import('../src/entities.js');
  const { VIEW_W, VIEW_H } = await import('../src/config.js');
  const b = toArena();
  const L = game.layout.lair;
  assert.ok(camera.hold, 'the camera is held');
  for (let i = 0; i < 140; i++) { game.iframes = 1e9; updateGame(STEP); updateEntities(STEP); }
  assert.ok(camera.x <= L.x * TILE && camera.x + VIEW_W >= (L.x + L.w) * TILE, `the room fits across the view (cam ${camera.x}, room ${L.x * TILE}..${(L.x + L.w) * TILE})`);
  assert.ok(camera.y <= L.y * TILE && camera.y + VIEW_H >= (L.y + L.h) * TILE, 'and down it');
  const held = { x: camera.x, y: camera.y };
  player.x = (L.x + 2.5) * TILE; // the player moves about: the camera does not
  player.y = (L.y + 2.5) * TILE;
  for (let i = 0; i < 30; i++) { game.iframes = 1e9; updateGame(STEP); updateEntities(STEP); }
  assert.deepEqual({ x: camera.x, y: camera.y }, held, 'it stays put while the boss lives');
  b.hp = 0;
  game.iframes = 1e9;
  run(2);
  game.pick = null;
  game.pickQueue.length = 0;
  assert.equal(camera.hold, null, 'released when the boss is down');
  let moved = 0;
  for (let i = 0; i < 20; i++) { updateGame(STEP); updateEntities(STEP); moved = Math.max(moved, Math.abs(camera.x - held.x) + Math.abs(camera.y - held.y)); }
  assert.ok(moved > 0 && moved < 400, 'it eases, it does not snap');
  for (let i = 0; i < 150; i++) { updateGame(STEP); updateEntities(STEP); }
  const { mapWidth, mapHeight } = await import('../src/map.js');
  const want = { x: Math.round(Math.max(0, Math.min(mapWidth * TILE - VIEW_W, player.x - VIEW_W / 2))), y: Math.round(Math.max(0, Math.min(mapHeight * TILE - VIEW_H, player.y - VIEW_H / 2))) };
  assert.deepEqual({ x: camera.x, y: camera.y }, want, 'and is back on the player');
});

test('T7 charge: at an angle into a wall or an object it stops dead where it hits, and never slides along it', async () => {
  const { map } = await import('../src/map.js');
  const cases = [
    { name: 'east wall', aim: 0.5, sx: 4, sy: 0.5 }, // down and to the right into the east wall
    { name: 'north wall', aim: -1.2, sx: 12, sy: 0.7 },
    { name: 'a prop', aim: 0.4, sx: 4, sy: 0.5, prop: [12, 0] },
  ];
  for (const c of cases) {
    const b = toArena();
    const L = game.layout.lair;
    const x0 = (L.x + c.sx) * TILE;
    const y0 = (L.y + L.h * c.sy) * TILE;
    player.x = (L.x + 2) * TILE; // out of the way
    player.y = (L.y + L.h - 2) * TILE;
    if (c.prop) { map[Math.floor(y0 / TILE) + 1][L.x + c.prop[0]] = 'o'; map[Math.floor(y0 / TILE) + 2][L.x + c.prop[0]] = 'o'; game.mapVersion++; }
    setCharge(b, x0, y0, c.aim);
    let t = 0;
    while (b.state === 'attack' && t < 6) { game.hp = 99; game.iframes = 1e9; updateGame(STEP); t += STEP; }
    assert.equal(b.state, 'recover', `${c.name}: it stopped`);
    const stop = { x: b.x, y: b.y };
    // the whole run was one straight line along its aim: nothing perpendicular, so no sliding
    const dx = stop.x - x0;
    const dy = stop.y - y0;
    const cross = Math.abs(dx * Math.sin(c.aim) - dy * Math.cos(c.aim));
    assert.ok(cross < 1.5, `${c.name}: it ran straight (off its line by ${cross.toFixed(2)} px)`);
    for (let i = 0; i < 25; i++) { game.hp = 99; game.iframes = 1e9; updateGame(STEP); }
    assert.ok(Math.abs(b.x - stop.x) < 0.01 && Math.abs(b.y - stop.y) < 0.01, `${c.name}: and it stays where it stopped`);
    assert.equal(b.vx, 0);
    assert.equal(b.vy, 0);
    if (c.prop) { map[Math.floor(y0 / TILE) + 1][L.x + c.prop[0]] = '.'; map[Math.floor(y0 / TILE) + 2][L.x + c.prop[0]] = '.'; game.mapVersion++; }
  }
});

test('T7 charge: it stops the moment it reaches the player, at any angle, with no extra step', () => {
  const b = toArena();
  const L = game.layout.lair;
  b.x = (L.x + 4) * TILE;
  b.y = (L.y + 4) * TILE;
  player.x = b.x + 220;
  player.y = b.y + 140;
  setCharge(b, b.x, b.y, Math.atan2(140, 220));
  game.iframes = 0;
  game.grace = 0;
  game.hp = 5;
  let t = 0;
  while (b.state === 'attack' && t < 6) { updateGame(STEP); t += STEP; }
  const stop = { x: b.x, y: b.y };
  assert.equal(b.state, 'recover');
  assert.ok(game.hp <= 3, 'the player was hit');
  for (let i = 0; i < 20; i++) { game.iframes = 1e9; updateGame(STEP); }
  assert.ok(Math.abs(b.x - stop.x) < 0.01 && Math.abs(b.y - stop.y) < 0.01, 'it does not move on after the hit');
});
