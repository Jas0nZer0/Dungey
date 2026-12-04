// 0.1.1 text rules: no tiny text, every size is a named tier, and every menu string fits the view.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

globalThis.AudioContext = function StubAudioContext() {};
installFakeCanvas();
const root = new URL('..', import.meta.url).pathname;
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const CFG = await import('../src/ui.config.js');
const Font = await import('../src/art/font.js');
const Menus = await import('../src/menus.js');
const S = await import('../src/storage.js');
const L = await import('../src/menuLayout.js');
const PL = await import('../src/pickLayout.js');
const { WEAPONS } = await import('../src/weapons.config.js');
const { UPGRADES } = await import('../src/upgrades.config.js');
const { SYNERGIES } = await import('../src/synergies.config.js');
const R = await import('../src/render.js');
const G = await import('../src/game.js');
const UI = await import('../src/ui.js');
const { build } = await import('../src/build.js');

const MIN = CFG.TEXT_MIN_SCALE;
const files = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js'));

// ---------- static ----------

test('TEXT tiers: the set is fixed and every tier maps to the minimum scale or more', () => {
  assert.deepEqual(Object.keys(CFG.TEXT).sort(), ['body', 'heading', 'small', 'title']);
  assert.equal(MIN, 2, 'the floor is 2x: 14 px capitals');
  for (const [name, px] of Object.entries(CFG.TEXT)) assert.ok(Font.fontScale(px) >= MIN, `${name} (${px}) is ${Font.fontScale(px)}x`);
  assert.deepEqual(Object.values(CFG.TEXT).map(Font.fontScale), [2, 2, 4, 5]);
});

test('no source file sets a text size from a number: only TEXT.<tier>', () => {
  const bad = [];
  for (const f of files) {
    if (f === 'ui.config.js') continue;
    src(f).split('\n').forEach((line, i) => {
      const m = line.match(/TXT\.size\s*=\s*([^;]+);/);
      if (m && !/^TEXT\.(small|body|heading|title)$/.test(m[1].trim()) && !(f === 'menus.js' && m[1].trim() === 'size')) bad.push(`${f}:${i + 1} ${line.trim()}`);
      if (/TEXT\.(\w+)/.test(line)) for (const t of line.matchAll(/TEXT\.(\w+)/g)) if (!(t[1] in CFG.TEXT)) bad.push(`${f}:${i + 1} unknown tier ${t[1]}`);
      if (/heading\(g, .*, \d+, '#/.test(line) || /heading\(g, .*, \d+, [A-Z]+\)/.test(line)) bad.push(`${f}:${i + 1} heading() with a number size`);
      if (/fontScale\(\s*\d+\s*\)/.test(line)) bad.push(`${f}:${i + 1} fontScale of a literal`);
    });
  }
  assert.deepEqual(bad, []);
});

test('heading() takes its size from a tier, and txt() clamps to the minimum scale', () => {
  const m = src('menus.js');
  assert.match(m, /function heading\(g, text, y, size = TEXT\.heading/);
  assert.match(src('render.js'), /Math\.max\(TEXT_MIN_SCALE, fontScale\(TXT\.size\)\)/);
});

test('the crash screen (plain fillText, outside the pixel font) never draws below 14 px', () => {
  const sizes = [...src('crash.js').matchAll(/font = '(?:bold )?(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length >= 3);
  for (const px of sizes) assert.ok(px >= 14, `crash font ${px}px`);
});

// ---------- strings drawn through txt() ----------

const run = (o = {}) => ({ time: 654, kills: 99, score: 4321, floor: 3, overtime: true, seed: 4000000000, ...o });
const loop = await import('../src/loop.js');
const ctrl = () => { loop.setPaused(false); G.resetGame({ seed: 2 }); G.game.pick = null; G.game.pickQueue.length = 0; UI.initUi({ skipTitle: true }); UI.ui.mapOpen = false; G.game.spawnCd = 1e9; };

test('render: no string is asked for below the minimum scale on any screen', () => {
  S.store.clear();
  for (let i = 0; i < 20; i++) S.store.recordRun(run({ score: i * 1000, seed: 4000000000 + i }));
  ctrl();
  R.textScaleAsked(true);
  const draw = () => R.render(loop.isPaused());
  const { ui } = UI;
  for (const screen of ['title', 'howto', 'settings', 'history', 'sanctum']) { ui.screen = screen; draw(); }
  ui.screen = null; ui.from = 'pause'; ui.screen = 'howto'; draw(); ui.screen = null;
  draw(); // the run: HUD
  G.game.debug = true; draw(); G.game.debug = false;
  G.spawnBoss(G.game.layout.spawn.tx * 32 + 100, G.game.layout.spawn.ty * 32); draw();
  build.active.push(SYNERGIES[0].id, SYNERGIES[1].id, SYNERGIES[2].id); build.upgrades.multishot = 3; draw();
  ui.mapOpen = true; draw(); ui.mapOpen = false;
  G.game.pick = { reason: 'boss', timeLeft: 5, options: [{ kind: 'weapon', id: 'orbit' }, { kind: 'upgrade', id: 'pierce' }, { kind: 'upgrade', id: 'ward' }] }; draw(); G.game.pick = null;
  G.beginDescend(); draw();
  G.game.transition = null;
  G.game.state = 'dead'; draw();
  assert.ok(R.textScaleAsked() >= MIN, `a string asked for scale ${R.textScaleAsked()}`);
  assert.ok(R.textCacheSize() <= 400);
});

// ---------- overflow and overlap ----------

function record() {
  const calls = [];
  const state = { size: 16, align: 'left', color: '#fff', font: 'main' };
  const g = {
    ctx: new Proxy({}, { get: () => () => {}, set: () => true }), TXT: state, VIEW_W: 960, VIEW_H: 540,
    fill() {}, panel() {},
    txt: (text, x, y) => {
      const k = Font.fontScale(state.size);
      const font = Font.FONTS[state.font] ?? Font.FONTS.main;
      const w = Font.measureText(text, k, font);
      const left = state.align === 'center' ? x - w / 2 : state.align === 'right' ? x - w : x;
      calls.push({ text, k, font: state.font, left, right: left + w, top: y - font.ascent * k, bottom: y + 1 * k });
    },
  };
  return { g, calls };
}
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function check(name, calls, { buttonsFor } = {}) {
  assert.ok(calls.length > 0, `${name}: drew text`);
  for (const c of calls) {
    assert.ok(c.k >= MIN, `${name}: "${c.text}" at ${c.k}x`);
    assert.ok(c.left >= 4 && c.right <= 956 && c.top >= 0 && c.bottom <= 540, `${name}: "${c.text}" is outside the view (${c.left}..${c.right}, ${c.top}..${c.bottom})`);
  }
  for (let i = 0; i < calls.length; i++) for (let j = i + 1; j < calls.length; j++) {
    assert.ok(!overlap(calls[i], calls[j]), `${name}: "${calls[i].text}" overlaps "${calls[j].text}"`);
  }
  if (buttonsFor) {
    for (const r of L.menuRects(buttonsFor)) {
      for (const c of calls) {
        if (c.text === r.label) continue;
        const rect = { left: r.x, right: r.x + r.w, top: r.y, bottom: r.y + r.h };
        assert.ok(!overlap(c, rect), `${name}: "${c.text}" sits on the ${r.label} button`);
      }
    }
  }
}

const full = () => { S.store.clear(); for (let i = 0; i < 20; i++) S.store.recordRun(run({ score: 9999999 - i, time: 5999, kills: 99999, seed: 4294967295 - i, floor: 99 })); };

test('overflow: title with a full save fits and nothing overlaps', () => {
  full(); UI.ui.sel = 0;
  const { g, calls } = record();
  Menus.drawTitle(g);
  check('title', calls, { buttonsFor: 'title' });
  assert.ok(calls.filter((c) => /^\d\.\s+\d+ embers/.test(c.text)).length === 3, 'three recent runs on the title');
});

test('overflow: title on a fresh save, with a storage notice', () => {
  S.store.clear();
  const { g, calls } = record();
  Menus.drawTitle(g);
  check('title (fresh)', calls, { buttonsFor: 'title' });
});

test('overflow: pause, how to play, settings, history (20 rows), hint and map captions', () => {
  full();
  for (const [name, fn, ctxName] of [['pause', Menus.drawPause, 'pause'], ['howto', Menus.drawHowto, 'howto'], ['history', Menus.drawHistory, 'history'], ['settings', Menus.drawSettings, 'settings']]) {
    const { g, calls } = record();
    fn(g);
    check(name, calls, { buttonsFor: ctxName === 'settings' ? undefined : ctxName });
  }
  const hint = record(); Menus.drawHint(hint.g); check('hint', hint.calls);
  const cap = record(); Menus.drawMapCaptions(cap.g, { x: 112, y: 28, w: 736, h: 480 }); check('map captions', cap.calls);
});

test('overflow: the Sanctum with the camera on every node, worst-case numbers, no overlap', async () => {
  const SL = await import('../src/sanctumLayout.js');
  const { TREE } = await import('../src/tree.config.js');
  const { ui } = UI;
  const states = [
    { ranks: {}, embers: 0, banked: 0 },
    { ranks: Object.fromEntries(TREE.map((n) => [n.id, n.costs.length - 1])), embers: 99999999, banked: 99999999 }, // one short of max everywhere
    { ranks: Object.fromEntries(TREE.map((n) => [n.id, n.costs.length])), embers: 99999999, banked: 5 }, // everything maxed
  ];
  const realNotice = S.store.notice;
  const cam0 = SL.clampCam({ x: 0, y: 0 });
  const inside = (c, r) => c.left >= r.x && c.right <= r.x + r.w && c.top >= r.y && c.bottom <= r.y + r.h;
  try {
    for (const [si, st] of states.entries()) {
      for (const blocked of [false, true]) {
        S.store.notice = () => (blocked ? 'Saving is off: progress lasts this session only.' : '');
        S.store.clear();
        Object.assign(S.store.data, { ranks: st.ranks, embers: st.embers });
        ui.banked = st.banked;
        ui.sanctumFrom = 'run';
        for (const z of SL.ZOOMS.keys()) for (const n of TREE) { // every zoom step
          ui.focus = n.id;
          ui.cam = SL.follow({ ...cam0, z }, n.id);
          const rects = SL.sanctumRects(ui.cam);
          for (const sel of [rects.length - 1, rects.findIndex((r) => r.id === n.id)]) {
            ui.sel = sel;
            const { g, calls } = record();
            Menus.drawSanctum(g);
            const name = `sanctum state ${si}${blocked ? ' blocked' : ''} zoom ${z} at ${n.id}`;
            check(name, calls);
            for (const c of calls) {
              for (const r of rects) {
                const v = r.kind === 'node' ? { // a node is drawn clipped to the web: only its visible part counts
                  left: Math.max(r.x, SL.VIEW.x), right: Math.min(r.x + r.w, SL.VIEW.x + SL.VIEW.w), top: Math.max(r.y, SL.VIEW.y), bottom: Math.min(r.y + r.h, SL.VIEW.y + SL.VIEW.h),
                } : { left: r.x, right: r.x + r.w, top: r.y, bottom: r.y + r.h };
                if (v.left >= v.right || v.top >= v.bottom || !overlap(c, v)) continue;
                assert.ok(inside(c, r), `${name}: "${c.text}" crosses the edge of ${r.id}`);
                if (r.kind !== 'node') assert.equal(c.text, r.label, `${name}: "${c.text}" sits on ${r.id}`);
              }
              const tip = SL.TIP;
              if (overlap(c, { left: tip.x, right: tip.x + tip.w, top: tip.y, bottom: tip.y + tip.h })) {
                assert.ok(inside(c, { x: tip.x + 8, y: tip.y, w: tip.w - 16 - 6, h: tip.h }), `${name}: "${c.text}" leaves the tooltip (6 px kept for the slant)`);
              }
              const inWeb = overlap(c, { left: SL.VIEW.x, right: SL.VIEW.x + SL.VIEW.w, top: SL.VIEW.y, bottom: SL.VIEW.y + SL.VIEW.h });
              if (inWeb) assert.ok(inside(c, SL.VIEW), `${name}: "${c.text}" crosses the edge of the web`);
            }
          }
        }
      }
    }
  } finally {
    S.store.notice = realNotice;
    S.store.clear();
    ui.cam = { x: 0, y: 0 };
  }
});

test('the Sanctum layout: web, tooltip, buttons and hint do not overlap; every node is reachable by keyboard', async () => {
  const SL = await import('../src/sanctumLayout.js');
  const fixed = [{ id: 'web', ...SL.VIEW }, { id: 'tooltip', ...SL.TIP }, ...SL.BUTTONS];
  for (const r of fixed) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 960 && r.y + r.h <= 540, `${r.id} on screen`);
  for (let i = 0; i < fixed.length; i++) for (let j = i + 1; j < fixed.length; j++) {
    const a = fixed[i]; const b = fixed[j];
    assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${a.id} overlaps ${b.id}`);
  }
  assert.ok(SL.SANCTUM_HINT_Y + 2 <= 540 && SL.SANCTUM_HINT_Y - 14 >= Math.max(...fixed.map((r) => r.y + r.h)), 'the hint sits under everything');
  assert.ok(Font.measureText(Menus.SANCTUM_HINT, 2) <= 940, 'the hint fits');
  // keyboard: from New run, arrows (with the camera following each node) reach every item
  const cam0 = SL.clampCam({ x: 0, y: 0 });
  const camFor = (id) => (id === 'newrun' || id === 'title' ? cam0 : SL.follow(cam0, id));
  const seen = new Set();
  const queue = ['newrun'];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    const rects = SL.sanctumRects(camFor(id));
    const i = rects.findIndex((r) => r.id === id);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) queue.push(rects[SL.moveSel(rects, i, dx, dy)].id);
  }
  assert.equal(seen.size, SL.sanctumRects(cam0).length, `reached ${seen.size}: missing ${SL.sanctumRects(cam0).map((r) => r.id).filter((x) => !seen.has(x)).join(', ')}`);
});

test('overflow: every pick card (all weapons and upgrades, worst synergy lines) fits inside its card', () => {
  const ids = [...Object.keys(WEAPONS).map((id) => ({ id, kind: 'weapon', d: WEAPONS[id].desc })), ...Object.keys(UPGRADES).map((id) => ({ id, kind: 'upgrade', d: UPGRADES[id].desc }))];
  const names = SYNERGIES.map((s) => s.name);
  for (const c of ids) {
    // the worst case: every synergy name the card could switch on at once, and all of them together
    for (const syn of [[], names.slice(0, 1), names.slice(0, 2), names.slice(0, 3)]) {
      const rows = PL.cardTextRows(c.d, syn);
      for (const r of rows) {
        const w = Font.measureText(r.text, 2);
        assert.ok(w <= PL.CARD_W - 16, `${c.id}: "${r.text}" is ${w} px`);
        assert.ok(r.y + 6 <= PL.CARD_H, `${c.id}: row at y ${r.y} runs past the card bottom (${PL.CARD_H})`);
      }
      for (let i = 1; i < rows.length; i++) assert.ok(rows[i].y - rows[i - 1].y >= 16, `${c.id}: rows ${i - 1} and ${i} are ${rows[i].y - rows[i - 1].y} px apart (caps are 14 px)`);
      assert.ok(rows.length <= 5, `${c.id}: ${rows.length} rows`);
    }
    const name = c.kind === 'weapon' ? WEAPONS[c.id].name : UPGRADES[c.id].name;
    assert.ok(Font.measureText(name, 2) <= PL.CARD_W - 16, `${c.id}: the card name fits`);
  }
  // fixed rows above the effect text: name at 104, sub-label at 122, effect from 150, all 2x
  assert.ok(122 - 104 >= 16 && 150 - 122 >= 16);
});

test('overflow: the pick screen hint wraps to two lines clear of the title and the cards', () => {
  const lines = Font.wrapText('Pick: Click/1-3. The first card is taken when time runs out. Run timer paused.', 600, 2);
  assert.equal(lines.length, 2);
  const lastBaseline = 110 + (lines.length - 1) * 18;
  assert.ok(lastBaseline + 2 < PL.CARD_Y - 3, 'above the card hover frame');
  assert.ok(110 - 14 > 86 + 2, 'below the LEVEL title baseline');
  for (const l of lines) assert.ok(Font.measureText(l, 2) < 900);
});

test('text cache: still capped at 400 entries after a long run of changing strings', () => {
  for (let i = 0; i < 1500; i++) { G.game.time = i * 1.3; G.game.kills = i; R.render(false); }
  assert.ok(R.textCacheSize() <= 400, `cache holds ${R.textCacheSize()}`);
});
