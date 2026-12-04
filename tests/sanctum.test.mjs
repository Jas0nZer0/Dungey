// P2: the Sanctum screen. How it is reached, buying, tabs, keyboard and mouse, and the new run it starts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

globalThis.AudioContext = function StubAudioContext() {};
const fake = installFakeCanvas();
const R = await import('../src/render.js');
R.setCanvasFactory(fake.offscreen);
const G = await import('../src/game.js');
const { game } = G;
const UI = await import('../src/ui.js');
const { ui } = UI;
const loop = await import('../src/loop.js');
const { store } = await import('../src/storage.js');
const { mouse, GAME_KEYS } = await import('../src/input.js');
const L = await import('../src/menuLayout.js');
const SL = await import('../src/sanctumLayout.js');
const { TREE } = await import('../src/tree.config.js');
const { HOURGLASS } = await import('../src/meta.config.js');

const press = (...keys) => UI.handleMenuInput(keys, []);
const click = (x, y) => UI.handleMenuInput([], [{ x, y }]);
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const rectOf = (id) => SL.sanctumRects(ui.cam, store.data.ranks).find((r) => r.id === id);
const selected = () => SL.sanctumRects(ui.cam, store.data.ranks)[ui.sel];
// Click a node: first bring it into view the way the keyboard would.
const clickNode = (id) => { ui.cam = SL.follow(ui.cam, id, store.data.ranks); click(...mid(rectOf(id))); };
const ALL = Object.fromEntries(TREE.map((n) => [n.id, n.costs.length])); // everything owned: no fog
const Font = await import('../src/art/font.js');
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const Menus = await import('../src/menus.js');

function fresh(embers = 0, ranks = {}) {
  loop.setPaused(false);
  store.clear();
  store.data.embers = embers;
  Object.assign(store.data.ranks, ranks);
  ui.unlockAll = false;
  ui.cam = { x: 0, y: 0 };
  ui.focus = null;
  mouse.down = false;
  UI.toTitle();
}

test('title: the Sanctum button opens it on the root, with New run selected', () => {
  fresh();
  assert.equal(L.MENUS.title.at(-1).id, 'sanctum');
  const r = L.menuRects('title').find((x) => x.id === 'sanctum');
  click(...mid(r));
  assert.equal(ui.screen, 'sanctum');
  assert.equal(UI.context(), 'sanctum');
  assert.equal(UI.isModal(), true);
  assert.equal(selected().id, 'newrun');
  assert.equal(ui.focus, 'skilltree');
  assert.ok(rectOf('skilltree').full, 'the root is in view');
  assert.equal(ui.sanctumFrom, 'title');
});

test('buying with the mouse: the root first, then Hourglass; short and locked nodes spend nothing', () => {
  fresh(40);
  UI.openSanctum('title');
  clickNode('hourglass');
  assert.equal(store.rank('hourglass'), 0, 'needs the root');
  clickNode('skilltree');
  assert.equal(store.rank('skilltree'), 1);
  assert.equal(store.data.embers, 35);
  clickNode('hourglass');
  clickNode('hourglass');
  assert.equal(store.rank('hourglass'), 2);
  assert.equal(store.data.embers, 0);
  clickNode('hourglass'); // 50 needed
  assert.equal(store.rank('hourglass'), 2);
  clickNode('overtime'); // locked
  assert.equal(store.rank('overtime'), 0);
  assert.equal(ui.focus, 'overtime', 'a click focuses the node even when it cannot be bought');
});

test('coming soon nodes cannot be bought, however many embers', () => {
  fresh(1e6, { skilltree: 1 });
  UI.openSanctum('title');
  clickNode('shooters');
  assert.equal(store.rank('shooters'), 0);
  assert.equal(store.data.embers, 1e6);
});

test('keyboard: arrows move by position and the web follows, Q and E jump branches, Enter buys', () => {
  fresh(15);
  UI.openSanctum('title');
  press('ArrowUp');
  assert.equal(selected().kind, 'node', 'up from New run reaches the web');
  ui.cam = { x: 0, y: 0 };
  ui.focus = 'skilltree';
  UI.openSanctum('title');
  press('e');
  assert.equal(ui.focus, 'hourglass', 'E from the root goes to the first branch (TIME)');
  assert.equal(selected().id, 'hourglass');
  press('q');
  assert.equal(TREE.find((n) => n.id === ui.focus).branch, 'plunder', 'Q wraps to the last branch');
  press('e', 'e');
  assert.equal(TREE.find((n) => n.id === ui.focus).branch, 'horde');
  Object.assign(store.data.ranks, { hourglass: 9, bosslair: 1, stairs: 1, floor2: 1, floor3: 1, floor4: 1, floor5: 1, floor6: 1, floor7: 1 }); // see the whole Depths chain
  press('e');
  assert.equal(ui.focus, 'map', 'MAP heads the Depths branch');
  press('ArrowDown');
  assert.equal(ui.focus, 'bosslair');
  for (let i = 0; i < 8; i++) press('ArrowRight');
  assert.equal(ui.focus, 'endless', 'right along the Depths chain to the end');
  assert.ok(rectOf('endless').full, 'the web scrolled to keep it in view');
  assert.ok(ui.cam.x > 1000);
  store.data.ranks = {};
  ui.cam = { x: 0, y: 0 };
  ui.sel = SL.sanctumRects(ui.cam, store.data.ranks).findIndex((r) => r.id === 'skilltree');
  press('Enter');
  assert.equal(store.rank('skilltree'), 1, 'Enter bought the root');
  assert.equal(selected().id, 'skilltree', 'the selection stays on the node after the web grows');
  press('w');
  assert.equal(selected().kind, 'node');
  assert.ok(GAME_KEYS.has('q') && GAME_KEYS.has('e'), 'Q and E reach the queue');
});

test('mouse: hovering a node focuses it; a drag on empty web pans it, and is clamped', () => {
  fresh(0, ALL);
  UI.openSanctum('title');
  [mouse.x, mouse.y] = mid(rectOf('hourglass'));
  press();
  assert.equal(ui.focus, 'hourglass');
  // empty web: find a point in the view with nothing under it
  let empty = null;
  for (let y = SL.VIEW.y + 4; y < SL.VIEW.y + SL.VIEW.h && !empty; y += 8) for (let x = 4; x < 956 && !empty; x += 8) if (SL.sanctumItemAt(ui.cam, x, y, store.data.ranks) < 0) empty = [x, y];
  assert.ok(empty);
  const cam0 = { ...ui.cam };
  [mouse.x, mouse.y] = empty;
  mouse.down = true;
  click(...empty);
  assert.ok(ui.pan, 'a drag started');
  mouse.x -= 200;
  press();
  assert.equal(ui.cam.x, cam0.x + 200, 'dragging left moves the view right');
  mouse.x -= 100000;
  press();
  assert.equal(ui.cam.x, SL.clampCam({ x: 1e9, y: 0 }, store.data.ranks).x, 'clamped at the edge of the web');
  mouse.down = false;
  press();
  assert.equal(ui.pan, null);
  assert.equal(store.rank('hourglass'), 9, 'panning bought nothing');
  mouse.x = -1; mouse.y = -1;
  press();
});

test('a click on a node cut off by the edge of the web only counts inside the web', () => {
  fresh();
  UI.openSanctum('title');
  ui.cam = SL.clampCam({ x: 0, y: 0 });
  const r = SL.sanctumRects(ui.cam).find((x) => x.kind === 'node' && !x.full && x.y < SL.VIEW.y + SL.VIEW.h && x.y + x.h > SL.VIEW.y + SL.VIEW.h);
  if (!r) return; // nothing straddles the bottom edge at this camera
  const i = SL.sanctumItemAt(ui.cam, r.x + r.w / 2, SL.VIEW.y + SL.VIEW.h + 2);
  assert.notEqual(SL.sanctumRects(ui.cam)[i]?.id, r.id, 'below the web');
  const j = SL.sanctumItemAt(ui.cam, r.x + r.w / 2, SL.VIEW.y + SL.VIEW.h - 2);
  assert.equal(SL.sanctumRects(ui.cam)[j]?.id, r.id, 'inside the web');
});

test('New run uses the ranks bought this visit (the timer follows Hourglass)', () => {
  fresh(100, { skilltree: 1 });
  UI.openSanctum('title');
  clickNode('hourglass');
  clickNode('hourglass');
  click(...mid(rectOf('newrun')));
  assert.equal(ui.screen, null);
  assert.equal(game.state, 'playing');
  assert.equal(game.timeLimit, HOURGLASS[2]);
  assert.equal(loop.isPaused(), false);
});

test('Esc from the Sanctum goes to the title, whose run behind it also has the new ranks', () => {
  fresh(10, { skilltree: 1 });
  UI.openSanctum('title');
  clickNode('hourglass');
  assert.equal(UI.escape(), 'title');
  assert.equal(ui.screen, 'title');
  assert.equal(game.timeLimit, HOURGLASS[1]);
  click(...mid(L.menuRects('title').find((x) => x.id === 'play')));
  assert.equal(ui.screen, 'sanctum', 'a returning player goes through the Sanctum');
  click(...mid(SL.BUTTONS.find((x) => x.id === 'newrun')));
  assert.equal(ui.screen, null);
  assert.equal(game.timeLimit, HOURGLASS[1]);
});

test('Play on the title: straight into a run on a fresh save, the Sanctum once there is a save', () => {
  fresh(0, {});
  store.clear();
  assert.equal(UI.hasSave(), false);
  UI.toTitle();
  click(...mid(L.menuRects('title').find((x) => x.id === 'play')));
  assert.equal(ui.screen, null, 'fresh save: the run starts');
  assert.equal(game.state, 'playing');
  for (const d of [{ runs: [{}] }, { lifetimeEmbers: 3 }, { ranks: { skilltree: 1 } }]) {
    store.clear();
    Object.assign(store.data, d);
    assert.equal(UI.hasSave(), true, JSON.stringify(d));
  }
  UI.toTitle();
  click(...mid(L.menuRects('title').find((x) => x.id === 'play')));
  assert.equal(ui.screen, 'sanctum');
  assert.equal(SL.sanctumRects(ui.cam, store.data.ranks)[ui.sel].id, 'newrun', 'New run is selected, so Enter, Enter starts');
  store.clear();
});

test('end of a run: R, Enter, Space or Esc all lead to the Sanctum, which shows what was banked', () => {
  for (const how of ['esc', 'open']) {
    fresh();
    UI.startPlay();
    game.embers = 12.7;
    G.endRun('death');
    if (how === 'esc') assert.equal(UI.escape(), 'sanctum');
    else UI.openSanctum('run'); // what main.js calls on R, Enter, Space or a click
    assert.equal(ui.screen, 'sanctum');
    assert.equal(ui.sanctumFrom, 'run');
    assert.equal(ui.runRecorded, true);
    assert.equal(ui.banked, 12);
    assert.equal(store.data.embers, 12);
    assert.equal(store.data.runs.length, 1);
    UI.openSanctum('run'); // again: recorded once only
    assert.equal(store.data.runs.length, 1);
    press('r');
    assert.equal(ui.screen, null, 'R in the Sanctum starts the next run');
    assert.equal(game.state, 'playing');
    assert.equal(ui.runRecorded, false);
  }
});

test('Enter, Enter from the end screen is still a quick restart (New run starts selected)', () => {
  fresh();
  UI.startPlay();
  G.endRun('time');
  UI.openSanctum('run');
  press('Enter');
  assert.equal(ui.screen, null);
  assert.equal(game.state, 'playing');
});

test('unlock=all: the Sanctum still works, and runs keep the FULL rules', () => {
  fresh(10, { skilltree: 1 });
  ui.unlockAll = true;
  UI.openSanctum('title');
  clickNode('hourglass');
  assert.equal(store.rank('hourglass'), 1);
  press('r');
  assert.equal(game.timeLimit, 600);
  ui.unlockAll = false;
});

test('render: the web draws with the camera on each node, with a slanted quip, without errors', () => {
  fresh(500, { skilltree: 1, hourglass: 9 });
  UI.openSanctum('run');
  ui.banked = 99;
  R.textScaleAsked(true);
  for (const n of TREE) { ui.focus = n.id; ui.cam = SL.follow(SL.clampCam({ x: 0, y: 0 }), n.id); R.render(false); }
  assert.ok(R.textScaleAsked() >= 2);
  ui.cam = { x: 0, y: 0 };
});

test('main.js: the end screen opens the Sanctum on R, Enter, Space or a click; movement keys do not', async () => {
  const fs = await import('node:fs');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(clicks\.length \|\| presses\.some\(\(k\) => k === 'r' \|\| k === 'Enter' \|\| k === ' '\)\) openSanctum\('run'\);/);
});

test('fog in the Sanctum: hidden nodes cannot be selected or clicked, a ???? node cannot be bought', () => {
  fresh(1000);
  UI.openSanctum('title');
  const ids = SL.sanctumRects(ui.cam, store.data.ranks).filter((r) => r.kind === 'node').map((r) => r.id);
  assert.ok(ids.includes('hourglass') && !ids.includes('overtime'));
  assert.equal(rectOf('hourglass').label, SL.MYSTERY);
  clickNode('hourglass');
  assert.equal(store.rank('hourglass'), 0);
  clickNode('skilltree');
  assert.equal(rectOf('hourglass').label, 'HOURGLASS', 'revealed by the purchase');
  assert.equal(rectOf('overtime').label, SL.MYSTERY, 'the next ring appears as ????');
  assert.deepEqual(SL.tooltipLines('overtime', store.data.ranks, 1000).map((l) => l.text), [SL.MYSTERY, 'Hidden until you unlock what leads here.']);
  // the camera cannot pan out into the hidden web
  const far = SL.clampCam({ x: 1e6, y: 0 }, store.data.ranks);
  assert.ok(far.x < SL.clampCam({ x: 1e6, y: 0 }).x);
});

test('0.2.0 owner pass: Hourglass tooltip shows the current and next run time, on the effect line', async () => {
  const L = await import('../src/sanctumLayout.js');
  assert.equal(L.nowLine('hourglass', {}), 'Run time: 0:20. Next: 0:30.');
  assert.equal(L.nowLine('hourglass', { hourglass: 9 }), 'Run time: 10:00.');
  assert.equal(L.nowLine('kindling', {}), '');
  const lines = L.tooltipLines('hourglass', { skilltree: 1, hourglass: 2 }, 0);
  const eff = lines.find((l) => l.role === 'effect');
  const now = lines.find((l) => l.role === 'now');
  assert.equal(now.text, 'Run time: 0:45. Next: 1:00.');
  assert.equal(now.y, eff.y, 'same line as the effect');
  assert.ok(now.x > eff.x);
});

test('zoom: three steps, boxes never overlap at any step, names fit, and the step survives clamping', () => {
  const Z = SL.ZOOMS;
  assert.equal(Z.length, 3);
  assert.deepEqual(Z.map((z) => z.k), [2, 2, 4], 'whole font scales only');
  for (const [z, step] of Z.entries()) {
    const cam = SL.clampCam({ x: 0, y: 0, z });
    assert.equal(cam.z, z);
    const rects = SL.sanctumRects(cam).filter((r) => r.kind === 'node');
    for (let i = 0; i < rects.length; i++) {
      const a = rects[i];
      assert.ok(Font.measureText(a.label, step.k, Font.FONTS.small) <= a.w - 8, `zoom ${z}: ${a.label} fits its box`);
      for (let j = i + 1; j < rects.length; j++) {
        const b = rects[j];
        const apart = a.x + a.w + 4 <= b.x || b.x + b.w + 4 <= a.x || a.y + a.h + 4 <= b.y || b.y + b.h + 4 <= a.y;
        assert.ok(apart, `zoom ${z}: ${a.id} and ${b.id} overlap`);
      }
    }
  }
});

test('zoom: the world point under the mouse stays put, steps stop at the ends, follow keeps the step', () => {
  const cam = SL.clampCam({ x: 0, y: 0, z: 1 }, ALL);
  const [px, py] = SL.toScreen(cam, ...TREE.find((n) => n.id === 'hourglass').web);
  const inn = SL.zoomCam(cam, 1, px, py, ALL);
  assert.equal(inn.z, 2);
  const [qx, qy] = SL.toScreen(inn, ...TREE.find((n) => n.id === 'hourglass').web);
  assert.ok(Math.abs(qx - px) <= 1 && Math.abs(qy - py) <= 1, 'hourglass stayed under the mouse');
  assert.equal(SL.zoomCam(inn, 1, px, py, ALL), inn, 'no step past the last');
  const out = SL.zoomCam(SL.zoomCam(inn, -1, px, py, ALL), -1, px, py, ALL);
  assert.equal(out.z, 0);
  const far = SL.follow(SL.clampCam({ x: 0, y: 0, z: 2 }, ALL), 'floor4', ALL);
  assert.equal(far.z, 2);
  const r = SL.sanctumRects(far, ALL).find((x) => x.id === 'floor4');
  assert.ok(r.full, 'followed node is wholly in view zoomed in');
});

test('zoom: the wheel and +/- zoom the Sanctum, and the selection keeps its node', () => {
  store.clear();
  store.data.ranks = { ...ALL };
  UI.openSanctum('title');
  UI.ui.cam = { ...UI.ui.cam, z: 1 };
  const id = 'hourglass';
  UI.ui.sel = SL.sanctumRects(UI.ui.cam, ALL).findIndex((r) => r.id === id);
  UI.handleMenuInput(['='], []);
  assert.equal(UI.ui.cam.z, 2);
  assert.equal(SL.sanctumRects(UI.ui.cam, ALL)[UI.ui.sel].id, id);
  UI.handleMenuInput(['-'], []);
  UI.handleMenuInput(['-'], []);
  assert.equal(UI.ui.cam.z, 0);
  assert.ok(GAME_KEYS.has('-') && GAME_KEYS.has('='));
  store.clear();
});

test('tooltip rows are spread evenly from top to bottom of the box', () => {
  for (const [id, ranks] of [['hourglass', { skilltree: 1 }], ['skilltree', {}], ['overtime', { skilltree: 1 }], ['kindling', ALL]]) {
    const ys = [...new Set(SL.tooltipLines(id, ranks, 0).map((l) => l.y))].sort((a, b) => a - b);
    const tops = ys.map((y) => y - 14);
    const gaps = [tops[0] - SL.TIP.y, ...tops.slice(1).map((y, i) => y - (tops[i] + 18)), SL.TIP.y + SL.TIP.h - (tops[tops.length - 1] + 18)];
    assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1, `${id}: gaps ${gaps}`);
    assert.ok(Math.min(...gaps) >= 2, `${id}: room for the wave`);
  }
});

test('the quip waves letter by letter, lined up with the plain line, at most 2 px off it', () => {
  const calls = [];
  const g = { TXT: { size: 16 }, txt: (text, x, y) => calls.push({ text, x, y }) };
  Menus.waveText(g, 'AB CD', 100, 50, 1.3);
  assert.deepEqual(calls.map((c) => c.text), ['A', 'B', 'C', 'D']);
  assert.equal(calls[0].x, 100);
  assert.equal(calls[2].x, 100 + Font.measureText('AB C', 2) - Font.measureText('C', 2));
  assert.ok(calls.every((c) => Math.abs(c.y - 50) <= Menus.WAVE.amp));
  assert.ok(new Set(calls.map((c) => c.y)).size > 1, 'the letters are not all at one height');
});

test('the Body line meets the root level with its centre', () => {
  const body = SL.webLines(ALL).find((l) => l.branch === 'body' && l.a[0] === 0 && l.a[1] === 0);
  assert.ok(body.pts.every((p) => p[1] === 0), 'straight across into the middle of SKILL TREE');
});

test('boxes show four statuses by border colour; tooltips have no "Needs" line', () => {
  assert.deepEqual(['locked', 'soon', 'short', 'available', 'maxed'].map(Menus.boxStatus), ['unavailable', 'unavailable', 'short', 'available', 'maxed']);
  assert.equal(new Set(Object.values(Menus.BOX_STATUS)).size, 4, 'four different colours');
  for (const n of TREE) for (const ranks of [{}, { skilltree: 1 }, ALL]) {
    for (const l of SL.tooltipLines(n.id, ranks, 0)) assert.ok(!/^Needs?\b/.test(l.text), `${n.id}: ${l.text}`);
  }
});

test('tooltip: the cost carries the node state, so a cost the bank cannot pay is drawn red', () => {
  const st = SL.tooltipLines('hourglass', { skilltree: 1 }, 3).find((l) => l.role === 'status');
  assert.equal(st.text, 'Cost: 10');
  assert.equal(st.state, 'short');
  assert.equal(SL.tooltipLines('hourglass', { skilltree: 1 }, 50).find((l) => l.role === 'status').state, 'available');
  assert.match(read('src/menus.js'), /status: l\.state === 'short' \? STATE_COLOR\.short/);
});

test('MAP unlocks the corner map and Tab; without it Tab does nothing', () => {
  G.resetGame({ seed: 5, rules: { ...G.game.rules, map: false } });
  ui.screen = null;
  assert.equal(UI.tab(), false);
  assert.equal(ui.mapOpen, false);
  G.resetGame({ seed: 5, rules: { ...G.game.rules, map: true } });
  assert.equal(UI.tab(), true);
  assert.equal(ui.mapOpen, true);
  ui.mapOpen = false;
  assert.match(read('src/render.js'), /game\.state === 'playing' && game\.rules\.map\) minimap\.draw/);
});

test('HUD: level bar bottom centre at 3x the old width with Level N above; build in a left-middle column; embers have an icon', () => {
  assert.equal(R.LEVEL_BAR.w, 480);
  assert.ok(R.LEVEL_BAR.h > 8);
  const src = read('src/render.js');
  assert.match(src, /txt\(`Level \$\{build\.level\}`, VIEW_W \/ 2, y - 8\)/);
  assert.match(src, /blit\('icon:ember:2'/);
  assert.match(src, /const top = Math\.round\(VIEW_H \/ 2 - \(rows \* BUILD_COL\.step\) \/ 2\)/);
});

test('the Sanctum has one button, New run, as tall as the tooltip beside it; Esc still reaches the title', () => {
  assert.deepEqual(SL.BUTTONS.map((b) => b.id), ['newrun']);
  const b = SL.BUTTONS[0];
  assert.equal(b.y, SL.TIP.y);
  assert.equal(b.h, SL.TIP.h);
  assert.ok(b.x >= SL.TIP.x + SL.TIP.w + 8 && b.x + b.w <= 960 - 8);
  fresh(0, {});
  UI.openSanctum('title');
  assert.equal(UI.escape(), 'title');
});
