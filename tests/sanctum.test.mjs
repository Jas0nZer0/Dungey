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
const { BRANCHES, TREE } = await import('../src/tree.config.js');
const { HOURGLASS } = await import('../src/meta.config.js');

const press = (...keys) => UI.handleMenuInput(keys, []);
const click = (x, y) => UI.handleMenuInput([], [{ x, y }]);
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const rectOf = (id) => SL.sanctumRects(ui.tab).find((r) => r.id === id);
const selected = () => SL.sanctumRects(ui.tab)[ui.sel];

function fresh(embers = 0) {
  loop.setPaused(false);
  store.clear();
  store.data.embers = embers;
  ui.unlockAll = false;
  ui.tab = 0;
  ui.focus = null;
  UI.toTitle();
}

test('title: the Sanctum button opens it, with New run selected and the first node in the tooltip', () => {
  fresh();
  assert.equal(L.MENUS.title.at(-1).id, 'sanctum');
  const r = L.menuRects('title').find((x) => x.id === 'sanctum');
  click(...mid(r));
  assert.equal(ui.screen, 'sanctum');
  assert.equal(UI.context(), 'sanctum');
  assert.equal(UI.isModal(), true);
  assert.equal(selected().id, 'newrun');
  assert.equal(ui.focus, 'hourglass');
  assert.equal(ui.sanctumFrom, 'title');
});

test('buying with the mouse: a click on an available node spends embers and saves the rank', () => {
  fresh(40);
  UI.openSanctum('title');
  click(...mid(rectOf('hourglass')));
  assert.equal(store.rank('hourglass'), 1);
  assert.equal(store.data.embers, 30);
  click(...mid(rectOf('hourglass')));
  assert.equal(store.rank('hourglass'), 2);
  assert.equal(store.data.embers, 5);
  click(...mid(rectOf('hourglass'))); // 50 needed
  assert.equal(store.rank('hourglass'), 2);
  assert.equal(store.data.embers, 5);
  click(...mid(rectOf('overtime'))); // locked
  assert.equal(store.rank('overtime'), 0);
  assert.equal(ui.focus, 'overtime', 'a click focuses the node even when it cannot be bought');
});

test('coming soon nodes cannot be bought, however many embers', () => {
  fresh(1e6);
  UI.openSanctum('title');
  press('e'); // HORDE
  assert.equal(BRANCHES[ui.tab].id, 'horde');
  click(...mid(rectOf('shooters')));
  assert.equal(store.rank('shooters'), 0);
  assert.equal(store.data.embers, 1e6);
});

test('keyboard: Q and E change tab (wrapping), arrows move by position, Enter buys', () => {
  fresh(10);
  UI.openSanctum('title');
  press('q');
  assert.equal(BRANCHES[ui.tab].id, 'plunder', 'Q from the first tab wraps to the last');
  press('e');
  assert.equal(ui.tab, 0);
  assert.equal(selected().id, 'tab:time', 'changing tab selects the tab');
  press('ArrowDown');
  assert.equal(selected().id, 'hourglass', 'down from the TIME tab is Hourglass');
  assert.equal(ui.focus, 'hourglass');
  press('ArrowRight');
  assert.equal(selected().id, 'overtime');
  assert.equal(ui.focus, 'overtime', 'the tooltip follows the selection');
  press('a', 'Enter');
  assert.equal(selected().id, 'hourglass');
  assert.equal(store.rank('hourglass'), 1, 'Enter bought a rank');
  press('ArrowDown');
  assert.equal(selected().kind, 'button', 'down from the last node row reaches the buttons');
  press('ArrowUp', 'ArrowUp');
  assert.equal(selected().kind, 'tab');
  press('ArrowRight');
  const want = selected().tab;
  assert.notEqual(want, 0);
  press('Enter');
  assert.equal(ui.tab, want, 'Enter on a tab shows it');
  assert.ok(GAME_KEYS.has('q') && GAME_KEYS.has('e'), 'Q and E reach the queue');
});

test('mouse: hovering a node focuses it, hovering a tab does not switch tabs', () => {
  fresh();
  UI.openSanctum('title');
  [mouse.x, mouse.y] = mid(rectOf('overtime'));
  press();
  assert.equal(ui.focus, 'overtime');
  [mouse.x, mouse.y] = mid(rectOf('tab:body'));
  press();
  assert.equal(ui.tab, 0);
  assert.equal(ui.focus, 'overtime', 'the tooltip keeps the last node');
  click(...mid(rectOf('tab:body')));
  assert.equal(BRANCHES[ui.tab].id, 'body');
  mouse.x = -1; mouse.y = -1;
  press();
});

test('New run uses the ranks bought this visit (the timer follows Hourglass)', () => {
  fresh(100);
  UI.openSanctum('title');
  click(...mid(rectOf('hourglass')));
  click(...mid(rectOf('hourglass')));
  click(...mid(rectOf('newrun')));
  assert.equal(ui.screen, null);
  assert.equal(game.state, 'playing');
  assert.equal(game.timeLimit, HOURGLASS[2]);
  assert.equal(loop.isPaused(), false);
});

test('Esc from the Sanctum goes to the title, whose run behind it also has the new ranks', () => {
  fresh(10);
  UI.openSanctum('title');
  click(...mid(rectOf('hourglass')));
  assert.equal(UI.escape(), 'title');
  assert.equal(ui.screen, 'title');
  assert.equal(game.timeLimit, HOURGLASS[1]);
  click(...mid(L.menuRects('title').find((x) => x.id === 'play')));
  assert.equal(ui.screen, null);
  assert.equal(game.timeLimit, HOURGLASS[1]);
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
  fresh(10);
  ui.unlockAll = true;
  UI.openSanctum('title');
  click(...mid(rectOf('hourglass')));
  assert.equal(store.rank('hourglass'), 1);
  press('r');
  assert.equal(game.timeLimit, 600);
  ui.unlockAll = false;
});

test('render: every tab draws, with a slanted quip, without errors', () => {
  fresh(500);
  store.data.ranks.hourglass = 9;
  UI.openSanctum('run');
  ui.banked = 99;
  R.textScaleAsked(true);
  for (let t = 0; t < BRANCHES.length; t++) {
    ui.tab = t;
    for (const n of TREE.filter((x) => x.branch === BRANCHES[t].id)) { ui.focus = n.id; R.render(false); }
  }
  assert.ok(R.textScaleAsked() >= 2);
  ui.tab = 0;
});

test('main.js: the end screen opens the Sanctum on R, Enter, Space or a click; movement keys do not', async () => {
  const fs = await import('node:fs');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(clicks\.length \|\| presses\.some\(\(k\) => k === 'r' \|\| k === 'Enter' \|\| k === ' '\)\) openSanctum\('run'\);/);
});
