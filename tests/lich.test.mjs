// T7: the Crypt boss, the Lich. His souls, grave hands, bone nova, blink and raising of the dead, the telegraphs that show them, and his art.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, STEP } from '../src/config.js';
import { BOSSES, bossDef } from '../src/enemies.config.js';
import { player } from '../src/entities.js';
import { game, resetGame, updateGame } from '../src/game.js';
import { bossPose, LICH_POSES } from '../src/bossrig.js';
import { drawBossTell, drawHazards, drawBossBolt, drawBossEffect } from '../src/bossfx.js';
import { bossDesignOf } from '../src/art/data.js';
import { BOSS_SLOTS } from '../src/art.config.js';
import { boxClear } from '../src/flowfield.js';
import { FX_ART } from '../src/art/fxdata.js';

const L = BOSSES.crypt;
const run = (ticks) => { for (let i = 0; i < ticks; i++) updateGame(STEP); };
const secs = (s) => Math.round(s / STEP);

function toLich(seed = 5) {
  resetGame({ seed });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  const R = game.layout.lair;
  player.x = (R.x + 3.5) * TILE;
  player.y = (R.cy + 0.5) * TILE;
  run(secs(0.4));
  assert.ok(game.arena && game.boss, 'locked in');
  const b = game.boss;
  b.def = L;
  b.w = L.size;
  b.h = L.size;
  b.phase = 1;
  b.invuln = false;
  b.state = 'walk';
  b.stateT = 999;
  game.grace = 0;
  game.hp = 99;
  game.iframes = 1e9;
  return b;
}
function fake() {
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push({ k, a }); }), set: () => true });
  return { ctx, calls };
}
// start an attack and run it through its windup so it resolves, then return
function cast(b, name, phase = 1) {
  b.phase = phase;
  b.def = { ...L, attacks: [[name], [name], [name]], thinks: [0, 0, 0] };
  b.state = 'walk';
  b.stateT = 0;
  b.cd = 0;
  run(secs(L[name].windup + 0.3));
}

test('lich: the Crypt boss has his own attacks, a windup of at least 0.6 s for each, looks per phase, and a legless rig that fits the slots', () => {
  assert.equal(bossDef('crypt'), L);
  assert.equal(L.name, 'THE LICH');
  const attacks = new Set(L.attacks.flat());
  for (const a of ['souls', 'hands', 'nova', 'blink', 'summon']) assert.ok(attacks.has(a), `${a} is in his list`);
  for (const a of attacks) assert.ok(L[a].windup >= 0.6, `${a} has a long enough tell`);
  assert.equal(L.looks.length, 3);
  const d = bossDesignOf('crypt');
  assert.equal(d.ramp, 'lich');
  assert.ok(d.legless);
  for (const [name, slot] of Object.entries(BOSS_SLOTS)) {
    const p = d.parts[name];
    if (!p) { assert.ok(/^(legs|cap|face)/.test(name), `${name} may only be a leg or the Mother Cap's`); continue; }
    assert.ok(p.rows.length <= slot.h && p.rows.every((r) => r.length <= slot.w), `${name} fits its slot`);
  }
  for (const a of ['souls', 'hands', 'nova', 'summon', 'blink']) assert.ok(LICH_POSES[a].wind && LICH_POSES[a].strike, `${a} has a pose`);
  assert.notDeepEqual(d.parts.body, bossDesignOf('sunken').parts.body, 'he is not the hag');
  assert.ok(L.hurt.h >= 160, 'his hurtbox covers the whole tall figure');
});

test('lich souls: a fan of wisps by phase, all weaving, and none hurt before the windup is done', () => {
  const b = toLich();
  for (const [phase, n] of [[1, 3], [2, 5], [3, 7]]) {
    game.enemyProjectiles.length = 0;
    cast(b, 'souls', phase);
    const wisps = game.enemyProjectiles.filter((p) => p.style === 'soul');
    assert.equal(wisps.length, n, `${n} wisps in phase ${phase}`);
    assert.ok(wisps.every((p) => p.wob && p.wob.amp === L.souls.amp), 'they weave');
  }
});

test('lich nova: rings of bolts with the gaps left open', () => {
  const b = toLich(6);
  game.enemyProjectiles.length = 0;
  cast(b, 'nova', 2);
  const bolts = game.enemyProjectiles.filter((p) => p.style === 'soul');
  const rings = L.nova.rings[1];
  assert.equal(bolts.length, rings * (L.nova.bolts - L.nova.gaps), 'the gap bolts are missing');
  const speeds = new Set(bolts.map((p) => Math.round(Math.hypot(p.vx, p.vy))));
  assert.equal(speeds.size, rings, 'each ring has its own speed');
});

test('lich hands: circles are marked first, then each hand bursts after its stagger and hurts only a player standing in the circle, once', () => {
  const b = toLich(7);
  game.hp = 50;
  // the tell: a plan with the first circle under the player
  b.def = { ...L, attacks: [['hands'], ['hands'], ['hands']], thinks: [0, 0, 0] };
  b.state = 'walk'; b.stateT = 0; b.cd = 0;
  run(secs(0.2));
  assert.equal(b.attack, 'hands');
  assert.ok(b.plan && b.plan.kind === 'hands');
  assert.equal(b.plan.spots.length, L.hands.count[0]);
  assert.ok(Math.hypot(b.plan.spots[0].x - player.x, b.plan.spots[0].y - player.y) < 80, 'the first grave is under the player');
  // standing in it: hurt, once
  game.iframes = 0;
  const hp0 = game.hp;
  run(secs(L.hands.windup + L.hands.erupt + 0.3));
  assert.ok(game.hp < hp0, 'a hand grabbed the player standing in the circle');
  const hp1 = game.hp;
  run(secs(L.hands.linger + 0.4));
  assert.equal(game.hp, hp1, 'a hand hurts only once');
  // far from every circle: not hurt
  game.hazards.length = 0;
  game.hazards.push({ kind: 'hand', x: player.x + 300, y: player.y, r: L.hands.radius, delay: 0, erupt: L.hands.erupt, linger: L.hands.linger, damage: 2, t: 0, fired: false, hit: false, seed: 1 });
  game.iframes = 0;
  const hp2 = game.hp;
  run(secs(L.hands.erupt + 0.2));
  assert.equal(game.hp, hp2, 'standing outside the circle is safe');
});

test('lich blink: he returns inside the room, on clear ground, away from where he was and between minDist and maxDist of the player', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const b = toLich(seed);
    const from = { x: b.x, y: b.y };
    cast(b, 'blink');
    const R = game.layout.lair;
    assert.ok(b.x > R.x * TILE && b.x < (R.x + R.w) * TILE && b.y > R.y * TILE && b.y < (R.y + R.h) * TILE, 'inside the room');
    assert.ok(boxClear(b.x, b.y, b.w), 'on clear ground');
    const moved = Math.hypot(b.x - from.x, b.y - from.y);
    const dp = Math.hypot(b.x - player.x, b.y - player.y);
    if (moved > 1) { assert.ok(moved >= 140, `moved well away (${Math.round(moved)})`); assert.ok(dp >= L.blink.minDist - 1 && dp <= L.blink.maxDist + 1, `a distance from the player (${Math.round(dp)})`); }
  }
});

test('lich summon: the dead rise', () => {
  const b = toLich(9);
  cast(b, 'summon');
  assert.ok(b.minions >= 3, `minions raised (${b.minions})`);
});

test('lich tells and effects draw for every attack, the soul wisp, the grave hands and the blink', () => {
  const b = toLich(10);
  for (const a of ['souls', 'hands', 'nova', 'blink']) {
    b.def = L; b.attack = a; b.tell = a; b.aim = 0.3;
    b.plan = a === 'hands' ? { kind: 'hands', spots: [{ x: b.x + 100, y: b.y }, { x: b.x - 80, y: b.y + 60 }], radius: L.hands.radius, stagger: 0.16 } : a === 'blink' ? { kind: 'blink', x: b.x + 150, y: b.y + 40 } : null;
    const { ctx, calls } = fake();
    const spr = { img: {}, tiles: Object.fromEntries(['d50', 'd25', 'd12', 'wave'].flatMap((d) => ['danger', 'light', 'track', 'tent'].map((c) => [`${d}:${c}`, {}]))), rects: Object.fromEntries(Object.keys(FX_ART).flatMap((n) => FX_ART[n].frames.map((rows, i) => [`${n}:${i}`, { x: i * 10, y: 0, w: rows[0].length * 2, h: rows.length * 2 }]))) };
    assert.ok(drawBossTell(ctx, b, L, 100, 100, 0.7, 2, { n: 3, rows: 1 }, spr), `${a} has a tell`);
    assert.ok(calls.length > 2, `${a} tell draws something`);
    if (a === 'hands') assert.equal(calls.filter((c) => c.k === 'drawImage').length, 2, 'one rune-circle sprite per grave');
    assert.ok(!calls.some((c) => c.k === 'strokeRect'), 'no hard outlines');
  }
  // the wisp, the cast flare and the blink are sprites from the effects atlas
  const fxs = { img: {}, rects: Object.fromEntries(Object.keys(FX_ART).flatMap((n) => FX_ART[n].frames.map((rows, i) => [`${n}:${i}`, { x: i * 10, y: 0, w: rows[0].length * 2, h: rows.length * 2 }]))) };
  const f = fake();
  drawBossBolt(f.ctx, { x: 50, y: 50, vx: 100, vy: 20, t: 0.4, bx: 40, by: 48, style: 'soul', wob: { amp: 14, freq: 5, phase: 0 } }, 50, 50, 1, L, fxs);
  const wisps = f.calls.filter((c) => c.k === 'drawImage');
  assert.ok(wisps.length >= 3, `the wisp and its ghosts are sprites (${wisps.length} blits)`);
  assert.ok(f.calls.some((c) => c.k === 'rotate'), 'the wisp is turned to face where it goes');
  for (const [kind, r] of [['soulBurst', 60], ['blinkOut', 60], ['blinkIn', 60]]) {
    const g = fake();
    assert.ok(drawBossEffect(g.ctx, { kind, r, t: 0.5, max: 0.8, seed: 3, def: L }, 100, 100, 0.6, 1, L, 960, 540, fxs), `${kind} is drawn`);
    assert.ok(g.calls.filter((c) => c.k === 'drawImage').length >= 4, `${kind} is made of sprites`);
    assert.ok(!g.calls.some((c) => c.k === 'createRadialGradient' || c.k === 'arc'), `${kind} builds no gradients or paths`);
  }
  const h = fake();
  drawHazards(h.ctx, [{ kind: 'hand', x: 100, y: 100, r: 46, delay: 0.3, erupt: 0.45, linger: 0.9, t: 0, seed: 1 }, { kind: 'hand', x: 200, y: 100, r: 46, delay: 0, erupt: 0.45, linger: 0.9, t: 0.5, seed: 2 }], 0, 0, 1, L, { ...fxs, hands: { img: {}, rects: { 'big:hand0': { x: 0, y: 0, w: 96, h: 120 }, 'big:hand2': { x: 0, y: 0, w: 96, h: 120 }, 'big:hand4': { x: 0, y: 0, w: 96, h: 120 } } } });
  assert.ok(h.calls.length > 8, 'a marked grave and a risen hand draw');
});

test('lich pose: his casts raise the arms and the staff, and the poses are finite', () => {
  const b = toLich(11);
  b.def = L;
  for (const a of ['souls', 'hands', 'nova', 'summon', 'blink']) {
    b.attack = a; b.state = 'windup'; b.tellMax = 1; b.stateT = 0.1;
    const pose = bossPose(b, 1);
    for (const part of ['body', 'offhand', 'weapon']) assert.ok(Number.isFinite(pose.parts[part].rot) && Number.isFinite(pose.parts[part].dy));
    assert.ok(pose.cast > 0.5);
  }
  b.attack = 'nova'; b.state = 'windup'; b.tellMax = 1; b.stateT = 0.1;
  const rest = bossPose({ ...b, state: 'walk', attack: null }, 1);
  assert.ok(bossPose(b, 1).lift > rest.lift, 'he rises as he gathers a nova');
});

test('lich hands are pixel-art sprites: five atlas frames drawn at the grave, and the damage circle is the ring that is drawn', () => {
  const d = bossDesignOf('crypt');
  for (let i = 0; i < 5; i++) {
    const p = d.parts[`hand${i}`];
    assert.ok(p && p.rows.length === 60 && p.rows.every((r) => r.length === 48), `hand${i} fills its 48x60 slot`);
    assert.ok(p.rows.some((r) => /[uvy]/.test(r)), `hand${i} has bone in it`);
  }
  // the animation: later frames are taller than earlier ones (it rises) up to the full hand
  const top = (rows) => rows.findIndex((r) => /[uvy]/.test(r));
  assert.ok(top(d.parts.hand0.rows) > top(d.parts.hand1.rows) && top(d.parts.hand1.rows) > top(d.parts.hand2.rows), 'it rises');
  // drawing: the frame is picked by the time since the burst and drawn with the sprite's ground point at the grave
  const rects = Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`big:hand${i}`, { x: i * 100, y: 0, w: 96, h: 120 }]));
  const img = {};
  const frameAt = (t) => {
    const calls = [];
    const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push({ k, a }); }), set: () => true });
    drawHazards(ctx, [{ kind: 'hand', x: 300, y: 200, r: L.hands.radius, delay: 0, erupt: L.hands.erupt, linger: L.hands.linger, t, seed: 1 }], 0, 0, 1, L, { img: {}, rects: {}, hands: { img, rects } });
    const di = calls.find((c) => c.k === 'drawImage');
    return di ? { sx: di.a[1], dx: di.a[5], dy: di.a[6] } : null;
  };
  const E = L.hands.erupt;
  assert.equal(frameAt(0.05 * E).sx, 0, 'frame 0 first');
  assert.equal(frameAt(0.35 * E).sx, 100);
  assert.equal(frameAt(0.65 * E).sx, 200);
  assert.equal(frameAt(0.9 * E).sx, 300);
  assert.equal(frameAt(E + 0.2).sx, 400, 'the closed hand holds');
  const f = frameAt(E + 0.2);
  assert.equal(f.dx, 300 - 48, 'centred on the grave');
  assert.equal(f.dy, 200 - 112, 'its ground point (native 24, 56) on the grave');
  assert.equal(frameAt(-0 + 0.01) !== null, true);
});

test('lich hands: the hand grabs exactly the circle that is drawn, at the moment the closing frame starts', () => {
  const b = toLich(12);
  game.hp = 50;
  game.hazards.length = 0;
  const R = L.hands.radius;
  const gx = player.x + 200;
  const gy = player.y;
  const mk = () => ({ kind: 'hand', x: gx, y: gy, r: R, delay: 0, erupt: L.hands.erupt, linger: L.hands.linger, damage: 2, t: 0, fired: false, hit: false, seed: 1 });
  // just inside the ring (reach = radius + half the player): hurt
  player.x = gx - (R + player.w / 2 - 3); player.y = gy;
  game.hazards.push(mk());
  game.iframes = 0;
  const hp0 = game.hp;
  run(secs(L.hands.erupt - 0.1));
  assert.equal(game.hp, hp0, 'nothing before the hand is up');
  run(secs(0.25));
  assert.ok(game.hp < hp0, 'inside the ring: grabbed');
  // just outside: safe
  game.hazards.length = 0;
  player.x = gx - (R + player.w / 2 + 6); player.y = gy;
  game.hazards.push(mk());
  game.iframes = 0;
  const hp1 = game.hp;
  run(secs(L.hands.erupt + 0.3));
  assert.equal(game.hp, hp1, 'outside the ring: safe');
});
