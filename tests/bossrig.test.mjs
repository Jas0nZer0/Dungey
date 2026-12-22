// T7: the boss rig's poses and phase looks (pure functions; the drawing itself is covered by the render tests).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bossPose, partPoint, POSES, REST, ROAR, STRIKE, SETTLE } from '../src/bossrig.js';
import { BOSSES } from '../src/enemies.config.js';
import { bossDesignOf } from '../src/art/data.js';

const base = (o) => ({ state: 'walk', stateT: 5, tellMax: 1, attack: null, strikeT: undefined, ...o });
const flat = (pose) => [...['body', 'offhand', 'weapon'].flatMap((n) => [pose.parts[n].dx, pose.parts[n].dy, pose.parts[n].rot]), pose.parts.lift ?? 0];
const moved = (a, b) => flat(a).some((v, i) => Math.abs(v - flat(b)[i]) > 0.01);

test('rig: every pose is finite, and every attack looks different from rest and from the others while it winds up', () => {
  for (const atk of Object.keys(POSES)) {
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const pose = bossPose(base({ state: 'windup', attack: atk, tellMax: 1, stateT: 1 - p }), 1.3);
      assert.ok(flat(pose).every(Number.isFinite), `${atk} at ${p}`);
    }
    const end = bossPose(base({ state: 'windup', attack: atk, tellMax: 1, stateT: 0 }), 0);
    assert.ok(moved(end, { parts: REST }), `${atk}: the wound-up pose is not the rest pose`);
    for (const other of Object.keys(POSES)) if (other !== atk) {
      assert.ok(moved(end, bossPose(base({ state: 'windup', attack: other, tellMax: 1, stateT: 0 }), 0)), `${atk} and ${other} are told apart by pose`);
    }
  }
});

test('rig: a windup grows toward its pose, the strike lands within STRIKE seconds, and it settles back to rest', () => {
  const dist = (pose) => flat(pose).reduce((s, v) => s + Math.abs(v), 0);
  for (const atk of ['sweep', 'slam', 'fan', 'summon']) {
    const d = [0, 0.3, 0.6, 1].map((p) => dist(bossPose(base({ state: 'windup', attack: atk, tellMax: 1, stateT: 1 - p }), 0)));
    assert.ok(d[0] < d[1] && d[1] < d[2] && d[2] < d[3], `${atk}: the pose builds up through the windup`);
    const struck = bossPose(base({ state: 'recover', attack: atk, strikeT: STRIKE }), 0);
    assert.ok(moved(struck, bossPose(base({ state: 'windup', attack: atk, tellMax: 1, stateT: 0 }), 0)), `${atk}: the strike is a different pose from the windup`);
    assert.ok(struck.swing > 0.9, `${atk}: full swing at the strike`);
    const done = bossPose(base({ state: 'recover', attack: atk, strikeT: STRIKE + SETTLE + 0.01 }), 0.4);
    assert.ok(done.swing === 0 && done.cast === 0, `${atk}: settled`);
  }
  const dash = bossPose(base({ state: 'attack', attack: 'charge' }), 0);
  assert.equal(dash.parts.body.rot, POSES.charge.strike.body.rot, 'the charge holds its lean');
});

test('rig: the phase roar raises the blade and shakes, then lets go', () => {
  const mid = bossPose(base({ state: 'transition', tellMax: 1.2, stateT: 0.6 }), 0.5);
  assert.ok(mid.cast > 0.9);
  assert.ok(Math.abs(mid.parts.weapon.rot - ROAR.weapon.rot) < 0.01);
  const end = bossPose(base({ state: 'transition', tellMax: 1.2, stateT: 0.01 }), 0.5);
  assert.ok(end.cast < 0.2, 'eased out at the end');
});

test('rig: partPoint follows the turn of a part and the lean of the body', () => {
  const design = bossDesignOf('keep');
  const rest = bossPose(base(), 0);
  rest.parts.body = { dx: 0, dy: 0, rot: 0 };
  rest.parts.weapon = { dx: 0, dy: 0, rot: 0 };
  const tip = [39, 26 + 22];
  assert.deepEqual(partPoint(design, rest, 'weapon', tip), tip, 'no pose, no change');
  rest.parts.weapon.rot = Math.PI; // the blade turned fully up: the tip is 22 px above the grip
  const up = partPoint(design, rest, 'weapon', tip);
  assert.ok(Math.abs(up[0] - 39) < 1e-9 && Math.abs(up[1] - (26 - 22)) < 1e-9);
  rest.parts.body = { dx: 3, dy: -2, rot: 0 };
  assert.ok(Math.abs(partPoint(design, rest, 'body', [10, 10])[0] - 13) < 1e-9);
});

test('rig: every phase has a look, stronger as the boss weakens, and the first is the plain art', () => {
  for (const def of Object.values(BOSSES)) {
    assert.equal(def.looks[0], null, 'phase 1 is as drawn');
    assert.ok(def.looks[2].aura > def.looks[1].aura, 'more embers in the last phase');
    if (def.looks[1].recolor) { assert.notEqual(def.looks[1].recolor, def.looks[2].recolor, 'a boss that is repainted has new colours in each phase'); continue; }
    assert.ok(def.looks[1].a > 0 && def.looks[2].a > def.looks[1].a, 'the wash grows');
    assert.ok(def.looks[2].cracks, 'and cracks in the last phase');
  }
});
