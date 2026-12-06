// Imports PixelLab PNGs (assets/pixellab/<theme>/) into colour grids the atlas builder draws, so the
// game still ships no image files and Node tests still build the atlas without a browser.
// Usage: node scripts/import-pixellab.mjs        (writes src/art/hires-keep.js)
// Creature frames are named <creature>_<anim>_<i>.png and are already sized to the creature's box
// (SPRITE_SIZE x 2, the sprite drawn at 1x). Alpha is hard: a pixel is either opaque or empty.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(new URL('..', import.meta.url).pathname);

// Minimal PNG decoder: 8-bit greyscale, RGB, palette, grey+alpha or RGBA, not interlaced.
export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let pos = 8; let w = 0; let h = 0; let depth = 0; let type = 0; let plte = null; let trns = null; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos); const kind = buf.toString('ascii', pos + 4, pos + 8); const data = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; if (data[12]) throw new Error('interlaced PNG'); }
    else if (kind === 'PLTE') plte = data;
    else if (kind === 'tRNS') trns = data;
    else if (kind === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  if (depth !== 8) throw new Error(`bit depth ${depth} not supported`);
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch; const out = Buffer.alloc(w * h * 4); const prev = Buffer.alloc(stride); const cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; raw.copy(cur, 0, y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0; const b = prev[i]; const c = i >= ch ? prev[i - ch] : 0;
      let v = cur[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : (pb <= pc ? b : c); }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4; const s = x * ch;
      if (type === 6) { out[o] = cur[s]; out[o + 1] = cur[s + 1]; out[o + 2] = cur[s + 2]; out[o + 3] = cur[s + 3]; }
      else if (type === 2) { out[o] = cur[s]; out[o + 1] = cur[s + 1]; out[o + 2] = cur[s + 2]; out[o + 3] = 255; }
      else if (type === 0) { out[o] = out[o + 1] = out[o + 2] = cur[s]; out[o + 3] = 255; }
      else if (type === 4) { out[o] = out[o + 1] = out[o + 2] = cur[s]; out[o + 3] = cur[s + 1]; }
      else { const k = cur[s]; out[o] = plte[k * 3]; out[o + 1] = plte[k * 3 + 1]; out[o + 2] = plte[k * 3 + 2]; out[o + 3] = trns && k < trns.length ? trns[k] : 255; }
    }
    cur.copy(prev);
  }
  return { width: w, height: h, data: out };
}

// Grid characters for colours: anything printable except '.', quotes and backslash.
const POOL = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&()*+,-/:;<=>?@[]^_{|}~'];
const hex = (r, g, b) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

export function importCreatures(dir) {
  const files = fs.readdirSync(dir).filter((f) => /^[a-z]+_[a-z]+_\d+\.png$/.test(f)).sort();
  const byName = {};
  for (const f of files) { const [name, anim, i] = f.replace('.png', '').split('_'); ((byName[name] ??= {})[anim] ??= [])[Number(i)] = f; }
  const out = {};
  for (const [name, anims] of Object.entries(byName)) {
    const legend = {}; const index = new Map(); const parts = {}; const outAnims = {};
    for (const [anim, list] of Object.entries(anims)) {
      outAnims[anim] = list.map((f, i) => {
        const img = decodePng(fs.readFileSync(path.join(dir, f)));
        const rows = [];
        for (let y = 0; y < img.height; y++) {
          let r = '';
          for (let x = 0; x < img.width; x++) {
            const o = (y * img.width + x) * 4;
            if (img.data[o + 3] < 128) { r += '.'; continue; }
            const c = hex(img.data[o], img.data[o + 1], img.data[o + 2]);
            if (!index.has(c)) { if (index.size >= POOL.length) throw new Error(`${name}: more than ${POOL.length} colours`); const ch = POOL[index.size]; index.set(c, ch); legend[ch] = c; }
            r += index.get(c);
          }
          rows.push(r);
        }
        parts[`${anim}${i}`] = rows;
        return [[`${anim}${i}`, 0, 0]];
      });
    }
    out[name] = { legend, parts, anims: outAnims };
  }
  return out;
}

// One image as { legend, rows } with its own colour legend.
export function importImage(file) {
  const img = decodePng(fs.readFileSync(file));
  const legend = {}; const index = new Map(); const rows = [];
  for (let y = 0; y < img.height; y++) {
    let r = '';
    for (let x = 0; x < img.width; x++) {
      const o = (y * img.width + x) * 4;
      if (img.data[o + 3] < 128) { r += '.'; continue; }
      const c = hex(img.data[o], img.data[o + 1], img.data[o + 2]);
      if (!index.has(c)) { if (index.size >= POOL.length) throw new Error(`${file}: more than ${POOL.length} colours`); const ch = POOL[index.size]; index.set(c, ch); legend[ch] = c; }
      r += index.get(c);
    }
    rows.push(r);
  }
  return { legend, rows };
}

// Tiles: tiles/floor.png, tiles/walltop.png, tiles/wallface_<v>.png, props/<kind>_<v>_<f>.png
export function importTiles(dir) {
  const out = {};
  const td = path.join(dir, 'tiles');
  if (fs.existsSync(td)) for (const f of fs.readdirSync(td).filter((n) => n.endsWith('.png')).sort()) out[f.replace('.png', '')] = importImage(path.join(td, f));
  const pd = path.join(dir, 'props');
  if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd).filter((n) => n.endsWith('.png')).sort()) out[`prop_${f.replace('.png', '')}`] = importImage(path.join(pd, f));
  return out;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const creatures = importCreatures(path.join(root, 'assets/pixellab/keep'));
  const tiles = importTiles(path.join(root, 'assets/pixellab/keep'));
  const q = (s) => `'${s}'`;
  let js = '// Generated by scripts/import-pixellab.mjs from assets/pixellab/keep/*.png (PixelLab art, the\n// ?hires Keep pilot). Do not edit by hand: change the PNGs and run the script again.\nexport const KEEP_CREATURES = {\n';
  for (const [name, c] of Object.entries(creatures)) {
    js += `  ${name}: {\n    legend: ${JSON.stringify(c.legend).replace(/"/g, "'")},\n    parts: {\n`;
    for (const [k, rows] of Object.entries(c.parts)) js += `      ${k}: [\n${rows.map((r) => `        ${q(r)},`).join('\n')}\n      ],\n`;
    js += `    },\n    anims: ${JSON.stringify(c.anims).replace(/"/g, "'")},\n  },\n`;
  }
  js += '};\n\n// Tile and prop images: { name: { legend, rows } } (see hires.js for how they fill tile keys).\nexport const KEEP_TILE_IMAGES = {\n';
  for (const [name, t] of Object.entries(tiles)) js += `  ${name}: {\n    legend: ${JSON.stringify(t.legend).replace(/"/g, "'")},\n    rows: [\n${t.rows.map((r) => `      ${q(r)},`).join('\n')}\n    ],\n  },\n`;
  js += '};\n';
  fs.writeFileSync(path.join(root, 'src/art/hires-keep.js'), js);
  console.log('wrote src/art/hires-keep.js:', Object.keys(tiles).length, 'tile images;', Object.entries(creatures).map(([n, c]) => `${n} (${Object.keys(c.legend).length} colours)`).join(', '));
}
