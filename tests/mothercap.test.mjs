// T7: the Fungal Caverns boss, the Mother Cap. Her spore bombs, roots, slam and sporelings, the telegraphs that show them, and her art.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, STEP } from '../src/config.js';
import { BOSSES, bossDef } from '../src/enemies.config.js';
import { player } from '../src/entities.js';
import { game, resetGame, updateGame } from '../src/game.js';
import { bossPose, CAP_POSES } from '../src/bossrig.js';
import { drawBossTell, drawHazards, drawBossEffect } from '../src/bossfx.js';
import { bossDesignOf } from '../src/art/data.js';
import { FX_ART } from '../src/art/fxdata.js';

const C = BOSSES.caverns;
const secs = (s) => Math.round(s / STEP);
const run = (n) => { for (let i = 0; i < n; i++) updateGame(STEP); };
const FXS = { img: {}, tiles: Object.fromEntries(['d50', 'd25', 'd12', 'wave'].flatMap((d) => ['danger', 'light', 'track', 'tent'].map((c) => [`${d}:${c}`, {}]))), rects: Object.fromEntries(Object.entries(FX_ART).flatMap(([n, a]) => a.frames.map((r, i) => [`${n}:${i}`, { x: 0, y: 0, w: r[0].length * 2, h: r.length * 2 }]))) };
function fake() {
  const calls = [];
  return { calls, ctx: new Proxy({}, { get: (_t, k) => (...a) => { calls.push({ k, a }); return { addColorStop() {} }; }, set: () => true }) };
}
const spriteOnly = (calls, label) => {
  assert.ok(calls.some((c) => c.k === 'drawImage'), `${label} is made of sprites`);
  assert.ok(!calls.some((c) => /Gradient|^stroke|^fillRect/.test(c.k)), `${label} has no gradients or strokes`);
};
function toCap(seed = 5) {
  resetGame({ seed });
  game.spawnCd = 1e9; game.fireCd = 1e9; game.iframes = 1e9;
  const R = game.layout.lair;
  player.x = (R.x + 3.5) * TILE; player.y = (R.cy + 0.5) * TILE;
  run(secs(0.4));
  const b = game.boss;
  assert.ok(game.arena && b);
  Object.assign(b, { def: C, w: C.size, h: C.size, phase: 1, invuln: false, state: 'walk', stateT: 999, waveT: 999 });
  game.grace = 0; game.hp = 99; game.iframes = 1e9;
  return b;
}
function begin(b, name, phase = 1) { // start the windup of `name`
  Object.assign(b, { phase, def: { ...C, attacks: [[name], [name], [name]], thinks: [0, 0, 0] }, state: 'walk', stateT: 0 });
  run(2);
  assert.equal(b.attack, name);
  b.def = { ...b.def, thinks: [99, 99, 99] }; // only this one
}

test('mother cap: the Caverns boss has her own attacks, a tell for each, a look per phase, poses, and a wide low body of her own', () => {
  assert.equal(bossDef('caverns'), C);
  for (const a of ['spores', 'roots', 'slam', 'summon']) { assert.ok(C.attacks.every((l) => l.includes(a)), a); assert.ok(C[a].windup >= 0.9 && CAP_POSES[a].wind && CAP_POSES[a].strike, a); }
  assert.equal(C.looks.length, 3);
  const d = bossDesignOf('caverns');
  const w = Math.max(...d.parts.cap.rows.map((r) => r.length)); const h = d.canvas.h;
  assert.ok(w > h * 1.2, `wider than tall (${w}x${h})`);
  assert.ok(C.speeds.every((s, i) => s < BOSSES.crypt.speeds[i]), 'the slowest boss: she is planted');
  // the hurtbox covers the drawn body (its canvas sits with its foot at size / 2 + 2 below her)
  const foot = C.size / 2 + 2;
  assert.ok(C.hurt.dy - C.hurt.h / 2 <= foot - d.canvas.h * 2 + 8 && C.hurt.dy + C.hurt.h / 2 >= foot - 8 && C.hurt.w >= w * 2 - 12);
});

test('mother cap spores: each bomb lands on its marked spot and leaves poison that bites every tick inside the ring, not outside it, and then clears', () => {
  for (const phase of [1, 2, 3]) {
    const b = toCap(phase);
    begin(b, 'spores', phase);
    const { spots } = b.plan;
    assert.equal(spots.length, C.spores.count[phase - 1]);
    assert.ok(Math.hypot(spots[0].x - player.x, spots[0].y - player.y) < 60, 'the first is under the player');
    run(secs(C.spores.windup + 0.05));
    const clouds = game.hazards.filter((h) => h.kind === 'cloud');
    assert.deepEqual(clouds.map((h) => [h.x, h.y]), spots.map((s) => [s.x, s.y]), 'where it was shown');
    if (phase > 1) continue;
    const c = { ...clouds[0], delay: 0.01 };
    game.hazards = [c]; b.x += 0; // one cloud, player in the middle of it
    player.x = c.x; player.y = c.y; game.iframes = 0;
    const hp = game.hp;
    run(secs(0.3)); assert.equal(game.hp, hp, 'a moment to step out');
    run(secs(0.3)); assert.equal(game.hp, hp - 1, 'then it bites');
    game.iframes = 0; run(secs(0.5)); assert.equal(game.hp, hp - 1, 'not again before the tick');
    game.iframes = 0; run(secs(0.7)); assert.equal(game.hp, hp - 2);
    player.x = c.x + c.r + player.w; game.iframes = 0; run(secs(1.5)); assert.equal(game.hp, hp - 2, 'safe outside the ring');
    run(secs(4)); assert.ok(!game.hazards.includes(c), 'it clears');
  }
});

test('mother cap roots: the wave breaks out along the marked rays from the inside out; standing still in the gap is safe, standing on a ray hurts', () => {
  for (const phase of [1, 2, 3]) {
    const b = toCap(phase + 3);
    begin(b, 'roots', phase);
    const pl = b.plan;
    assert.equal(pl.n, C.roots.rays[phase - 1]);
    for (const q of pl.points) assert.ok(Math.hypot(q.x - player.x, q.y - player.y) > C.roots.radius + player.w / 2, 'the player starts in a gap');
    const ray = pl.points.filter((q) => q.ray === 0);
    for (let i = 1; i < ray.length; i++) assert.ok(ray[i].delay > ray[i - 1].delay, 'outward');
    game.iframes = 0;
    const hp = game.hp;
    run(secs(C.roots.windup + 0.05));
    assert.equal(game.hazards.filter((h) => h.kind === 'root').length, pl.points.length, 'every root that was shown, and no other');
    run(secs(1.6));
    assert.equal(game.hp, hp, 'standing still in the gap');
    assert.equal(game.hazards.length, 0, 'they sink away');
    const q = { kind: 'root', x: player.x, y: player.y, r: C.roots.radius, delay: 0.2, erupt: C.roots.erupt, linger: C.roots.linger, damage: 2, t: 0, fired: false, hit: false, seed: 1 };
    game.hazards.push(q); game.iframes = 0;
    run(secs(0.3)); assert.equal(game.hp, hp, 'not before it breaks out');
    run(secs(0.5)); assert.equal(game.hp, hp - 2, 'once');
  }
});

test('mother cap: tells, hazards and effects are sprites and dither zones of the attack\'s own size', () => {
  const b = toCap(9);
  for (const a of ['spores', 'roots']) {
    begin(b, a);
    const { ctx, calls } = fake();
    assert.ok(drawBossTell(ctx, b, C, 200, 200, 0.8, 1, { n: 0, rows: 1 }, FXS));
    spriteOnly(calls, a);
    const discs = calls.filter((c) => c.k === 'arc');
    const marks = b.plan.spots ?? b.plan.points;
    assert.equal(discs.length, marks.length);
    discs.forEach((c, i) => { assert.equal(c.a[2], b.plan.radius); assert.ok(Math.hypot(c.a[0] - (marks[i].x + 200 - b.x), c.a[1] - (marks[i].y + 200 - b.y)) < 1e-6); });
  }
  const cloud = { kind: 'cloud', x: 100, y: 100, r: 50, flight: 0.6, from: { x: 0, y: 0 }, life: 3, seed: 5, t: 0 };
  const root = { kind: 'root', x: 300, y: 100, r: 24, erupt: 0.18, linger: 0.6, seed: 5, t: 0, delay: 0 };
  for (const h of [{ ...cloud, delay: 0.3 }, { ...cloud, delay: 0.9 }, { ...cloud, delay: 0, t: 1 }, { ...root, delay: 0.2 }, ...[0.05, 0.12, 0.3, 0.6, 0.7].map((t) => ({ ...root, t }))]) {
    const { ctx, calls } = fake();
    drawHazards(ctx, [h], 0, 0, 1, C, FXS);
    spriteOnly(calls, `${h.kind} at ${h.t}/${h.delay}`);
  }
  const { ctx, calls } = fake();
  assert.ok(drawBossEffect(ctx, { kind: 'sporeBurst', r: 60, seed: 3 }, 100, 100, 0.6, 1, C, 960, 540, FXS));
  spriteOnly(calls, 'sporeBurst');
  for (const a of Object.keys(CAP_POSES)) { const p = bossPose({ ...b, attack: a, state: 'windup', tellMax: 1, stateT: 0.1 }, 1); assert.ok(p.cast > 0.5 && ['body', 'offhand', 'weapon'].every((k) => Number.isFinite(p.parts[k].rot + p.parts[k].dy))); }
});

test('mother cap feel: the slam squats, leaps and lands exactly as it hits, the roots plunge with the blow, and nothing jumps between windup and strike', () => {
  const b = toCap(10);
  const at = (attack, o) => bossPose({ ...b, flash: 0, attack, tellMax: 1, ...o }, 1);
  const wind = (attack, p) => at(attack, { state: 'windup', stateT: 1 - p, strikeT: undefined });
  assert.ok(wind('slam', 0.5).parts.body.dy > 3 && wind('slam', 0.5).lift < 1, 'first the squat');
  assert.ok(wind('slam', 0.88).lift > 18, 'then the leap');
  assert.ok(wind('slam', 1).lift < 0.01, 'on the floor when it hurts');
  for (const a of ['slam', 'roots']) {
    const end = wind(a, 1); const hit = at(a, { state: 'recover', stateT: 1, strikeT: 0 });
    for (const part of ['body', 'offhand', 'weapon']) assert.ok(Math.abs(end.parts[part].dy - hit.parts[part].dy) < 1.2 && Math.abs(end.parts[part].rot - hit.parts[part].rot) < 0.15, `${a}: ${part} carries on`);
  }
  // the cap rides on its own: it moves against the stalk at rest and rocks after a blow, then settles
  const gap = (o, T) => { const p = bossPose({ ...b, flash: 0, attack: 'slam', ...o }, T).parts; return p.cap.dy; };
  const rest = Array.from({ length: 40 }, (_, i) => gap({ state: 'walk', strikeT: undefined }, i * 0.1));
  assert.ok(Math.max(...rest) - Math.min(...rest) > 2, 'it breathes');
  // faces: a blink now and then, the roar in a transition and as a blow lands, asleep as she wakes
  const faces = new Set(Array.from({ length: 200 }, (_, i) => bossPose({ ...b, state: 'walk', strikeT: undefined }, i * 0.05).face));
  assert.deepEqual([...faces].sort(), [0, 1]);
  assert.equal(at('slam', { state: 'transition', stateT: 0.5 }).face, 2);
  assert.equal(at('slam', { state: 'wake', stateT: 0.9 }).face, 1);
});

test('mother cap: she is repainted for phases 2 and 3 with tokens her art uses, and every part and power point is on her canvas', async () => {
  const { paletteOf } = await import('../src/art/sheet.js');
  const d = bossDesignOf('caverns');
  assert.equal(d.recolor.length, 3);
  for (const i of [1, 2]) { assert.equal(C.looks[i].recolor, i); for (const [k, v] of Object.entries(d.recolor[i])) { assert.ok(k in paletteOf('caverns'), k); assert.match(v, /^#[0-9a-f]{6}$/); } }
  assert.equal(new Set([paletteOf('caverns').mcapG.slice(0, 3).join(), ...[1, 2].map((i) => d.recolor[i].mcapG)]).size, 3, 'a glow of its own in each phase');
  for (const p of ['cap', 'face0', 'face1', 'face2']) assert.ok(d.parts[p], p);
  for (const pts of Object.values(d.casts)) for (const [part, x, y] of pts) assert.ok(d.pivots[part] && x >= 0 && x <= d.canvas.w && y >= 0 && y <= d.canvas.h);
});
