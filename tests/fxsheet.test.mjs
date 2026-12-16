// The effects atlas: a small sheet of effect sprites that every theme shares.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fxEntries, fxLayout, buildFxSheet } from '../src/art/fxsheet.js';
import { FX_SPRITES, FX_LEGENDS } from '../src/art/fxdata.js';
import { SCALE } from '../src/art.config.js';

test('fx atlas: every frame is rectangular, uses only its legend, and has a rect inside the sheet with no overlap', () => {
  const lay = fxLayout();
  const list = fxEntries();
  assert.ok(list.length >= 20, `${list.length} frames`);
  for (const [name, sp] of Object.entries(FX_SPRITES)) {
    const legend = FX_LEGENDS[sp.legend];
    assert.ok(legend, `${name} has a legend`);
    sp.frames.forEach((rows, i) => {
      assert.ok(rows.every((r) => r.length === rows[0].length), `${name}:${i} is rectangular`);
      for (const r of rows) for (const ch of r) assert.ok(ch === '.' || ch in legend, `${name}:${i} uses '${ch}' which the legend has`);
    });
  }
  const rs = list.map((e) => ({ key: e.key, ...lay.rects[e.key] }));
  for (const r of rs) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= lay.width && r.y + r.h <= lay.height, `${r.key} in bounds`);
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i]; const b = rs[j];
    assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.key} and ${b.key} do not overlap`);
  }
});

test('fx atlas: it is small (about a quarter of a per-theme sheet), deterministic and paints every frame', () => {
  const lay = fxLayout();
  assert.ok(lay.width * lay.height * 4 < 1.5 * 1024 * 1024, `${lay.width}x${lay.height} is under 1.5 MB (a third of a theme sheet)`);
  const make = (w, h) => {
    const img = { data: new Uint8ClampedArray(w * h * 4) };
    return { width: w, height: h, img, getContext: () => ({ createImageData: () => img, putImageData() {} }) };
  };
  const a = buildFxSheet(make);
  const b = buildFxSheet(make);
  assert.deepEqual(Object.keys(a.rects), Object.keys(b.rects));
  assert.deepEqual([...a.canvas.img.data], [...b.canvas.img.data], 'the same pixels every time');
  for (const e of fxEntries()) {
    const r = a.rects[e.key];
    let painted = 0;
    for (let y = 0; y < r.h; y += SCALE) for (let x = 0; x < r.w; x += SCALE) if (a.canvas.img.data[((r.y + y) * lay.width + r.x + x) * 4 + 3] > 0) painted++;
    assert.ok(painted > 4, `${e.key} has pixels`);
  }
});
