// Purchase feedback on the Sanctum web: what a purchase records and how it looks over time.
import test from 'node:test';
import assert from 'node:assert/strict';

const F = await import('../src/sanctumFx.js');
const { FX } = F;
const fixed = () => 0.5; // a steady "random" for the sparks

test('a purchase: flash, floating cost and sparks on the box, all gone when done', () => {
  F.clear();
  F.bought('hourglass', 25, { skilltree: 1, hourglass: 1 }, { skilltree: 1, hourglass: 2 }, 10, fixed);
  assert.ok(F.flashAlpha('hourglass', 10) > 0.6);
  assert.ok(F.flashAlpha('hourglass', 10 + FX.flash / 2) < F.flashAlpha('hourglass', 10));
  assert.equal(F.flashAlpha('hourglass', 10 + FX.flash + 1e-6), 0);
  assert.equal(F.flashAlpha('overtime', 10), 0, 'only the bought box');
  const f0 = F.floats(10);
  assert.deepEqual(f0.map((f) => f.text), ['-25']);
  const f1 = F.floats(10 + FX.float * 0.9);
  assert.ok(f1[0].dy > f0[0].dy && f1[0].alpha < 1, 'rises and fades');
  const s = F.sparks(10 + 0.1);
  assert.equal(s.length, FX.sparks);
  assert.ok(s.every((p) => Math.hypot(p.x, p.y) > 0 && p.frame >= 0 && p.frame < 4));
  F.prune(100);
  assert.equal(F.sfx.list.length, 0);
});

test('a purchase lights lines with running gold, and fades in what it reveals after the gold arrives', async () => {
  F.clear();
  F.bought('skilltree', 5, {}, { skilltree: 1 }, 0, fixed);
  const kinds = (k) => F.sfx.list.filter((e) => e.kind === k);
  assert.ok(kinds('wire').length >= 6, 'root to each visible hub');
  const L = (await import('../src/sanctumLayout.js'));
  const lit = L.webLines({ skilltree: 1 }, true).find((l) => l.met);
  assert.equal(F.wireProgress(lit, 0), 0);
  assert.ok(Math.abs(F.wireProgress(lit, FX.wire / 2) - 0.5) < 1e-9);
  assert.equal(F.wireProgress(lit, FX.wire + 1e-6), null, 'done: drawn as a plain gold line');
  // Hourglass goes from ???? to shown; Overtime from hidden to ????; Depths' hub appears
  assert.ok(kinds('node').some((e) => e.id === 'hourglass' && e.from > 0));
  assert.ok(kinds('node').some((e) => e.id === 'overtime' && e.from === 0));
  assert.equal(F.nodeAlpha('overtime', 0.1), 0, 'hidden until the gold arrives');
  assert.ok(F.nodeAlpha('overtime', FX.revealDelay + FX.reveal / 2) > 0.4);
  assert.equal(F.nodeAlpha('overtime', FX.revealDelay + FX.reveal), 1);
  assert.equal(F.nodeAlpha('shooters', 0.1) < 1, true);
  assert.equal(F.nodeAlpha('tanks', 0.1), 1, 'untouched nodes are drawn as normal');
  F.clear();
});

test('a refused purchase shakes the box, and nothing else', () => {
  F.clear();
  F.refused('overtime', 3);
  assert.equal(F.sfx.list.length, 1);
  const xs = [0.02, 0.05, 0.08, 0.12].map((d) => F.shakeX('overtime', 3 + d));
  assert.ok(xs.some((x) => x !== 0));
  assert.ok(xs.every((x) => Math.abs(x) <= FX.shakePx));
  assert.equal(F.shakeX('overtime', 3 + FX.shake + 1e-6), 0);
  assert.equal(F.shakeX('hourglass', 3.05), 0);
  F.clear();
});

test('the Sanctum records effects when a click buys or is refused', async () => {
  const { installFakeCanvas } = await import('./helpers/fake-canvas.mjs');
  globalThis.AudioContext = function StubAudioContext() {};
  const fake = installFakeCanvas();
  const R = await import('../src/render.js');
  R.setCanvasFactory(fake.offscreen);
  const UI = await import('../src/ui.js');
  const SL = await import('../src/sanctumLayout.js');
  const { store } = await import('../src/storage.js');
  store.clear();
  store.data.embers = 5;
  UI.toTitle();
  UI.openSanctum('title');
  const at = (id) => { const r = SL.sanctumRects(UI.ui.cam, store.data.ranks).find((x) => x.id === id); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; };
  F.clear();
  UI.handleMenuInput([], [at('skilltree')]);
  assert.equal(store.rank('skilltree'), 1);
  assert.ok(F.sfx.list.some((e) => e.kind === 'flash' && e.id === 'skilltree'));
  assert.ok(F.sfx.list.some((e) => e.kind === 'float' && e.text === '-5'));
  UI.handleMenuInput([], [at('hourglass')]); // 0 embers left
  assert.ok(F.sfx.list.some((e) => e.kind === 'shake' && e.id === 'hourglass'));
  R.render(false); // draws mid-animation without errors
  F.clear();
  store.clear();
});
