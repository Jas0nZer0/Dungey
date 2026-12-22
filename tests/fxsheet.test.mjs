// The effects atlas: a small sheet of effect sprites that every theme shares.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fxEntries, fxLayout, buildFxSheet } from '../src/art/fxsheet.js';
import { FX_ART, FX_SETS, fxLegend } from '../src/art/fxdata.js';
import { SCALE } from '../src/art.config.js';

test('fx atlas: every frame is rectangular, uses only its legend, and has a rect inside the sheet with no overlap', () => {
  for (const set of FX_SETS) {
  const lay = fxLayout(set);
  const list = fxEntries(set);
  assert.ok(list.length >= 30, `${list.length} frames`);
  {
    const legend = fxLegend(set);
    for (const [name, sp] of Object.entries(FX_ART)) {
      sp.frames.forEach((rows, i) => {
        assert.ok(rows.every((r) => r.length === rows[0].length), `${name}:${i} is rectangular`);
        for (const r of rows) for (const ch of r) assert.ok(ch === '.' || ch in legend, `${name}:${i} uses '${ch}' which the ${set} legend has`);
      });
    }
  }
  const rs = list.map((e) => ({ key: e.key, ...lay.rects[e.key] }));
  for (const r of rs) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= lay.width && r.y + r.h <= lay.height, `${r.key} in bounds`);
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i]; const b = rs[j];
    assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.key} and ${b.key} do not overlap`);
  }
  }
});

test('fx atlas: it is small (under half of a per-theme sheet), deterministic and paints every frame', () => {
  for (const set of FX_SETS) { const l = fxLayout(set); assert.ok(l.width * l.height * 4 < 2 * 1024 * 1024, `${set}: ${l.width}x${l.height} is under 2 MB (under half of a theme sheet)`); }
  const lay = fxLayout('crypt');
  const make = (w, h) => {
    const img = { data: new Uint8ClampedArray(w * h * 4) };
    return { width: w, height: h, img, getContext: () => ({ createImageData: () => img, putImageData() {} }) };
  };
  const a = buildFxSheet(make, 'crypt');
  const b = buildFxSheet(make, 'crypt');
  assert.deepEqual(Object.keys(a.rects), Object.keys(b.rects));
  assert.deepEqual([...a.canvas.img.data], [...b.canvas.img.data], 'the same pixels every time');
  for (const e of fxEntries()) {
    if (e.only && e.only !== 'crypt') continue;
    const r = a.rects[e.key];
    let painted = 0;
    for (let y = 0; y < r.h; y += SCALE) for (let x = 0; x < r.w; x += SCALE) if (a.canvas.img.data[((r.y + y) * lay.width + r.x + x) * 4 + 3] > 0) painted++;
    assert.ok(painted > 4, `${e.key} has pixels`);
  }
});

test('fx atlas: each boss gets the shared shapes in its own colours, and a boss-only sprite is on that boss\'s sheet alone', () => {
  const make = (w, h) => { const img = { data: new Uint8ClampedArray(w * h * 4) }; return { width: w, height: h, img, getContext: () => ({ createImageData: () => img, putImageData() {} }) }; };
  const pixels = (set, key) => { const sh = buildFxSheet(make, set); const r = sh.rects[key]; const out = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + y) * sh.canvas.width + r.x + x) * 4; out.push([...sh.canvas.img.data.slice(i, i + 4)]); } return out; };
  const all = FX_SETS.map((s) => pixels(s, 'ringE:2'));
  const mask = (p) => p.map((c) => c[3] > 0);
  for (const p of all) { assert.ok(mask(p).some(Boolean)); assert.deepEqual(mask(p), mask(all[0]), 'the same shape'); }
  assert.equal(new Set(all.map((p) => JSON.stringify(p.find((c) => c[3] > 0)))).size, FX_SETS.length, 'a colour of its own each');
  for (const [name, sp] of Object.entries(FX_ART)) for (const set of FX_SETS) assert.equal(`${name}:0` in fxLayout(set).rects, !sp.only || sp.only === set, `${name} on ${set}`);
});
