// Writes PNG previews of the generated atlas so a human (or Claude) can look at the art.
// Usage: node scripts/art-preview.mjs <out-dir> [zoom]
// Writes <out-dir>/atlas-fantasy.png and atlas-gothic.png (theme levels 0 and max). Nothing in
// assets/ is produced by this script: it is a viewing aid, not an asset source.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createArt } from '../src/art/sheet.js';
import { THEME } from '../src/art.config.js';

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
export function png(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (width * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Run only when called as a script (art-scene.mjs imports png() from here).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [outDir, zoomArg] = process.argv.slice(2);
  if (!outDir) { console.error('usage: node scripts/art-preview.mjs <out-dir> [zoom]'); process.exit(1); }
  const zoom = Number(zoomArg ?? 2);
  mkdirSync(outDir, { recursive: true });
  const art = createArt({ makeCanvas: () => { throw new Error('no canvas needed'); } });
  for (const [name, level] of [['fantasy', 0], ['mid', Math.round(THEME.steps / 2)], ['gothic', THEME.steps]]) {
    const { data, width, height } = art.rawPixels(level);
    const bg = name === 'gothic' ? [24, 20, 30] : [90, 100, 110];
    const W = width * zoom; const H = height * zoom;
    const out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (Math.floor(y / zoom) * width + Math.floor(x / zoom)) * 4; const o = (y * W + x) * 4;
      const a = data[i + 3] / 255;
      for (let k = 0; k < 3; k++) out[o + k] = Math.round(data[i + k] * a + bg[k] * (1 - a));
      out[o + 3] = 255;
    }
    writeFileSync(`${outDir}/atlas-${name}.png`, png(W, H, out));
    console.log(`${outDir}/atlas-${name}.png ${W}x${H}`);
  }
}
