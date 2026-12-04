// M8: menus, onboarding and persistence. Headless: storage stubs, fog of war, the Esc and Tab rules,
// the how-to-play keys against the real input, fullscreen fail-safe, and every screen drawn against the
// recording fake canvas. Looks and readability are `needs human` and not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

globalThis.AudioContext = function StubAudioContext() {}; // makes audio.js usable, so setters store values like in a browser (nothing is unlocked)
const fake = installFakeCanvas();
const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

const S = await import('../src/storage.js');
const { createMinimap } = await import('../src/minimap.js');
const R = await import('../src/render.js');
const G = await import('../src/game.js');
const { game, resetGame, descend, unlockExit } = G;
const { player } = await import('../src/entities.js');
const { loadTiles, map } = await import('../src/map.js');
const { TILE, STEP } = await import('../src/config.js');
const UI = await import('../src/ui.js');
const { ui } = UI;
const loop = await import('../src/loop.js');
const { mouse, GAME_KEYS, initInput, drainPresses } = await import('../src/input.js');
const { audio } = await import('../src/audio.js');
const { shake } = await import('../src/shake.js');
const FS = await import('../src/fullscreen.js');
const L = await import('../src/menuLayout.js');
const CFG = await import('../src/ui.config.js');
const { PALETTE } = await import('../src/art.config.js');
R.setCanvasFactory(fake.offscreen);

// ---------- storage ----------

// An in-memory storage with switches for the ways real storage fails.
function stubStorage({ items = {}, failWrites = null, failProbe = false } = {}) {
  const store = { ...items };
  return {
    store,
    getItem: (k) => (k in store ? store[k] : null),
    setItem(k, v) {
      if (failWrites && (!k.endsWith('.probe') || failProbe)) throw failWrites;
      store[k] = String(v);
    },
    removeItem: (k) => { delete store[k]; },
  };
}
const quota = () => Object.assign(new Error('full'), { name: 'QuotaExceededError', code: 22 });
const run = (o = {}) => ({ time: 100, kills: 10, score: 500, floor: 1, overtime: false, seed: 7, ...o });

test('storage: scores, bests, history and settings survive a reload', () => {
  const backing = stubStorage();
  const a = S.createStore({ getStorage: () => backing });
  assert.equal(a.status(), null);
  assert.equal(a.notice(), '');
  assert.deepEqual(a.data.best, { score: 0, time: 0, kills: 0, embers: 0 });
  const beat = a.recordRun(run({ score: 900, time: 250, kills: 40, floor: 2, overtime: true, seed: 12345 }));
  assert.deepEqual(beat, { score: true, time: true, kills: true, embers: false });
  const beat2 = a.recordRun(run({ score: 100, time: 300, kills: 5, embers: 30 }));
  assert.deepEqual(beat2, { score: false, time: true, kills: false, embers: true });
  a.updateSettings({ master: 0.3, muted: true, fullscreen: true, shake: 0.5 });
  a.markHintSeen();
  const b = S.createStore({ getStorage: () => backing }); // a "reload": a new store over the same storage
  assert.deepEqual(b.data.best, { score: 900, time: 300, kills: 40, embers: 30 });
  assert.equal(b.data.runs.length, 2);
  assert.deepEqual(b.data.runs[1], { time: 250, kills: 40, score: 900, floor: 2, overtime: true, seed: 12345, embers: 0, timeUp: false });
  assert.equal(b.settings.master, 0.3);
  assert.equal(b.settings.muted, true);
  assert.equal(b.settings.fullscreen, true);
  assert.equal(b.settings.shake, 0.5);
  assert.equal(b.data.hintSeen, true);
});

test('storage: keys are namespaced and versioned, and only numbers and booleans are stored', () => {
  const backing = stubStorage();
  const s = S.createStore({ getStorage: () => backing });
  s.recordRun(run());
  s.updateSettings({ master: 0.5 });
  const keys = Object.keys(backing.store);
  assert.deepEqual(keys, ['dungey.v1'], 'one namespaced key, and the probe key is removed');
  const parsed = JSON.parse(backing.store['dungey.v1']);
  assert.equal(parsed.v, 2); // 0.2.0: version 2 (version 1 saves migrate, see tests/meta.test.mjs)
  const leaves = [];
  (function walk(o) { for (const v of Object.values(o)) { if (v && typeof v === 'object') walk(v); else leaves.push(typeof v); } })(parsed);
  assert.ok(leaves.every((t) => t === 'number' || t === 'boolean'), `only numbers and booleans: ${[...new Set(leaves)]}`);
  assert.deepEqual(Object.keys(parsed.runs[0]).sort(), ['embers', 'floor', 'kills', 'overtime', 'score', 'seed', 'time', 'timeUp']);
  assert.ok(!/@|http|name|email/i.test(backing.store['dungey.v1']), 'nothing personal');
});

test('storage: the run history is capped at 20, newest first', () => {
  const s = S.createStore({ getStorage: () => stubStorage() });
  for (let i = 0; i < 35; i++) s.recordRun(run({ seed: i, score: i }));
  assert.equal(s.data.runs.length, S.MAX_RUNS);
  assert.equal(S.MAX_RUNS, 20);
  assert.equal(s.data.runs[0].seed, 34);
  assert.equal(s.data.runs[19].seed, 15);
});

test('storage: a storage that throws on access falls back to memory and the game keeps working', () => {
  const s = S.createStore({ getStorage: () => { throw new Error('SecurityError: localStorage is blocked'); } });
  assert.equal(s.status(), 'unavailable');
  assert.match(s.notice(), /session only/);
  assert.doesNotThrow(() => s.recordRun(run({ score: 321 })));
  assert.equal(s.data.best.score, 321, 'bests still work from memory');
  assert.doesNotThrow(() => s.updateSettings({ master: 0.1 }));
  assert.equal(s.settings.master, 0.1);
  // a storage whose methods throw (not the property read)
  const hostile = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  const h = S.createStore({ getStorage: () => hostile });
  assert.equal(h.status(), 'unavailable');
  assert.doesNotThrow(() => h.recordRun(run()));
  // no storage object at all
  assert.equal(S.createStore({ getStorage: () => undefined }).status(), 'unavailable');
  assert.equal(S.createStore({ getStorage: () => null }).status(), 'unavailable');
});

test('storage: a full storage (quota error) keeps playing from memory and says so', () => {
  const full = stubStorage({ failWrites: quota(), failProbe: true });
  const s = S.createStore({ getStorage: () => full });
  assert.equal(s.status(), 'full');
  assert.match(s.notice(), /full/);
  assert.doesNotThrow(() => s.recordRun(run({ score: 77 })));
  assert.equal(s.data.best.score, 77);
  assert.equal(s.data.runs.length, 1);
  // storage that fills up mid-session: the first writes work, then the quota error
  let calls = 0;
  const filling = stubStorage();
  const realSet = filling.setItem;
  filling.setItem = (k, v) => { if (++calls > 3) throw quota(); realSet(k, v); };
  const t = S.createStore({ getStorage: () => filling });
  assert.equal(t.status(), null);
  for (let i = 0; i < 4; i++) assert.doesNotThrow(() => t.recordRun(run({ score: i + 1 })));
  assert.equal(t.status(), 'full');
  assert.equal(t.data.runs.length, 4, 'every run is still in memory');
  assert.match(t.notice(), /session only/);
});

test('storage: garbage, wrong-shaped or wrong-version data reads as empty, never throws', () => {
  const bad = [
    '{not json', '', 'null', '"text"', '42', '[1,2,3]', '{}', '{"v":3,"best":{"score":9}}', '{"v":0,"best":{"score":9}}', '{"v":1.5,"best":{"score":9}}', '{"v":"1"}',
    JSON.stringify({ v: 1, best: 'x', runs: 'y', settings: 7 }),
    JSON.stringify({ v: 1, best: { score: 'lots' }, runs: [null, 5, 'a', {}, { time: 'x' }], settings: { master: 'loud', muted: 'yes' } }),
  ];
  for (const text of bad) {
    const s = S.createStore({ getStorage: () => stubStorage({ items: { 'dungey.v1': text } }) });
    assert.deepEqual(s.data.best, { score: 0, time: 0, kills: 0, embers: 0 }, `best from ${text}`);
    assert.deepEqual(s.data.runs, [], `runs from ${text}`);
    assert.deepEqual(s.settings, { ...S.DEFAULT_SETTINGS }, `settings from ${text}`);
  }
  // a storage whose getItem returns a non-string
  const odd = { getItem: () => ({ weird: true }), setItem() {}, removeItem() {} };
  assert.doesNotThrow(() => S.createStore({ getStorage: () => odd }));
  // numbers are clamped, bad entries dropped, good ones kept
  const mixed = JSON.stringify({
    v: 1,
    best: { score: 1e99, time: -5, kills: 12.7 },
    runs: [run(), { time: 1, kills: 1, score: 1, floor: 1, seed: 1, overtime: 'yes' }, 'junk', ...Array.from({ length: 40 }, () => run())],
    settings: { master: 7, music: -1, sfx: 0.25, muted: true, shake: 99 },
    hintSeen: 'true',
  });
  const m = S.createStore({ getStorage: () => stubStorage({ items: { 'dungey.v1': mixed } }) });
  assert.equal(m.data.best.score, 1e12);
  assert.equal(m.data.best.time, 0);
  assert.equal(m.data.best.kills, 12);
  assert.equal(m.data.runs.length, 20);
  assert.equal(m.data.runs[1].overtime, false, 'overtime must be a real boolean');
  assert.deepEqual([m.settings.master, m.settings.music, m.settings.sfx, m.settings.muted, m.settings.shake], [1, 0, 0.25, true, 2]);
  assert.equal(m.data.hintSeen, false);
});

test('storage: the real window.localStorage access is inside try/catch', () => {
  const src = read('src/storage.js').replace(/\/\/.*$/gm, '');
  assert.match(src, /browserStorage = \(\) => globalThis\.localStorage/, 'the property read is only inside the getStorage function');
  const open = src.slice(src.indexOf('function open()'), src.indexOf('function load()'));
  assert.match(open, /try \{\s*s = getStorage\(\)/, 'getStorage() is called inside try');
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter((n) => n.endsWith('.js'))) {
    if (f === 'storage.js') continue;
    assert.ok(!/localStorage/.test(read(`src/${f}`).replace(/\/\/.*$/gm, '')), `${f} does not touch localStorage`);
  }
});

// ---------- minimap and fog of war ----------

// A canvas factory that keeps the pixel buffers and counts partial uploads.
function pixelFactory() {
  const made = [];
  const f = (w, h) => {
    const c = { width: w, height: h, puts: [], img: null };
    c.getContext = () => ({
      createImageData: (cw, ch) => { c.img = { data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }; return c.img; },
      putImageData: (...a) => c.puts.push(a.length),
    });
    made.push(c);
    return f.last = c;
  };
  f.made = made;
  return f;
}
const noopCtx = () => new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: () => true });
const colors = Object.fromEntries(Object.entries(PALETTE.fantasy).map(([k, v]) => [k, [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), v.length > 7 ? parseInt(v.slice(7, 9), 16) : 255]]));
const px = (c, x, y) => Array.from(c.img.data.slice((y * c.width + x) * 4, (y * c.width + x) * 4 + 4)).join(',');
const tileOf = (e) => [Math.floor(e.x / TILE), Math.floor(e.y / TILE)];

test('palette: the map tokens exist in both themes, so the map follows the theme shift', () => {
  for (const k of ['mapBg', 'mapFloor', 'mapWall', 'mapProp', 'mapPlayer', 'mapEnemy', 'mapBoss']) {
    assert.ok(k in PALETTE.fantasy && k in PALETTE.gothic, k);
    assert.notEqual(PALETTE.fantasy[k], PALETTE.gothic[k], `${k} differs between themes`);
  }
});

test('fog of war: reveals by line of sight within the radius, and walls block it', () => {
  const rows = [
    '####################',
    '#........#.........#',
    '#........#.........#',
    '#........#.........#',
    '#........#.........#',
    '####################',
  ];
  loadTiles(rows);
  const mm = createMinimap({ makeCanvas: pixelFactory() });
  const layout = {};
  mm.track(1, layout, 3, 2);
  assert.ok(mm.isExplored(3, 2), 'own tile');
  assert.ok(mm.isExplored(5, 3), 'floor in the same room');
  assert.ok(mm.isExplored(9, 2), 'the wall that blocks the view is itself seen');
  assert.ok(!mm.isExplored(12, 2), 'floor behind a wall stays hidden');
  assert.ok(!mm.isExplored(16, 2), 'beyond the radius');
  assert.ok(mm.isExplored(0, 0), 'the corner wall is in view');
  // exact rule: the radius is CFG.MINIMAP.revealRadius
  loadTiles(['.'.repeat(60), '.'.repeat(60), '.'.repeat(60)]);
  const m2 = createMinimap({ makeCanvas: pixelFactory() });
  m2.track(1, {}, 1, 1);
  const R = CFG.MINIMAP.revealRadius;
  assert.ok(m2.isExplored(1 + R, 1) && !m2.isExplored(1 + R + 1, 1), `reveals out to ${R} tiles`);
});

test('fog of war: the explored set only grows on a floor and resets on descend', () => {
  resetGame({ seed: 5 });
  const mm = createMinimap({ makeCanvas: pixelFactory() });
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  const spawnCount = mm.count;
  assert.ok(spawnCount > 20 && spawnCount < 600, `a first look at the spawn reveals ${spawnCount} tiles`);
  let prev = Uint8Array.from(mm.explored);
  const pts = game.layout.enemySpawns.filter((_, i) => i % 40 === 0);
  assert.ok(pts.length > 30);
  for (const [tx, ty] of pts) {
    mm.track(game.mapVersion, game.layout, tx, ty);
    const now = mm.explored;
    for (let i = 0; i < prev.length; i++) if (prev[i] !== 0) assert.equal(now[i], prev[i], 'an explored tile never goes back');
    assert.ok(mm.count >= prev.reduce((n, v) => n + (v ? 1 : 0), 0));
    prev = Uint8Array.from(now);
  }
  const grown = mm.count;
  assert.ok(grown > spawnCount * 3, 'walking explores more');
  assert.ok(grown < mm.size.w * mm.size.h * 0.6, `but the fog still hides much of the floor (${grown} of ${mm.size.w * mm.size.h})`);
  // same version and layout: unchanged
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  assert.ok(mm.count >= grown);
  descend();
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  assert.ok(mm.count < grown, `descend resets the set (${mm.count} < ${grown})`);
  assert.ok(mm.count <= spawnCount * 2, 'only the new spawn area is explored');
  // a new run resets too, even with the same seed
  resetGame({ seed: 5 });
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  assert.ok(mm.count <= spawnCount * 2);
});

test('the stairs are never marked: the cache pixel is plain floor, locked or open, and nothing reads the exit', () => {
  resetGame({ seed: 11 });
  const f = pixelFactory();
  const mm = createMinimap({ makeCanvas: f });
  mm.setColors(0, colors);
  const ex = game.layout.exit;
  // stand next to the stairs so they are explored
  mm.track(game.mapVersion, game.layout, ex.tx, ex.ty);
  assert.ok(mm.isExplored(ex.tx, ex.ty));
  const cache = f.last;
  const plain = px(cache, ex.tx, ex.ty);
  const set = new Set();
  for (let i = 0; i < mm.explored.length; i++) if (mm.explored[i]) set.add(px(cache, i % cache.width, Math.floor(i / cache.width)));
  assert.ok(set.size <= 3, `only floor, wall and prop colours exist in the cache (${set.size})`);
  assert.equal(plain, colors.mapFloor.join(','), 'the stairs pixel is exactly the floor colour');
  assert.equal(mm.explored[ex.ty * cache.width + ex.tx], 1, 'stored as an ordinary floor tile');
  const floorPx = [...set].find((p) => p !== px(cache, 0, 0));
  assert.ok(floorPx);
  // unlocking changes nothing on the map
  const before = Array.from(cache.img.data);
  unlockExit('boss');
  mm.track(game.mapVersion, game.layout, ex.tx, ex.ty + 1);
  mm.track(game.mapVersion, game.layout, ex.tx, ex.ty);
  assert.equal(px(cache, ex.tx, ex.ty), plain);
  for (let i = 0; i < before.length; i++) if (before[i] !== cache.img.data[i]) assert.ok(mm.explored[Math.floor(i / 4)] !== 0, 'only newly explored tiles changed');
  const src = read('src/minimap.js').replace(/\/\/.*$/gm, '');
  assert.ok(!/\bexit\b|exitUnlocked|stairs/i.test(src), 'minimap.js never reads the exit or its unlock state');
  const menus = read('src/menus.js') + read('src/ui.js');
  assert.ok(!/layout\.exit|exitUnlocked/.test(menus), 'no menu or overlay code reads the stairs');
});

test('the minimap cache is updated incrementally: a reveal uploads a rectangle, not the whole map', () => {
  resetGame({ seed: 8 });
  const f = pixelFactory();
  const mm = createMinimap({ makeCanvas: f });
  mm.setColors(0, colors);
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  const cache = f.last;
  assert.equal(cache.puts.length, 1);
  assert.equal(cache.puts[0], 7, 'putImageData with a dirty rectangle (7 arguments)');
  mm.track(game.mapVersion, game.layout, ...tileOf(player)); // same tile: nothing to do
  assert.equal(cache.puts.length, 1, 'no upload when the player stays on a tile');
  mm.setColors(5, colors); // a theme step repaints once
  assert.equal(cache.puts.length, 2);
  mm.setColors(5, colors);
  assert.equal(cache.puts.length, 2, 'and not again at the same level');
  const src = read('src/minimap.js');
  const draw = src.slice(src.indexOf('draw(ctx, player, enemies)'), src.indexOf('overlayRect'));
  assert.ok(!/for \(let [xy]\b/.test(draw) && !/map\[/.test(draw), 'the frame draw does not loop over tiles');
});

test('minimap draw: shows enemies only near the player and on explored tiles, the boss included, and no stairs', () => {
  resetGame({ seed: 14 });
  game.spawnCd = 1e9;
  const mm = createMinimap({ makeCanvas: pixelFactory() });
  mm.setColors(0, colors);
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  const [ptx, pty] = tileOf(player);
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (...a) => { calls.push([k, ...a]); }, set: (_t, k, v) => { calls.push(['set', k, v]); return true; } });
  const near = []; // an enemy on an explored tile near the player
  for (let y = pty - 3; y <= pty + 3 && !near.length; y++) for (let x = ptx - 3; x <= ptx + 3; x++) if (mm.isExplored(x, y) && map[y][x] === '.' && (x !== ptx || y !== pty)) { near.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, type: 'chaser' }); break; }
  assert.equal(near.length, 1);
  const far = { x: (game.layout.exit.tx + 0.5) * TILE, y: (game.layout.exit.ty + 0.5) * TILE, type: 'chaser' }; // far away and unexplored
  const hidden = { x: player.x + 40 * TILE, y: player.y, type: 'boss' };
  const dots = (list) => { calls.length = 0; mm.draw(ctx, player, list); return calls.filter((c) => c[0] === 'fillRect').length; };
  const base = dots([]);
  assert.equal(dots([near[0]]), base + 1, 'a near explored enemy is drawn');
  assert.equal(dots([far]), base, 'a far enemy is not');
  assert.equal(dots([hidden]), base, 'a boss that is far or unexplored is not');
  const inRoom = { ...near[0], type: 'boss' };
  assert.equal(dots([inRoom]), base + 1, 'a near explored boss is drawn once, larger');
  const drawn = calls.filter((c) => c[0] === 'drawImage');
  assert.equal(drawn.length, 1, 'the whole map window is one drawImage from the cache');
});

test('full map overlay: fits 960x540 at a whole scale, centred, with the whole floor', () => {
  resetGame({ seed: 3 });
  const mm = createMinimap({ makeCanvas: pixelFactory() });
  mm.setColors(0, colors);
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  const r = mm.overlayRect(960);
  assert.equal(mm.size.w, 120);
  assert.equal(mm.size.h, 80);
  assert.ok(Number.isInteger(r.scale) && r.scale >= 6, `whole-number scale ${r.scale}`);
  assert.equal(r.w, 120 * r.scale);
  assert.ok(r.x >= 8 && r.x + r.w <= 960 - 8, 'fits across');
  assert.ok(r.y - 8 >= 18 && r.y + r.h + 8 + 22 <= 540, `fits down with the captions (${r.y}..${r.y + r.h})`);
  assert.equal(r.x, Math.floor((960 - r.w) / 2));
  // the arena (48x32) also gets a whole scale
  resetGame({ arena: true });
  const m2 = createMinimap({ makeCanvas: pixelFactory() });
  m2.track(game.mapVersion, game.layout, 3, 3);
  assert.ok(Number.isInteger(m2.overlayRect(960).scale));
  // overlay draws the explored cache and the player only
  resetGame({ seed: 3 });
  mm.track(game.mapVersion, game.layout, ...tileOf(player));
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (...a) => { calls.push(k); }, set: () => true });
  mm.drawFull(ctx, 960, player);
  assert.equal(calls.filter((k) => k === 'drawImage').length, 1);
});

test('minimap cost: track plus draw at 160 enemies (JS time against a no-op canvas)', () => {
  resetGame({ seed: 21 });
  const mm = createMinimap({ makeCanvas: pixelFactory() });
  mm.setColors(0, colors);
  const ctx = noopCtx();
  const enemies = Array.from({ length: 160 }, (_, i) => ({ x: player.x + ((i % 40) - 20) * 24, y: player.y + (Math.floor(i / 40) - 2) * 40, type: 'chaser' }));
  const pts = game.layout.enemySpawns;
  const N = 3000;
  const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    const [tx, ty] = pts[(i * 7) % pts.length];
    player.x = (tx + 0.5) * TILE;
    player.y = (ty + 0.5) * TILE;
    mm.track(game.mapVersion, game.layout, tx, ty); // worst case: a new tile every frame
    mm.draw(ctx, player, enemies);
  }
  const ms = (performance.now() - t0) / N;
  console.log(`# minimap: ${ms.toFixed(4)} ms per frame (track on a new tile every frame plus draw, 160 enemies, JS only)`);
  assert.ok(ms < 1, `under 1 ms per frame (${ms.toFixed(4)})`);
  // the reveal alone, on a floor with nothing explored
  const t1 = performance.now();
  const fresh = createMinimap({ makeCanvas: pixelFactory() });
  for (let i = 0; i < 500; i++) { fresh.track(i + 100, {}, ...pts[(i * 13) % pts.length]); }
  console.log(`# fog reveal: ${((performance.now() - t1) / 500).toFixed(4)} ms per new tile (cold map each time)`);
});

// ---------- input and how-to-play ----------

test('input: Tab is a game key, default prevented so the browser keeps focus; F and Space too', () => {
  const handlers = {};
  globalThis.window = { addEventListener: (t, fn) => { handlers[t] = fn; }, innerWidth: 960, innerHeight: 540 };
  initInput({ addEventListener() {} }, (x, y) => ({ x, y }));
  for (const key of ['Tab', 'f', 'F', ' ']) {
    let prevented = false;
    handlers.keydown({ key, repeat: false, preventDefault() { prevented = true; } });
    assert.ok(prevented, `${JSON.stringify(key)} is prevented`);
  }
  const q = drainPresses();
  assert.ok(q.includes('Tab') && q.includes('f') && q.includes(' '));
  assert.ok(GAME_KEYS.has('Tab'));
});

test('how-to-play: every key it lists is in GAME_KEYS or handled by the global key handler main.js installs', () => {
  const main = read('src/main.js');
  assert.match(main, /window\.addEventListener\('keydown', onKeyDown\)/);
  for (const row of CFG.HOWTO) {
    assert.ok(row.label && row.does, 'each row has text');
    for (const k of row.keys) {
      if (k === 'mouse') continue;
      assert.ok(GAME_KEYS.has(k) || UI.GLOBAL_KEYS.includes(k), `how-to-play lists ${k}, which no code handles`);
    }
  }
  // the keys the real code reads: the pick screen and the restart keys in main.js, movement in entities.js
  assert.match(main, /k === '1' \|\| k === '2' \|\| k === '3'/);
  assert.match(main, /presses\.some\(\(k\) => k === 'r' \|\| k === 'Enter' \|\| k === ' '\)\) openSanctum\('run'\)/);
  const ent = read('src/entities.js');
  assert.match(ent, /axis\('a', 'd'\)/);
  assert.match(ent, /ArrowRight/);
  assert.match(ent, /ArrowUp/);
  // Esc is wired in ui.js escape(), and the inverse holds: no live game key is missing from the screen
  const listed = new Set(CFG.HOWTO.flatMap((r) => r.keys));
  for (const k of GAME_KEYS) assert.ok(listed.has(k) || k === ' ', `${JSON.stringify(k)} is a game key but how-to-play does not mention it`);
  for (const k of UI.GLOBAL_KEYS) assert.ok(listed.has(k), `${k} is handled but not listed`);
  // the labels name the keys they claim
  const text = CFG.HOWTO.map((r) => r.label).join(' | ');
  for (const w of ['WASD', 'Arrows', 'Tab', 'Esc', 'M', 'F', 'R/Enter', '1-3', 'Q/E']) assert.ok(text.includes(w), `label mentions ${w}`);
});

test('?play skips the title, is parsed in main.js and documented', () => {
  assert.match(read('src/main.js'), /initUi\(\{ skipTitle: params\.has\('play'\) \}\)/);
  assert.match(read('README.md'), /\?play/);
  assert.match(read('MILESTONES.md'), /\?play/);
  // without initUi (every headless test) nothing is modal
  assert.equal(ui.screen, null);
  UI.initUi({ skipTitle: false });
  assert.equal(ui.screen, 'title');
  UI.initUi({ skipTitle: true });
  assert.equal(ui.screen, null);
});

// ---------- Esc, Tab and the screen flow ----------

function reset() {
  loop.setPaused(false);
  resetGame({ seed: 2 });
  game.pick = null;
  game.pickQueue.length = 0;
  UI.initUi({ skipTitle: true });
  ui.mapOpen = false;
}
const press = (...keys) => UI.handleMenuInput(keys, []);
const click = (x, y) => UI.handleMenuInput([], [{ x, y }]);
const center = (context, id) => { const r = L.menuRects(context).find((m) => m.id === id); return [r.x + r.w / 2, r.y + r.h / 2]; };

test('Esc: pauses during play and resumes, as before', () => {
  reset();
  assert.equal(UI.escape(), 'paused');
  assert.equal(loop.isPaused(), true);
  assert.equal(UI.context(), 'pause');
  assert.equal(UI.escape(), 'resumed');
  assert.equal(loop.isPaused(), false);
});

test('Tab opens the map while the game keeps running; Esc closes it and does not pause', () => {
  reset();
  assert.equal(UI.tab(), true);
  assert.equal(ui.mapOpen, true);
  assert.equal(loop.isPaused(), false, 'the map is not a pause');
  assert.equal(UI.isModal(), false, 'the loop keeps updating the game');
  const t0 = game.time;
  for (let i = 0; i < 60; i++) G.updateGame(STEP);
  assert.ok(game.time - t0 > 0.9, 'the run clock keeps counting with the map open');
  assert.equal(UI.escape(), 'map-closed');
  assert.equal(ui.mapOpen, false);
  assert.equal(loop.isPaused(), false, 'Esc closing the map did not pause');
  UI.tab();
  UI.tab();
  assert.equal(ui.mapOpen, false, 'Tab toggles');
  assert.equal(UI.escape(), 'paused', 'a second Esc then pauses');
  // main.js update does not look at the map, so it never freezes or skips anything
  const upd = read('src/main.js').slice(read('src/main.js').indexOf('function update(dt)'), read('src/main.js').indexOf('// ---------- audio and feel'));
  assert.ok(!/mapOpen|ui\.map/.test(upd), 'update() ignores the overlay');
  loop.setPaused(false);
});

test('Tab does nothing while paused, dead, on the pick screen or in a menu; the map closes when one opens', () => {
  reset();
  loop.setPaused(true);
  assert.equal(UI.tab(), false);
  loop.setPaused(false);
  game.state = 'dead';
  assert.equal(UI.tab(), false);
  game.state = 'playing';
  game.pick = { reason: 'level', options: [], timeLeft: 5 };
  assert.equal(UI.tab(), false);
  game.pick = null;
  ui.screen = 'settings';
  assert.equal(UI.tab(), false);
  ui.screen = null;
  UI.tab();
  assert.equal(ui.mapOpen, true);
  game.pick = { reason: 'level', options: [], timeLeft: 5 };
  UI.sync();
  assert.equal(ui.mapOpen, false, 'a pick closes the map');
  game.pick = null;
  UI.tab();
  loop.setPaused(true);
  UI.sync();
  assert.equal(ui.mapOpen, false, 'pausing (a window blur) closes the map');
  loop.setPaused(false);
  game.state = 'dead';
  ui.mapOpen = true;
  UI.sync();
  assert.equal(ui.mapOpen, false, 'death closes the map');
});

test('Esc on the pick screen pauses like play (the clock stops only with the real pause)', () => {
  reset();
  game.pick = { reason: 'level', options: [{ kind: 'weapon', id: 'lance' }], timeLeft: 8 };
  assert.equal(UI.escape(), 'paused');
  assert.equal(UI.escape(), 'resumed');
  game.pick = null;
});

test('Esc on the title does nothing; how-to-play and settings go back to the title', () => {
  reset();
  UI.initUi({ skipTitle: false });
  assert.equal(UI.escape(), 'none');
  assert.equal(ui.screen, 'title');
  assert.equal(loop.isPaused(), false);
  click(...center('title', 'howto'));
  assert.equal(ui.screen, 'howto');
  assert.equal(UI.escape(), 'back');
  assert.equal(ui.screen, 'title');
  click(...center('title', 'settings'));
  assert.equal(ui.screen, 'settings');
  assert.equal(UI.escape(), 'back');
  assert.equal(ui.screen, 'title');
  assert.equal(loop.isPaused(), false, 'none of this paused anything');
});

test('Esc in settings or how-to-play opened from the pause menu returns to the pause menu, then resumes', () => {
  reset();
  UI.escape(); // pause
  assert.equal(UI.context(), 'pause');
  click(...center('pause', 'settings'));
  assert.equal(ui.screen, 'settings');
  assert.equal(ui.from, 'pause');
  assert.equal(UI.escape(), 'back');
  assert.equal(ui.screen, null);
  assert.equal(loop.isPaused(), true, 'still paused, on the pause menu');
  press('ArrowDown', 'ArrowDown', 'Enter'); // how to play
  assert.equal(ui.screen, 'howto');
  UI.escape();
  assert.equal(UI.context(), 'pause');
  assert.equal(UI.escape(), 'resumed');
  assert.equal(loop.isPaused(), false);
});

test('Esc on the death screen goes to the Sanctum (0.2.0), and Esc there to the title with a fresh floor', () => {
  reset();
  game.state = 'dead';
  const seed = game.seed;
  assert.equal(UI.escape(), 'sanctum');
  assert.equal(ui.screen, 'sanctum');
  assert.equal(ui.runRecorded, true, 'the run was recorded on the way');
  assert.equal(UI.escape(), 'title');
  assert.equal(ui.screen, 'title');
  assert.equal(game.state, 'playing');
  assert.notEqual(game.seed, seed);
  assert.equal(loop.isPaused(), false);
  assert.match(read('src/main.js'), /openSanctum\('run'\)/);
});

test('a window blur never pauses on a menu or the death screen (main.js guard)', () => {
  assert.match(read('src/main.js'), /function pauseForBlur\(\) \{\s*clearInput\(\);[^\n]*\n\s*if \(isModal\(\) \|\| game\.state === 'dead'\) return;/);
});

test('the global key handler: Esc, Tab, M and F work through one entry point, repeats ignored', () => {
  reset();
  const ev = (key, repeat = false) => { const e = { key, repeat, prevented: false, preventDefault() { e.prevented = true; } }; return e; };
  let e = ev('Tab');
  assert.equal(UI.onKeyDown(e), true);
  assert.ok(e.prevented);
  assert.equal(ui.mapOpen, true);
  assert.equal(UI.onKeyDown(ev('Tab', true)), false, 'a held key does not toggle again');
  assert.equal(ui.mapOpen, true);
  UI.onKeyDown(ev('Escape'));
  assert.equal(ui.mapOpen, false);
  assert.equal(loop.isPaused(), false);
  assert.equal(UI.onKeyDown(ev('x')), false);
  audio.setMuted(false);
  UI.onKeyDown(ev('M'));
  assert.equal(audio.state.muted, true);
  assert.equal(S.store.settings.muted, true, 'M saves the mute');
  UI.onKeyDown(ev('m'));
  assert.equal(audio.state.muted, false, 'M still toggles back');
});

// ---------- menus: keyboard, mouse, settings ----------

test('title menu: keyboard (arrows or W/S, Enter or Space) and mouse both reach every button', () => {
  reset();
  S.store.clear(); // a first-time player: Play goes straight into a run
  UI.initUi({ skipTitle: false });
  assert.equal(ui.sel, 0);
  press('ArrowDown');
  assert.equal(ui.sel, 1);
  press('s');
  assert.equal(ui.sel, 2);
  press('ArrowDown');
  assert.equal(ui.sel, 3);
  press('ArrowDown');
  assert.equal(ui.sel, 4, 'Sanctum is the fifth button (0.2.0)');
  press('ArrowDown');
  assert.equal(ui.sel, 0, 'wraps');
  press('w');
  assert.equal(ui.sel, 4, 'W goes up and wraps to Sanctum');
  press('w');
  assert.equal(ui.sel, 3, 'Settings is the fourth button');
  press(' ');
  assert.equal(ui.screen, 'settings', 'Space selects');
  press('Escape'); // not a menu key: ignored by the menu, handled by onKeyDown
  assert.equal(ui.screen, 'settings');
  UI.escape();
  press('Enter'); // leaving a screen resets the selection to the first button, Play
  assert.equal(ui.screen, null, 'Enter on Play starts the run');
  assert.equal(game.state, 'playing');
  assert.equal(loop.isPaused(), false);
  // mouse: hover moves the selection, click activates
  UI.initUi({ skipTitle: false });
  for (const [id, i] of [['play', 0], ['howto', 1], ['history', 2], ['settings', 3]]) {
    const [x, y] = center('title', id);
    mouse.x = x; mouse.y = y;
    UI.handleMenuInput([], []);
    assert.equal(ui.sel, i, `hovering ${id}`);
  }
  mouse.x = 10; mouse.y = 10;
  click(...center('title', 'play'));
  assert.equal(ui.screen, null, 'a click on Play starts');
  assert.equal(UI.handleMenuInput([], []), false, 'no menu is up during play');
});

test('first Play starts the same run the title showed, with a clean clock', () => {
  resetGame({ seed: 99 });
  UI.initUi({ skipTitle: false });
  const seed = game.seed;
  click(...center('title', 'play'));
  assert.equal(game.seed, seed, 'the seed from ?seed (or the title backdrop) is the run played');
  assert.equal(game.time, 0);
  assert.equal(game.kills, 0);
});

test('pause menu: resume, settings, how to play and quit to title', () => {
  reset();
  UI.escape();
  click(...center('pause', 'resume'));
  assert.equal(loop.isPaused(), false);
  S.store.clear();
  game.embers = 8.4;
  game.kills = 3;
  UI.escape();
  click(...center('pause', 'quit'));
  assert.equal(ui.screen, 'title');
  assert.equal(loop.isPaused(), false);
  assert.equal(game.state, 'playing');
  // 0.2.0: a quit is recorded and banks its embers
  assert.equal(S.store.data.runs.length, 1);
  assert.equal(S.store.data.runs[0].kills, 3);
  assert.equal(S.store.data.embers, 8);
  assert.equal(ui.banked, 8);
  S.store.clear();
});

test('0.2.0: runs use the owned ranks, or FULL with ?unlock=all', () => {
  S.store.clear();
  UI.toTitle();
  assert.equal(game.timeLimit, 20, 'nothing bought: a 20 s run');
  assert.equal(game.rules.overtime, false);
  S.store.data.ranks.hourglass = 3;
  UI.toTitle();
  assert.equal(game.timeLimit, 60);
  ui.unlockAll = true;
  UI.toTitle();
  assert.equal(game.timeLimit, 600);
  assert.equal(game.rules.overtime, true);
  ui.unlockAll = false;
  S.store.clear();
});

test('settings: sliders drive the audio gains, mute and shake, save them, and survive a reload', () => {
  reset();
  S.store.clear();
  UI.initUi({ skipTitle: false });
  click(...center('title', 'settings'));
  const rows = L.menuRects('settings');
  assert.deepEqual(rows.map((r) => r.id), ['master', 'music', 'sfx', 'shake', 'mute', 'fullscreen', 'back']);
  // mouse on the master track at 30%
  const m = rows[0];
  const x30 = m.track.x + m.track.w * 0.3;
  mouse.x = x30; mouse.y = m.y + 18; mouse.down = true;
  UI.handleMenuInput([], [{ x: x30, y: m.y + 18 }]);
  assert.equal(ui.drag, 'master');
  assert.equal(audio.state.master, 0.3);
  assert.equal(audio.mixer().master, 0.3, 'the master gain follows');
  mouse.x = m.track.x + m.track.w * 0.65; // drag
  UI.handleMenuInput([], []);
  assert.equal(audio.state.master, 0.65);
  mouse.down = false;
  UI.handleMenuInput([], []);
  assert.equal(ui.drag, null);
  assert.equal(S.store.settings.master, 0.65, 'saved');
  // keyboard: down to Music, right three times
  press('ArrowDown');
  const before = audio.state.music;
  press('ArrowRight', 'd', 'ArrowRight');
  assert.ok(Math.abs(audio.state.music - Math.min(1, before + 0.3)) < 1e-9, `music ${audio.state.music}`);
  press('a');
  assert.ok(Math.abs(audio.state.music - Math.min(1, before + 0.2)) < 1e-9);
  // sfx slider and shake slider
  press('ArrowDown', 'ArrowLeft');
  assert.ok(audio.state.sfx < 0.9);
  press('ArrowDown', 'ArrowLeft', 'ArrowLeft');
  assert.ok(Math.abs(shake.scale - 0.8) < 1e-9, `shake ${shake.scale}`);
  assert.ok(Math.abs(S.store.settings.shake - 0.8) < 1e-9);
  // mute toggle by Enter, the M key still toggles it back, both save
  press('ArrowDown', 'Enter');
  assert.equal(audio.state.muted, true);
  assert.equal(audio.mixer().master, 0);
  UI.onKeyDown({ key: 'm', repeat: false, preventDefault() {} });
  assert.equal(audio.state.muted, false);
  assert.equal(S.store.settings.muted, false);
  // all values stay in range
  for (let i = 0; i < 20; i++) { UI.setSetting('master', 5); UI.setSetting('music', -3); }
  assert.equal(audio.state.master, 1);
  assert.equal(audio.state.music, 0);
  // a "reload": saved settings apply at load
  S.store.updateSettings({ master: 0.2, music: 0.4, sfx: 0.6, muted: true, shake: 0.5 });
  audio.setMasterVolume(1); // the audio drifted from the saved value
  UI.applySavedSettings();
  assert.deepEqual([audio.state.master, audio.state.music, audio.state.sfx, audio.state.muted], [0.2, 0.4, 0.6, true]);
  assert.equal(shake.scale, 0.5);
  UI.applySavedSettings({ shakeFromUrl: true }); // ?shake= wins
  UI.setSetting('mute', false);
  S.store.clear();
});

test('the audio gesture: any first key or click on the title unlocks audio (listeners stay on window), and audio stays fail-safe', () => {
  const main = read('src/main.js');
  assert.match(main, /for \(const type of \['keydown', 'mousedown', 'pointerdown', 'pointerup', 'click', 'touchend'\]\) window\.addEventListener\(type, unlockAudio, \{ passive: true \}\)/);
  // setters work before unlock and never throw
  assert.doesNotThrow(() => { UI.setSetting('master', 0.5); UI.setSetting('mute', true); UI.setSetting('mute', false); });
  assert.equal(audio.state.unlocked, false, 'nothing starts without a gesture (headless: no AudioContext)');
});

// ---------- fullscreen ----------

const docStub = (o = {}) => {
  const el = { requestFullscreen: async () => { doc.fullscreenElement = el; }, ...o.el };
  const doc = { fullscreenEnabled: true, fullscreenElement: null, documentElement: el, getElementById: () => el, exitFullscreen: async () => { doc.fullscreenElement = null; }, ...o.doc };
  return { doc, el };
};

test('fullscreen fails safe: unsupported, denied, sync throw, blocked in an iframe, and works when allowed', async () => {
  const ok = docStub();
  assert.equal(FS.canFullscreen({ doc: ok.doc }), true);
  let r = await FS.toggleFullscreen({ doc: ok.doc });
  assert.deepEqual(r, { ok: true, on: true, reason: '' });
  assert.equal(FS.isFullscreen({ doc: ok.doc }), true);
  r = await FS.toggleFullscreen({ doc: ok.doc });
  assert.deepEqual(r, { ok: true, on: false, reason: '' });
  const none = docStub({ el: { requestFullscreen: undefined }, doc: {} });
  r = await FS.toggleFullscreen({ doc: none.doc });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'unsupported');
  const iframe = docStub({ doc: { fullscreenEnabled: false } });
  r = await FS.toggleFullscreen({ doc: iframe.doc });
  assert.deepEqual([r.ok, r.reason], [false, 'unsupported'], 'an iframe without allowfullscreen');
  const denied = docStub({ el: { requestFullscreen: async () => { throw new TypeError('Permissions check failed'); } } });
  r = await FS.toggleFullscreen({ doc: denied.doc });
  assert.deepEqual([r.ok, r.reason], [false, 'denied']);
  const sync = docStub({ el: { requestFullscreen: () => { throw new Error('boom'); } } });
  r = await FS.toggleFullscreen({ doc: sync.doc });
  assert.deepEqual([r.ok, r.reason], [false, 'denied']);
  r = await FS.toggleFullscreen({ doc: undefined });
  assert.equal(r.ok, false);
  const webkit = docStub({ el: { requestFullscreen: undefined, webkitRequestFullscreen: async () => {} } });
  assert.equal(FS.canFullscreen({ doc: webkit.doc }), true, 'Safari prefix');
  assert.match(FS.fullscreenMessage('unsupported'), /not available/);
  assert.match(FS.fullscreenMessage('denied'), /blocked/);
  // in this headless run there is no document.fullscreenElement: the settings toggle reports a notice, not an error
  const res = await UI.toggleFs();
  assert.equal(res.ok, false);
  assert.ok(UI.currentNotice().length > 0);
  assert.match(read('index.html'), /id="wrap"/, 'the container the API is asked for exists');
});

// ---------- first-run hint and run records ----------

test('first-run hint: shows until the player has moved and aimed, or the timeout; seen once, saved', () => {
  S.store.clear();
  reset();
  UI.newRun();
  assert.equal(ui.hint.active, true);
  mouse.x = 100; mouse.y = 100;
  player.x = 200; player.y = 200;
  UI.tickHint(0.1);
  assert.equal(ui.hint.active, true, 'still there while nothing was done');
  player.x += 40; // moved
  UI.tickHint(0.1);
  assert.equal(ui.hint.active, true, 'moving alone is not enough');
  mouse.x += 60; // aimed
  UI.tickHint(0.1);
  assert.equal(ui.hint.active, false, 'moved and aimed dismisses it');
  assert.equal(S.store.data.hintSeen, true);
  UI.newRun();
  assert.equal(ui.hint.active, false, 'a seen hint stays away');
  // the timeout path
  S.store.clear();
  UI.newRun();
  assert.equal(ui.hint.active, true);
  UI.tickHint(0.1);
  for (let t = 0; t < CFG.HINT.timeout + 1; t += 0.5) UI.tickHint(0.5);
  assert.equal(ui.hint.active, false, 'the timeout hides it');
  assert.ok(CFG.HINT.timeout <= 15, 'only the first few seconds');
  S.store.clear();
});

test('a finished run is recorded once, with the right fields, and flags new bests for the death screen', () => {
  S.store.clear();
  reset();
  UI.newRun();
  resetGame({ seed: 777 });
  game.time = 650;
  game.kills = 31;
  game.score = 1234.9;
  game.floor = 2;
  game.embers = 17.6;
  game.state = 'dead';
  UI.onDeath();
  UI.onDeath(); // every tick: it must not add a second record (nor bank twice)
  const runs = S.store.data.runs;
  assert.equal(runs.length, 1);
  assert.deepEqual(runs[0], { time: 650, kills: 31, score: 1234, floor: 2, overtime: true, seed: 777, embers: 17, timeUp: false });
  assert.equal(ui.banked, 17);
  assert.equal(S.store.data.embers, 17);
  assert.deepEqual(ui.newBest, { score: true, time: true, kills: true, embers: true });
  assert.equal(S.store.data.best.score, 1234);
  UI.newRun();
  assert.equal(ui.newBest, null);
  resetGame({ seed: 778 });
  game.time = 20; game.kills = 2; game.score = 10; game.state = 'dead';
  UI.onDeath();
  assert.equal(S.store.data.runs.length, 2);
  assert.deepEqual(ui.newBest, { score: false, time: false, kills: false, embers: false });
  assert.equal(S.store.data.best.score, 1234, 'a worse run does not lower the best');
  S.store.clear();
});

// ---------- drawing ----------

const frame = () => { fake.reset(); R.render(loop.isPaused()); };

test('every screen draws against the fake canvas: title, how to play, settings, pause, hint, minimap, map overlay, death', () => {
  S.store.clear();
  S.store.recordRun(run({ score: 4321, time: 654, kills: 99, floor: 3, overtime: true }));
  for (let i = 0; i < 6; i++) S.store.recordRun(run({ score: i }));
  reset();
  R.getMinimap(); // exists
  game.spawnCd = 1e9;
  // title with history
  UI.initUi({ skipTitle: false });
  frame();
  assert.ok(R.textDrawn() >= 10, `title text (${R.textDrawn()} strings)`);
  UI.escape();
  ui.screen = 'howto'; frame();
  assert.ok(R.textDrawn() >= CFG.HOWTO.length * 2, 'how-to-play text');
  ui.screen = 'settings'; ui.from = 'title'; frame();
  assert.ok(R.textDrawn() >= 12);
  ui.screen = null;
  // playing: hint and minimap
  UI.newRun();
  frame();
  const cacheDraws = () => fake.of('drawImage').filter((c) => c.a[0] === R.getMinimap().canvas);
  assert.equal(cacheDraws().length, 1, 'the minimap window is one drawImage from the cache');
  assert.ok(R.textDrawn() >= 3, 'the hint is text');
  // enemies on the minimap do not break the frame
  for (let i = 0; i < 40; i++) G.spawnEnemy(player.x + (i - 20) * 20, player.y + 30, 'chaser');
  frame();
  // map overlay
  UI.tab();
  assert.equal(ui.mapOpen, true);
  frame();
  const big = cacheDraws();
  assert.equal(big.length, 1, 'only the overlay map is drawn, not the small one too');
  assert.deepEqual([big[0].a[3], big[0].a[4]], [120, 80], 'the whole floor');
  assert.ok(big[0].a[7] >= 720 && big[0].a[8] >= 480, 'the whole floor at 6x or more');
  ui.mapOpen = false;
  // pause menu
  UI.escape();
  frame();
  assert.ok(R.textDrawn() >= 5);
  UI.escape();
  // death screen with a new best
  game.hp = 0; game.state = 'dead'; game.time = 30; game.score = 99999;
  UI.onDeath();
  frame();
  assert.ok(R.textDrawn() >= 8);
  S.store.clear();
});

test('menus draw through the pixel font and the atlas, with no fillText and no new fonts', () => {
  for (const f of ['src/menus.js', 'src/minimap.js']) {
    const src = read(f);
    assert.ok(!/fillText|ctx\.font|(?<!TXT)\.font\s*=/.test(src), `${f} uses the pixel font only (TXT.font picks one of the pixel fonts)`);
  }
  assert.match(read('src/menus.js'), /g\.panel\(/, 'buttons use the pick-card panel');
  // every glyph the menu strings need is in the font
  const fontMod = read('src/art/font.js');
  for (const s of [CFG.HOWTO.map((r) => r.label + r.does).join(''), CFG.HOWTO_GOAL.join('')]) for (const ch of s) assert.ok(ch === ' ' || fontMod.includes(`'${ch}'`) || fontMod.includes(` ${ch}:`) || /[A-Za-z0-9]/.test(ch) || '.,:+-'.includes(ch), `glyph ${ch}`);
});

test('menu layout: every item fits on screen, rows do not overlap, hit-testing matches the drawn rectangles', () => {
  for (const ctx of Object.keys(L.MENUS)) {
    const rects = L.menuRects(ctx);
    assert.equal(rects.length, L.MENUS[ctx].length);
    for (const r of rects) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 960 && r.y + r.h <= 540, `${ctx}/${r.id} on screen`);
      assert.equal(L.itemAt(ctx, r.x + r.w / 2, r.y + r.h / 2), rects.indexOf(r));
    }
    for (let i = 1; i < rects.length; i++) assert.ok(rects[i].y >= rects[i - 1].y + rects[i - 1].h, `${ctx} rows do not overlap`);
  }
  assert.equal(L.itemAt('title', 1, 1), -1);
  assert.equal(L.sliderValue(L.menuRects('settings')[0], 0), 0);
  assert.equal(L.sliderValue(L.menuRects('settings')[0], 9999), 1);
  // the title's lowest content (history rows) sits above the notice line and inside the view
  assert.ok(L.menuRects('title').at(-1).y + 40 < 424);
});

test('the update loop never reaches a menu: main.js skips update while a screen is up and drains input in the frame callback', () => {
  const main = read('src/main.js');
  assert.match(main, /function update\(dt\) \{\s*if \(isModal\(\)\) return;/);
  assert.match(main, /if \(context\(\)\) handleMenuInput\(drainPresses\(\), drainClicks\(\)\)/);
  // while the title is up nothing advances the run: the clock and score come only from updateGame
  resetGame({ seed: 4 });
  UI.initUi({ skipTitle: false });
  assert.equal(UI.isModal(), true);
  assert.equal(game.time, 0);
});

// ---------- cleanup item 6: run history screen and 2x help text ----------
const Menus = await import('../src/menus.js');
const Font = await import('../src/art/font.js');

test('history: reachable from the title by keyboard and mouse, Esc and Back return to the title', () => {
  reset();
  UI.initUi({ skipTitle: false });
  press('s', 's'); // play, how to play, run history
  assert.equal(L.MENUS.title[ui.sel].id, 'history');
  press('Enter');
  assert.equal(ui.screen, 'history');
  assert.equal(UI.isModal(), true);
  UI.escape();
  assert.equal(ui.screen, 'title');
  click(...center('title', 'history'));
  assert.equal(ui.screen, 'history');
  click(...center('history', 'back'));
  assert.equal(ui.screen, 'title');
  press('s', 's', ' ');
  assert.equal(ui.screen, 'history');
  press('Enter'); // the only item is Back
  assert.equal(ui.screen, 'title');
});

test('history: rows list time, kills, embers, floor and overtime, newest first, at most 20', () => {
  const runs = Array.from({ length: 25 }, (_, i) => run({ time: 60 + i, kills: i, score: 1000 + i, embers: 50 + i, floor: 1 + (i % 3), overtime: i % 2 === 0, seed: 4000000000 + i }));
  const rows = Menus.historyRows(runs);
  assert.equal(rows.length, 20);
  assert.deepEqual(rows[0], { n: '1', time: '1:00', kills: '0', embers: '50', floor: '1', overtime: 'yes' });
  assert.equal(rows[1].overtime, '-');
  assert.deepEqual(Menus.historyRows([]), []);
});

test('history: the columns fit the 960 px view at 2x and do not overlap', () => {
  const k = Font.fontScale(16);
  assert.equal(k, 2);
  const cols = Menus.HISTORY_COLS;
  const sample = { n: '20', time: '99:59', kills: '99999', embers: '9999999', floor: '99', overtime: 'yes' };
  cols.forEach((c, i) => {
    const w = Math.max(Font.measureText(sample[c.key], k), Font.measureText(c.title, k));
    const right = c.x + w;
    const limit = i + 1 < cols.length ? cols[i + 1].x - 8 : 960 - 20;
    assert.ok(right <= limit, `column ${c.key} ends at ${right}, limit ${limit}`);
  });
  // 20 rows at 18 px from y 110 end above the Back button
  const back = L.menuRects('history')[0];
  assert.ok(110 + 19 * 18 + 8 < back.y, 'the last row clears the Back button');
  assert.ok(back.y + back.h <= 540);
});

test('history: draws with no runs, with runs and with a full list, without error', () => {
  S.store.clear();
  reset();
  ui.screen = 'history';
  frame();
  const empty = R.textDrawn();
  assert.ok(empty >= 2, 'a message and the Back button');
  for (let i = 0; i < 25; i++) S.store.recordRun(run({ score: i, seed: 4000000000 + i }));
  frame();
  assert.ok(R.textDrawn() >= 20 * 5, `20 rows of 5 cells without floors (${R.textDrawn()} strings)`);
  ui.screen = null;
});

test('2x help text: every help line fits inside the view and the lines in one block do not collide', () => {
  const lines = [
    'Choose: Arrows/W/S. Select: Enter/Click.',
    'Choose: W/S. Adjust: A/D. Back: Esc.',
    'Weapons fire automatically. Pause: Esc.',
    'Close: Tab/Esc. The game keeps running.',
    'Saving is off: progress lasts this session only.',
    'Resume: Esc',
  ];
  for (const t of lines) assert.ok(Font.measureText(t, 2) <= 960 - 40, `"${t}" is ${Font.measureText(t, 2)} px wide`);
  // the title: help at 412, best line at 442, three runs at 468, 488, 508 (2x), notice at 536: baselines at least 18 px apart
  assert.ok(442 - 412 >= 18 && 468 - 442 >= 18 && 536 - (468 + 2 * 20) >= 18);
  const src = fs.readFileSync(new URL('../src/menus.js', import.meta.url), 'utf8');
  assert.ok(!/, 13, '#999'\)/.test(src), 'no help line is left at 1x');
});
