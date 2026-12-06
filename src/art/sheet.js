// Builds the sprite atlas from the grids in data.js. One canvas holds every tile, sprite and icon
// for one theme (src/art.config.js THEMES), so drawing is one drawImage
// per thing from a single source. Pure of the DOM except the injected `makeCanvas(w, h)`, so tests
// pass a fake canvas and Node can build the atlas without a browser.
import {
  PALETTE, SCALE, SPRITE_SIZE, THEMES, CREATURE_SHADOW, PLAYER_LOOK,
} from '../art.config.js';
import { VIEW_W, VIEW_H } from '../config.js';
import {
  CREATURES, SMALL, TELEGRAPH, CURSOR, ICONS, ICON_LEGEND, PANEL, SOCKET,
  creatureLegend, creatureFrames, creatureDecals, tileEntries,
} from './data.js';
import { HIRES, hiresFrames, doubleRows } from './hires.js';

export function parseColor(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 8 ? h : `${h}ff`;
  return [0, 2, 4, 6].map((i) => parseInt(n.slice(i, i + 2), 16));
}

const baseColors = {};
for (const [k, v] of Object.entries(PALETTE.base)) baseColors[k] = parseColor(v);
const setColors = {};
for (const set of ['fantasy', 'gothic']) {
  setColors[set] = {};
  for (const [k, v] of Object.entries(PALETTE[set])) setColors[set][k] = parseColor(v);
}

// Every token of a theme: the shared base, its token set, then its own overrides.
const paletteCache = new Map();
export function paletteOf(themeId) {
  let out = paletteCache.get(themeId);
  if (out) return out;
  const t = THEMES[themeId];
  if (!t) throw new Error(`unknown theme ${themeId}`);
  out = { ...baseColors, ...setColors[t.base] };
  for (const [k, v] of Object.entries(t.colors ?? {})) out[k] = parseColor(v);
  paletteCache.set(themeId, out);
  return out;
}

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
function creatureEntries(theme, hi = false) {
  const out = [];
  for (const name of Object.keys(CREATURES)) {
    const sz = SPRITE_SIZE[name];
    const flash = name === 'player' ? 'flashHurt' : 'white';
    const own = hi ? hiresFrames(name, theme) : null; // the ?hires trial: a 1x drawing fills the same rect
    const legend = own ? (HIRES[theme].creatures[name].legend ?? creatureLegend(HIRES[theme].creatures[name].ramp)) : creatureLegend(CREATURES[name].ramp);
    const shadow = { rows: own ? doubleRows(shadowRows(sz.w, sz.h)) : shadowRows(sz.w, sz.h), legend: SHADOW_LEGEND, noSil: true };
    const decals = own ? null : creatureDecals(name, theme);
    for (const [anim, frames] of Object.entries(own ?? creatureFrames(name, theme))) {
      frames.forEach((rows, i) => {
        const layers = [...(CREATURE_SHADOW ? [shadow] : []), { rows, legend }, ...(decals ? [{ rows: decals[anim][i], legend }] : [])];
        const base = { pw: sz.w * SCALE, ph: (sz.h + 1) * SCALE, layers, ...(own ? { scale: 1 } : {}) };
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

function tiles(propSet, tileSet, hiTheme = null) {
  const out = [];
  const hi = hiTheme ? HIRES[hiTheme].tiles(propSet, tileSet) : {}; // the ?hires trial: 1x redraws of some tiles
  for (const [key, t] of Object.entries(tileEntries(propSet, tileSet))) {
    const own = hi[key];
    out.push({ key: `tile:${key}`, pw: 16 * SCALE, ph: (t.h ?? 16) * SCALE, layers: (own ?? t.layers).map((rows) => ({ rows, legend: t.legend })), ...(own ? { scale: 1 } : {}) });
  }
  return out;
}

// One list per prop set (THEMES[id].props) and tile set (THEMES[id].tiles, 'classic' when unset); the
// lists differ only in pixels, never in keys or sizes, so every sheet shares one layout.
const entryCache = new Map();
export const tileSetOf = (theme) => THEMES[theme]?.tiles ?? 'classic';
export function entries(propSet = 'keep', tileSet = 'classic', theme = 'keep', hi = false) {
  const ck = `${propSet}|${tileSet}|${theme}|${hi ? '1x' : ''}`;
  let list = entryCache.get(ck);
  if (list) return list;
  list = [
    ...tiles(propSet, tileSet, hi ? theme : null),
    ...creatureEntries(theme, hi),
    ...groupEntries(SMALL),
    ...groupEntries(TELEGRAPH, 'tg_'),
    ...groupEntries({ cursor: CURSOR }),
    ...groupEntries({ panel: PANEL, socket: SOCKET }),
    ...iconEntries(),
  ];
  entryCache.set(ck, list);
  return list;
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

const hexCache = new Map();
const hexColor = (token) => {
  if (typeof token !== 'string' || token[0] !== '#') return undefined;
  let c = hexCache.get(token);
  if (!c) { c = parseColor(token); hexCache.set(token, c); }
  return c;
};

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
        let col = colors[token] ?? hexColor(token); // a legend may name a literal #rrggbb (imported PixelLab art)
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

export const SHEETS_KEPT = 2;

// Entries drawn in PLAYER_LOOK's colours on every sheet: the player and the mage kept for a character
// select (every pose, flash and facing), the player's shots (bolt, scatter pellet, lance, orbit blade)
// and the reticle.
export const PLAYER_KEYS = /^(player:|mage:|bolt:|pellet:|lance:|blade:|cursor:)/;
const colorsFor = (key, colors) => (PLAYER_KEYS.test(key) ? paletteOf(PLAYER_LOOK) : colors);

// The ?hires trial (owner, 2026-12-06): when on, a theme with 1x art in HIRES (src/art/hires.js) builds
// its sheet from it, cached under its own key. Off by default.
let hires = false;
export function setHires(on) { hires = !!on; }
export const hiresOf = (theme) => hires && !!HIRES[theme];

// The atlas cache. `sheet(themeId)` builds on first use; only the current and the last theme stay in
// memory (a floor change builds the next one while the screen is black).
export function createArt({ makeCanvas }) {
  const cache = new Map();
  const buildLog = []; // { theme, ms } for each atlas build, newest last, capped (profiling and tests)
  const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);
  let statics = null;
  const lay = layout();
  function build(theme, hi = false) {
    const colors = paletteOf(theme);
    const list = entries(THEMES[theme].props, tileSetOf(theme), theme, hi);
    const canvas = makeCanvas(lay.width, lay.height);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(lay.width, lay.height);
    for (const e of list) {
      const r = lay.rects[e.key];
      stamp(img.data, lay.width, e, r.x, r.y, colorsFor(e.key, colors));
    }
    ctx.putImageData(img, 0, 0);
    const hatchCanvas = makeCanvas(16, 16);
    const hctx = hatchCanvas.getContext('2d');
    const himg = hctx.createImageData(16, 16);
    const he = list.find((e) => e.key === 'tg_hatch:0');
    stamp(himg.data, 16, he, 0, 0, colors);
    hctx.putImageData(himg, 0, 0);
    return { theme, canvas, rects: lay.rects, hatch: hatchCanvas, pattern: null, colors };
  }
  return {
    layout: lay,
    buildLog,
    sheet(theme) {
      const hi = hiresOf(theme);
      const ck = hi ? `${theme}@1x` : theme;
      let s = cache.get(ck);
      if (!s) {
        const t0 = now();
        s = build(theme, hi);
        buildLog.push({ theme, ms: now() - t0 });
        if (buildLog.length > 32) buildLog.shift();
        cache.set(ck, s);
        if (cache.size > SHEETS_KEPT) cache.delete(cache.keys().next().value); // about 2.6 MB a sheet
      } else if (cache.size > 1) { // most recently used last, so the oldest one goes first
        cache.delete(ck);
        cache.set(ck, s);
      }
      return s;
    },
    cachedThemes: () => [...cache.keys()],
    // The full-size edge images, built the first time each is drawn: 'hurt' (red) or a theme's dark
    // edge in its `vignetteColor`.
    vignette(kind, rgb = [8, 2, 14]) {
      statics ??= {};
      const key = kind === 'hurt' ? 'hurt' : `dark:${rgb.join(',')}`;
      statics[key] ??= vignetteCanvas(makeCanvas, kind === 'hurt' ? [200, 20, 30] : rgb);
      return statics[key];
    },
    // Every atlas pixel of a theme as RGBA, for the preview script and tests (no canvas needed).
    rawPixels(theme, hi = false) {
      const colors = paletteOf(theme);
      const buf = new Uint8ClampedArray(lay.width * lay.height * 4);
      for (const e of entries(THEMES[theme].props, tileSetOf(theme), theme, hi && !!HIRES[theme])) {
        const r = lay.rects[e.key];
        stamp(buf, lay.width, e, r.x, r.y, colorsFor(e.key, colors));
      }
      return { data: buf, width: lay.width, height: lay.height };
    },
  };
}

