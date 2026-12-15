// M5: render smoke test against a recording fake canvas. It cannot judge looks (that is a human
// check) but it catches runtime errors in every draw path and proves the arrow glow is only drawn
// after the unlock. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';

// A canvas context that records the calls and property writes the renderer makes.
const log = { calls: {}, sets: {} };
const ctx = new Proxy({}, {
  get(_t, k) {
    if (k === 'measureText') return () => ({ width: 10 });
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    return (...a) => { log.calls[k] = (log.calls[k] ?? 0) + 1; return a[0]; };
  },
  set(_t, k, v) { log.sets[k] = (log.sets[k] ?? 0) + 1; return true; },
});
// Offscreen canvases (the sprite atlas) get a fake that keeps real pixel buffers, so the atlas
// builds exactly as in a browser. Their drawing calls are not recorded.
const fakeOffscreen = (w, h) => ({
  width: w,
  height: h,
  getContext: () => ({
    createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }),
    putImageData() {},
    drawImage() {},
    fillRect() {},
  }),
});
globalThis.document = {
  getElementById: () => ({ getContext: () => ctx, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }),
  createElement: () => fakeOffscreen(1, 1),
};
globalThis.window = { addEventListener() {}, innerWidth: 960, innerHeight: 540 };

const R = await import('../src/render.js');
const { render } = R;
const { game, resetGame, spawnEnemy, spawnBoss, unlockExit, updateGame } = await import('../src/game.js');
const { player } = await import('../src/entities.js');
const { TILE, STEP } = await import('../src/config.js');

const frame = () => { log.calls = {}; log.sets = {}; render(false); };

test('every enemy type, tell and the boss bar draw without error', () => {
  resetGame({ seed: 41 });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  for (const type of ['chaser', 'shooter', 'swarmer', 'tank', 'summoner']) spawnEnemy(player.x + 60, player.y + 20, type);
  spawnBoss(player.x + 120, player.y);
  updateGame(STEP / 1000);
  const boss = game.boss;
  boss.x = player.x + 120;
  boss.y = player.y;
  for (const tell of ['slam', 'fan', 'charge', 'shot', 'summon', 'enrage', 'wake']) {
    for (const e of [...game.enemies]) { e.tell = tell; e.tellMax = 1; e.stateT = 0.4; e.aim = 0.3; }
    frame();
    assert.ok(log.calls.drawImage > 0, `${tell}: sprites were drawn`);
  }
  for (const e of game.enemies) { e.tell = null; }
  boss.state = 'walk';
  boss.phase = 2;
  game.enemyProjectiles.push({ x: player.x + 50, y: player.y, vx: 0, vy: 0, life: 1, damage: 1, r: 4 });
  game.effects.push({ kind: 'slam', x: boss.x, y: boss.y, r: 100, t: 0.2, max: 0.3 }, { kind: 'bossdeath', x: boss.x, y: boss.y, r: 90, t: 0.3, max: 0.6 });
  frame();
  boss.invuln = true;
  frame();
});

test('the stairs arrow glow is drawn only once the stairs are unlocked', () => {
  resetGame({ seed: 42 });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  frame();
  spawnBoss(player.x + 120, player.y);
  updateGame(STEP / 1000);
  frame();
  assert.ok(!(log.sets.shadowBlur > 0), 'the boss spawning does not show the glow');
  assert.ok(!(log.sets.shadowBlur > 0), 'no glow while locked');
  unlockExit('boss');
  frame();
  assert.ok(log.sets.shadowBlur > 0, 'glow once unlocked');
});

test('the HUD and death screen still draw with a boss on the floor', () => {
  resetGame({ seed: 43 });
  game.spawnCd = 1e9;
  updateGame(STEP);
  frame();
  game.state = 'dead';
  frame();
});

test('M6: the pick screen, build HUD, blades, shield and big shots draw without error', async () => {
  const { applyCard } = await import('../src/build.js');
  resetGame({ seed: 12 });
  game.spawnCd = 1e9;
  applyCard({ kind: 'weapon', id: 'orbit' });
  applyCard({ kind: 'weapon', id: 'lance' });
  applyCard({ kind: 'upgrade', id: 'barrier' });
  applyCard({ kind: 'upgrade', id: 'multishot' });
  applyCard({ kind: 'upgrade', id: 'pierce' });
  game.shield = true;
  game.orbs.push({ x: player.x + 40, y: player.y, xp: 1, t: 30 }, { x: player.x + 60, y: player.y, xp: 3, t: 3 });
  game.fireCd = 0;
  game.weaponCd.lance = 0;
  for (let i = 0; i < 5; i++) updateGame(STEP);
  assert.ok(game.blades.length > 0, 'blades exist');
  frame();
  const before = log.calls.drawImage;
  assert.ok(before > 0, 'blades, shield runes and shots are sprites');
  game.pickQueue.push('boss');
  updateGame(STEP);
  assert.ok(game.pick, 'pick open');
  frame();
  assert.ok(R.textDrawn() > 8, 'the cards have text (pixel font strings)');
  game.pick = null;
  game.pickQueue.push('level');
  game.hp = 0;
  game.state = 'dead';
  frame(); // the death summary with the build still draws
});

test('T7: the lair draws its corridor glow, the palette wave and the gates (closing, landed, rising) without error', () => {
  resetGame({ seed: 5 });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 1e9;
  const L = game.layout.lair;
  // far from the lair: the corridor glow
  player.x = (game.layout.spawn.tx + 0.5) * TILE;
  player.y = (game.layout.spawn.ty + 0.5) * TILE;
  frame();
  assert.ok(log.calls.fillRect > 0);
  // in the lair: the gates drop and the wave runs
  player.x = (L.x + 3.5) * TILE;
  player.y = (L.cy + 0.5) * TILE;
  for (let i = 0; i < 4; i++) updateGame(STEP);
  assert.ok(game.lairFx, 'locked');
  for (const t of [0.05, 0.3, 0.6, 0.9, 1.5]) {
    game.time = game.lairFx.t0 + t;
    updateGame(STEP);
    frame();
  }
  game.boss.hp = 0;
  updateGame(STEP);
  game.pick = null;
  for (const t of [0.1, 0.5, 1]) {
    game.time = game.lairFx.endT + t;
    frame();
  }
});
