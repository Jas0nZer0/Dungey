// Writes PNG sheets of every prop set (T2), one per set, so a person can judge the clutter: one row
// per kind (slot), and for each of the 4 variants its 4 animation frames, each on a floor tile of a
// theme that uses the set. A row of 4 tiles of one kind in the variants the game would pick sits at
// the right, to see a bookshelf or table run join up.
// Usage: node scripts/art-props.mjs <out-dir> [zoom]
// A viewing aid only: nothing here is an asset or is used by the game.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './art-preview.mjs';
import { createArt } from '../src/art/sheet.js';
import { THEMES } from '../src/art.config.js';
import { PROP_SETS, PROP_VARIANTS, PROP_FRAMES } from '../src/art/data.js';

const [outDir, zoomArg] = process.argv.slice(2);
if (!outDir) { console.error('usage: node scripts/art-props.mjs <out-dir> [zoom]'); process.exit(1); }
const zoom = Number(zoomArg ?? 3);
mkdirSync(outDir, { recursive: true });
const art = createArt({ makeCanvas: () => { throw new Error('no canvas needed'); } });
const rects = art.layout.rects;
const T = 32;
const PH = 40;
const GAP = 8;

for (const setId of Object.keys(PROP_SETS)) {
  const theme = Object.keys(THEMES).find((t) => THEMES[t].props === setId && !THEMES[t].standIn);
  const { data: A, width: AW } = art.rawPixels(theme);
  const set = PROP_SETS[setId];
  const cols = PROP_VARIANTS * PROP_FRAMES;
  const W = GAP + cols * T + (PROP_VARIANTS - 1) * GAP + GAP * 2 + 4 * T + GAP;
  const H = GAP + set.length * (PH + GAP);
  const buf = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { buf[i * 4] = 20; buf[i * 4 + 1] = 18; buf[i * 4 + 2] = 26; buf[i * 4 + 3] = 255; }
  const blit = (key, dx, dy) => {
    const r = rects[key];
    for (let y = 0; y < r.h; y++) {
      for (let x = 0; x < r.w; x++) {
        const si = ((r.y + y) * AW + r.x + x) * 4;
        const a = A[si + 3] / 255;
        if (!a) continue;
        const di = ((dy + y) * W + dx + x) * 4;
        for (let k = 0; k < 3; k++) buf[di + k] = Math.round(A[si + k] * a + buf[di + k] * (1 - a));
      }
    }
  };
  set.forEach((_, slot) => {
    const y = GAP + slot * (PH + GAP);
    for (let v = 0; v < PROP_VARIANTS; v++) {
      for (let f = 0; f < PROP_FRAMES; f++) {
        const x = GAP + (v * PROP_FRAMES + f) * T + v * GAP;
        blit(`tile:floor${(v * 4 + f) % 16}`, x, y + PH - T);
        blit(`tile:prop${slot}_${v}_${f}`, x, y);
      }
    }
    const x0 = GAP + cols * T + (PROP_VARIANTS - 1) * GAP + GAP * 2;
    [2, 0, 3, 1].forEach((v, i) => blit(`tile:floor${i}`, x0 + i * T, y + PH - T));
    [2, 0, 3, 1].forEach((v, i) => blit(`tile:prop${slot}_${v}_0`, x0 + i * T, y));
  });
  const out = new Uint8ClampedArray(W * zoom * H * zoom * 4);
  for (let y = 0; y < H * zoom; y++) {
    for (let x = 0; x < W * zoom; x++) {
      const i = (Math.floor(y / zoom) * W + Math.floor(x / zoom)) * 4;
      out.set(buf.subarray(i, i + 4), (y * W * zoom + x) * 4);
    }
  }
  writeFileSync(`${outDir}/props-${setId}.png`, png(W * zoom, H * zoom, out));
  console.log(`${outDir}/props-${setId}.png (${theme} palette)`);
}
