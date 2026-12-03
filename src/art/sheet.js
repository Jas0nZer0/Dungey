// Builds the sprite atlas from the grids in data.js. One canvas holds every tile, sprite and icon
// for one theme level (a palette lerped between fantasy and gothic), so drawing is one drawImage
// per thing from a single source. Pure of the DOM except the injected `makeCanvas(w, h)`, so tests
// pass a fake canvas and Node can build the atlas without a browser.
import {
  PALETTE, SCALE, SPRITE_SIZE, THEME, CREATURE_SHADOW,
} from '../art.config.js';
import { VIEW_W, VIEW_H } from '../config.js';
import {
  CREATURES, SMALL, TELEGRAPH, CURSOR, ICONS, ICON_LEGEND, PANEL, SOCKET,
  creatureLegend, creatureFrames, creatureDecals, tileEntries,
} from './data.js';

export function parseColor(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 8 ? h : `${h}ff`;
  return [0, 2, 4, 6].map((i) => parseInt(n.slice(i, i + 2), 16));
}

const baseColors = {};
for (const [k, v] of Object.entries(PALETTE.base)) baseColors[k] = parseColor(v);
const fantasyColors = {};
const gothicColors = {};
for (const [k, v] of Object.entries(PALETTE.fantasy)) fantasyColors[k] = parseColor(v);
for (const [k, v] of Object.entries(PALETTE.gothic)) gothicColors[k] = parseColor(v);

// Tokens that exist in one theme only (alpha 0 in the other) carry theme-only stonework and
// decals. They do not cross-fade over the whole shift: the fantasy-only ones fade out between blend
// 0.35 and 0.5, then the gothic-only ones fade in between 0.5 and 0.65, so the two sets of
// stonework never sit on top of each other; for a moment around 6:00 the floor is plain stone.
const FANTASY_ONLY = new Set(Object.keys(fantasyColors).filter((k) => fantasyColors[k][3] > 0 && gothicColors[k][3] === 0));
const GOTHIC_ONLY = new Set(Object.keys(fantasyColors).filter((k) => fantasyColors[k][3] === 0 && gothicColors[k][3] > 0));
export const SWAP = { out: [0.35, 0.5], in: [0.5, 0.65] };
const ease = (t, [a, b]) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

// Every token of the palette at blend t (0 fantasy, 1 gothic). Alpha lerps too.
export function paletteAt(t) {
  const out = { ...baseColors };
  const tOut = ease(t, SWAP.out);
  const tIn = ease(t, SWAP.in);
  for (const k of Object.keys(fantasyColors)) {
    const a = fantasyColors[k];
    const b = gothicColors[k];
    let u = t;
    if (FANTASY_ONLY.has(k)) u = tOut;
    else if (GOTHIC_ONLY.has(k)) u = tIn;
    out[k] = [0, 1, 2, 3].map((i) => Math.round(a[i] + (b[i] - a[i]) * u));
  }
  return out;
}

export const levelOf = (blend) => Math.max(0, Math.min(THEME.steps, Math.round(blend * THEME.steps)));

// ---------- entries ----------
// An entry is one rectangle of the atlas: { key, pw, ph, layers: [{ rows, legend, noSil }], flip, silhouette }.
// A layer marked noSil (a ground shadow) is left out of the flash silhouette.
const SHADOW_LEGEND = { s: 'shadow', y: 'shadow2' };
// A soft ellipse under the feet, in the extra bottom row of a creature rect.
function shadowRows(w, h) {
  const rows = Array.from({ length: h + 1 }, () => '.'.repeat(w));
  const sw = Math.max(4, Math.round(w * 0.64));
  const x0 = Math.floor((w - sw) / 2);
  const line = (len, edge) => '.'.repeat(x0 + edge) + 'y' + 's'.repeat(len - 2 - 2 * edge) + 'y' + '.'.repeat(w - x0 - len + edge);
  rows[h - 1] = line(sw, 0);
  rows[h] = line(sw, 1);
  return rows;
}

// Creature keys: `${name}:${anim}${i}` plus `:f` (flash silhouette), `:L` (facing left), `:Lf`.
function creatureEntries() {
  const out = [];
  for (const name of Object.keys(CREATURES)) {
    const sz = SPRITE_SIZE[name];
    const legend = creatureLegend(CREATURES[name].ramp);
    const shadow = { rows: shadowRows(sz.w, sz.h), legend: SHADOW_LEGEND, noSil: true };
    const flash = name === 'player' ? 'flashHurt' : 'white';
    const decals = creatureDecals(name);
    for (const [anim, frames] of Object.entries(creatureFrames(name))) {
      frames.forEach((rows, i) => {
        const layers = [...(CREATURE_SHADOW ? [shadow] : []), { rows, legend }, { rows: decals[anim][i], legend }];
        const base = { pw: sz.w * SCALE, ph: (sz.h + 1) * SCALE, layers };
        const key = `${name}:${anim}${i}`;
        out.push({ key, ...base });
        out.push({ key: `${key}:f`, ...base, silhouette: flash });
        out.push({ key: `${key}:L`, ...base, flip: true });
        out.push({ key: `${key}:Lf`, ...base, flip: true, silhouette: flash });
      });
    }
  }
  return out;
}

function groupEntries(group, prefix = '') {
  const out = [];
  for (const [name, def] of Object.entries(group)) {
    def.frames.forEach((rows, i) => {
      out.push({
        key: `${prefix}${name}:${i}`, pw: rows[0].length * SCALE, ph: rows.length * SCALE, layers: [{ rows, legend: def.legend }],
      });
    });
  }
  return out;
}

function iconEntries() {
  const out = [];
  for (const [name, rows] of Object.entries(ICONS)) {
    for (const s of [2, 4]) {
      out.push({ key: `icon:${name}:${s}`, pw: rows[0].length * s, ph: rows.length * s, layers: [{ rows, legend: ICON_LEGEND }], scale: s });
    }
  }
  return out;
}

function tiles() {
  const out = [];
  for (const [key, t] of Object.entries(tileEntries())) {
    out.push({ key: `tile:${key}`, pw: 16 * SCALE, ph: (t.h ?? 16) * SCALE, layers: t.layers.map((rows) => ({ rows, legend: t.legend })) });
  }
  return out;
}

let entryCache = null;
export function entries() {
  if (entryCache) return entryCache;
  entryCache = [
    ...tiles(),
    ...creatureEntries(),
    ...groupEntries(SMALL),
    ...groupEntries(TELEGRAPH, 'tg_'),
    ...groupEntries({ cursor: CURSOR }),
    ...groupEntries({ panel: PANEL, socket: SOCKET }),
    ...iconEntries(),
  ];
  return entryCache;
}

// ---------- layout ----------
const ATLAS_W = 1024;
let layoutCache = null;
export function layout() {
  if (layoutCache) return layoutCache;
  const rects = {};
  let x = 0;
  let y = 0;
  let rowH = 0;
  // shelf packing, tallest first, so rows of mixed heights waste little space
  const order = [...entries()].sort((a, b) => b.ph - a.ph);
  for (const e of order) {
    if (x + e.pw > ATLAS_W) { x = 0; y += rowH; rowH = 0; }
    rects[e.key] = { x, y, w: e.pw, h: e.ph };
    x += e.pw;
    rowH = Math.max(rowH, e.ph);
  }
  layoutCache = { rects, width: ATLAS_W, height: y + rowH };
  return layoutCache;
}

// ---------- raster ----------
function put(buf, W, px, py, c) {
  const a = c[3];
  if (a === 0) return;
  const i = (py * W + px) * 4;
  if (a === 255 || buf[i + 3] === 0) {
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = a;
    return;
  }
  const sa = a / 255;
  const da = buf[i + 3] / 255;
  const oa = sa + da * (1 - sa);
  for (let k = 0; k < 3; k++) buf[i + k] = Math.round((c[k] * sa + buf[i + k] * da * (1 - sa)) / oa);
  buf[i + 3] = Math.round(oa * 255);
}

function stamp(buf, W, e, ox, oy, colors) {
  const scale = e.scale ?? SCALE;
  const cols = e.layers[0].rows[0].length;
  const sil = e.silhouette ? colors[e.silhouette] : null;
  e.layers.forEach((layer) => {
    layer.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        const token = layer.legend[ch];
        if (token === undefined) continue;
        let col = colors[token];
        if (sil) { if (layer.noSil || col[3] === 0) continue; col = sil; }
        const sx = e.flip ? cols - 1 - x : x;
        const dy = (e.dy ?? 0) + y * scale;
        for (let yy = 0; yy < scale; yy++) {
          const py = oy + dy + yy;
          if (py < oy || py >= oy + e.ph) continue; // a bobbed frame loses the row pushed out of its box
          for (let xx = 0; xx < scale; xx++) put(buf, W, ox + sx * scale + xx, py, col);
        }
      }
    });
  });
}

// A soft dark (or red) edge baked once at full view size, so drawing it is one unscaled blit
// (a scaled, smoothed draw cost about 3 ms a frame in a software-rendered browser).
function vignetteCanvas(makeCanvas, rgb) {
  const w = VIEW_W;
  const h = VIEW_H;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const dx2 = Float32Array.from({ length: w }, (_, x) => ((x + 0.5) / w * 2 - 1) ** 2);
  for (let y = 0; y < h; y++) {
    const dy2 = ((y + 0.5) / h * 2 - 1) ** 2;
    for (let x = 0; x < w; x++) {
      const d = Math.min(1, Math.max(0, (Math.sqrt(dx2[x] + dy2) - 0.45) / 0.85));
      const i = (y * w + x) * 4;
      img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2];
      img.data[i + 3] = Math.round(255 * d * d);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// The atlas cache. `sheet(level)` builds on first use; only the last few levels stay in memory.
export function createArt({ makeCanvas }) {
  const cache = new Map();
  const buildLog = []; // { level, ms } for each atlas build, newest last, capped (profiling and tests)
  const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);
  let statics = null;
  const lay = layout();
  function build(level) {
    const colors = paletteAt(level / THEME.steps);
    const canvas = makeCanvas(lay.width, lay.height);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(lay.width, lay.height);
    for (const e of entries()) {
      const r = lay.rects[e.key];
      stamp(img.data, lay.width, e, r.x, r.y, colors);
    }
    ctx.putImageData(img, 0, 0);
    const hatchCanvas = makeCanvas(16, 16);
    const hctx = hatchCanvas.getContext('2d');
    const himg = hctx.createImageData(16, 16);
    const he = entries().find((e) => e.key === 'tg_hatch:0');
    stamp(himg.data, 16, he, 0, 0, colors);
    hctx.putImageData(himg, 0, 0);
    return { level, canvas, rects: lay.rects, hatch: hatchCanvas, pattern: null, colors };
  }
  return {
    layout: lay,
    buildLog,
    sheet(level) {
      let s = cache.get(level);
      if (!s) {
        const t0 = now();
        s = build(level);
        buildLog.push({ level, ms: now() - t0 });
        if (buildLog.length > 32) buildLog.shift();
        cache.set(level, s);
        if (cache.size > 4) cache.delete(cache.keys().next().value); // 1.6 MB a level; split mode needs 3
      }
      return s;
    },
    // The full-size edge images, built the first time each is drawn.
    vignette(kind) {
      statics ??= {};
      statics[kind] ??= vignetteCanvas(makeCanvas, kind === 'hurt' ? [200, 20, 30] : [8, 2, 14]);
      return statics[kind];
    },
    // Every atlas pixel at a level as RGBA, for the preview script and tests (no canvas needed).
    rawPixels(level) {
      const colors = paletteAt(level / THEME.steps);
      const buf = new Uint8ClampedArray(lay.width * lay.height * 4);
      for (const e of entries()) {
        const r = lay.rects[e.key];
        stamp(buf, lay.width, e, r.x, r.y, colors);
      }
      return { data: buf, width: lay.width, height: lay.height };
    },
  };
}

