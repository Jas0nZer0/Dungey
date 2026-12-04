// T2: clutter system. Each theme's prop set, 4 variants per kind with no matching sprites touching,
// rows that join up, animation frames on game time, and the tile kind range. Whether the clutter
// looks good is a human check (scripts/art-props.mjs draws every set).
// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

const fake = installFakeCanvas();
const A = await import('../src/art.config.js');
const D = await import('../src/art/data.js');
const Sheet = await import('../src/art/sheet.js');
const T = await import('../src/tiles.js');
const { generateFloor } = await import('../src/floorgen.js');
const { floorSeed } = await import('../src/rng.js');
const { render, setCanvasFactory } = await import('../src/render.js');
const { game, resetGame } = await import('../src/game.js');
const { camera } = await import('../src/camera.js');
const { TILE } = await import('../src/config.js');
setCanvasFactory(fake.offscreen);

const ANIMS = ['fire', 'liquid', 'plant', 'hanging'];

test('T2 prop sets: every theme names a set of 8 to 12 kinds, 2+ wooden, 1+ free, at least half animated', () => {
  for (const [id, t] of Object.entries(A.THEMES)) assert.ok(D.PROP_SETS[t.props], `${id} names a prop set (${t.props})`);
  assert.equal(A.THEMES.keep.props, 'keep');
  assert.equal(A.THEMES.crypt.props, 'crypt');
  for (const id of D.PROP_SET_IDS) {
    const info = D.propSetInfo(id);
    assert.ok(info.length >= 8 && info.length <= 12 && info.length <= D.PROP_SLOTS, `${id}: ${info.length} kinds`);
    assert.ok(info.filter((k) => k.wood).length >= 2, `${id}: wooden kinds for P5`);
    assert.ok(info.some((k) => k.free), `${id}: a kind that may stand free`);
    assert.ok(info.some((k) => !k.free), `${id}: kinds that stand against walls`);
    const anim = info.filter((k) => k.anim);
    assert.ok(anim.length * 2 >= info.length, `${id}: ${anim.length} of ${info.length} kinds animate`);
    for (const k of anim) assert.ok(ANIMS.includes(k.anim) && k.fps > 0, `${id}: ${k.name} animates as ${k.anim}`);
    assert.equal(new Set(info.map((k) => k.name)).size, info.length, `${id}: kind names are unique`);
  }
  // Keep and Crypt are drawn sets of their own; the stand-in themes borrow one until T3 to T5
  assert.notDeepEqual(D.propSetInfo('keep').map((k) => k.name), D.propSetInfo('crypt').map((k) => k.name));
  for (const [id, t] of Object.entries(A.THEMES)) if (t.standIn) assert.ok(['keep', 'crypt'].includes(t.props), `${id} borrows a drawn set`);
});

test('T2 tile kinds stay inside the Uint8Array range', () => {
  assert.ok(T.KIND_KEYS.length <= 256, `${T.KIND_KEYS.length} kinds`);
  assert.equal(T.K.top + 32, T.KIND_KEYS.length);
  assert.equal(T.K.face - T.K.cover, D.PROP_SLOTS * D.PROP_VARIANTS);
  assert.equal(T.PROP_KEYS.length, D.PROP_SLOTS * D.PROP_VARIANTS);
  for (const keys of T.PROP_KEYS) assert.equal(keys.length, D.PROP_FRAMES);
});

// Same sprite = same kind index (slot and variant). Checks one computed floor.
function checkFloor(f, theme, label) {
  const wall = (x, y) => (f.tiles[y]?.[x] ?? '#') === '#';
  const prop = (x, y) => f.tiles[y]?.[x] === 'o';
  const kinds = T.computeKinds(wall, f.width, f.height, f.rooms, prop, theme);
  const n = D.propSetInfo(A.THEMES[theme].props).length;
  let cells = 0;
  for (let y = 0; y < f.height; y++) {
    for (let x = 0; x < f.width; x++) {
      if (!prop(x, y)) continue;
      cells++;
      const k = kinds[y * f.width + x];
      assert.ok(T.isPropKind(k), `${label} ${x},${y} is a prop kind`);
      const slot = Math.floor((k - T.K.cover) / D.PROP_VARIANTS);
      assert.ok(slot < n, `${label} ${x},${y}: slot ${slot} is in the ${theme} set`);
      assert.match(T.KIND_KEYS[kinds.under[y * f.width + x]], /^tile:floor/, `${label} ${x},${y} stands on floor`);
      for (const [dx, dy] of [[1, 0], [-1, 1], [0, 1], [1, 1]]) {
        if (!prop(x + dx, y + dy)) continue;
        const k2 = kinds[(y + dy) * f.width + x + dx];
        assert.notEqual(k2, k, `${label}: ${x},${y} and ${x + dx},${y + dy} show the same sprite`);
        if (dx === 0 || dy === 0) assert.equal(Math.floor((k2 - T.K.cover) / D.PROP_VARIANTS), slot, `${label}: a connected block is one kind`);
        if (Math.floor((k2 - T.K.cover) / D.PROP_VARIANTS) === slot) assert.notEqual(kinds.phase[(y + dy) * f.width + x + dx] >> 6, kinds.phase[y * f.width + x] >> 6, `${label}: touching props of a kind differ in phase`);
      }
    }
  }
  return cells;
}

// Themes that draw their own prop set (T3 added sunken and caverns); stand-ins borrow one of these.
const DRAWN = Object.keys(A.THEMES).filter((id) => !A.THEMES[id].standIn);

test('T2 variants: no two touching clutter tiles show the same sprite, blocks stay one kind (200 seeds, every drawn set)', () => {
  let cells = 0;
  for (let seed = 0; seed < 200; seed++) {
    const f = generateFloor(floorSeed(seed * 7919 + 13, 1 + (seed % 7)));
    for (const theme of DRAWN) cells += checkFloor(f, theme, `seed ${seed} ${theme}`);
  }
  assert.ok(cells > 2000, `${cells} clutter cells checked`);
});

test('T2 variants: dense clutter (solid blocks, checkerboards, diagonals) never repeats a sprite', () => {
  const W = 40; const H = 30;
  const shapes = [
    (x, y) => x >= 2 && x < 12 && y >= 2 && y < 9, // a solid block: the greedy pass fails, the 2x2 pattern takes over
    (x, y) => (x + y) % 2 === 0 && x > 14 && x < 30 && y > 2 && y < 14, // corners only
    (x, y) => (x === y || x === y + 1) && y > 14 && y < 28, // a diagonal band
    (x, y) => x > 30 && x < 38 && y > 16 && y < 28 && (x * 7 + y * 3) % 5 !== 0, // a holed block
  ];
  const tiles = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : (shapes.some((s) => s(x, y)) ? 'o' : '.'))).join(''));
  const f = { tiles, width: W, height: H, rooms: [{ x: 1, y: 1, w: W - 2, h: H - 2 }] };
  for (const theme of Object.keys(A.THEMES)) checkFloor(f, theme, `dense ${theme}`);
});

test('T2 the variant pass has no random draws and leaves floors as they were', () => {
  const src = fs.readFileSync(new URL('../src/tiles.js', import.meta.url), 'utf8');
  assert.ok(!/Math\.random|rng|random\(/.test(src), 'tiles.js uses hashes only');
  const f = generateFloor(floorSeed(1234, 1));
  const g = generateFloor(floorSeed(1234, 1));
  const wall = (x, y) => (f.tiles[y]?.[x] ?? '#') === '#';
  const prop = (x, y) => f.tiles[y]?.[x] === 'o';
  T.computeKinds(wall, f.width, f.height, f.rooms, prop, 'crypt');
  assert.deepEqual(f.tiles, g.tiles);
  const a = T.computeKinds(wall, f.width, f.height, f.rooms, prop, 'keep');
  const b = T.computeKinds(wall, f.width, f.height, f.rooms, prop, 'keep');
  assert.deepEqual([...a], [...b]);
});

// ---------- sprites ----------
const art = Sheet.createArt({ makeCanvas: fake.offscreen });
const pixelsOf = (px, key) => {
  const r = art.layout.rects[key];
  const out = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = (y * px.width + x) * 4; out.push(px.data[i], px.data[i + 1], px.data[i + 2], px.data[i + 3]); }
  return out.join(',');
};

test('T2 sprites: 4 variants per kind differ on screen in every drawn theme; animated kinds move, still kinds do not', () => {
  assert.deepEqual(DRAWN, ['keep', 'sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell']);
  for (const theme of DRAWN) {
    const px = art.rawPixels(theme);
    const info = D.propSetInfo(A.THEMES[theme].props);
    info.forEach((k, slot) => {
      const v0 = Array.from({ length: D.PROP_VARIANTS }, (_, v) => pixelsOf(px, `tile:prop${slot}_${v}_0`));
      assert.equal(new Set(v0).size, D.PROP_VARIANTS, `${theme} ${k.name}: the 4 variants differ`);
      for (let v = 0; v < D.PROP_VARIANTS; v++) {
        const frames = Array.from({ length: D.PROP_FRAMES }, (_, f) => pixelsOf(px, `tile:prop${slot}_${v}_${f}`));
        if (k.anim) for (let f = 0; f < D.PROP_FRAMES; f++) assert.notEqual(frames[f], frames[(f + 1) % D.PROP_FRAMES], `${theme} ${k.name} v${v}: frame ${f} and the next differ`);
        else assert.equal(new Set(frames).size, 1, `${theme} ${k.name} v${v}: a still kind has one picture`);
      }
    });
    // slots past the end of the set are empty
    for (let slot = info.length; slot < D.PROP_SLOTS; slot++) assert.ok(!/,[1-9]\d*(,|$)/.test(pixelsOf(px, `tile:prop${slot}_0_0`).split(',').filter((_, i) => i % 4 === 3).join(',')), `${theme} slot ${slot} is empty`);
  }
});

test('T2 rows join up: a row kind keeps its outer columns in every variant and frame', () => {
  let rows = 0;
  for (const id of D.PROP_SET_IDS) {
    D.propSetInfo(id).forEach((k, slot) => {
      if (!k.row) return;
      rows++;
      const edge = (sp) => sp.rows.map((r) => r[0] + r[1] + r[14] + r[15]).join('|') + sp.decals.map((r) => r[0] + r[1] + r[14] + r[15]).join('|');
      const ref = edge(D.propSprite(id, slot, 0, 0));
      for (let v = 0; v < D.PROP_VARIANTS; v++) for (let f = 0; f < D.PROP_FRAMES; f++) assert.equal(edge(D.propSprite(id, slot, v, f)), ref, `${id} ${k.name} v${v} f${f} edges`);
    });
  }
  assert.ok(rows >= 2, 'bookshelves and tables are row kinds');
  assert.ok(D.propSetInfo('keep').some((k) => k.name === 'books' && k.row) && D.propSetInfo('keep').some((k) => k.name === 'table' && k.row));
});

test('T2 every sheet shares one layout; a prop rect is 16 x PROP_H native pixels', () => {
  const keys = (list) => list.map((e) => `${e.key}:${e.pw}x${e.ph}`).join(';');
  assert.equal(keys(Sheet.entries('keep')), keys(Sheet.entries('crypt')));
  for (const id of Object.keys(A.THEMES)) assert.equal(keys(Sheet.entries(A.THEMES[id].props, Sheet.tileSetOf(id))), keys(Sheet.entries('keep')), `${id}: same keys and sizes`);
  const r = art.layout.rects['tile:prop0_0_0'];
  assert.equal(r.w, TILE);
  assert.equal(r.h, D.PROP_H * 2);
});

// ---------- drawing ----------
const propRects = new Set(Object.entries(art.layout.rects).filter(([k]) => k.startsWith('tile:prop')).map(([, r]) => `${r.x},${r.y}`));
function propDraws() {
  return fake.of('drawImage').filter((c) => c.a.length === 9 && propRects.has(`${c.a[1]},${c.a[2]}`) && c.a[3] === TILE);
}
function frameAt(time) {
  game.time = time;
  fake.reset();
  render(false);
  return propDraws().map((c) => `${c.a[5]},${c.a[6]}<-${c.a[1]},${c.a[2]}`);
}

test('T2 render: one drawImage per visible prop; frames follow game time, each tile at its own phase; a pause freezes them', async () => {
  const M = await import('../src/map.js'); // live bindings: mapWidth and mapHeight change with the floor
  const { map } = M;
  for (const floor of [1, 3]) {
    resetGame({ seed: 77 });
    game.floor = floor;
    // centre the view on the room with the most clutter
    let best = null;
    for (const r of game.layout.rooms) {
      let n = 0;
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (map[y][x] === 'o') n++;
      if (!best || n > best.n) best = { r, n };
    }
    camera.x = Math.max(0, Math.round((best.r.x + best.r.w / 2) * TILE - 480));
    camera.y = Math.max(0, Math.round((best.r.y + best.r.h / 2) * TILE - 270));
    const a = frameAt(10);
    const x0 = Math.floor(camera.x / TILE); const x1 = Math.min(M.mapWidth - 1, Math.floor((camera.x + 959) / TILE));
    const y0 = Math.floor(camera.y / TILE); const y1 = Math.min(M.mapHeight - 1, Math.floor((camera.y + 539) / TILE) + 1);
    let visible = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map[y]?.[x] === 'o') visible++;
    assert.ok(visible >= 4, `floor ${floor}: props in view (${visible})`);
    assert.equal(a.length, visible, `floor ${floor}: one drawImage per prop`);
    assert.deepEqual(frameAt(10), a, `floor ${floor}: the same game time draws the same frames (a pause holds game time)`);
    game.paused = true;
    fake.reset();
    render(true);
    assert.deepEqual(propDraws().map((c) => `${c.a[5]},${c.a[6]}<-${c.a[1]},${c.a[2]}`), a, `floor ${floor}: a paused frame draws the same frames`);
    game.paused = false;
    const later = frameAt(10.37);
    const moved = later.filter((s, i) => s !== a[i]).length;
    assert.ok(moved > 0, `floor ${floor}: animated props change frame with game time (${moved} of ${a.length})`);
    // over a second, the props of one animated kind do not all flip frame together
    const steps = [];
    for (let t = 0; t < 1; t += 0.05) steps.push(frameAt(20 + t));
    const flips = a.map((_, i) => steps.map((s, j) => (j && s[i] !== steps[j - 1][i] ? j : -1)).filter((j) => j >= 0).join(','));
    const animated = flips.filter((s) => s);
    assert.ok(new Set(animated).size > 1, `floor ${floor}: props flip at different moments`);
  }
});
