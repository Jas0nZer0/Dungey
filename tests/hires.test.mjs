// The ?hires trial (owner, 2026-12-06): the Keep drawn at 1x native, off by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

const fake = installFakeCanvas();
const A = await import('../src/art.config.js');
const D = await import('../src/art/data.js');
const Sheet = await import('../src/art/sheet.js');
const H = await import('../src/art/hires.js');

test('hires trial: only the Keep has 1x art, and the flag is off by default', () => {
  assert.deepEqual(Object.keys(H.HIRES), ['keep']);
  assert.equal(Sheet.hiresOf('keep'), false, 'off unless ?hires');
  Sheet.setHires(true);
  assert.equal(Sheet.hiresOf('keep'), true);
  for (const id of Object.keys(A.THEMES)) if (id !== 'keep') assert.equal(Sheet.hiresOf(id), false, `${id} never uses 1x art`);
  Sheet.setHires(false);
});

test('hires trial: every 1x drawing is twice its 2x grid, with the same loops and frame counts and known characters', () => {
  for (const [name, c] of Object.entries(H.HIRES.keep.creatures)) {
    const legendChars = new Set(Object.keys(c.legend ?? D.creatureLegend('x')));
    for (const v of Object.values(c.legend ?? {})) assert.match(v, /^#[0-9a-f]{6}$/, `${name}: legend colour ${v}`);
    const f = H.hiresFrames(name, 'keep');
    const sz = A.SPRITE_SIZE[name];
    assert.deepEqual(Object.keys(f).sort(), Object.keys(A.CREATURE_ANIM[name]).sort(), `${name} loops`);
    for (const [anim, list] of Object.entries(f)) {
      assert.equal(list.length, A.CREATURE_ANIM[name][anim].frames, `${name} ${anim} frames`);
      for (const rows of list) {
        assert.equal(rows.length, sz.h * 2, `${name} is ${sz.h * 2} rows`);
        for (const r of rows) { assert.equal(r.length, sz.w * 2, `${name} row width`); for (const ch of r) assert.ok(ch === '.' || legendChars.has(ch), `${name}: unknown char ${ch}`); }
      }
      if (list.length > 1) assert.ok(new Set(list.map((g) => g.join('|'))).size > 1, `${name} ${anim} frames move`);
    }
    for (const [part, rows] of Object.entries(c.parts)) assert.ok(new Set(rows.filter((r) => r.length).map((r) => r.length)).size <= 1, `${name}.${part} rows have one width`);
  }
  const tiles = H.HIRES.keep.tiles('keep', 'classic');
  const lo = D.tileEntries('keep', 'classic');
  for (const [key, layers] of Object.entries(tiles)) {
    assert.ok(lo[key], `${key} is an existing tile key`);
    assert.equal(layers.length, lo[key].layers.length, `${key} keeps its layer count`);
    for (const rows of layers) {
      assert.equal(rows.length, (lo[key].h ?? 16) * 2, `${key} height`);
      for (const r of rows) { assert.equal(r.length, 32, `${key} width`); for (const ch of r) assert.ok(ch === '.' || ch in lo[key].legend, `${key}: unknown char ${ch}`); }
    }
  }
});

test('hires trial: the 1x Keep sheet keeps the layout and differs from the 2x one only where 1x art is drawn', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const lo = art.rawPixels('keep');
  const hi = art.rawPixels('keep', true);
  assert.equal(hi.width, lo.width); assert.equal(hi.height, lo.height);
  const drawnTiles = new Set(Object.keys(H.HIRES.keep.tiles('keep', 'classic')).map((k) => `tile:${k}`));
  const drawn = (key) => drawnTiles.has(key) || Object.keys(H.HIRES.keep.creatures).some((n) => key.startsWith(`${n}:`));
  for (const [key, r] of Object.entries(art.layout.rects)) {
    if (drawn(key)) continue;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = (y * lo.width + x) * 4;
      for (let k = 0; k < 4; k++) if (lo.data[i + k] !== hi.data[i + k]) assert.fail(`${key} changed at ${x},${y} although it has no 1x art`);
    }
  }
  // the 2x sheets are untouched by the trial (their SHA-1 pins live in art.test.mjs)
  assert.deepEqual(art.rawPixels('keep').data, lo.data);
});

test('hires trial: the cache keeps the 1x and 2x Keep sheets apart', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const lo = art.sheet('keep');
  Sheet.setHires(true);
  const hi = art.sheet('keep');
  Sheet.setHires(false);
  assert.notEqual(lo, hi);
  assert.ok(art.cachedThemes().includes('keep@1x'));
});
