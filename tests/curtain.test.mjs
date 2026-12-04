import test from 'node:test';
import assert from 'node:assert/strict';
const C = await import('../src/curtain.js');

test('curtain: scenes are menu, Sanctum and run; overlays from the pause menu stay in the run', () => {
  assert.equal(C.sceneOf({ screen: null }), 'run');
  assert.equal(C.sceneOf({ screen: 'title' }), 'menu');
  assert.equal(C.sceneOf({ screen: 'settings', from: 'title' }), 'menu');
  assert.equal(C.sceneOf({ screen: 'settings', from: 'pause' }), 'run');
  assert.equal(C.sceneOf({ screen: 'title', from: 'pause' }), 'menu');
  assert.equal(C.sceneOf({ screen: 'sanctum' }), 'sanctum');
});

test('curtain: the old frame fades to black, then the new screen fades in, then it is over', () => {
  const { out, in: inn } = C.CURTAIN;
  assert.deepEqual(C.curtainAt(0), { old: 1, black: 0 });
  const mid = C.curtainAt(out / 2);
  assert.equal(mid.old, 1);
  assert.ok(Math.abs(mid.black - 0.5) < 1e-9);
  const back = C.curtainAt(out + inn / 2);
  assert.equal(back.old, 0);
  assert.ok(Math.abs(back.black - 0.5) < 1e-9);
  assert.equal(C.curtainAt(out + inn + 1e-6), null);
  assert.ok(out + inn <= 0.4, 'quick');
});
