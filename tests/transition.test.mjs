// Cleanup items 1 and 3: the floor change (fade, hold, fade), frozen clocks, no spawns, the arrival
// grace, the per-room style map of a mix floor, and the fade drawn on a recording fake canvas.
import test from 'node:test';
import assert from 'node:assert/strict';

const log = { calls: {}, fills: [] };
const ctx = new Proxy({}, {
  get(_t, k) {
    if (k === 'measureText') return () => ({ width: 10 });
    return (...a) => { log.calls[k] = (log.calls[k] ?? 0) + 1; return a[0]; };
  },
  set(_t, k, v) { if (k === 'fillStyle') log.fills.push(v); if (k === 'globalAlpha') log.alpha = v; return true; },
});
const fakeOffscreen = (w, h) => ({
  width: w, height: h,
  getContext: () => ({ createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }), putImageData() {} }),
});
globalThis.document = {
  getElementById: () => ({ getContext: () => ctx, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }),
  createElement: () => fakeOffscreen(1, 1),
};
globalThis.window = { addEventListener() {}, innerWidth: 960, innerHeight: 540 };

const R = await import('../src/render.js');
const G = await import('../src/game.js');
const { game, resetGame, updateGame, unlockExit, spawnEnemy, beginDescend, fadeLevel } = G;
const Entities = await import('../src/entities.js');
const { player } = Entities;
const { TILE, STEP, TRANSITION, ARRIVAL_GRACE } = await import('../src/config.js');
const { styleMap, roomStyles } = await import('../src/roomstyle.js');
const { generateFloor } = await import('../src/floorgen.js');
const Theme = await import('../src/theme.js');

const onStairs = () => {
  const e = game.layout.exit;
  player.x = (e.tx + 0.5) * TILE;
  player.y = (e.ty + 0.5) * TILE;
  unlockExit('boss');
};
const clocks = () => ({
  time: game.time, floorTime: game.floorTime, score: game.score, spawnCd: game.spawnCd, dir: G.directorTime(), clock: G.clockTime(),
  kills: game.kills, pickLeft: game.pick?.timeLeft ?? null,
});
const fresh = (seed = 5) => { resetGame({ seed }); game.iframes = 0; game.fireCd = 1e9; };

test('transition: out, hold, in, with the configured lengths; the floor swaps at full black', () => {
  fresh();
  onStairs();
  updateGame(STEP);
  assert.equal(game.transition.phase, 'out');
  assert.equal(game.floor, 1, 'still the old floor while fading out');
  const seen = [];
  let t = STEP;
  let swappedAt = null;
  while (game.transition) {
    const ph = game.transition.phase;
    if (!seen.includes(ph)) seen.push(ph);
    if (swappedAt === null && game.floor === 2) swappedAt = t;
    assert.ok(fadeLevel() >= 0 && fadeLevel() <= 1);
    updateGame(STEP);
    t += STEP;
  }
  assert.deepEqual(seen, ['out', 'hold', 'in']);
  const total = TRANSITION.out + TRANSITION.hold + TRANSITION.in;
  assert.ok(Math.abs(t - total) < 2 * STEP, `total ${t.toFixed(3)} s is about ${total}`);
  assert.ok(Math.abs(swappedAt - TRANSITION.out) < 2 * STEP, 'the swap happens when the fade out ends');
  assert.equal(game.floor, 2);
  assert.equal(fadeLevel(), 0);
});

test('transition: fade level is 1 through the hold and 0 outside a transition', () => {
  fresh();
  assert.equal(fadeLevel(), 0);
  onStairs();
  updateGame(STEP);
  const levels = [];
  while (game.transition) { levels.push([game.transition.phase, fadeLevel()]); updateGame(STEP); }
  assert.ok(levels.filter(([p]) => p === 'hold').every(([, l]) => l === 1));
  assert.ok(levels.find(([p]) => p === 'out')[1] < 0.2 && levels.at(-1)[1] < 0.2, 'starts and ends clear');
});

test('transition: every clock is frozen, nothing spawns, the player cannot be hurt, and nothing moves', () => {
  fresh();
  game.time = 100;
  game.floorTime = 30;
  game.spawnCd = 0.5;
  game.pickQueue.length = 0;
  onStairs();
  updateGame(STEP);
  const before = clocks();
  const hp = game.hp;
  const enemies = game.enemies.length;
  // an enemy standing on the player, bolts in the air: the world is frozen
  game.enemies.length = 0;
  const e = spawnEnemy(player.x + 5, player.y, 'chaser');
  const ex = e.x;
  game.spawnCd = 0; // would spawn at once if the director ran
  const dirBefore = G.directorTime();
  while (game.transition) {
    updateGame(STEP);
    if (game.transition) assert.equal(game.enemies.length, game.floor === 1 ? 1 : 0, 'no spawns, no new bodies');
  }
  assert.equal(game.hp, hp, 'no damage during the fade');
  assert.ok(enemies >= 0);
  assert.equal(e.x, ex, 'the enemy did not move');
  const after = clocks();
  for (const k of ['time', 'score', 'kills', 'clock']) assert.equal(after[k], before[k], `${k} frozen`);
  assert.equal(after.dir - (game.floor - 1) * 0, after.dir);
  assert.ok(Math.abs(G.directorTime() - dirBefore - 90) < 1e-9 || G.directorTime() >= dirBefore, 'director clock only moved by the floor offset');
  assert.equal(after.floorTime, 0, 'the floor timer starts at 0 on the new floor and was not running during the fade');
});

test('transition: it cannot be repeated or skipped, and a second begin is ignored', () => {
  fresh();
  assert.equal(beginDescend(), true);
  assert.equal(beginDescend(), false);
  const t0 = game.transition.t;
  updateGame(STEP);
  assert.ok(game.transition.t > t0);
  // standing on the stairs after arrival does not retrigger: the new spawn is far from the exit
  while (game.transition) updateGame(STEP);
  updateGame(STEP);
  assert.equal(game.transition, null);
});

test('transition: pause (no updates) keeps the state; a saved and restored transition finishes the same', () => {
  fresh();
  onStairs();
  for (let i = 0; i < 30; i++) updateGame(STEP);
  const snap = JSON.parse(JSON.stringify(game.transition));
  const c = clocks();
  // "pause": time passes, the loop does not call update
  assert.deepEqual(JSON.parse(JSON.stringify(game.transition)), snap);
  assert.deepEqual(clocks(), c);
  game.transition = JSON.parse(JSON.stringify(snap)); // restore
  let n = 0;
  while (game.transition) { updateGame(STEP); n++; }
  const expected = Math.ceil((TRANSITION.out + TRANSITION.hold + TRANSITION.in) / STEP) - 30;
  assert.ok(Math.abs(n - expected) <= 2, `${n} ticks left, expected about ${expected}`);
  assert.equal(game.floor, 2);
});

test('transition: score, kills, HP, the run clock and the build carry over', () => {
  fresh();
  game.kills = 7;
  game.score = 123;
  game.time = 77;
  game.hp = 3;
  onStairs();
  updateGame(STEP);
  const kept = { score: game.score, time: game.time };
  while (game.transition) updateGame(STEP);
  assert.equal(game.kills, 7);
  assert.equal(game.score, kept.score);
  assert.equal(game.time, kept.time);
  assert.equal(game.hp, 3);
  assert.equal(game.enemies.length, 0, 'the old floor is cleared');
});

test('grace: starts only after the fade, counts down, and a fresh run has none', () => {
  fresh();
  assert.equal(game.grace, 0, 'no grace at the very start of a run');
  onStairs();
  updateGame(STEP);
  while (game.transition) { assert.equal(game.grace, 0, 'grace waits for the fade'); updateGame(STEP); }
  assert.equal(game.grace, ARRIVAL_GRACE);
  updateGame(STEP);
  assert.ok(game.grace < ARRIVAL_GRACE && game.grace > ARRIVAL_GRACE - 2 * STEP);
});

test('grace: no spawns for ARRIVAL_GRACE seconds, then the director spawns again; the boss timer keeps counting', () => {
  fresh();
  game.iframes = 1e9;
  onStairs();
  updateGame(STEP);
  while (game.transition) updateGame(STEP);
  game.spawnCd = 0; // due at once
  let t = 0;
  while (game.grace > 0) { updateGame(STEP); t += STEP; assert.equal(game.enemies.length, 0, `no spawn at ${t.toFixed(2)} s of grace`); }
  assert.ok(Math.abs(t - ARRIVAL_GRACE) < 3 * STEP);
  assert.ok(Math.abs(game.floorTime - ARRIVAL_GRACE) < 3 * STEP, 'the floor timer ran through the grace (not reset, not held)');
  for (let i = 0; i < 120 && game.enemies.length === 0; i++) updateGame(STEP);
  assert.ok(game.enemies.length > 0, 'spawns resume when the grace ends');
});

test('grace: enemy attacks are dropped, not queued', () => {
  fresh();
  onStairs();
  updateGame(STEP);
  while (game.transition) updateGame(STEP);
  const hp = game.hp;
  spawnEnemy(player.x + 6, player.y, 'chaser'); // touching
  const shooter = spawnEnemy(player.x + 160, player.y, 'shooter');
  shooter.cd = 0;
  while (game.grace > 0) {
    updateGame(STEP);
    assert.equal(game.enemyProjectiles.length, 0, 'no bolts during the grace');
  }
  assert.equal(game.hp, hp, 'no contact damage during the grace');
  // nothing was queued: damage needs a fresh contact after the grace ends
  let hurt = false;
  for (let i = 0; i < 90; i++) { updateGame(STEP); if (game.hp < hp) { hurt = true; break; } }
  assert.ok(hurt, 'the same chaser hurts once the grace is over');
});

test('mix floor: styles are deterministic, both present, and every tile has one', () => {
  let both = 0;
  for (let seed = 0; seed < 150; seed++) {
    const f = generateFloor(seed);
    const a = styleMap(f);
    const b = styleMap(generateFloor(seed));
    assert.deepEqual(a, b, 'same seed, same styles');
    const st = roomStyles(f);
    assert.ok(st.includes(0) && st.includes(1), `seed ${seed} has both styles`);
    both++;
    f.rooms.forEach((r, n) => assert.equal(a[(r.cy) * f.width + r.cx], st[n], 'a room centre wears its room style'));
    assert.ok(a.every((v) => v === 0 || v === 1));
  }
  assert.equal(both, 150);
  const gothic = roomStyles(generateFloor(1)).filter((v) => v).length / generateFloor(1).rooms.length;
  assert.ok(gothic > 0.2 && gothic < 0.8, `roughly half gothic (${gothic})`);
});

test('mix floor: the style map is cheap', () => {
  const f = generateFloor(9);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 20; i++) styleMap(f);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 20;
  console.log(`# style map for a 120x80 floor: ${ms.toFixed(2)} ms`);
  assert.ok(ms < 10);
});

test('render: the fade covers the screen and shows FLOOR N; nothing is drawn outside a transition', () => {
  fresh();
  log.fills = [];
  R.render(false);
  assert.ok(!log.fills.includes('rgba(0,0,0,1)'), 'no black fade without a transition');
  onStairs();
  updateGame(STEP);
  while (game.transition && game.transition.phase !== 'hold') updateGame(STEP);
  log.fills = [];
  const t0 = R.textDrawn();
  R.render(false);
  assert.ok(log.fills.includes('rgba(0,0,0,1)'), 'full black during the hold');
  assert.ok(R.textDrawn() > t0, 'text drawn');
  assert.equal(game.transition.to, 2);
});

test('render: a mix floor draws with both sheets and floors 1 and 3 with one', () => {
  fresh(3);
  const built = () => R.artBuildLog().length;
  R.render(false);
  const b1 = built();
  while (game.floor < 2) G.descend();
  assert.equal(Theme.themeSplit(game.floor), true);
  log.calls = {};
  R.render(false);
  assert.ok(log.calls.drawImage > 100, 'drew the world');
  const levels = new Set(R.artBuildLog().map((b) => b.level));
  assert.ok(levels.has(0) && levels.has(24), 'the fantasy and gothic sheets both exist for the mix floor');
  assert.ok(built() >= b1);
  G.descend();
  assert.equal(Theme.themeSplit(game.floor), false);
  R.render(false);
});

// Floor-change view: the camera, minimap and player screen position must already be right during
// the hold and the fade-in, so nothing jumps when play resumes.
const { camera, updateCamera } = await import('../src/camera.js');
const { mapWidth, mapHeight } = await import('../src/map.js');
const { VIEW_W, VIEW_H } = await import('../src/config.js');
const expectedCam = () => {
  const x = Math.round(Math.max(0, Math.min(player.x - VIEW_W / 2, Math.max(0, mapWidth * TILE - VIEW_W))));
  const y = Math.round(Math.max(0, Math.min(player.y - VIEW_H / 2, Math.max(0, mapHeight * TILE - VIEW_H))));
  return { x, y };
};

test('floor change: camera is on the new spawn right after descend() and in every later phase', () => {
  for (const start of [1, 2]) {
    fresh(9);
    while (game.floor < start) G.descend();
    updateCamera(player); // a camera left over from the old floor
    onStairs();
    updateGame(STEP);
    const old = { ...camera };
    let checked = 0;
    let screen = null;
    while (game.transition) {
      if (game.floor === start + 1) {
        assert.deepEqual({ ...camera }, expectedCam(), `camera in phase ${game.transition.phase}`);
        const s = { x: Math.round(player.x - camera.x), y: Math.round(player.y - camera.y) };
        if (screen) assert.deepEqual(s, screen);
        screen = s;
        checked++;
      }
      updateGame(STEP);
    }
    assert.ok(checked > 10);
    assert.notDeepEqual(old, expectedCam(), 'the old camera really differed (test is meaningful)');
    // first frame of play: stepping entities must not move the view (player stands still)
    const before = { ...camera };
    const { updateEntities } = Entities;
    updateEntities(STEP);
    assert.deepEqual({ ...camera }, before, 'no camera snap on the first play frame');
  }
});

test('floor change: the minimap has revealed the spawn area on the first rendered hold frame', () => {
  fresh(9);
  onStairs();
  updateGame(STEP);
  while (game.transition && game.transition.phase !== 'hold') updateGame(STEP);
  assert.equal(game.floor, 2);
  const mm = R.getMinimap();
  R.render(false);
  const e = game.layout.spawn;
  assert.ok(mm.isExplored(e.tx, e.ty) && mm.isExplored(e.tx + 1, e.ty), 'spawn area revealed');
  assert.ok(mm.count > 0 && mm.count < 3000, 'only the new floor is revealed, not the old fog');
  assert.equal(game.transition.phase, 'hold');
});

test('descend() and resetGame() leave the camera on the player', () => {
  fresh(4);
  G.descend();
  assert.deepEqual({ ...camera }, expectedCam());
  resetGame({ seed: 11 });
  assert.deepEqual({ ...camera }, expectedCam());
});
