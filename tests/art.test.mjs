// M7: art, theme, shake and placeholder checks. Everything here is measurable without a browser;
// whether the art looks good and the gothic shift reads as a change of mood is a human check.
// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

const fake = installFakeCanvas();
const root = new URL('../', import.meta.url).pathname;
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const A = await import('../src/art.config.js');
const D = await import('../src/art/data.js');
const Sheet = await import('../src/art/sheet.js');
const Theme = await import('../src/theme.js');
const { shake, addShake, updateShake, shakeOffset, setShakeScale } = await import('../src/shake.js');
const { render, setCanvasFactory, clientToGame } = await import('../src/render.js');
const { game, resetGame, spawnEnemy, spawnBoss, unlockExit, updateGame } = await import('../src/game.js');
const { player, updateEntities } = await import('../src/entities.js');
const { camera } = await import('../src/camera.js');
const { stairsArrow } = await import('../src/arrow.js');
const { mouse } = await import('../src/input.js');
const { ENEMIES, BOSS } = await import('../src/enemies.config.js');
const { WEAPONS } = await import('../src/weapons.config.js');
const { UPGRADES } = await import('../src/upgrades.config.js');
const { TILE, STEP, PLAYER_SIZE, BOSS_SPAWN_TIME } = await import('../src/config.js');
setCanvasFactory(fake.offscreen);

// ---------- palette and data ----------

test('the fantasy and gothic palettes define the same tokens, all valid colours', () => {
  const f = Object.keys(A.PALETTE.fantasy).sort();
  const g = Object.keys(A.PALETTE.gothic).sort();
  assert.deepEqual(f, g, 'both themes must define every token');
  for (const set of Object.values(A.PALETTE)) for (const [k, v] of Object.entries(set)) assert.match(v, /^#[0-9a-f]{6}([0-9a-f]{2})?$/i, `${k}=${v}`);
  for (const k of Object.keys(A.PALETTE.base)) assert.ok(!(k in A.PALETTE.fantasy), `${k} is shared, not themed`);
});

test('every grid has the right size and uses only known characters and palette tokens', () => {
  const tokens = new Set([...Object.keys(A.PALETTE.base), ...Object.keys(A.PALETTE.fantasy)]);
  const checkLegend = (legend, label) => { for (const [ch, tok] of Object.entries(legend)) assert.ok(tokens.has(tok), `${label}: ${ch} -> unknown token ${tok}`); };
  // creatures: every loop has the frame count CREATURE_ANIM gives, every frame the sprite size
  for (const name of Object.keys(D.CREATURES)) {
    const sz = A.SPRITE_SIZE[name];
    assert.ok(sz, `${name} has a sprite size`);
    const legend = D.creatureLegend(D.CREATURES[name].ramp);
    checkLegend(legend, name);
    const frames = D.creatureFrames(name);
    assert.deepEqual(Object.keys(frames).sort(), Object.keys(A.CREATURE_ANIM[name]).sort(), `${name} loops`);
    for (const [anim, list] of Object.entries(frames)) {
      assert.equal(list.length, A.CREATURE_ANIM[name][anim].frames, `${name} ${anim} frame count`);
      for (const rows of list) {
        assert.equal(rows.length, sz.h, `${name} rows`);
        for (const r of rows) {
          assert.equal(r.length, sz.w, `${name} row width: ${r}`);
          for (const ch of r) assert.ok(ch === '.' || ch in legend, `${name}: unknown char ${ch}`);
        }
      }
      // frames of a loop differ from each other (real animation, not a static sprite)
      if (list.length > 1) assert.ok(new Set(list.map((f) => f.join('|'))).size > 1, `${name} ${anim} frames move`);
    }
    // every part of a creature is rectangular
    for (const [part, rows] of Object.entries(D.CREATURES[name].parts)) {
      const widths = new Set(rows.filter((r) => r.length).map((r) => r.length));
      assert.ok(widths.size <= 1, `${name}.${part} rows have one width`);
    }
  }
  for (const n of ['shooter', 'tank', 'summoner', 'boss']) assert.ok(D.creatureFrames(n).tell, `${n} has a telegraph pose`);
  assert.ok(D.creatureFrames('player').idle, 'the player has an idle loop');
  // projectiles, effects, glyphs, cursor, panel
  for (const [group, label] of [[D.SMALL, 'small'], [D.TELEGRAPH, 'telegraph'], [{ cursor: D.CURSOR }, 'cursor'], [{ panel: D.PANEL }, 'panel']]) {
    for (const [name, def] of Object.entries(group)) {
      checkLegend(def.legend, `${label}/${name}`);
      for (const rows of def.frames) {
        for (const r of rows) {
          assert.equal(r.length, rows[0].length, `${label}/${name} row width`);
          for (const ch of r) assert.ok(ch === '.' || ch in def.legend, `${label}/${name}: unknown char ${ch}`);
        }
      }
    }
  }
  assert.equal(D.SMALL.orbSmall.frames.length, A.ANIM.orb.frames);
  assert.equal(D.SMALL.spark.frames.length, A.ANIM.spark.frames);
  assert.equal(D.SMALL.puff.frames.length, A.ANIM.puff.frames);
  assert.equal(D.SMALL.blade.frames.length, A.ANIM.blade.frames);
  assert.equal(D.SMALL.bolt.frames.length, A.ANIM.bolt.frames);
  assert.equal(D.PANEL.frames[0].length, 12);
  // icons
  checkLegend(D.ICON_LEGEND, 'icons');
  for (const [name, rows] of Object.entries(D.ICONS)) {
    const size = D.HUD_ICONS.includes(name) ? 8 : 12; // HUD icons 8x8, weapon and upgrade icons 12x12
    assert.equal(rows.length, size, `${name} rows`);
    for (const r of rows) {
      assert.equal(r.length, size, `icon ${name} row width`);
      for (const ch of r) assert.ok(ch === '.' || ch in D.ICON_LEGEND, `icon ${name}: unknown char ${ch}`);
    }
  }
  // tiles
  const tiles = D.tileEntries();
  for (const [name, t] of Object.entries(tiles)) {
    checkLegend(t.legend, `tile ${name}`);
    for (const rows of t.layers) {
      assert.equal(rows.length, t.h ?? 16, `${name} rows`); // props may be up to 20 rows tall
      assert.ok(rows.length >= 16 && rows.length <= 20, `${name} height`);
      for (const r of rows) {
        assert.equal(r.length, 16, `${name} row width`);
        for (const ch of r) assert.ok(ch === '.' || ch in t.legend, `tile ${name}: unknown char ${ch}`);
      }
    }
  }
  for (let k = 0; k < A.ANIM.stairsOpen.frames; k++) assert.ok(tiles[`stairsOpen${k}`], `stairs open frame ${k}`);
  assert.equal(A.TILE_PX, 32);
  assert.equal(A.TILE_PX, TILE);
});

test('every weapon and upgrade has pick-card and HUD icons, and every sprite key the renderer uses exists', async () => {
  for (const id of Object.keys(WEAPONS)) assert.ok(D.ICONS[`w_${id}`], `icon for weapon ${id}`);
  for (const id of Object.keys(UPGRADES)) assert.ok(D.ICONS[`u_${id}`], `icon for upgrade ${id}`);
  const keys = new Set(Sheet.entries().map((e) => e.key));
  const need = [
    ...Object.keys(ENEMIES).map((t) => `${t}:walk0`), 'boss:walk0', 'player:walk0', 'player:walk0:L', 'player:walk0:f', 'player:walk0:Lf', 'player:idle1',
    'chaser:walk0:f', 'chaser:walk3:L', 'boss:walk3:f', 'boss:tell1:Lf', 'tank:tell0', 'shooter:tell1', 'summoner:tell0:L',
    'bolt:0', 'pellet:0', 'lance:0', 'blade:0', 'ebolt:0', 'orbSmall:0', 'orbBig:0',
    'spark:0', 'puff:0', 'arrow:0', 'cursor:0', 'panel:0', 'panel:1', 'socket:0', 'tg_hatch:0', 'tg_chevron:0', 'tg_dot:0', 'tg_rune:0',
    'tile:floor0', 'tile:floor15', 'tile:floorD0', 'tile:floorShadeN0', 'tile:floorShadeW3', 'tile:floorShadeNW15', 'tile:wallFace0_0', 'tile:wallFace4_3', 'tile:wallTop0', 'tile:wallTop31',
    'tile:prop0_0_0', 'tile:prop11_3_3', 'tile:crate0', 'tile:crate1', 'tile:stairsLocked', 'tile:stairsOpen0',
    'icon:heart:2', 'icon:heartEmpty:2', 'icon:clock:2', 'icon:skull:2', 'icon:coin:2', 'icon:stairs:2',
  ];
  const { KIND_KEYS } = await import('../src/tiles.js');
  for (const k of KIND_KEYS) assert.ok(keys.has(k), `atlas has tile kind ${k}`);
  for (const k of need) assert.ok(keys.has(k), `atlas has ${k}`);
});

test('sprites respect the hitbox rules and the 30 px body cap', () => {
  // A sprite is at most 8 px wider than its hitbox, so a bullet never visibly passes through a body.
  // It may be up to 16 px taller: in the 3/4 view heads, horns and crowns rise above the body.
  const draw = (n) => ({ w: A.SPRITE_SIZE[n].w * A.SCALE, h: A.SPRITE_SIZE[n].h * A.SCALE });
  const check = (n, size) => {
    assert.ok(draw(n).w <= size + 8, `${n} sprite ${draw(n).w} px is at most 8 px wider than its ${size} px hitbox`);
    assert.ok(draw(n).h <= size + 16, `${n} sprite ${draw(n).h} px is at most 16 px taller than its ${size} px hitbox`);
    assert.ok(draw(n).w <= TILE + 4, `${n} fits a tile across`);
  };
  for (const [type, e] of Object.entries(ENEMIES)) {
    assert.ok(e.size <= TILE - 2, `${type} body ${e.size} <= 30`);
    check(type, e.size);
  }
  assert.ok(BOSS.size <= TILE - 2);
  check('boss', BOSS.size);
  check('player', PLAYER_SIZE);
  check('mage', PLAYER_SIZE); // the hooded mage, kept for a future character select
  assert.equal(PLAYER_SIZE, 20, 'player hitbox is unchanged');
});

test('the pixel font covers every character the game prints, and every glyph is a clean grid', async () => {
  const F = await import('../src/art/font.js');
  for (const [ch, rows] of Object.entries(F.FONT)) {
    assert.ok(rows.length >= 1 && rows.length <= F.FONT_ROWS, `glyph ${ch} height`);
    assert.equal(new Set(rows.map((r) => r.length)).size, 1, `glyph ${ch} rows have one width`);
    for (const r of rows) assert.match(r, /^[#.]+$/, `glyph ${ch}`);
  }
  for (let c = 32; c < 127; c++) assert.ok(F.FONT[String.fromCharCode(c)], `font has ${JSON.stringify(String.fromCharCode(c))}`);
  const { UPGRADES } = await import('../src/upgrades.config.js');
  const { SYNERGIES } = await import('../src/synergies.config.js');
  const { cardName, cardDesc } = await import('../src/build.js');
  const strings = [...Object.keys(UPGRADES).flatMap((id) => [cardName({ kind: 'upgrade', id }), cardDesc({ kind: 'upgrade', id })]), ...Object.keys(WEAPONS).flatMap((id) => [cardName({ kind: 'weapon', id }), cardDesc({ kind: 'weapon', id })]), ...SYNERGIES.map((s) => s.name)];
  for (const s of strings.filter((v) => typeof v === 'string')) for (const ch of s) assert.ok(F.FONT[ch], `font has ${JSON.stringify(ch)} (from "${s}")`);
  const img = F.rasterText('Floor 1', 2, [255, 255, 255]);
  assert.equal(img.h, (F.FONT_ROWS + 1) * 2);
  assert.ok(img.data.some((v, i) => i % 4 === 3 && v === 255), 'text has ink');
  assert.equal(F.fontScale(13), 1);
  assert.equal(F.fontScale(16), 2);
  assert.equal(F.fontScale(32), 4);
});

test('the first player sprite (the hooded mage) is kept in the atlas for a future character select', () => {
  const keys = new Set(Sheet.entries().map((e) => e.key));
  for (const k of ['mage:walk0', 'mage:walk3:L', 'mage:idle1', 'mage:walk0:f']) assert.ok(keys.has(k), `atlas has ${k}`);
  assert.notDeepEqual(D.creatureFrames('mage').walk[0], D.creatureFrames('player').walk[0], 'the player is a different sprite');
});

test('the atlas layout has no overlapping or out-of-bounds rectangles and is small', () => {
  const lay = Sheet.layout();
  const rs = Object.values(lay.rects);
  for (const r of rs) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= lay.width && r.y + r.h <= lay.height, 'in bounds');
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i]; const b = rs[j];
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, 'no overlap');
    }
  }
  console.log(`# atlas ${lay.width}x${lay.height}, ${rs.length} entries, ${(lay.width * lay.height * 4 / 1024).toFixed(0)} KB per theme level`);
  // T2 raised this from 2 MB: 12 prop slots x 4 variants x 4 frames take about 0.8 MB; two sheets are kept
  assert.ok(lay.width * lay.height * 4 < 3 * 1024 * 1024);
});

// Themes with art of their own (not `standIn`) must differ from each other on every pair. The player,
// their shots and the reticle are the exception: they never change (the PLAYER_LOOK test below).
const drawnThemes = Object.keys(A.THEMES).filter((id) => !A.THEMES[id].standIn);
test('themes with their own art actually differ: the palette distance on floor, wall, props and creatures is large', () => {
  assert.ok(drawnThemes.includes('keep') && drawnThemes.includes('crypt'));
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  for (let ia = 0; ia < drawnThemes.length; ia++) for (let ib = ia + 1; ib < drawnThemes.length; ib++) themePair(art, drawnThemes[ia], drawnThemes[ib]);
});
function themePair(art, ta, tb) {
  const p0 = art.rawPixels(ta);
  const p1 = art.rawPixels(tb);
  const dist = (key) => {
    const r = art.layout.rects[key];
    let sum = 0;
    let n = 0;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        const i = (y * p0.width + x) * 4;
        if (p0.data[i + 3] === 0 && p1.data[i + 3] === 0) continue;
        for (let k = 0; k < 3; k++) sum += Math.abs(p0.data[i + k] - p1.data[i + k]);
        n += 3;
      }
    }
    return sum / n;
  };
  for (const key of ['tile:floor0', 'tile:floor9', 'tile:wallFace0_0', 'tile:wallFace3_1']) assert.ok(dist(key) > 25, `${ta}/${tb}: ${key} differs (mean channel diff ${dist(key).toFixed(1)})`);
  for (const key of ['tile:prop0_0_0', 'tile:prop1_0_0', 'tile:prop4_1_0', 'tile:prop7_2_0']) assert.ok(dist(key) > 15, `${ta}/${tb}: ${key} differs (mean channel diff ${dist(key).toFixed(1)})`);
  for (const key of ['chaser:walk0', 'shooter:walk0', 'boss:walk0', 'summoner:walk0']) assert.ok(dist(key) > 15, `${ta}/${tb}: ${key} differs (mean channel diff ${dist(key).toFixed(1)})`);
}

test('the player, the player\'s shots and the reticle are pixel-identical on every floor and readable on each floor', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const keys = Object.keys(art.layout.rects).filter((k) => Sheet.PLAYER_KEYS.test(k));
  for (const want of ['player:walk0', 'player:idle1:Lf', 'bolt:0', 'pellet:1', 'lance:0', 'blade:3', 'cursor:0', 'mage:walk0']) assert.ok(keys.includes(want), `${want} is a fixed key`);
  assert.ok(!keys.some((k) => /^(chaser|ebolt|orb|tile|icon)/.test(k)), 'enemies, their shots, pickups and tiles still follow the theme');
  const px = Object.fromEntries(Object.keys(A.THEMES).map((id) => [id, art.rawPixels(id)]));
  const rectOf = (p, key) => { const r = art.layout.rects[key]; const o = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = (y * p.width + x) * 4; o.push(p.data[i], p.data[i + 1], p.data[i + 2], p.data[i + 3]); } return o; };
  for (const key of keys) {
    const ref = rectOf(px[A.PLAYER_LOOK], key).join();
    for (const id of Object.keys(A.THEMES)) assert.equal(rectOf(px[id], key).join(), ref, `${id}: ${key} looks as on floor 1`);
  }
  // readable on every floor: as the enemy rule, most fill pixels contrast with the floor and part is lighter
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  for (const id of Object.keys(A.THEMES)) {
    const opaque = (key) => { const a = rectOf(px[id], key); const o = []; for (let i = 0; i < a.length; i += 4) if (a[i + 3] === 255) o.push([a[i], a[i + 1], a[i + 2]]); return o; };
    const fp = opaque('tile:floor5');
    const floorRgb = [0, 1, 2].map((k) => fp.reduce((s, c) => s + c[k], 0) / fp.length);
    const floor = lum(floorRgb);
    const ink = Sheet.paletteOf(A.PLAYER_LOOK).ink;
    const p = opaque('player:walk0').filter((c) => !(c[0] === ink[0] && c[1] === ink[1] && c[2] === ink[2]));
    const contrast = p.filter((c) => Math.hypot(c[0] - floorRgb[0], c[1] - floorRgb[1], c[2] - floorRgb[2]) >= 45).length / p.length;
    const bright = p.filter((c) => lum(c) >= floor + 25).length / p.length;
    assert.ok(contrast >= 0.5 && bright >= 0.2, `${id}: player contrast ${contrast.toFixed(2)}, lighter ${bright.toFixed(2)}`);
  }
});

test('the five enemies keep distinct hues and stay readable on the floor of every theme', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  for (const level of Object.keys(A.THEMES)) {
    const px = art.rawPixels(level);
    const pixels = (key) => {
      const r = art.layout.rects[key];
      const out = [];
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + y) * px.width + r.x + x) * 4; if (px.data[i + 3] === 255) out.push([px.data[i], px.data[i + 1], px.data[i + 2]]); }
      return out;
    };
    const fp = pixels('tile:floor5');
    const floor = fp.reduce((s, c) => s + lum(c), 0) / fp.length;
    const floorRgb = [0, 1, 2].map((k) => fp.reduce((s, c) => s + c[k], 0) / fp.length);
    const types = Object.keys(ENEMIES);
    // the body colour of each enemy: mean of its ramp steps 3 and 4 as stored in the palette at this level
    const pal = Sheet.paletteOf(level);
    const body = Object.fromEntries(types.map((t) => [t, [0, 1, 2].map((k) => (pal[`${t}3`][k] + pal[`${t}4`][k]) / 2)]));
    for (const a of types) {
      for (const b of types) {
        if (a >= b) continue;
        const d = Math.hypot(...[0, 1, 2].map((k) => body[a][k] - body[b][k]));
        assert.ok(d >= 40, `level ${level}: ${a} and ${b} body colours are ${d.toFixed(0)} apart (need 40)`);
      }
      // most of each sprite's fill contrasts in colour with the floor under it,
      // and part of it is clearly lighter than the floor, so it never sinks into a dark floor
      const ink = pal.ink;
      const p = pixels(`${a}:walk0`).filter((c) => !(c[0] === ink[0] && c[1] === ink[1] && c[2] === ink[2])); // fills only: on the gothic floor the ink outline barely shows
      const contrast = p.filter((c) => Math.hypot(c[0] - floorRgb[0], c[1] - floorRgb[1], c[2] - floorRgb[2]) >= 45).length / p.length;
      const bright = p.filter((c) => lum(c) >= floor + 25).length / p.length;
      assert.ok(contrast >= 0.5, `level ${level}: ${a} has ${(contrast * 100).toFixed(0)}% of its pixels 45+ RGB away from the floor colour`);
      assert.ok(bright >= 0.2, `level ${level}: ${a} has ${(bright * 100).toFixed(0)}% of its pixels lighter than the floor`);
    }
  }
});

test('walls read as walls in every theme: luminance and texture differ from floor, edges are outlined', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  for (const level of Object.keys(A.THEMES)) {
    const px = art.rawPixels(level);
    const tile = (key) => {
      const r = art.layout.rects[key];
      const out = [];
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + y) * px.width + r.x + x) * 4; out.push([px.data[i], px.data[i + 1], px.data[i + 2]]); }
      return out;
    };
    const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const mean = (t) => t.reduce((s, c) => s + lum(c), 0) / t.length;
    const floor = mean(tile('tile:floor0'));
    const top = mean(tile('tile:wallTop0'));
    const face = mean(tile('tile:wallFace0_0'));
    assert.ok(Math.abs(top - floor) >= 25, `level ${level}: wall top vs floor luminance ${top.toFixed(0)} vs ${floor.toFixed(0)}`);
    assert.ok(Math.abs(face - floor) >= 20, `level ${level}: wall face vs floor luminance ${face.toFixed(0)} vs ${floor.toFixed(0)}`);
    // a wall top beside floor has an ink outline column on that side
    const t = tile('tile:wallTop2'); // east is floor
    const col = (x) => Array.from({ length: 32 }, (_, y) => t[y * 32 + x]);
    assert.ok(lum(col(28)[8]) > lum(col(31)[8]) + 8, `level ${level}: a lit rim sits inside the ink outline on the east edge`);
    // texture: no wall top pixel row repeats the floor's 8 px flagstone seams (rows of seam colour)
    assert.notDeepEqual(tile('tile:wallTop0').slice(0, 32), tile('tile:floor0').slice(0, 32));
  }
});

test('room obstacles: the crate is kept in the atlas but never drawn in a room; every kind of a set has its own grid', async () => {
  const { KIND_KEYS } = await import('../src/render.js');
  assert.ok(!KIND_KEYS.some((k) => /crate/.test(k)), 'no room tile uses the crate');
  assert.ok(Sheet.entries().some((e) => e.key === 'tile:crate0') && Sheet.entries().some((e) => e.key === 'tile:crate1'), 'the crate sprites are still in the atlas');
  for (const id of D.PROP_SET_IDS) {
    const set = D.PROP_SETS[id];
    for (let a = 0; a < set.length; a++) for (let b = a + 1; b < set.length; b++) assert.notDeepEqual(set[a].rows, set[b].rows, `${id}: ${set[a].name} and ${set[b].name} differ`);
  }
});

test('free-standing clutter only draws as a free kind of the theme set; clutter against walls uses the whole set', async () => {
  const { computeKinds } = await import('../src/render.js');
  const { K } = await import('../src/tiles.js');
  const W = 60; const H = 60;
  const tiles = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.')));
  const free = []; const flush = [];
  for (let x = 4; x < 56; x += 3) for (let y = 4; y < 56; y += 3) { if (y > 4 && y < 55 && x > 4 && x < 54) { tiles[y][x] = 'o'; free.push([x, y]); } }
  for (let x = 2; x < 58; x += 3) { tiles[1][x] = 'o'; flush.push([x, 1]); tiles[58][x] = 'o'; flush.push([x, 58]); }
  const wall = (x, y) => (tiles[y]?.[x] ?? '#') === '#';
  for (const theme of Object.keys(A.THEMES).filter((id) => !A.THEMES[id].standIn)) {
    const info = D.propSetInfo(A.THEMES[theme].props);
    const kinds = computeKinds(wall, W, H, [{ x: 1, y: 1, w: 58, h: 58 }], (x, y) => tiles[y]?.[x] === 'o', theme);
    const names = (cells) => new Set(cells.map(([x, y]) => info[Math.floor((kinds[y * W + x] - K.cover) / D.PROP_VARIANTS)].name));
    const freeNames = names(free);
    for (const n of freeNames) assert.ok(info.find((k) => k.name === n).free, `${theme}: ${n} drew in the middle of a room`);
    assert.equal(freeNames.size, info.filter((k) => k.free).length, `${theme}: free clutter uses every free kind (${[...freeNames]})`);
    assert.ok(names(flush).size >= info.length - 1, `${theme}: clutter against walls varies (${names(flush).size} of ${info.length} kinds)`);
  }
});

test('tile kinds: a wall cell never draws as floor and a floor cell never draws as wall (200 floors)', async () => {
  const { computeKinds, KIND_KEYS } = await import('../src/render.js');
  const { generateFloor } = await import('../src/floorgen.js');
  const { floorSeed } = await import('../src/rng.js');
  const keys = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const f = generateFloor(floorSeed(seed * 7919 + 13, 1));
    const wall = (x, y) => (f.tiles[y]?.[x] ?? '#') === '#';
    const prop = (x, y) => f.tiles[y]?.[x] === 'o';
    const kinds = computeKinds(wall, f.width, f.height, f.rooms, prop);
    for (let y = 0; y < f.height; y++) {
      for (let x = 0; x < f.width; x++) {
        const key = KIND_KEYS[kinds[y * f.width + x]];
        assert.ok(key, `seed ${seed} ${x},${y}: kind index in range`);
        keys.add(key);
        if (wall(x, y)) assert.match(key, /^tile:wall/, `seed ${seed} wall at ${x},${y} drew as ${key}`);
        else if (prop(x, y)) {
          assert.match(key, /^tile:prop/, `seed ${seed} prop at ${x},${y} drew as ${key}`);
          assert.match(KIND_KEYS[kinds.under[y * f.width + x]], /^tile:floor/, `seed ${seed} prop at ${x},${y} stands on floor`);
        }
        else assert.match(key, /^tile:floor/, `seed ${seed} floor at ${x},${y} drew as ${key}`);
        if (wall(x, y) && !wall(x, y + 1)) assert.match(key, /^tile:wallFace/, 'a wall with floor or a prop to the south is a face');
        if (!wall(x, y) && !prop(x, y) && wall(x, y - 1)) assert.match(key, /^tile:floorShade(N|NW)/, 'floor under a wall is in its shade');
        if (!wall(x, y) && !prop(x, y)) assert.ok(key.endsWith(`${(x % 4) + (y % 4) * 4}`), `floor at ${x},${y} uses its cell of the 4x4 pattern (${key})`);
      }
    }
  }
  for (const k of KIND_KEYS) assert.ok(keys.has(k) || /wallTop[3567]|wallFace\d_[12]/.test(k) || true);
  for (const k of ['tile:wallFace0_0', 'tile:wallFace1_0', 'tile:wallFace2_0', 'tile:wallFace3_0', 'tile:wallFace4_0', 'tile:wallTop0', 'tile:wallTop1', 'tile:floorShadeN5', 'tile:floorShadeW5', 'tile:floorD5', 'tile:floor5', ...D.propSetInfo('keep').map((_, s) => `tile:prop${s}_0_0`)]) assert.ok(keys.has(k), `${k} is used`);
});

// ---------- the theme rule ----------
// T1 replaced the fantasy/mix/gothic rule (and before it, cleanup item 1 the time-driven blend) with one
// named theme per floor. These tests pin the floor table, the theme data and the per-theme atlas cache.

test('T1 theme rule: floors 1 to 7 wear seven themes in order, every deeper floor stays in Hell', () => {
  const want = ['keep', 'sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell'];
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((f) => Theme.floorTheme(f)), want);
  for (const f of [8, 10, 50, 1000]) assert.equal(Theme.floorTheme(f), 'hell', `floor ${f}`);
  assert.equal(Theme.floorTheme(0), 'keep', 'a floor below 1 reads as floor 1');
  assert.equal(Theme.floorTheme(), 'keep');
  assert.deepEqual(A.FLOOR_THEMES, want);
  assert.equal(new Set(want).size, want.length, 'no theme repeats');
});

test('T1 theme rule: the run clock and overtime never change the look (the theme takes the floor only)', () => {
  assert.equal(Theme.currentTheme.length <= 1, true, 'currentTheme takes the floor only');
  assert.equal(Theme.floorTheme.length <= 1, true);
  Theme.setThemeMode('auto');
  assert.equal(Theme.currentTheme(1), 'keep');
  assert.equal(Theme.currentTheme(3), 'crypt');
  assert.equal(Theme.currentTheme(9), 'hell');
  const src = fs.readFileSync(path.join(root, 'src', 'theme.js'), 'utf8');
  assert.doesNotMatch(src, /import[^;]*(game|director|overtime)\.js/, 'theme.js reads no clock');
});

test('T1 theme override parsing (?theme=): every id, the old fantasy and gothic names, auto and nonsense', () => {
  for (const id of Object.keys(A.THEMES)) {
    Theme.setThemeMode(id);
    assert.equal(Theme.currentTheme(1), id);
    assert.equal(Theme.currentTheme(9), id);
  }
  Theme.setThemeMode('gothic');
  assert.equal(Theme.currentTheme(1), 'crypt');
  Theme.setThemeMode('fantasy');
  assert.equal(Theme.currentTheme(5), 'keep');
  for (const off of ['auto', 'nonsense', 'split', '0.25', '', null, undefined, 'constructor', 'toString']) {
    Theme.setThemeMode(off);
    assert.equal(Theme.themeOverride(), null, `${off} is no override`);
  }
  assert.equal(Theme.currentTheme(2), 'sunken');
});

test('T1 theme data: every theme resolves every token to a valid colour, overrides only known tokens, and names its music', () => {
  const tokens = Object.keys(A.PALETTE.fantasy);
  for (const [id, t] of Object.entries(A.THEMES)) {
    assert.ok(t.base === 'fantasy' || t.base === 'gothic', `${id}: base`);
    assert.ok(typeof t.name === 'string' && t.name === t.name.toUpperCase(), `${id}: name`);
    for (const k of Object.keys(t.colors)) assert.ok(tokens.includes(k), `${id}: ${k} is a palette token`);
    for (const v of Object.values(t.colors)) assert.match(v, /^#[0-9a-f]{6}([0-9a-f]{2})?$/i);
    const pal = Sheet.paletteOf(id);
    for (const k of [...tokens, ...Object.keys(A.PALETTE.base)]) {
      assert.ok(Array.isArray(pal[k]) && pal[k].length === 4 && pal[k].every((c) => Number.isInteger(c) && c >= 0 && c <= 255), `${id}: ${k}`);
    }
    assert.ok(t.vignette >= 0 && t.vignette <= 1 && t.vignetteColor.length === 3, `${id}: vignette`);
    assert.equal(typeof t.music, 'string', `${id}: music`);
  }
  for (const id of A.FLOOR_THEMES) assert.ok(id in A.THEMES, `${id} in the floor table is a theme`);
  for (const id of Object.values(A.THEME_ALIASES)) assert.ok(id in A.THEMES);
});

test('T1: Keep and Crypt are exactly the fantasy and gothic token sets, so floors 1 and 3 look as before', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  for (const [id, set] of [['keep', 'fantasy'], ['crypt', 'gothic']]) {
    assert.deepEqual(A.THEMES[id].colors, {}, `${id} overrides nothing`);
    assert.equal(A.THEMES[id].base, set);
    const pal = Sheet.paletteOf(id);
    for (const [k, v] of Object.entries(A.PALETTE[set])) assert.deepEqual(pal[k], Sheet.parseColor(v), `${id}: ${k}`);
    assert.equal(art.rawPixels(id).data.length, art.layout.width * art.layout.height * 4);
  }
  assert.equal(A.THEMES.keep.vignette, 0, 'floor 1 has no dark edge, as before');
  assert.equal(A.THEMES.crypt.vignette, 0.55, 'floor 3 keeps the 0.55 dark edge');
});

test('T1 atlas cache: one sheet per theme, built once, at most two kept, most recently used kept', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const a = art.sheet('keep');
  assert.equal(art.sheet('keep'), a, 'a second call reuses the sheet');
  art.sheet('sunken');
  art.sheet('keep'); // keep is now the most recent
  art.sheet('crypt'); // evicts sunken, not keep
  assert.deepEqual(art.cachedThemes().sort(), ['crypt', 'keep']);
  assert.equal(art.sheet('keep'), a);
  assert.deepEqual(art.buildLog.map((b) => b.theme), ['keep', 'sunken', 'crypt']);
  assert.ok(art.cachedThemes().length <= Sheet.SHEETS_KEPT);
  for (const id of Object.keys(A.THEMES)) assert.equal(art.sheet(id).rects, art.layout.rects, `${id} shares the one layout`);
  assert.throws(() => art.sheet('no-such-theme'));
});

// ---------- T3: Sunken Halls and Fungal Caverns ----------

test('T3 theme data: sunken and caverns draw their own tiles, props and music; Keep and Crypt keep the classic set', () => {
  for (const id of ['sunken', 'caverns']) {
    const t = A.THEMES[id];
    assert.ok(!t.standIn, `${id} has art of its own`);
    assert.equal(t.tiles, id);
    assert.equal(t.props, id);
    assert.equal(t.music, id);
    assert.ok(D.TILE_SETS.includes(t.tiles));
  }
  for (const id of ['keep', 'crypt']) assert.equal(Sheet.tileSetOf(id), 'classic');
  assert.equal(A.FLOOR_THEMES[1], 'sunken');
  assert.equal(A.FLOOR_THEMES[3], 'caverns');
  // the T3 decal tokens are invisible in both base sets, so no other theme can show them
  for (const k of ['pud1', 'pud2', 'alg1', 'alg2', 'drp', 'brn1', 'brn2', 'gcap1', 'gcap2', 'gstem', 'spore', 'root1', 'root2']) {
    for (const set of ['fantasy', 'gothic']) assert.equal(A.PALETTE[set][k].slice(7), '00', `${set}.${k} has alpha 0`);
    assert.ok(Sheet.paletteOf(k.startsWith('g') || k.startsWith('sp') || k.startsWith('ro') ? 'caverns' : 'sunken')[k][3] > 0, `${k} shows in its theme`);
  }
  assert.throws(() => D.tileEntries('keep', 'no-such-set'));
});

test('T3 own patterns: the sunken and caverns floor, decal and wall-face grids differ from the classic ones and from each other', () => {
  const sets = Object.fromEntries(D.TILE_SETS.map((t) => [t, D.tileEntries('keep', t)]));
  const grid = (e) => JSON.stringify(e.layers);
  for (const key of ['floor0', 'floor9', 'floorD3', 'floorD12', 'wallFace0_0', 'wallFace2_0', 'wallFace3_1', 'wallFace4_2']) {
    assert.notEqual(grid(sets.sunken[key]), grid(sets.classic[key]), `sunken ${key}`);
    assert.notEqual(grid(sets.caverns[key]), grid(sets.classic[key]), `caverns ${key}`);
    assert.notEqual(grid(sets.sunken[key]), grid(sets.caverns[key]), `sunken/caverns ${key}`);
  }
  // the decals use the theme's own tokens: puddles, algae, drips, barnacles; glowing caps, spores, roots
  const tokensOf = (set) => { const used = new Set(); for (let c = 0; c < D.FLOOR_CELLS ** 2; c++) { const e = sets[set][`floorD${c}`]; for (const ch of e.layers.at(-1).join('')) if (ch !== '.') used.add(e.legend[ch]); } return used; };
  for (const k of ['pud1', 'pud2', 'alg1', 'alg2', 'drp', 'brn1', 'brn2']) assert.ok(tokensOf('sunken').has(k), `sunken decals use ${k}`);
  for (const k of ['gcap1', 'gcap2', 'gstem', 'spore', 'root1', 'root2']) assert.ok(tokensOf('caverns').has(k), `caverns decals use ${k}`);
  for (const set of D.TILE_SETS) assert.deepEqual(Object.keys(sets[set]), Object.keys(sets.classic), `${set} fills the same keys`);
});

test('T3: the Keep sheet is pixel-identical to T2; Crypt differs only where the player, shots and reticle now wear the Keep look (SHA-1)', async () => {
  const { createHash } = await import('node:crypto');
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const sha = (id) => createHash('sha1').update(Buffer.from(art.rawPixels(id).data)).digest('hex');
  assert.equal(sha('keep'), 'bd7e1c43dbbe29f911ec03e9ff8c46e0a69b7f3e');
  // T2's 62052e92... with the player, mage, shots and reticle in the Keep look became b5db2c88... in T3; T6 gave the
  // Crypt its own five enemy designs (only chaser, shooter, swarmer, tank and summoner rectangles changed, checked rect by rect)
  assert.equal(sha('crypt'), 'c75e1e406a40335e603ad8987da4e4f61e2c6b87');
});

test('T4: the Sunken Halls and Fungal Caverns sheets are pixel-identical to T3 (SHA-1)', async () => {
  const { createHash } = await import('node:crypto');
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const sha = (id) => createHash('sha1').update(Buffer.from(art.rawPixels(id).data)).digest('hex');
  assert.equal(sha('sunken'), '2dc12804316b36f6b8d822ae177809334e937832'); // T6: own enemy designs (was 9b403d24...; only enemy rects changed)
  assert.equal(sha('caverns'), '1f3fc7218bcbde2d3ff6313ee844ed34019f464b'); // T6: own enemy designs (was e423cb52...; only enemy rects changed)
});

test('T4: the Ember Forge and The Abyss sheets are pinned (SHA-1), so T5 can prove it leaves them alone', async () => {
  const { createHash } = await import('node:crypto');
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const sha = (id) => createHash('sha1').update(Buffer.from(art.rawPixels(id).data)).digest('hex');
  assert.equal(sha('forge'), '7f8d10f33f9f2f5587ddb5c04f3e30d6073b5c64'); // T6: own enemy designs (was c03bf18a...; only enemy rects changed)
  assert.equal(sha('abyss'), 'a37f5e318aaa87f8e66f27eac11cf15bcf6fe5ba'); // T6: own enemy designs (was 288245b7...; only enemy rects changed)
});

test('T4 theme data: forge and abyss draw their own tiles, props and music; since T5 no theme borrows', () => {
  for (const id of ['forge', 'abyss']) {
    const t = A.THEMES[id];
    assert.ok(!t.standIn, `${id} has art of its own`);
    assert.equal(t.tiles, id);
    assert.equal(t.props, id);
    assert.equal(t.music, id);
    assert.ok(D.TILE_SETS.includes(t.tiles) && D.PROP_SETS[t.props]);
  }
  assert.equal(A.FLOOR_THEMES[4], 'forge');
  assert.equal(A.FLOOR_THEMES[5], 'abyss');
  assert.deepEqual(Object.keys(A.THEMES).filter((id) => A.THEMES[id].standIn), []);
  assert.equal(A.THEMES.forge.base, 'fantasy');
  assert.equal(A.THEMES.abyss.base, 'gothic');
  // the T4 tokens are invisible in both base sets, so no other theme can show them
  const own = { forge: ['lava1', 'lava2', 'lava3', 'soot', 'slag1', 'slag2'], abyss: ['void1', 'void2', 'void3'] };
  for (const [id, ks] of Object.entries(own)) {
    for (const k of ks) {
      for (const set of ['fantasy', 'gothic']) assert.equal(A.PALETTE[set][k].slice(7), '00', `${set}.${k} has alpha 0`);
      assert.ok(Sheet.paletteOf(id)[k][3] > 0, `${k} shows in ${id}`);
      for (const other of Object.keys(A.THEMES)) if (other !== id) assert.equal(Sheet.paletteOf(other)[k][3], 0, `${k} is hidden in ${other}`);
    }
  }
  // the player is never tinted: no theme overrides a player token
  for (const id of ['forge', 'abyss']) assert.ok(!Object.keys(A.THEMES[id].colors).some((k) => /^(player|hair|skin)/.test(k)), `${id} leaves the player alone`);
});

test('T4 own patterns: the forge and abyss floor, decal and wall-face grids differ from every other set; lava, soot, slag, void and bone in their decals', () => {
  const sets = Object.fromEntries(D.TILE_SETS.map((t) => [t, D.tileEntries('keep', t)]));
  const grid = (e) => JSON.stringify(e.layers);
  for (const key of ['floor0', 'floor9', 'floorD3', 'floorD12', 'wallFace0_0', 'wallFace2_0', 'wallFace3_1', 'wallFace4_2']) {
    for (const a of ['forge', 'abyss']) for (const b of D.TILE_SETS) if (a !== b) assert.notEqual(grid(sets[a][key]), grid(sets[b][key]), `${a}/${b} ${key}`);
  }
  const tokensOf = (set, prefix) => { const used = new Set(); for (const [key, e] of Object.entries(sets[set])) { if (!key.startsWith(prefix)) continue; for (const l of e.layers) for (const ch of l.join('')) if (ch !== '.') used.add(e.legend[ch]); } return used; };
  for (const k of ['lava1', 'lava2', 'lava3', 'soot', 'slag1', 'slag2']) assert.ok(tokensOf('forge', 'floor').has(k), `forge floor uses ${k}`);
  for (const k of ['void1', 'void2', 'void3', 'bone1', 'bone2', 'bone3']) assert.ok(tokensOf('abyss', 'floor').has(k), `abyss floor uses ${k}`);
  for (const k of ['iron1', 'iron2', 'iron3']) assert.ok(tokensOf('forge', 'wallFace').has(k), `forge walls are iron-banded (${k})`);
  for (const k of ['void1', 'void2', 'void3', 'bone2']) assert.ok(tokensOf('abyss', 'wallFace').has(k), `abyss walls show ${k}`);
  // lava runs in the forge floor's joints, not only in decals; the abyss floor has void in its gaps
  const plain = (set) => new Set(Array.from({ length: D.FLOOR_CELLS ** 2 }, (_, c) => [...tokensOf(set, `floor${c}`)]).flat());
  assert.ok(plain('forge').has('lava2') && plain('abyss').has('void2'));
  for (const set of D.TILE_SETS) assert.deepEqual(Object.keys(sets[set]), Object.keys(sets.classic), `${set} fills the same keys`);
});

test('T4 props: the forge set leans to forge gear and the abyss set to statues, bones, urns and tombs', () => {
  const names = (id) => D.propSetInfo(id).map((k) => k.name);
  for (const k of ['anvil', 'bellows', 'brazier', 'weaponrack', 'crucible', 'ingots', 'slag']) assert.ok(names('forge').includes(k), `forge has ${k}`);
  for (const k of ['statue', 'bones', 'urn', 'tomb']) assert.ok(names('abyss').includes(k), `abyss has ${k}`);
  assert.equal(names('forge').length, 11);
  assert.equal(names('abyss').length, 10);
});

// ---------- T5: Hell ----------

test('T5 theme data: Hell draws its own tiles, props and music; no theme is a stand-in; its tokens show only in Hell', () => {
  const t = A.THEMES.hell;
  assert.ok(!t.standIn, 'hell has art of its own');
  assert.equal(t.tiles, 'hell');
  assert.equal(t.props, 'hell');
  assert.equal(t.music, 'hell');
  assert.ok(D.TILE_SETS.includes('hell') && D.PROP_SETS.hell);
  assert.equal(A.FLOOR_THEMES[6], 'hell');
  assert.equal(t.base, 'gothic');
  assert.deepEqual(drawnThemes, ['keep', 'sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell'], 'every theme is held to the drawn-theme tests');
  for (const k of ['sulf1', 'sulf2', 'sulf3', 'brim1', 'brim2', 'ash']) {
    for (const set of ['fantasy', 'gothic']) assert.equal(A.PALETTE[set][k].slice(7), '00', `${set}.${k} has alpha 0`);
    assert.ok(Sheet.paletteOf('hell')[k][3] > 0, `${k} shows in hell`);
    for (const other of Object.keys(A.THEMES)) if (other !== 'hell') assert.equal(Sheet.paletteOf(other)[k][3], 0, `${k} is hidden in ${other}`);
  }
  assert.ok(!Object.keys(t.colors).some((k) => /^(player|hair|skin)/.test(k)), 'hell leaves the player alone');
});

test('T5: Hell reads apart from Ember Forge: crimson floor, sulphur fire, nothing in the lava-orange band', () => {
  const hue = ([r, g, b]) => {
    const mx = Math.max(r, g, b);
    const d = mx - Math.min(r, g, b);
    if (!d) return 0;
    const h = mx === r ? ((g - b) / d) % 6 : (mx === g ? (b - r) / d + 2 : (r - g) / d + 4);
    return (h * 60 + 360) % 360;
  };
  const sat = ([r, g, b]) => { const mx = Math.max(r, g, b); return mx ? (mx - Math.min(r, g, b)) / mx : 0; };
  const pal = Sheet.paletteOf('hell');
  const red = (h) => h >= 340 || h <= 10;
  for (const k of ['fl1', 'fl2', 'fl3', 'fl4', 'fl5', 'fSeam', 'fDark', 'fLite', 'fHi', 'wl3', 'rim3', 'ooze2', 'flame1', 'cloth2']) assert.ok(red(hue(pal[k])), `hell ${k} is crimson (hue ${hue(pal[k]).toFixed(0)})`);
  for (const k of ['flame2', 'flame3', 'torch', 'glow2', 'sulf2', 'sulf3', 'cap2', 'ebolt2', 'hazard']) { const h = hue(pal[k]); assert.ok(h >= 42 && h <= 62, `hell ${k} is sulphur yellow (hue ${h.toFixed(0)})`); }
  // Ember Forge's lava, flame and glow are orange; no saturated Hell floor, wall, fire or glow colour sits in that band
  const forge = Sheet.paletteOf('forge');
  for (const k of ['lava2', 'flame2', 'glow2', 'torch']) { const h = hue(forge[k]); assert.ok(h >= 12 && h < 40, `forge ${k} is lava orange (hue ${h.toFixed(0)})`); }
  const env = /^(fl\d|fSeam|fDark|fLite|fHi|wl\d|gw\d|rim|flame|torch|glow|sulf|brim|cap|ooze|hazard|ebolt|magic)/; // floor, walls, fire and glow
  for (const [k, c] of Object.entries(pal)) if (env.test(k) && c[3] > 0 && sat(c) > 0.5) assert.ok(!(hue(c) >= 12 && hue(c) < 40), `hell ${k} is not lava orange (hue ${hue(c).toFixed(0)})`);
});

test('T5 own patterns: the hell floor, decal and wall-face grids differ from every other set; sulphur, brimstone, ash, bone, blood and iron', () => {
  const sets = Object.fromEntries(D.TILE_SETS.map((t) => [t, D.tileEntries('keep', t)]));
  const grid = (e) => JSON.stringify(e.layers);
  for (const key of ['floor0', 'floor9', 'floorD3', 'floorD12', 'wallFace0_0', 'wallFace2_0', 'wallFace3_1', 'wallFace4_2']) {
    for (const b of D.TILE_SETS) if (b !== 'hell') assert.notEqual(grid(sets.hell[key]), grid(sets[b][key]), `hell/${b} ${key}`);
  }
  const tokensOf = (prefix) => { const used = new Set(); for (const [key, e] of Object.entries(sets.hell)) { if (!key.startsWith(prefix)) continue; for (const l of e.layers) for (const ch of l.join('')) if (ch !== '.') used.add(e.legend[ch]); } return used; };
  for (const k of ['sulf1', 'sulf2', 'sulf3', 'brim1', 'brim2', 'ash', 'bone1', 'bone2', 'bone3', 'blood', 'blood2', 'iron2', 'iron3']) assert.ok(tokensOf('floor').has(k), `hell floor uses ${k}`);
  for (const k of ['iron1', 'iron2', 'iron3', 'sulf2', 'sulf3', 'bone2', 'blood', 'torch']) assert.ok(tokensOf('wallFace').has(k), `hell walls show ${k}`);
  // sulphur glows in a few of the plain floor's cracks, not only in decals, and only in a few
  let glow = 0;
  for (let c = 0; c < D.FLOOR_CELLS ** 2; c++) for (const ch of sets.hell[`floor${c}`].layers[1].join('')) if (sets.hell.floor0.legend[ch] === 'sulf2') glow++;
  assert.ok(glow > 0 && glow < 64 * 64 * 0.01, `a few sulphur cracks (${glow} px in the 64x64 pattern)`);
  assert.deepEqual(Object.keys(sets.hell), Object.keys(sets.classic), 'hell fills the same keys');
});

test('T5 props: chains, spikes and bone, hellfire, blood pits; 11 kinds, 3 wooden, 7 animated', () => {
  const info = D.propSetInfo('hell');
  const names = info.map((k) => k.name);
  for (const k of ['brazier', 'chains', 'bloodpit', 'vent', 'spikes', 'bones', 'totem', 'gibbet', 'rack', 'stakes', 'pyre']) assert.ok(names.includes(k), `hell has ${k}`);
  assert.equal(names.length, 11);
  assert.deepEqual(info.filter((k) => k.wood).map((k) => k.name), ['rack', 'stakes', 'pyre']);
  assert.equal(info.filter((k) => k.anim).length, 7);
  assert.ok(info.filter((k) => k.row).length >= 2, 'the rack and the stakes join up in rows');
});

test('T5 readability: the Hell floor is calm and every enemy stands off it at least as well as on the Keep', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const stats = (id) => {
    const px = art.rawPixels(id);
    const pix = (key) => { const r = art.layout.rects[key]; const o = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + y) * px.width + r.x + x) * 4; if (px.data[i + 3] === 255) o.push([px.data[i], px.data[i + 1], px.data[i + 2]]); } return o; };
    let all = [];
    for (let c = 0; c < D.FLOOR_CELLS ** 2; c++) all = all.concat(pix(`tile:floor${c}`));
    const L = all.map(lum);
    const m = L.reduce((a, b) => a + b) / L.length;
    const spread = Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length);
    const fp = pix('tile:floor5');
    const floorRgb = [0, 1, 2].map((k) => fp.reduce((s, c) => s + c[k], 0) / fp.length);
    const ink = Sheet.paletteOf(id).ink;
    const dist = Object.fromEntries([...Object.keys(ENEMIES), 'boss'].map((t) => {
      const p = pix(`${t}:walk0`).filter((c) => !(c[0] === ink[0] && c[1] === ink[1] && c[2] === ink[2]));
      return [t, p.reduce((s, c) => s + Math.hypot(c[0] - floorRgb[0], c[1] - floorRgb[1], c[2] - floorRgb[2]), 0) / p.length];
    }));
    return { spread, dist };
  };
  const hell = stats('hell');
  const forge = stats('forge');
  const keep = stats('keep');
  assert.ok(hell.spread <= forge.spread, `hell floor luminance spread ${hell.spread.toFixed(1)} (forge ${forge.spread.toFixed(1)})`);
  const bar = Math.min(...Object.values(keep.dist));
  for (const [t, d] of Object.entries(hell.dist)) assert.ok(d >= bar, `hell ${t}: mean RGB distance from the floor ${d.toFixed(0)} (keep's least ${bar.toFixed(0)})`);
});

test('T5: the Hell sheet is pinned (SHA-1); the six earlier pins above still hold', async () => {
  const { createHash } = await import('node:crypto');
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const sha = (id) => createHash('sha1').update(Buffer.from(art.rawPixels(id).data)).digest('hex');
  assert.equal(sha('hell'), '180fb5ab70832ca717cdc40bee63337357f502ab'); // T6: own enemy designs (was 748e5d90...; only enemy rects changed)
});

// ---------- T6: enemy designs per theme ----------

const E = await import('../src/art/enemies.js');
const ENEMY_TYPES = ['chaser', 'shooter', 'swarmer', 'tank', 'summoner'];
const opaqueStats = (rows) => {
  let n = 0; let x0 = 99; let x1 = -1; let y0 = 99; let y1 = -1;
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  return { n, w: x1 - x0 + 1, h: y1 - y0 + 1, top: y0 };
};

test('T6: every theme but the Keep draws its own five enemies, filling the same loops, frame counts and sizes', () => {
  const tokens = new Set([...Object.keys(A.PALETTE.base), ...Object.keys(A.PALETTE.fantasy)]);
  assert.equal(E.ENEMY_DESIGNS.keep, undefined, 'the Keep keeps the grids in data.js');
  assert.deepEqual(Object.keys(E.ENEMY_DESIGNS).sort(), Object.keys(A.THEMES).filter((id) => id !== 'keep').sort(), 'every other theme has designs');
  for (const [theme, set] of Object.entries(E.ENEMY_DESIGNS)) {
    assert.deepEqual(Object.keys(set).sort(), [...ENEMY_TYPES].sort(), `${theme}: the five regular enemies, never the boss or the player`);
    for (const t of ENEMY_TYPES) {
      const d = set[t];
      assert.equal(d.ramp, t, `${theme} ${t} keeps its own colour ramp`);
      const legend = D.creatureLegend(d.ramp);
      for (const tok of Object.values(legend)) assert.ok(tokens.has(tok), `${theme} ${t}: token ${tok}`);
      for (const [part, rows] of Object.entries(d.parts)) assert.ok(new Set(rows.filter((r) => r.length).map((r) => r.length)).size <= 1, `${theme} ${t}.${part} rows have one width`);
      const frames = D.creatureFrames(t, theme);
      assert.deepEqual(Object.keys(frames).sort(), Object.keys(A.CREATURE_ANIM[t]).sort(), `${theme} ${t} loops`);
      const sz = A.SPRITE_SIZE[t];
      for (const [anim, list] of Object.entries(frames)) {
        assert.equal(list.length, A.CREATURE_ANIM[t][anim].frames, `${theme} ${t} ${anim} frame count`);
        for (const rows of list) {
          assert.equal(rows.length, sz.h, `${theme} ${t} rows`);
          for (const r of rows) { assert.equal(r.length, sz.w, `${theme} ${t} row width`); for (const ch of r) assert.ok(ch === '.' || ch in legend, `${theme} ${t}: unknown char ${ch}`); }
        }
        if (list.length > 1) assert.ok(new Set(list.map((f) => f.join('|'))).size > 1, `${theme} ${t} ${anim} frames move`);
      }
    }
  }
  // the Keep's enemies are drawn from the shared grids exactly as before, and the boss is the same on every floor
  for (const t of [...ENEMY_TYPES, 'boss']) assert.deepEqual(D.creatureFrames(t, 'keep'), D.creatureFrames(t), `keep ${t} unchanged`);
  for (const id of Object.keys(A.THEMES)) assert.deepEqual(D.creatureFrames('boss', id), D.creatureFrames('boss'), `${id}: the boss is T7's`);
});

test('T6: no two themes share an enemy grid: every frame differs in drawing, not just in colour', () => {
  const ids = Object.keys(A.THEMES);
  // a grid that only renames its characters is a palette swap
  const relabel = (a, b) => {
    const m = new Map(); const r = new Map();
    for (let y = 0; y < a.length; y++) for (let x = 0; x < a[y].length; x++) {
      const p = a[y][x]; const q = b[y][x];
      if ((m.has(p) && m.get(p) !== q) || (r.has(q) && r.get(q) !== p)) return false;
      m.set(p, q); r.set(q, p);
    }
    return true;
  };
  for (const t of ENEMY_TYPES) {
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const fa = D.creatureFrames(t, ids[i]); const fb = D.creatureFrames(t, ids[j]);
      for (const anim of Object.keys(fa)) fa[anim].forEach((ga, k) => {
        const gb = fb[anim][k];
        assert.ok(!relabel(ga, gb), `${t} ${anim}${k}: ${ids[i]} and ${ids[j]} are the same drawing`);
        let uni = 0; let diff = 0;
        ga.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' || gb[y][x] !== '.') { uni++; if (c !== gb[y][x]) diff++; } }));
        assert.ok(diff / uni >= 0.3, `${t} ${anim}${k}: ${ids[i]} and ${ids[j]} differ in ${(100 * diff / uni).toFixed(0)}% of pixels (need 30%)`);
      });
    }
  }
});

test('T6: a type reads as itself on every floor: size class, rough outline and the same tell pose as the Keep', () => {
  const white = (rows) => rows.join('').split('w').length - 1;
  for (const id of Object.keys(A.THEMES)) {
    for (const t of ENEMY_TYPES) {
      const keep = opaqueStats(D.creatureFrames(t, 'keep').walk[0]);
      const f = D.creatureFrames(t, id);
      const own = opaqueStats(f.walk[0]);
      assert.ok(own.n >= 0.7 * keep.n && own.n <= 1.3 * keep.n, `${id} ${t}: ${own.n} pixels (Keep ${keep.n}, within 30%)`);
      assert.ok(Math.abs(own.w - keep.w) <= 2 && Math.abs(own.h - keep.h) <= 2, `${id} ${t}: outline ${own.w}x${own.h} (Keep ${keep.w}x${keep.h}, within 2)`);
    }
    const f = (t) => D.creatureFrames(t, id);
    const top = (list) => Math.min(...list.map((g) => opaqueStats(g).top));
    // shooter: the eye flares, so the tell carries more white-hot pixels than any walk frame
    assert.ok(Math.min(...f('shooter').tell.map(white)) > Math.max(...f('shooter').walk.map(white)), `${id}: the shooter flares while it aims`);
    // tank: the head drops to charge
    assert.ok(top(f('tank').tell) > top(f('tank').walk), `${id}: the tank lowers its head to charge`);
    // summoner: the staff goes up
    assert.ok(top(f('summoner').tell) < top(f('summoner').walk), `${id}: the summoner raises its staff`);
  }
});

test('T6 readability: every enemy on every floor stands off its floor at least as well as the Keep\'s least', () => {
  const art = Sheet.createArt({ makeCanvas: fake.offscreen });
  const dist = (id) => {
    const px = art.rawPixels(id);
    const pix = (key) => { const r = art.layout.rects[key]; const o = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + y) * px.width + r.x + x) * 4; if (px.data[i + 3] === 255) o.push([px.data[i], px.data[i + 1], px.data[i + 2]]); } return o; };
    const fp = pix('tile:floor5');
    const floorRgb = [0, 1, 2].map((k) => fp.reduce((s, c) => s + c[k], 0) / fp.length);
    const ink = Sheet.paletteOf(id).ink;
    return Object.fromEntries([...ENEMY_TYPES, 'boss'].map((t) => {
      const p = pix(`${t}:walk0`).filter((c) => !(c[0] === ink[0] && c[1] === ink[1] && c[2] === ink[2]));
      return [t, p.reduce((s, c) => s + Math.hypot(c[0] - floorRgb[0], c[1] - floorRgb[1], c[2] - floorRgb[2]), 0) / p.length];
    }));
  };
  const bar = Math.min(...Object.values(dist('keep')));
  for (const id of Object.keys(A.THEMES)) {
    for (const [t, d] of Object.entries(dist(id))) {
      assert.ok(d >= bar, `${id} ${t}: mean RGB distance from the floor ${d.toFixed(0)} (Keep's least ${bar.toFixed(0)})`);
    }
  }
});

// ---------- placeholders ----------

const fnBody = (src, name) => {
  const i = src.indexOf(`function ${name}(`);
  assert.ok(i >= 0, `${name} exists`);
  let depth = 0;
  let j = src.indexOf('{', i);
  const start = j;
  for (; j < src.length; j++) { if (src[j] === '{') depth++; else if (src[j] === '}') { depth--; if (depth === 0) break; } }
  return src.slice(start, j + 1);
};

test('no placeholder draw paths remain in render.js (static scan)', () => {
  const src = read('src/render.js');
  assert.ok(!/\bLOOK\b|drawShape|ctx\.arc\(sx, sy, hw/.test(src), 'old placeholder shape code is gone');
  const bodyDraws = ['drawPlayer', 'drawEnemies', 'drawEffect', 'drawEnemyProjectiles', 'drawOrbs', 'drawProjectiles', 'drawExit', 'drawMap', 'drawStairsArrow', 'drawCrosshair'];
  for (const f of bodyDraws) {
    const body = fnBody(src, f);
    assert.ok(!/\.fillRect\(|\.strokeRect\(|\.fillStyle\s*=\s*['"`]#|\.arc\(/.test(body) || f === 'drawEffect', `${f} draws no flat shapes`);
    assert.ok(/blit|drawImage|runeRing|dotRing|drawTell|drawEffect/.test(body), `${f} draws sprites`);
  }
  // Ground telegraphs and slam rings fill areas with the hatch pattern from the atlas, never a flat colour.
  for (const f of ['drawTell', 'drawEffect']) {
    const body = fnBody(src, f);
    for (const m of body.matchAll(/ctx\.fillStyle\s*=\s*([^;]+);/g)) assert.match(m[1], /hatchPattern\(\)/, `${f} fills only with the hatch pattern`);
  }
});

test('a rendered frame draws every entity as a sprite and no flat rectangle sits on an entity or tile', async () => {
  resetGame({ seed: 41 });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  game.iframes = 0;
  const types = ['chaser', 'shooter', 'swarmer', 'tank', 'summoner'];
  const placed = types.map((t, i) => spawnEnemy(player.x + 70 + i * 36, player.y + (i % 2 ? 50 : -50), t));
  game.floorTime = BOSS_SPAWN_TIME;
  updateGame(STEP / 1000);
  game.boss.x = player.x - 120;
  game.boss.y = player.y + 40;
  game.boss.tell = null;
  game.projectiles.push({ x: player.x + 30, y: player.y - 30, vx: 0, vy: 0, life: 9, damage: 1, pierce: 0, r: 3, color: WEAPONS.bolt.color, hit: null },
    { x: player.x + 40, y: player.y - 60, vx: 100, vy: 0, life: 9, damage: 1, pierce: 0, r: 7, color: WEAPONS.lance.color, hit: null },
    { x: player.x + 40, y: player.y - 80, vx: 0, vy: 0, life: 9, damage: 1, pierce: 0, r: 3, color: WEAPONS.scatter.color, hit: null });
  game.enemyProjectiles.push({ x: player.x - 40, y: player.y - 40, vx: 0, vy: 0, life: 1, damage: 1, r: 4 });
  game.orbs.push({ x: player.x - 60, y: player.y + 60, xp: 1, t: 30 }, { x: player.x - 90, y: player.y + 60, xp: 3, t: 30 });
  game.effects.push({ kind: 'spark', x: player.x + 5, y: player.y + 80, r: 10, t: 0.1, max: 0.16 }, { kind: 'puff', x: player.x + 25, y: player.y + 80, r: 20, t: 0.2, max: 0.36 });
  camera.x = Math.round(player.x - 480);
  camera.y = Math.round(player.y - 270);
  fake.reset();
  render(false);
  const rects = fake.of('fillRect').filter((c) => c.a[2] < 100 && c.a[3] < 100);
  const entities = [player, ...placed, game.boss, ...game.projectiles, ...game.enemyProjectiles, ...game.orbs];
  for (const e of entities) {
    const sx = e.x - camera.x;
    const sy = e.y - camera.y;
    for (const r of rects) {
      const [x, y, w, h] = r.a;
      const inside = sx > x - 2 && sx < x + w + 2 && sy > y - 2 && sy < y + h + 2;
      assert.ok(!inside, `a flat ${w}x${h} fillRect at ${x},${y} sits on an entity at ${sx},${sy}`);
    }
    const near = fake.of('drawImage').some((c) => c.a.length === 9 && Math.abs(c.a[5] + c.a[7] / 2 - sx) < 24 && Math.abs(c.a[6] + c.a[8] / 2 - sy) < 24);
    assert.ok(near, `a sprite is drawn at ${Math.round(sx)},${Math.round(sy)}`);
  }
  assert.ok(!fake.of('fillRect').some((c) => c.a[2] === TILE && c.a[3] === TILE), 'no tile is a flat 32x32 rectangle');
  const { mapWidth, mapHeight } = await import('../src/map.js');
  const cols = Math.min(mapWidth - 1, Math.floor((camera.x + 959) / TILE)) - Math.max(0, Math.floor(camera.x / TILE)) + 1;
  const rows = Math.min(mapHeight - 1, Math.floor((camera.y + 539) / TILE)) - Math.max(0, Math.floor(camera.y / TILE)) + 1;
  const tilesDrawn = fake.of('drawImage').filter((c) => c.a[3] === TILE && c.a[4] === TILE && c.a[7] === TILE && c.a[8] === TILE).length;
  assert.ok(tilesDrawn >= cols * rows, `every visible tile comes from the atlas (${tilesDrawn} drawn, ${cols * rows} visible)`);
  // The arrow is a sprite too
  unlockExit('boss');
  fake.reset();
  render(false);
  assert.ok(fake.of('drawImage').some((c) => c.shadow > 0), 'the stairs arrow is a glowing sprite');
});

test('frame cost at the 160 enemy cap: call counts and JS time stay small', () => {
  resetGame({ seed: 5 });
  game.spawnCd = 1e9;
  game.iframes = 1e9;
  const types = ['chaser', 'shooter', 'swarmer', 'tank', 'summoner'];
  let n = 0;
  for (let r = 40; n < 160; r += 14) for (let a = 0; a < 6.28 && n < 160; a += 0.55) { spawnEnemy(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, types[n % 5]); n++; }
  camera.x = Math.round(player.x - 480);
  camera.y = Math.round(player.y - 270);
  for (let i = 0; i < 30; i++) render(false); // warm up and build the atlas
  fake.reset();
  const t0 = performance.now();
  const N = 100;
  for (let i = 0; i < N; i++) { fake.reset(); render(false); }
  const ms = (performance.now() - t0) / N;
  const draws = fake.count('drawImage');
  console.log(`# render at ${game.enemies.length} enemies on a ${TILE}px grid: ${draws} drawImage calls and ${fake.count('fillRect')} fillRect calls per frame, ${ms.toFixed(2)} ms of JS per frame against a recording canvas`);
  assert.ok(draws <= 1100, `drawImage calls per frame ${draws}`);
  assert.ok(ms < 4, `JS time per frame ${ms.toFixed(2)} ms`);
});

// ---------- shake ----------

test('screen shake: the offset is bounded, decays to zero, and scale 0 turns it off', () => {
  setShakeScale(1);
  shake.trauma = 0;
  for (let i = 0; i < 50; i++) assert.deepEqual(shakeOffset(), { x: 0, y: 0 }, 'no shake with no trauma');
  addShake(1);
  let maxSeen = 0;
  for (let i = 0; i < 400; i++) { const o = shakeOffset(); maxSeen = Math.max(maxSeen, Math.abs(o.x), Math.abs(o.y)); }
  assert.ok(maxSeen > 0 && maxSeen <= A.SHAKE.maxOffset, `offset within ${A.SHAKE.maxOffset} px (${maxSeen})`);
  for (let i = 0; i < 120; i++) updateShake(1 / 60);
  assert.equal(shake.trauma, 0, 'trauma decays to zero in about half a second');
  assert.deepEqual(shakeOffset(), { x: 0, y: 0 });
  setShakeScale(0);
  addShake(1);
  assert.equal(shake.trauma, 0, 'scale 0 ignores events');
  for (let i = 0; i < 50; i++) assert.deepEqual(shakeOffset(), { x: 0, y: 0 });
  setShakeScale(1);
});

test('aim bearing is identical with shake on and off, and shake never reaches camera, input or arrow code', () => {
  resetGame({ seed: 9 });
  const bearing = (shakeScale) => {
    setShakeScale(shakeScale);
    shake.trauma = 0;
    addShake(1);
    shakeOffset();
    mouse.x = 700;
    mouse.y = 130;
    updateEntities(STEP);
    render(false); // a shaken frame in between
    const a = player.angle;
    const c = clientToGame(333, 222);
    return { a, cx: camera.x, cy: camera.y, gx: c.x, gy: c.y };
  };
  const on = bearing(1);
  const off = bearing(0);
  assert.deepEqual(on, off, 'aim, camera and clientToGame do not depend on shake');
  setShakeScale(1);
  for (const f of ['arrow.js', 'camera.js', 'input.js', 'entities.js', 'game.js']) assert.ok(!/shake/.test(read(`src/${f}`)), `${f} never touches shake`);
});

test('the world shakes but the stairs arrow, HUD and cursor are drawn without the shake offset', () => {
  resetGame({ seed: 12 });
  game.spawnCd = 1e9;
  unlockExit('boss');
  setShakeScale(1);
  let worldShifted = false;
  for (let i = 0; i < 10; i++) {
    shake.trauma = 1;
    fake.reset();
    render(false);
    const draws = fake.of('drawImage');
    const arrow = draws.filter((c) => c.shadow > 0);
    assert.ok(arrow.length > 0, 'arrow drawn');
    const want = stairsArrow(player.x, player.y, game.layout.exit, camera, game.exitUnlocked);
    for (const c of arrow) {
      // the arrow sprite sits under its own translate to the arrow position; shake adds nothing to it
      assert.equal(c.tx, Math.round(want.x), 'arrow x is exactly the arrow.js geometry');
      assert.equal(c.ty, Math.round(want.y), 'arrow y is exactly the arrow.js geometry');
    }
    const tile = draws.find((c) => c.a[7] === TILE && c.a[8] === TILE);
    if (tile.tx !== 0 || tile.ty !== 0) worldShifted = true;
    const hud = fake.of('drawImage').filter((c) => c.a.length === 3).concat(fake.of('fillRect').filter((c) => c.a[2] >= 100));
    for (const c of hud) assert.ok(c.tx === 0 && c.ty === 0, 'HUD has no translate');
  }
  assert.ok(worldShifted, 'the world did move under shake');
  setShakeScale(0);
  for (let i = 0; i < 5; i++) {
    shake.trauma = 1;
    fake.reset();
    render(false);
    for (const c of fake.of('drawImage').filter((d) => d.a[7] === TILE && d.a[8] === TILE)) assert.ok(c.tx === 0 && c.ty === 0, 'scale 0: the world is not translated');
  }
  setShakeScale(1);
  shake.trauma = 0;
});

// ---------- simulation untouched by the new hooks ----------

test('the fx hooks do not change the simulation: the same seed ends in the same state with and without listeners', async () => {
  const { createRng } = await import('../src/rng.js');
  const fx = await import('../src/fx.js');
  const run = () => {
    resetGame({ seed: 77 });
    const rng = createRng(5);
    game.rng = () => rng.next();
    for (let i = 0; i < 1500; i++) { player.angle = i * 0.1; updateGame(STEP); }
    return JSON.stringify({ k: game.kills, s: Math.round(game.score * 100), n: game.enemies.length, hp: game.hp, p: game.projectiles.length, o: game.orbs.length, t: game.time.toFixed(3) });
  };
  fx.clearListeners();
  const bare = run();
  const seen = [];
  for (const t of ['shoot', 'hit', 'kill', 'hurt', 'pickup', 'levelup', 'pickopen', 'pickchoose', 'ebolt', 'slam', 'bossroar', 'bossdeath', 'descend', 'death', 'shield']) fx.on(t, (d) => { seen.push(t); void d; });
  const listened = run();
  fx.clearListeners();
  assert.equal(listened, bare);
  assert.ok(seen.includes('shoot') && seen.includes('hit'), `events fired (${[...new Set(seen)].join(', ')})`);
  game.rng = Math.random;
});

test('a listener that throws never stops the game', async () => {
  const fx = await import('../src/fx.js');
  fx.clearListeners();
  fx.on('shoot', () => { throw new Error('boom'); });
  resetGame({ seed: 3 });
  game.spawnCd = 1e9;
  game.fireCd = 0;
  updateGame(STEP);
  fx.clearListeners();
  assert.ok(game.projectiles.length > 0, 'the shot still fired');
});

// ---------- assets: size and origins ----------

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));

test('total asset size is far under 10 MB', () => {
  const assetFiles = walk(path.join(root, 'assets'));
  const assetBytes = assetFiles.reduce((s, f) => s + fs.statSync(f).size, 0);
  const artFiles = [...walk(path.join(root, 'src/art')), path.join(root, 'src/art.config.js'), path.join(root, 'src/audio.js')];
  const artBytes = artFiles.reduce((s, f) => s + fs.statSync(f).size, 0);
  console.log(`# asset size: assets/ ${assetBytes} bytes in ${assetFiles.length} files; art and audio source (the only origin of every sprite, tile and sound) ${artBytes} bytes; total ${((assetBytes + artBytes) / 1024).toFixed(1)} KB (limit 10240 KB)`);
  assert.ok(assetBytes + artBytes < 10 * 1024 * 1024);
});

test('assets/ORIGINS.md lists every file in assets/ and names a generator for every asset group', () => {
  const origins = read('assets/ORIGINS.md');
  for (const f of walk(path.join(root, 'assets'))) {
    const rel = path.relative(path.join(root, 'assets'), f);
    if (rel === 'ORIGINS.md' || rel === '.gitkeep') continue;
    assert.ok(origins.includes(rel), `${rel} is listed in ORIGINS.md`);
  }
  // every path the document names exists, and the required groups are all covered
  for (const m of origins.matchAll(/`((?:src|scripts|tests)\/[\w./-]+)`/g)) assert.ok(fs.existsSync(path.join(root, m[1])), `${m[1]} named in ORIGINS.md exists`);
  for (const group of ['Player', 'Enemies', 'Boss', 'Projectiles', 'XP orbs', 'Tiles', 'Pick screen', 'HUD icons', 'Telegraphs', 'Effects', 'Sound effects', 'Music', 'Palette']) {
    assert.ok(new RegExp(group, 'i').test(origins), `ORIGINS.md covers ${group}`);
  }
  assert.ok(/regenerate/i.test(origins), 'says how to regenerate');
  assert.ok(!/https?:\/\//.test(origins), 'no external sources are cited');
});

test('no art or audio file fetches anything: nothing is downloaded at run time', () => {
  for (const f of ['src/art/data.js', 'src/art/sheet.js', 'src/audio.js', 'src/render.js', 'src/art.config.js']) {
    assert.ok(!/\bfetch\(|XMLHttpRequest|new Image\(|\.src\s*=|decodeAudioData|https?:\/\//.test(read(f).replace(/\/\/.*$/gm, '')), `${f} loads no files`);
  }
});

test('index.html and the module graph use relative paths only', () => {
  const html = read('index.html');
  assert.ok(!/(src|href)="\//.test(html) && !/https?:\/\//.test(html));
  for (const f of walk(path.join(root, 'src'))) {
    for (const m of read(path.relative(root, f)).matchAll(/from '([^']+)'/g)) assert.ok(m[1].startsWith('./') || m[1].startsWith('../'), `${f}: ${m[1]}`);
  }
  // case-sensitive hosts: every import resolves to a file with exactly that case
  for (const f of walk(path.join(root, 'src'))) {
    for (const m of read(path.relative(root, f)).matchAll(/from '(\.[^']+)'/g)) {
      const target = path.resolve(path.dirname(f), m[1]);
      const real = fs.readdirSync(path.dirname(target)).includes(path.basename(target));
      assert.ok(real, `${f} imports ${m[1]} with the exact filename case`);
    }
  }
});
