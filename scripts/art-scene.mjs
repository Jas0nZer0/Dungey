// Writes PNG previews of a real generated floor drawn with the atlas, with every creature,
// projectile and pickup placed in one room, so the art can be judged in context without a browser.
// Usage: node scripts/art-scene.mjs <out-dir> [seed] [zoom]
// Writes <out-dir>/scene-fantasy.png, scene-mid.png and scene-gothic.png. A viewing aid only:
// nothing here is an asset or is used by the game.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './art-preview.mjs';
import { createArt } from '../src/art/sheet.js';
import { THEME, SPRITE_SIZE, SCALE } from '../src/art.config.js';
import { computeKinds, KIND_KEYS, isPropKind } from '../src/tiles.js';
import { generateFloor } from '../src/floorgen.js';
import { floorSeed } from '../src/rng.js';
import { ENEMIES, BOSS } from '../src/enemies.config.js';
import { PLAYER_SIZE } from '../src/config.js';

const [outDir, seedArg, zoomArg] = process.argv.slice(2);
if (!outDir) { console.error('usage: node scripts/art-scene.mjs <out-dir> [seed] [zoom]'); process.exit(1); }
const seed = Number(seedArg ?? 3);
const zoom = Number(zoomArg ?? 2);
mkdirSync(outDir, { recursive: true });

const T = 32;
const VW = 30; // tiles across
const VH = 17;
const f = generateFloor(floorSeed(seed, 1));
const wall = (x, y) => (f.tiles[y]?.[x] ?? '#') === '#';
const prop = (x, y) => f.tiles[y]?.[x] === 'o';
const kinds = computeKinds(wall, f.width, f.height, f.rooms, prop);
// the room with the most clutter, then the view centred on it
const room = [...f.rooms].sort((a, b) => {
  const n = (r) => { let c = 0; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (prop(x, y)) c++; return c + r.w * r.h * 0.02; };
  return n(b) - n(a);
})[0];
const vx0 = Math.max(0, Math.min(f.width - VW, Math.round(room.x + room.w / 2 - VW / 2)));
const vy0 = Math.max(0, Math.min(f.height - VH, Math.round(room.y + room.h / 2 - VH / 2)));
const art = createArt({ makeCanvas: () => { throw new Error('no canvas needed'); } });

function compose(level) {
  const { data: A, width: AW } = art.rawPixels(level);
  const rects = art.layout.rects;
  const W = VW * T;
  const H = VH * T;
  const buf = new Uint8ClampedArray(W * H * 4);
  const blit = (key, dx, dy) => {
    const r = rects[key];
    if (!r) throw new Error(`no atlas entry ${key}`);
    for (let y = 0; y < r.h; y++) {
      const py = Math.round(dy) + y;
      if (py < 0 || py >= H) continue;
      for (let x = 0; x < r.w; x++) {
        const px = Math.round(dx) + x;
        if (px < 0 || px >= W) continue;
        const si = ((r.y + y) * AW + r.x + x) * 4;
        const a = A[si + 3] / 255;
        if (!a) continue;
        const di = (py * W + px) * 4;
        for (let k = 0; k < 3; k++) buf[di + k] = Math.round(A[si + k] * a + buf[di + k] * (1 - a));
        buf[di + 3] = 255;
      }
    }
  };
  const props = [];
  for (let ty = 0; ty < VH; ty++) {
    for (let tx = 0; tx < VW; tx++) {
      const i = (vy0 + ty) * f.width + vx0 + tx;
      let k = kinds[i];
      if (isPropKind(k)) { props.push([KIND_KEYS[k], tx, ty]); k = kinds.under[i]; }
      blit(KIND_KEYS[k], tx * T, ty * T);
    }
  }
  if (f.exit && f.exit.tx >= vx0 && f.exit.tx < vx0 + VW && f.exit.ty >= vy0 && f.exit.ty < vy0 + VH) blit('tile:stairsLocked', (f.exit.tx - vx0) * T, (f.exit.ty - vy0) * T);
  for (const [key, tx, ty] of props) blit(key, tx * T, (ty + 1) * T - rects[key].h);
  // creatures in the room: the player in the middle, then a row of each enemy and the boss
  const cx = (room.x + room.w / 2 - vx0) * T;
  const cy = (room.y + room.h / 2 - vy0) * T;
  const body = { player: PLAYER_SIZE, boss: BOSS.size, ...Object.fromEntries(Object.entries(ENEMIES).map(([k, v]) => [k, v.size])) };
  const creature = (name, anim, i, x, y, left) => {
    const sz = SPRITE_SIZE[name];
    blit(`${name}:${anim}${i}${left ? ':L' : ''}`, x - (sz.w * SCALE) / 2, y + body[name] / 2 + 2 - sz.h * SCALE);
  };
  creature('player', 'walk', 0, cx, cy, false);
  const types = ['chaser', 'shooter', 'swarmer', 'tank', 'summoner'];
  types.forEach((t, i) => creature(t, 'walk', i % 4, cx - 150 + i * 60, cy - 70, i % 2 === 0));
  types.forEach((t, i) => creature(t, rects[`${t}:tell0`] ? 'tell' : 'walk', 0, cx - 150 + i * 60, cy + 70, i % 2 === 1));
  creature('boss', 'walk', 1, cx + 180, cy, true);
  blit('bolt:0', cx + 30, cy - 4);
  blit('lance:0', cx + 50, cy + 20);
  blit('ebolt:0', cx - 50, cy + 10);
  blit('orbSmall:0', cx - 30, cy + 30);
  blit('orbBig:1', cx - 70, cy + 30);
  return { W, H, buf };
}

for (const [name, level] of [['fantasy', 0], ['mid', Math.round(THEME.steps / 2)], ['gothic', THEME.steps]]) {
  const { W, H, buf } = compose(level);
  const OW = W * zoom;
  const OH = H * zoom;
  const out = new Uint8ClampedArray(OW * OH * 4);
  for (let y = 0; y < OH; y++) {
    for (let x = 0; x < OW; x++) {
      const i = (Math.floor(y / zoom) * W + Math.floor(x / zoom)) * 4;
      const o = (y * OW + x) * 4;
      out[o] = buf[i]; out[o + 1] = buf[i + 1]; out[o + 2] = buf[i + 2]; out[o + 3] = 255;
    }
  }
  writeFileSync(`${outDir}/scene-${name}.png`, png(OW, OH, out));
  console.log(`${outDir}/scene-${name}.png ${OW}x${OH} (floor seed ${seed}, view at tile ${vx0},${vy0})`);
}
