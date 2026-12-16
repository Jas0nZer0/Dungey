// The effects atlas: a small sheet of effect sprites that every theme shares.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fxEntries, fxLayout, buildFxSheet } from '../src/art/fxsheet.js';
import { FX_ART, FX_SETS, fxLegend } from '../src/art/fxdata.js';
import { SCALE } from '../src/art.config.js';

test('fx atlas: every frame is rectangular, uses only its legend, and has a rect inside the sheet with no overlap', () => {
  const lay = fxLayout();
  const list = fxEntries();
  assert.ok(list.length >= 30, `${list.length} frames`);
  for (const set of FX_SETS) {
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
});

test('fx atlas: it is small (about a quarter of a per-theme sheet), deterministic and paints every frame', () => {
  const lay = fxLayout();
  assert.ok(lay.width * lay.height * 4 < 1.5 * 1024 * 1024, `${lay.width}x${lay.height} is under 1.5 MB (a third of a theme sheet)`);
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

test('fx atlas: each boss gets the same shapes in its own colours, and a boss-only sprite is blank for the others', () => {
  const make = (w, h) => { const img = { data: new Uint8ClampedArray(w * h * 4) }; return { width: w, height: h, img, getContext: () => ({ createImageData: () => img, putImageData() {} }) }; };
  const sheets = Object.fromEntries(FX_SETS.map((s) => [s, buildFxSheet(make, s)]));
  const lay = fxLayout();
  const px = (sheet, key, x, y) => { const r = lay.rects[key]; const i = ((r.y + y) * lay.width + r.x + x) * 4; return [...sheet.canvas.img.data.slice(i, i + 4)]; };
  // find a bright pixel of ringE:2 and check that the colours differ between bosses but the same pixels are painted
  const r = lay.rects['ringE:2'];
  let found = null;
  for (let y = 0; y < r.h && !found; y++) for (let x = 0; x < r.w && !found; x++) if (px(sheets.crypt, 'ringE:2', x, y)[3] > 0) found = [x, y];
  assert.ok(found, 'ringE:2 has pixels');
  for (const s of FX_SETS) assert.ok(px(sheets[s], 'ringE:2', ...found)[3] > 0, `${s} paints the same pixel`);
  assert.notDeepEqual(px(sheets.keep, 'ringE:2', ...found), px(sheets.crypt, 'ringE:2', ...found), 'the warden\'s ring is not the lich\'s colour');
  const wr = lay.rects['wisp:0'];
  const painted = (sheet) => { for (let y = 0; y < wr.h; y++) for (let x = 0; x < wr.w; x++) if (px(sheet, 'wisp:0', x, y)[3] > 0) return true; return false; };
  assert.ok(painted(sheets.crypt), 'the lich has his wisp');
  assert.ok(!painted(sheets.keep) && !painted(sheets.sunken), 'nobody else has it');
});
