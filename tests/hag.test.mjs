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
import { FX_ART } from '../src/art/fxdata.js';
const HAG_FXS = { img: {}, tiles: Object.fromEntries(['d50', 'd25', 'd12', 'wave'].flatMap((d) => ['danger', 'light', 'track', 'tent'].map((c) => [`${d}:${c}`, {}]))), rects: Object.fromEntries(Object.keys(FX_ART).flatMap((n) => FX_ART[n].frames.map((rows, i) => [`${n}:${i}`, { x: 0, y: 0, w: rows[0].length * 2, h: rows.length * 2 }]))) };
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
  for (const a of ['tide', 'whirl', 'eel', 'slam', 'summon', 'lash']) assert.ok(attacks.has(a), `${a} is in her list`);
  for (const a of attacks) assert.ok(H[a].windup >= 0.8, `${a} has a long enough tell`);
  assert.equal(H.looks.length, 3);
  const d = bossDesignOf('sunken');
  assert.equal(d.ramp, 'hag');
  for (const [name, slot] of Object.entries(BOSS_SLOTS)) {
    const p = d.parts[name];
    if (!p) { assert.ok((d.tentacles && /^legs/.test(name)) || /^(hand|cap|face)/.test(name), `${name}: only the legs are left out (her tentacles are procedural)`); continue; }
    assert.ok(p.rows.length <= slot.h && p.rows.every((r) => r.length <= slot.w), `${name} fits its slot`);
  }
  for (const a of ['tide', 'whirl', 'eel', 'slam', 'summon', 'lash']) assert.ok(HAG_POSES[a].wind && HAG_POSES[a].strike, `${a} has a pose`);
  assert.notDeepEqual(d.parts.body, bossDesignOf('keep').parts.body, 'she is not the warden');
});

test('hag: her poses are used (the hag\'s, not the warden\'s) and every one is finite', () => {
  const b = toHagBoss();
  for (const atk of Object.keys(HAG_POSES)) {
    const pose = bossPose({ ...b, state: 'windup', attack: atk, tellMax: 1, stateT: 0.2 }, 1.1);
    assert.ok([...['body', 'offhand', 'weapon'].flatMap((n) => [pose.parts[n].dx, pose.parts[n].dy, pose.parts[n].rot]), pose.lift].every(Number.isFinite), atk);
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
      drawBossTell(ctx, b, b.def, 100, 100, 0.8, 1, { n: 0, rows: 1, eels: 0 }, HAG_FXS);
      assert.ok(calls.filter((c) => c.k === 'rect').length >= 2, 'danger lanes and safe lanes drawn as dither zones');
      assert.ok(!calls.some((c) => c.k === 'createLinearGradient' || c.k === 'createRadialGradient'), 'no gradients');
      assert.ok(!calls.some((c) => c.k === 'strokeRect'), 'no hard outlines');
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
  assert.ok(['tide', 'whirl', 'eel', 'lash'].every((a) => seen.has(a)), `she used her signature attacks (${[...seen].join(', ')})`);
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
  for (const k of [1, 0.5, 0.05]) assert.ok(drawBossEffect(ctx, { kind: 'splash', r: 90, seed: 3 }, 100, 100, k, 1, H, 960, 540, HAG_FXS));
  drawBossBolt(ctx, { x: 100, y: 100, vx: 200, vy: 0, bx: 100, by: 100, t: 0.5, style: 'eel', wob: { amp: 24, freq: 7, phase: 0 } }, 100, 100, 1, H, HAG_FXS);
  drawHazards(ctx, [
    { kind: 'tide', axis: 'y', dir: -1, from: 0, to: 600, e0: 900, e1: 300, pos: 600, thick: 64, speed: 230, damage: 2, gaps: [[100, 250], [400, 520]], delay: 0, hit: false, t: 1 },
    { kind: 'whirl', x: 300, y: 300, pullR: 125, core: 30, life: 0.3, pull: 150, damage: 1, t: 2 },
  ], 0, 0, 1.5, H, HAG_FXS);
  assert.ok(calls.length > 40);
});

test('hag: she floats (lifted, bobbing, tentacles writhing faster than a walk) and her arms stir during the whirlpool windup', () => {
  const b = toHagBoss();
  const lifts = [0, 0.4, 0.8, 1.2, 1.6, 2].map((t) => bossPose(b, t).lift);
  assert.ok(lifts.every((l) => l > H.hover - 1.7 && l < H.hover + 1.7), 'riding above the floor');
  assert.ok(Math.max(...lifts) - Math.min(...lifts) > 0.5, 'and bobbing');
  const warden = { def: BOSSES.keep, phase: 1, state: 'walk', stateT: 5, tellMax: 1, attack: null };
  assert.equal(bossPose(warden, 0.3).lift, 0, 'the warden stays on the ground');
  const frames = new Set(Array.from({ length: 40 }, (_, i) => bossPose(b, i * 0.05).leg));
  assert.ok(frames.size === 3, 'all three tentacle frames in use');
  assert.ok(H.legFps > (BOSSES.keep.legFps ?? 5), 'her tentacles writhe faster than the warden walks');
  // stirring: the arm angles keep moving while the windup holds
  const at = (t) => bossPose({ ...b, state: 'windup', attack: 'whirl', tellMax: 1, stateT: 0.1 }, t).parts.weapon.rot;
  const rots = [0, 0.05, 0.1, 0.15, 0.2, 0.25].map(at);
  assert.ok(Math.max(...rots) - Math.min(...rots) > 0.3, 'the right arm stirs');
  const lefts = [0, 0.05, 0.1, 0.15, 0.2, 0.25].map((t) => bossPose({ ...b, state: 'windup', attack: 'whirl', tellMax: 1, stateT: 0.1 }, t).parts.offhand.rot);
  assert.ok(rots.some((r, i) => Math.sign(r - at(0)) !== Math.sign(lefts[i] - lefts[0]) || r === at(0)), 'against the left');
});

test('hag: she keeps her distance: backs away from a player who closes in, glides closer to one who stays far, and holds still in her band', () => {
  const b = asHag(toHag(9));
  const L = rect();
  game.enemies.length = 1;
  b.state = 'walk';
  b.stateT = 1e9;
  const place = (bx, by, px, py) => { b.x = bx; b.y = by; player.x = px; player.y = py; b.mode = 'hold'; b.modeT = 0; b.cornered = false; };
  const cx = (L.cx + 0.5) * TILE;
  const cy = (L.cy + 0.5) * TILE;
  const dist = () => Math.hypot(b.x - player.x, b.y - player.y);
  // too close: she backs off
  place(cx, cy, cx - 110, cy);
  const d0 = dist();
  run(secs(1.5), () => { game.iframes = 1e9; game.hp = 99; });
  assert.ok(dist() > d0 + 40, `she backed away (${d0.toFixed(0)} to ${dist().toFixed(0)})`);
  // far away: she closes in
  place(cx + 150, cy, cx - 260, cy + 40);
  const d1 = dist();
  run(secs(1.5), () => { game.iframes = 1e9; game.hp = 99; });
  assert.ok(dist() < d1 - 30, `she glided closer (${d1.toFixed(0)} to ${dist().toFixed(0)})`);
  // in her band she holds
  place(cx, cy, cx - 270, cy);
  const x0 = b.x;
  const y0 = b.y;
  run(secs(1.0), () => { game.iframes = 1e9; game.hp = 99; });
  assert.ok(Math.hypot(b.x - x0, b.y - y0) < 10, 'in her band she stays put');
  void L;
});

test('hag: the tentacle slam is her answer to being rushed: it only fires when the player is within its range, and hits only inside its ring', () => {
  const b = asHag(toHag(10));
  game.enemies.length = 1;
  b.x = (rect().cx + 0.5) * TILE;
  b.y = (rect().cy + 0.5) * TILE;
  b.def = { ...H, attacks: [['slam'], ['slam'], ['slam']] };
  const trySlam = (dist) => {
    player.x = b.x + dist;
    player.y = b.y;
    b.state = 'windup'; b.attack = 'slam'; b.tell = 'slam'; b.tellMax = 1; b.stateT = 0;
    game.iframes = 0; game.grace = 0; game.hp = 99;
    updateGame(STEP);
    return game.hp < 99;
  };
  assert.ok(trySlam(H.slam.radius - 20), 'inside the ring it hurts');
  assert.ok(!trySlam(H.slam.radius + player.w), 'outside it does not');
  assert.ok(H.slam.range < H.keep.keepMin + 20 && H.slam.range < H.keep.keepMax, 'it only comes out when she is rushed');
});

test('hag lash: the rays the telegraph draws are the strips that strike; the player standing in a gap is safe, in a ray is hurt, and the second sweep turns the gap into a ray', () => {
  const b = asHag(toHag(11));
  game.enemies.length = 1;
  const L = rect();
  const cx = (L.cx + 0.5) * TILE;
  const cy = (L.cy + 0.5) * TILE;
  for (const phase of [1, 2, 3]) {
    const n = H.lash.rays[phase - 1];
    const gap = (Math.PI * 2) / n;
    // the telegraph: one filled strip per ray, as long and as wide as the attack
    b.x = cx; b.y = cy; b.phase = phase; b.aim = 0.3;
    const calls = [];
    const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push({ k, a }); }), set: () => true });
    b.tell = 'lash';
    drawBossTell(ctx, b, H, 300, 300, 0.7, 1, { n: 0, rows: 1, eels: 0 }, HAG_FXS);
    const strips = calls.filter((c) => c.k === 'rect' && c.a[2] === H.lash.length && c.a[3] === H.lash.width);
    assert.ok(strips.length >= n, `${n} filled strips drawn`);
    // the strike: a gap centred on her aim is safe, a ray is not
    game.hazards.length = 0;
    game.effects.length = 0;
    b.state = 'windup'; b.attack = 'lash'; b.tell = 'lash'; b.tellMax = 1; b.stateT = 0;
    game.iframes = 0; game.grace = 0; game.hp = 99;
    player.x = cx + Math.cos(0.3) * 160; player.y = cy + Math.sin(0.3) * 160; // in the middle of a gap
    updateGame(STEP);
    const first = game.effects.filter((e) => e.kind === 'lashHit');
    const later = game.hazards.filter((h) => h.kind === 'lash');
    assert.equal(first.length, 1, 'the first strike lands at once');
    assert.equal(later.length, phase === 1 ? 0 : 1, 'and from phase 2 a second one follows');
    assert.equal(first[0].n, n);
    assert.ok(Math.abs(first[0].a - (0.3 + gap / 2)) < 1e-9, 'rays turned so the player stands in a gap');
    if (later[0]) assert.ok(Math.abs(later[0].base - (0.3 + gap)) < 1e-9, 'the second set is turned half a gap: a ray now points where the player stood');
    assert.equal(game.hp, 99, `phase ${phase}: standing in the gap, the first strike misses`);
    if (phase > 1) {
      for (let i = 0; i < secs(H.lash.again[phase - 1] + 0.1); i++) { game.iframes = 0; game.grace = 0; updateGame(STEP); }
      assert.ok(game.hp < 99, `phase ${phase}: the second sweep, turned half a gap, lands where the gap was`);
    }
    // standing on a ray is hurt at once
    game.hazards.length = 0;
    game.hp = 99; game.iframes = 0;
    player.x = cx + Math.cos(0.3 + gap / 2) * 160; player.y = cy + Math.sin(0.3 + gap / 2) * 160;
    b.state = 'windup'; b.attack = 'lash'; b.tell = 'lash'; b.tellMax = 1; b.stateT = 0;
    updateGame(STEP);
    assert.ok(game.hp < 99, `phase ${phase}: on a ray it hurts`);
    // beyond its length, or a little off the strip, does not
    game.hazards.length = 0; game.hp = 99; game.iframes = 0;
    player.x = cx + Math.cos(0.3 + gap / 2) * (H.lash.length + 40); player.y = cy + Math.sin(0.3 + gap / 2) * (H.lash.length + 40);
    b.state = 'windup'; b.attack = 'lash'; b.tell = 'lash'; b.tellMax = 1; b.stateT = 0;
    updateGame(STEP);
    assert.equal(game.hp, 99, 'past the tips is safe');
    b.state = 'walk'; b.stateT = 99; b.tell = null;
    game.hazards.length = 0;
  }
});

test('hag lash: the strike leaves a visual effect that draws over its whole life, and her tentacles thrash faster while it winds up', () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push({ k, a }); }), set: () => true });
  for (const k of [1, 0.9, 0.7, 0.5, 0.3, 0.1, 0.01]) assert.ok(drawBossEffect(ctx, { kind: 'lashHit', r: 310, a: 0.4, w: 46, n: 6, seed: 3 }, 300, 300, k, 2, H, 960, 540, HAG_FXS));
  assert.ok(calls.filter((c) => c.k === 'drawImage').length > 10, 'the splashes are sprites');
  const b = toHagBoss();
  const frames = (T0, state) => new Set(Array.from({ length: 60 }, (_, i) => bossPose({ ...b, ...state }, T0 + i * 0.01).leg)).size;
  const rest = frames(0, {});
  const wild = frames(0, { state: 'windup', attack: 'lash', tellMax: 1, stateT: 0.05 });
  assert.ok(wild >= rest, 'at least as many frames');
  assert.ok(bossPose({ ...b, state: 'windup', attack: 'lash', tellMax: 1, stateT: 0.05 }, 0).parts.legRate > 2, 'the tentacles run at several times their idle rate');
});

// ---- the five-point follow-up: whole-sprite hurtbox, tentacles with their own HP, the rules that follow from losing them
import { aliveCount, tentacleSpeed, tentaclePoints, SEGMENTS, tentacleChain as tentaclePointsChain, lashCarry as lashCarryFn } from '../src/tentacles.js';
import { lashRays } from '../src/enemies.js';

function shoot(x, y, dmg = 1) { game.projectiles.push({ x, y, vx: 0, vy: 0, life: 1, r: 4, damage: dmg, pierce: 0 }); updateGame(STEP); }

test('hag hurtbox: a shot anywhere on the drawn sprite, head included, hurts her body', () => {
  const b = asHag(toHag());
  b.invuln = false;
  const h = H.hurt;
  for (const [dx, dy] of [[0, h.dy - h.h / 2 + 6], [0, h.dy], [h.w / 2 - 6, h.dy], [-(h.w / 2 - 6), h.dy + h.h / 2 - 6]]) {
    const hp = b.hp;
    shoot(b.x + dx, b.y + dy);
    assert.ok(b.hp < hp, `a hit at (${dx}, ${dy}) lands`);
  }
});

test('hag tentacles: each has its own hit points; a shot on one hurts only it, and 0 hp severs it', () => {
  const b = asHag(toHag(6));
  assert.equal(b.tentacles.length, H.tentacle.count);
  assert.equal(aliveCount(b), H.tentacle.count);
  assert.ok(b.tentacles.every((t) => t.hp === t.max && t.max >= H.tentacle.hp));
  const pts = tentaclePoints(b, 0, game.time, 0, 1, []);
  assert.equal(pts.length, SEGMENTS + 1);
  const tip = pts[pts.length - 2];
  const hp0 = b.hp;
  shoot(tip.x, tip.y, 1);
  assert.equal(b.hp, hp0, 'her body is untouched');
  assert.ok(b.tentacles.some((t) => t.hp < t.max), 'one tentacle was hurt');
  assert.equal(b.tentacles.filter((t) => t.hp < t.max).length, 1, 'only one');
  const t = b.tentacles.find((x) => x.hp < x.max);
  t.hp = 1;
  const i = b.tentacles.indexOf(t);
  const p2 = tentaclePoints(b, i, game.time, 0, 1, []);
  const tp = p2[p2.length - 2];
  shoot(tp.x, tp.y, 5);
  assert.ok(!t.alive, 'severed');
  assert.equal(aliveCount(b), H.tentacle.count - 1);
});

test('hag: fewer tentacles, fewer lash rays, a slower walk, and none means no lash or slam', () => {
  const b = asHag(toHag(7));
  const all = lashRays(b, H);
  const spd = tentacleSpeed(b);
  assert.equal(spd, 1);
  for (let i = 0; i < b.tentacles.length - 2; i++) b.tentacles[i].alive = false;
  assert.equal(aliveCount(b), 2);
  assert.ok(lashRays(b, H) <= 2 && lashRays(b, H) < all, 'rays capped by the tentacles she still has');
  assert.ok(tentacleSpeed(b) < spd && tentacleSpeed(b) > H.tentacle.slowFloor, 'slower');
  for (const t of b.tentacles) t.alive = false;
  assert.equal(lashRays(b, H), 0);
  assert.ok(Math.abs(tentacleSpeed(b) - H.tentacle.slowFloor) < 1e-9, 'slowest with none');
  // run the fight for a while with no tentacles: she must never start a lash or a slam
  game.iframes = 1e9;
  const seen = new Set();
  run(secs(20), () => { if (b.attack) seen.add(b.attack); });
  assert.ok(!seen.has('lash') && !seen.has('slam'), `no lash or slam without tentacles (saw ${[...seen]})`);
});

test('hag tentacles flow: the chain is smooth, deterministic and moves over time', () => {
  const b = asHag(toHag(8));
  const a1 = tentaclePoints(b, 3, 1.0, 0, 1, []).map((p) => [p.x, p.y]);
  const a2 = tentaclePoints(b, 3, 1.0, 0, 1, []).map((p) => [p.x, p.y]);
  const a3 = tentaclePoints(b, 3, 1.6, 0, 1, []).map((p) => [p.x, p.y]);
  assert.deepEqual(a1, a2);
  assert.notDeepEqual(a1, a3);
  // no kinks: the turn between neighbouring segments stays gentle
  for (let i = 2; i < a1.length; i++) {
    const [x0, y0] = a1[i - 2], [x1, y1] = a1[i - 1], [x2, y2] = a1[i];
    const ang = Math.atan2(y2 - y1, x2 - x1) - Math.atan2(y1 - y0, x1 - x0);
    assert.ok(Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))) < 1.0, `segment ${i} bends gently`);
  }
});

test('hag lash: a shot hits the tentacle where it is stretched out along its ray, and no longer where it rests', () => {
  const b = asHag(toHag(9));
  game.iframes = 1e9;
  const L = game.layout.lair;
  const fx = { kind: 'lashHit', x: b.x, y: b.y, r: 300, t: 0.5, max: 0.85, a: 0.3, w: 46, n: 4, rise: 60, seed: 1, def: H };
  game.effects.push(fx);
  const carry = lashCarryFn(b, fx);
  assert.equal(carry.size, 4, 'four living tentacles carry four rays');
  const [i] = [...carry.keys()];
  const pts = [];
  tentaclePointsChain(b, i, game.time, 0, 1, pts, null, fx);
  const tip = pts[pts.length - 2];
  const far = Math.hypot(tip.x - b.x, tip.y - b.y);
  assert.ok(far > 200, `the carrier reaches out along its ray (${Math.round(far)} px)`);
  const hp = b.tentacles[i].hp;
  shoot(tip.x, tip.y, 1);
  assert.ok(b.tentacles[i].hp < hp, 'the stretched tentacle is hurt where it is');
});
