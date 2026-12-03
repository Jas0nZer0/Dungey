// Cleanup item 2: the overtime cue. Trigger time, off before 10:00, config zero = off, draw-only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const log = { images: 0, alphas: [] };
const ctx = new Proxy({}, {
  get(_t, k) {
    if (k === 'measureText') return () => ({ width: 10 });
    if (k === 'drawImage') return () => { log.images++; };
    return () => 0;
  },
  set(_t, k, v) { if (k === 'globalAlpha') log.alphas.push(v); return true; },
});
const off = (w, h) => ({ width: w, height: h, getContext: () => ({ createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }), putImageData() {} }) });
globalThis.document = {
  getElementById: () => ({ getContext: () => ctx, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }),
  createElement: () => off(1, 1),
};
globalThis.window = { addEventListener() {}, innerWidth: 960, innerHeight: 540 };

const { overtimeCue } = await import('../src/overtime.js');
const { OVERTIME_CUE } = await import('../src/art.config.js');
const { DIFFICULTY } = await import('../src/difficulty.config.js');
const { game, resetGame, updateGame, clockTime } = await import('../src/game.js');
const { on } = await import('../src/fx.js');
const { STEP } = await import('../src/config.js');
const { createAudio } = await import('../src/audio.js');
const R = await import('../src/render.js');

const cap = DIFFICULTY.softCap;

test('cue: off before the soft cap, on from it, ramps in and pulses', () => {
  for (const t of [0, 300, cap - 0.01]) assert.deepEqual(overtimeCue(t), { on: false, ramp: 0, pulse: 0, vignette: 0, music: 0 });
  assert.equal(overtimeCue(cap).on, true);
  assert.equal(overtimeCue(cap).vignette, 0, 'it eases in from nothing');
  const late = [];
  for (let i = 0; i < 100; i++) late.push(overtimeCue(cap + 5 + i * 0.03).vignette);
  assert.ok(Math.max(...late) > Math.min(...late), 'the edge pulses');
  assert.ok(Math.max(...late) <= OVERTIME_CUE.vignette + 1e-9, 'never stronger than the config peak');
  assert.ok(overtimeCue(cap + 100).music <= OVERTIME_CUE.music + 1e-9);
});

test('cue: zero strength switches each part off', () => {
  const c = overtimeCue(cap + 30, { ...OVERTIME_CUE, vignette: 0 });
  assert.equal(c.vignette, 0);
  assert.ok(c.music > 0);
  const d = overtimeCue(cap + 30, { ...OVERTIME_CUE, music: 0 });
  assert.equal(d.music, 0);
  assert.ok(overtimeCue(cap + 30, { ...OVERTIME_CUE, rampSeconds: 0 }).ramp === 1);
});

test('event: fires once, at the soft cap, never before, and again after a new run', () => {
  resetGame({ seed: 2 });
  game.iframes = 1e9;
  game.fireCd = 1e9;
  let fired = 0;
  let at = null;
  on('overtime', () => { fired++; at = clockTime(); });
  game.time = cap - 1;
  for (let i = 0; i < 50; i++) updateGame(STEP);
  assert.equal(fired, 0, 'nothing before 10:00');
  for (let i = 0; i < 120; i++) updateGame(STEP);
  assert.equal(fired, 1, 'once when overtime begins');
  assert.ok(Math.abs(at - cap) < 2 * STEP);
  for (let i = 0; i < 300; i++) updateGame(STEP);
  assert.equal(fired, 1, 'never again');
  resetGame({ seed: 3 });
  game.iframes = 1e9;
  game.fireCd = 1e9;
  game.time = cap + 1;
  updateGame(STEP);
  assert.equal(fired, 2, 'a new run fires it once more');
});

test('render: the red edge pulse is drawn only in overtime and never in the base theme', () => {
  resetGame({ seed: 4 });
  game.iframes = 0;
  game.time = 100;
  log.alphas = [];
  R.render(false);
  const base = [...log.alphas];
  game.time = cap + 3.2; // the pulse is above zero here
  const want = overtimeCue(clockTime()).vignette;
  assert.ok(want > 0);
  log.alphas = [];
  R.render(false);
  assert.ok(log.alphas.includes(want), 'the edge is drawn at the cue strength');
  assert.ok(!base.includes(want), 'and not before 10:00');
  assert.equal(game.floor, 1, 'the floor and so its look is unchanged');
});

test('audio: the overtime step is clamped, defaults to off and does not touch the theme blend', () => {
  const audio = createAudio({ AudioContextCtor: function Fake() {}, setTimer() { return 1; }, clearTimer() {} });
  assert.equal(audio.state.intensity, 0);
  audio.setIntensity(5);
  assert.equal(audio.state.intensity, 1);
  audio.setIntensity(-1);
  assert.equal(audio.state.intensity, 0);
  const b = audio.state.blend;
  audio.setIntensity(0.5);
  assert.equal(audio.state.blend, b);
  audio.setIntensity(0);
});

test('the cue is draw-only: simulation, aim and collision modules never import it', () => {
  for (const f of ['game.js', 'entities.js', 'camera.js', 'input.js', 'collision.js', 'arrow.js', 'enemies.js', 'flowfield.js']) {
    const src = fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
    assert.ok(!/overtime\.js|OVERTIME_CUE|overtimeCue/.test(src), `${f} must not read the cue`);
  }
  const own = fs.readFileSync(new URL('../src/overtime.js', import.meta.url), 'utf8');
  assert.ok(!/game\.js/.test(own));
});
