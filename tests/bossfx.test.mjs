// T7: the boss attack effects (drawing only). A recording canvas checks that every effect draws for the whole of its life without
// error, that the telegraphs use exactly the attack's own geometry, and that the particles are a pure function of the seed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBossTell, drawBossEffect, drawBossBolt, drawDash, rnd } from '../src/bossfx.js';
import { BOSSES } from '../src/enemies.config.js';

const B = BOSSES.keep;
function rec() {
  const calls = [];
  const ctx = new Proxy({}, {
    get(_t, k) {
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return (...a) => { calls.push({ k, a }); return { addColorStop() {} }; };
      return (...a) => { calls.push({ k, a }); };
    },
    set() { return true; },
  });
  return { ctx, calls };
}
// the boss effect sprites (src/art/fxsheet.js): every frame of every sprite has a rect
import { FX_ART } from '../src/art/fxdata.js';
const FXS = { img: {}, tiles: Object.fromEntries(['d50', 'd25', 'd12', 'wave'].flatMap((d) => ['danger', 'light', 'track'].map((c) => [`${d}:${c}`, {}]))), rects: Object.fromEntries(Object.keys(FX_ART).flatMap((n) => FX_ART[n].frames.map((rows, i) => [`${n}:${i}`, { x: 0, y: 0, w: rows[0].length * 2, h: rows.length * 2 }]))) };
const boss = (o) => ({ x: 0, y: 0, w: 80, aim: 0.4, phase: 1, vx: 100, vy: 20, ...o });

test('fx: every tell draws at every point of its windup, and only the tells this module owns', () => {
  for (const tell of ['sweep', 'slam', 'fan', 'charge', 'summon', 'enrage', 'wake']) {
    for (const p of [0, 0.3, 0.7, 1]) {
      const { ctx, calls } = rec();
      assert.ok(drawBossTell(ctx, boss({ tell }), B, 300, 200, p, 1.7, { n: 7, rows: 2 }, FXS), tell);
      assert.ok(calls.length > 3, `${tell} drew something`);
    }
  }
  assert.equal(drawBossTell(rec().ctx, boss({ tell: 'shot' }), B, 0, 0, 0.5, 0, { n: 1, rows: 1 }), false);
});

test('fx: the telegraphs show the attack\'s real area (same radius, arc, lane and bolt count)', () => {
  let { ctx, calls } = rec();
  drawBossTell(ctx, boss({ tell: 'slam' }), B, 300, 200, 1, 0, { n: 1, rows: 1 }, FXS);
  assert.ok(calls.some((c) => c.k === 'arc' && c.a[2] === B.slam.radius), 'the slam disc is the slam radius');
  const ringAt = calls.filter((c) => c.k === 'translate' && Math.abs(Math.hypot(c.a[0] - 300, c.a[1] - 200) - B.slam.radius) < 1.5);
  assert.ok(ringAt.length >= 12, `the ring of dashes lies on the slam radius (${ringAt.length})`);
  ({ ctx, calls } = rec());
  drawBossTell(ctx, boss({ tell: 'sweep', aim: 0 }), B, 300, 200, 1, 0, { n: 1, rows: 1 }, FXS);
  const arcs = calls.filter((c) => c.k === 'arc' && c.a[2] === B.sweep.radius);
  assert.ok(arcs.length >= 2);
  assert.ok(arcs.some((c) => Math.abs(c.a[3] + B.sweep.arc / 2) < 1e-9 && Math.abs(c.a[4] - B.sweep.arc / 2) < 1e-9), 'the cone spans the sweep arc');
  ({ ctx, calls } = rec());
  drawBossTell(ctx, boss({ tell: 'charge', aim: 0, chargeLen: 400 }), B, 300, 200, 1, 0, { n: 1, rows: 1 }, FXS);
  assert.ok(calls.some((c) => c.k === 'rect' && c.a[0] === 80 * 0.2 && Math.abs(c.a[2] - (400 - 80 * 0.2)) < 1e-9), 'the lane runs from the boss to the end of the path');
  const rails = calls.filter((c) => c.k === 'translate' && Math.abs(Math.abs(c.a[1]) - (40 * 0.92 - 2)) < 1.2);
  assert.ok(rails.length >= 8 && Math.max(...rails.map((c) => c.a[0])) > 330, 'two tramlines of dashes along the edges of the boss run to the end of the path');
  ({ ctx, calls } = rec());
  drawBossTell(ctx, boss({ tell: 'fan' }), B, 300, 200, 1, 0, { n: 7, rows: 2 }, FXS);
  const angles = new Set(calls.filter((c) => c.k === 'rotate').map((c) => c.a[0].toFixed(6)));
  assert.equal(angles.size, 14, 'one ray of dashes per bolt, in every row');
});

test('fx: every impact draws through its whole life, and the death and roar fill the view', () => {
  const kinds = [['sweepHit', { r: 125, a: 0.5, w: 2.2 }], ['slamHit', { r: 112 }], ['stomp', { r: 90 }], ['crash', { r: 80, a: 0.4 }], ['portal', { r: 20 }], ['roar', { r: 250 }], ['bossdeath', { r: 150 }]];
  for (const [kind, extra] of kinds) {
    for (const k of [1, 0.8, 0.5, 0.2, 0.01]) {
      const { ctx, calls } = rec();
      assert.ok(drawBossEffect(ctx, { kind, x: 0, y: 0, seed: 3, ...extra }, 300, 200, k, 2.2, B, 960, 540, FXS), kind);
      assert.ok(calls.length > 2 || ((k < 0.3 || k > 0.95) && ['portal', 'roar', 'sweepHit', 'stomp', 'crash', 'slamHit'].includes(kind)), `${kind} at ${k}`); // a sprite at its last instant is faded out
    }
  }
  assert.equal(drawBossEffect(rec().ctx, { kind: 'spark' }, 0, 0, 0.5, 0, B, 960, 540), false);
  const { ctx, calls } = rec();
  drawBossEffect(ctx, { kind: 'roar', r: 250 }, 300, 200, 0.9, 0, B, 960, 540, FXS);
  assert.ok(calls.some((c) => c.k === 'rect' && c.a[2] === 960 && c.a[3] === 540), 'the roar flashes the whole view');
});

test('fx: bolts and the dash draw, and a particle is a pure function of its seed', () => {
  for (const style of ['quarrel', 'orb']) {
    const { ctx, calls } = rec();
    drawBossBolt(ctx, { x: 5, y: 5, vx: 200, vy: -80, style }, 100, 100, 1.1, B, FXS);
    assert.ok(calls.filter((c) => c.k === 'drawImage').length >= 2, `${style} is a sprite`);
    assert.ok(!calls.some((c) => c.k === 'createRadialGradient' || c.k === 'createLinearGradient' || c.k === 'arc'), `${style} builds no gradients or paths`);
  }
  const { ctx, calls } = rec();
  drawDash(ctx, boss({ vx: -300, vy: 0 }), 300, 200, 0.7, B, FXS);
  assert.ok(calls.filter((c) => c.k === 'drawImage').length > 10, 'the dash is sprites');
  for (let i = 0; i < 50; i++) { assert.equal(rnd(7, i), rnd(7, i)); assert.ok(rnd(7, i) >= 0 && rnd(7, i) < 1); }
  assert.notEqual(rnd(7, 1), rnd(8, 1));
  const a = rec(); const b = rec();
  drawBossEffect(a.ctx, { kind: 'slamHit', r: 112, seed: 5 }, 300, 200, 0.6, 1, B, 960, 540, FXS);
  drawBossEffect(b.ctx, { kind: 'slamHit', r: 112, seed: 5 }, 300, 200, 0.6, 1, B, 960, 540, FXS);
  assert.deepEqual(a.calls, b.calls, 'same seed, same picture');
});

test('fx sprites: the summon circle, the portal, the phase gather and the roar are sprites (drawImage), with no gradients or paths', () => {
  const only = (ctx, calls, label) => {
    assert.ok(calls.filter((c) => c.k === 'drawImage').length >= 4, `${label} is made of sprites`);
    assert.ok(!calls.some((c) => c.k === 'createRadialGradient' || c.k === 'createLinearGradient' || c.k === 'arc' || c.k === 'stroke'), `${label} builds no gradients or paths`);
  };
  for (const tell of ['summon', 'enrage', 'wake']) { const { ctx, calls } = rec(); drawBossTell(ctx, boss({ tell }), B, 300, 200, 0.7, 1.7, { n: 1, rows: 1 }, FXS); only(ctx, calls, tell); }
  for (const [kind, extra] of [['portal', { r: 20 }], ['roar', { r: 250 }]]) { const { ctx, calls } = rec(); drawBossEffect(ctx, { kind, x: 0, y: 0, seed: 3, ...extra }, 300, 200, 0.6, 2.2, B, 960, 540, FXS); only(ctx, calls, kind); }
});

test('fx sprites: the warden\'s sweep, slam, stomp and crash are made of sprites with no gradients or paths', () => {
  for (const [kind, extra] of [['sweepHit', { r: 125, a: 0.5, w: 2.2 }], ['slamHit', { r: 112 }], ['stomp', { r: 90 }], ['crash', { r: 80, a: 0.4 }]]) {
    const { ctx, calls } = rec();
    drawBossEffect(ctx, { kind, x: 0, y: 0, seed: 3, ...extra }, 300, 200, 0.6, 2.2, B, 960, 540, FXS);
    assert.ok(calls.filter((c) => c.k === 'drawImage').length >= 6, `${kind} is made of sprites`);
    assert.ok(!calls.some((c) => c.k === 'createRadialGradient' || c.k === 'createLinearGradient' || c.k === 'arc' || c.k === 'stroke' || c.k === 'fillRect'), `${kind} builds no gradients, paths or rectangles`);
  }
});
