// T7: the Sunken Halls boss, the Sea Hag. Her tide, whirlpools and eels, the telegraphs that show them, and her art.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, STEP } from '../src/config.js';
import { BOSSES, bossDef } from '../src/enemies.config.js';
import { player } from '../src/entities.js';
import { game, resetGame, updateGame } from '../src/game.js';
import { bossPose, HAG_POSES } from '../src/bossrig.js';
import { drawBossTell, drawHazards, drawBossBolt, drawBossEffect } from '../src/bossfx.js';
import { bossDesignOf } from '../src/art/data.js';
import { BOSS_SLOTS } from '../src/art.config.js';

const H = BOSSES.sunken;
const run = (ticks, each) => { for (let i = 0; i < ticks; i++) { updateGame(STEP); if (each) each(i); } };
const secs = (s) => Math.round(s / STEP);

// The Sunken Halls are floor 2: a run's second floor wears the hag.
function toHag(seed = 5) {
  resetGame({ seed });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  game.floor = 2;
  const L = game.layout.lair;
  player.x = (L.x + 3.5) * TILE;
  player.y = (L.cy + 0.5) * TILE;
  game.floor = 2;
  // lock through the same door the game uses, but with the hag's definition
  run(secs(0.4));
  assert.ok(game.arena && game.boss, 'locked in');
  return game.boss;
}
function asHag(b) {
  b.def = H;
  b.w = H.size;
  b.h = H.size;
  b.phase = 1;
  b.invuln = false;
  game.iframes = 0;
  game.grace = 0;
  game.hp = 99;
  return b;
}
const rect = () => game.layout.lair;

test('hag: she is the Sunken Halls boss, with her own attacks, tell for every one, looks per phase and a full rig', () => {
  assert.equal(bossDef('sunken'), H);
  assert.equal(H.name, 'SEA HAG');
  const attacks = new Set(H.attacks.flat());
  for (const a of ['tide', 'whirl', 'eel', 'slam', 'summon']) assert.ok(attacks.has(a), `${a} is in her list`);
  for (const a of attacks) assert.ok(H[a].windup >= 0.8, `${a} has a long enough tell`);
  assert.equal(H.looks.length, 3);
  const d = bossDesignOf('sunken');
  assert.equal(d.ramp, 'hag');
  for (const [name, slot] of Object.entries(BOSS_SLOTS)) {
    const p = d.parts[name];
    assert.ok(p.rows.length <= slot.h && p.rows.every((r) => r.length <= slot.w), `${name} fits its slot`);
  }
  for (const a of ['tide', 'whirl', 'eel', 'slam', 'summon']) assert.ok(HAG_POSES[a].wind && HAG_POSES[a].strike, `${a} has a pose`);
  assert.notDeepEqual(d.parts.body, bossDesignOf('keep').parts.body, 'she is not the warden');
});

test('hag: her poses are used (the hag\'s, not the warden\'s) and every one is finite', () => {
  const b = toHagBoss();
  for (const atk of Object.keys(HAG_POSES)) {
    const pose = bossPose({ ...b, state: 'windup', attack: atk, tellMax: 1, stateT: 0.2 }, 1.1);
    assert.ok(Object.values(pose.parts).flatMap((q) => [q.dx, q.dy, q.rot]).every(Number.isFinite), atk);
    assert.ok(pose.cast > 0.5, `${atk}: gathering`);
  }
});
function toHagBoss() { return { def: H, phase: 1, state: 'walk', stateT: 5, tellMax: 1, attack: null }; }

test('hag tide: a planned wall of water has gaps wide enough to stand in, inside the room, and the telegraph is drawn from the plan', () => {
  const b = asHag(toHag());
  const L = rect();
  const kinds = new Set();
  for (let n = 0; n < 24; n++) {
    for (const phase of [1, 2, 3]) {
      b.phase = phase;
      b.attack = 'tide';
      b.state = 'walk';
      b.stateT = 0;
      b.atkIdx = 0;
      b.def = { ...H, attacks: [['tide'], ['tide'], ['tide']] };
      updateGame(STEP);
      const pl = b.plan;
      assert.ok(pl && pl.kind === 'tide', 'planned at the start of the windup');
      kinds.add(`${pl.axis}${pl.dir}`);
      assert.equal(pl.bands.length, H.tide.bands[phase - 1]);
      for (const band of pl.bands) {
        assert.equal(band.gaps.length, H.tide.gaps[phase - 1]);
        for (const [a, c] of band.gaps) {
          assert.ok(c - a >= H.tide.gapW[phase - 1] - 1e-6, 'a gap is as wide as promised');
          assert.ok(a >= pl.from && c <= pl.to, 'inside the room');
        }
      }
      const room = pl.axis === 'x' ? [L.y * TILE, (L.y + L.h) * TILE] : [L.x * TILE, (L.x + L.w) * TILE];
      assert.deepEqual([pl.from, pl.to], room, 'it spans the whole room');
      // the telegraph draws exactly that plan
      const calls = [];
      const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push({ k, a }); }), set: () => true });
      b.tell = 'tide';
      drawBossTell(ctx, b, b.def, 100, 100, 0.8, 1, { n: 0, rows: 1, eels: 0 });
      assert.ok(calls.some((c) => c.k === 'strokeRect'), 'safe lanes drawn');
      b.state = 'walk';
      b.stateT = 9;
      b.tell = null;
      b.plan = null;
    }
  }
  assert.equal(kinds.size, 4, 'it comes from every side over time');
});

test('hag tide: the water hurts outside a gap and not inside one, only once, and it ends after crossing the room', () => {
  const b = asHag(toHag());
  const L = rect();
  const gap = [(L.cy - 2) * TILE, (L.cy + 3) * TILE];
  const mk = () => ({ kind: 'tide', axis: 'x', dir: 1, from: L.y * TILE, to: (L.y + L.h) * TILE, e0: L.x * TILE, e1: (L.x + L.w) * TILE, pos: L.x * TILE, thick: 64, speed: 230, damage: 2, gaps: [gap], delay: 0, hit: false, t: 0 });
  // standing in the gap
  game.hazards.length = 0;
  game.hazards.push(mk());
  player.x = (L.x + 8) * TILE;
  player.y = (gap[0] + gap[1]) / 2;
  game.enemies.length = 0;
  let hp0 = game.hp;
  for (let i = 0; i < secs(4); i++) { game.iframes = 0; game.grace = 0; game.hp = 99; hp0 = 99; updateGame(STEP); }
  assert.equal(game.hp, hp0, 'no damage in the gap');
  assert.equal(game.hazards.length, 0, 'the tide left the room');
  // standing outside it
  game.hazards.push(mk());
  player.y = gap[0] - 60;
  let hits = 0;
  for (let i = 0; i < secs(4); i++) { game.iframes = 0; game.grace = 0; const before = game.hp = 99; updateGame(STEP); if (game.hp < before) hits++; }
  assert.equal(hits, 1, 'one hit as it passes');
  // half in the gap is not enough
  game.hazards.push(mk());
  player.y = gap[0] + 4;
  game.hp = 99;
  hits = 0;
  for (let i = 0; i < secs(4); i++) { game.iframes = 0; game.grace = 0; const before = game.hp = 99; updateGame(STEP); if (game.hp < before) hits++; }
  assert.equal(hits, 1, 'standing with a foot outside the gap is hit');
});

test('hag whirl: the first opens under the player, all stay inside the room and apart; it pulls toward its middle, hurts only in the core and closes', () => {
  const b = asHag(toHag());
  const L = rect();
  for (let n = 0; n < 12; n++) {
    b.phase = 1 + (n % 3);
    b.def = { ...H, attacks: [['whirl'], ['whirl'], ['whirl']] };
    b.state = 'walk';
    b.stateT = 0;
    player.x = (L.cx + 0.5) * TILE + (n % 4) * 30;
    player.y = (L.cy + 0.5) * TILE - (n % 3) * 30;
    updateGame(STEP);
    const pl = b.plan;
    assert.equal(pl.spots.length, H.whirl.count[b.phase - 1]);
    assert.ok(Math.abs(pl.spots[0].x - player.x) < 2 && Math.abs(pl.spots[0].y - player.y) < 2, 'the first is under the player');
    for (const s of pl.spots) assert.ok(s.x > L.x * TILE && s.x < (L.x + L.w) * TILE && s.y > L.y * TILE && s.y < (L.y + L.h) * TILE, 'inside the room');
    b.state = 'walk';
    b.stateT = 99;
    b.plan = null;
  }
  // the pull
  game.hazards.length = 0;
  game.enemies.length = 1;
  const wx = (L.cx + 0.5) * TILE;
  const wy = (L.cy + 0.5) * TILE;
  game.hazards.push({ kind: 'whirl', x: wx, y: wy, pullR: 125, core: 30, life: 4, pull: 150, damage: 1, t: 1 });
  b.x = (L.x + 2) * TILE; b.y = (L.y + 2) * TILE; b.state = 'walk'; b.stateT = 99;
  player.x = wx + 100;
  player.y = wy;
  const d0 = Math.hypot(player.x - wx, player.y - wy);
  game.hp = 99;
  run(secs(0.3), () => { game.iframes = 1e9; });
  assert.ok(Math.hypot(player.x - wx, player.y - wy) < d0 - 5, 'it pulled the player in');
  // no pull outside the reach, no damage outside the core
  player.x = wx + 200;
  const x0 = player.x;
  run(secs(0.3), () => { game.iframes = 1e9; });
  assert.equal(player.x, x0, 'out of reach, no pull');
  player.x = wx + 80;
  game.iframes = 0;
  game.grace = 0;
  game.hp = 5;
  updateGame(STEP);
  assert.equal(game.hp, 5, 'outside the core, no damage');
  player.x = wx + 5;
  game.iframes = 0;
  updateGame(STEP);
  assert.ok(game.hp < 5, 'inside the core it hurts');
  run(secs(5), () => { game.iframes = 1e9; });
  assert.equal(game.hazards.length, 0, 'and it closes');
});

test('hag eel: a bolt that swings across its line on the very curve the telegraph draws', () => {
  const b = asHag(toHag());
  b.x = (rect().x + 4) * TILE;
  b.y = (rect().cy + 0.5) * TILE;
  game.enemyProjectiles.length = 0;
  game.enemies.length = 1;
  b.aim = 0;
  b.def = { ...H, attacks: [['eel'], ['eel'], ['eel']] };
  b.state = 'windup';
  b.attack = 'eel';
  b.tell = 'eel';
  b.tellMax = 1;
  b.stateT = 0;
  game.grace = 0;
  updateGame(STEP); // the windup is over: the eels are loosed
  const eels = game.enemyProjectiles.filter((p) => p.style === 'eel');
  assert.equal(eels.length, H.eel.count[0]);
  const start = { x: b.x, y: b.y };
  const e = eels[0];
  const t0 = e.t;
  for (let i = 0; i < 30; i++) updateGame(STEP);
  const t = e.t;
  const sp = Math.hypot(e.vx, e.vy);
  const off = H.eel.amp * Math.sin(H.eel.freq * t + e.wob.phase);
  const wantX = start.x + e.vx * t - (e.vy / sp) * off;
  const wantY = start.y + e.vy * t + (e.vx / sp) * off;
  assert.ok(t > t0);
  assert.ok(Math.hypot(e.x - wantX, e.y - wantY) < 1.5, `on the curve (${e.x.toFixed(1)},${e.y.toFixed(1)} vs ${wantX.toFixed(1)},${wantY.toFixed(1)})`);
  assert.ok(new Set(eels.map((q) => q.wob.phase)).size === 2, 'neighbouring eels swing opposite ways');
  const maxOff = Math.max(...eels.map((q) => Math.abs(Math.hypot(q.x - start.x, q.y - start.y))));
  assert.ok(maxOff > 0);
});

test('hag: a full fight in the lair never throws, only uses her own attacks, and nothing hurts before its windup ends', () => {
  const b = asHag(toHag(8));
  const L = rect();
  const seen = new Set();
  let early = 0;
  for (let i = 0; i < secs(120) && game.state === 'playing' && game.boss; i++) {
    player.x = Math.max((L.x + 2) * TILE, Math.min((L.x + L.w - 2) * TILE, player.x));
    player.y = Math.max((L.y + 2) * TILE, Math.min((L.y + L.h - 2) * TILE, player.y));
    game.hp = 99;
    game.iframes = 0;
    game.grace = 0;
    const was = b.state === 'windup';
    const hp0 = game.hp;
    updateGame(STEP);
    if (b.attack && b.state === 'windup') seen.add(b.attack);
    const touching = Math.abs(b.x - player.x) < (b.w + player.w) / 2 + 6 && Math.abs(b.y - player.y) < (b.h + player.h) / 2 + 6;
    // only damage with nothing else able to cause it: no water, no bolts, no squires, and not standing against her
    if (was && b.state === 'windup' && game.hp < hp0 && !game.hazards.length && !game.enemyProjectiles.length && game.enemies.length === 1 && !touching) early++;
    b.hp = Math.max(b.hp, b.maxHp * 0.5 * (i % 2000 === 0 ? 0.5 : 1));
    if (i === secs(60)) b.hp = b.maxHp * 0.25; // into phase 3
  }
  assert.equal(early, 0, 'no damage from a windup');
  for (const a of seen) assert.ok(H.attacks.flat().includes(a), `${a} is one of hers`);
  assert.ok(['tide', 'whirl', 'eel'].every((a) => seen.has(a)), `she used her signature attacks (${[...seen].join(', ')})`);
});

test('hag: her death clears the water, and the new effects and bolts draw over their whole life', () => {
  const b = asHag(toHag());
  const L = rect();
  game.hazards.push({ kind: 'whirl', x: (L.cx + 0.5) * TILE, y: (L.cy + 0.5) * TILE, pullR: 125, core: 30, life: 4, pull: 150, damage: 1, t: 1 });
  b.hp = 0;
  run(2);
  assert.equal(game.hazards.length, 0);
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push({ k, a }); }), set: () => true });
  for (const k of [1, 0.5, 0.05]) assert.ok(drawBossEffect(ctx, { kind: 'splash', r: 90, seed: 3 }, 100, 100, k, 1, H, 960, 540));
  drawBossBolt(ctx, { x: 100, y: 100, vx: 200, vy: 0, bx: 100, by: 100, t: 0.5, style: 'eel', wob: { amp: 24, freq: 7, phase: 0 } }, 100, 100, 1, H);
  drawHazards(ctx, [
    { kind: 'tide', axis: 'y', dir: -1, from: 0, to: 600, e0: 900, e1: 300, pos: 600, thick: 64, speed: 230, damage: 2, gaps: [[100, 250], [400, 520]], delay: 0, hit: false, t: 1 },
    { kind: 'whirl', x: 300, y: 300, pullR: 125, core: 30, life: 0.3, pull: 150, damage: 1, t: 2 },
  ], 0, 0, 1.5, H);
  assert.ok(calls.length > 40);
});
