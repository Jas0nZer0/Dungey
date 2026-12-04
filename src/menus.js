// Drawing for the title, how-to-play, settings and pause screens, the first-run hint and the map
// overlay's captions. All text goes through render.js's pixel font (`txt`), and panels use the
// pick-card 9-slice (`panel`) so the menus look like the pick screen. `g` is the small bundle of
// render.js helpers: { ctx, txt, TXT, fill, panel, VIEW_W, VIEW_H }.
import { menuRects, TRACK } from './menuLayout.js';
import { HOWTO, HOWTO_GOAL, CREDITS, VERSION_LABEL, TEXT } from './ui.config.js';
import { store } from './storage.js';
import { ui, settingValue, currentNotice } from './ui.js';

const GOLD = '#ffd86b';
const TITLE_RUNS = 3; // the full list is on the Run history screen
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

function dim(g, a) {
  g.fill(`rgba(0,0,0,${a})`);
  g.ctx.fillRect(0, 0, g.VIEW_W, g.VIEW_H);
}

function heading(g, text, y, size = TEXT.heading, color = '#fff') {
  g.TXT.align = 'center';
  g.TXT.size = size;
  g.fill(color);
  g.txt(text, g.VIEW_W / 2, y);
}

function button(g, r, selected) {
  g.panel(r.x, r.y, r.w, r.h, selected ? 'panel:1' : 'panel:0'); // the gold trim marks the selection
  if (selected) {
    g.ctx.strokeStyle = GOLD;
    g.ctx.lineWidth = 2;
    g.ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }
  g.TXT.align = 'center';
  g.TXT.size = TEXT.body;
  g.fill(selected ? GOLD : '#fff');
  g.txt(r.label, r.x + r.w / 2, r.y + r.h / 2 + 7);
}

function buttons(g, context) {
  menuRects(context).forEach((r, i) => button(g, r, i === ui.sel));
}

export function drawTitle(g) {
  dim(g, 0.6);
  heading(g, CREDITS, 44, TEXT.small, '#aaa');
  g.TXT.align = 'right';
  g.TXT.size = TEXT.body;
  g.fill('#aaa');
  g.txt(VERSION_LABEL, g.VIEW_W - 16, 28);
  g.TXT.align = 'left';
  g.fill('#ffb347');
  g.txt(`Embers ${store.data.embers}`, 16, 28);
  heading(g, 'DUNGEY', 120, TEXT.title, GOLD);
  heading(g, 'Survive the dungeon. Level up. Find the stairs.', 150, TEXT.small, '#ccc');
  buttons(g, 'title');
  heading(g, 'Arrows or W and S to choose. Enter, Space or a click to select.', 412, TEXT.small, '#999');
  const d = store.data;
  if (d.best.score > 0 || d.runs.length) {
    heading(g, `High score ${d.best.score}    Best time ${clock(d.best.time)}    Most kills ${d.best.kills}`, 442, TEXT.small, '#fff');
    const rows = d.runs.slice(0, TITLE_RUNS);
    g.TXT.size = TEXT.small;
    g.TXT.align = 'center';
    g.fill('#bbb');
    rows.forEach((r, i) => {
      g.txt(`${i + 1}.  Score ${r.score}   ${clock(r.time)}   ${r.kills} kills   floor ${r.floor}${r.overtime ? '   overtime' : ''}`, g.VIEW_W / 2, 468 + i * 20);
    });
  }
  storageNotice(g, 536);
}

export function drawPause(g) {
  dim(g, 0.6);
  heading(g, 'PAUSED', 170, 32);
  buttons(g, 'pause');
  heading(g, 'Esc resumes', 466, TEXT.small, '#999');
}

export function drawHowto(g) {
  dim(g, 0.82);
  heading(g, 'HOW TO PLAY', 64, 32);
  g.TXT.size = TEXT.body;
  HOWTO.forEach((row, i) => {
    const y = 128 + i * 30;
    g.TXT.align = 'right';
    g.fill(GOLD);
    g.txt(row.label, 450, y);
    g.TXT.align = 'left';
    g.fill('#fff');
    g.txt(row.does, 474, y);
  });
  g.fill('#cfd8ff');
  HOWTO_GOAL.forEach((line, i) => heading(g, line, 410 + i * 26, TEXT.small, '#cfd8ff'));
  buttons(g, 'howto');
}

// Every stored run (up to 20), newest first: time, kills, score, floor, overtime, seed.
export const HISTORY_COLS = [
  { key: 'n', title: '#', x: 70 },
  { key: 'time', title: 'TIME', x: 120 },
  { key: 'kills', title: 'KILLS', x: 220 },
  { key: 'score', title: 'SCORE', x: 330 },
  { key: 'floor', title: 'FLOOR', x: 460 },
  { key: 'overtime', title: 'OVERTIME', x: 560 },
  { key: 'seed', title: 'SEED', x: 710 },
];
export function historyRows(runs) {
  return runs.slice(0, 20).map((r, i) => ({
    n: String(i + 1), time: clock(r.time), kills: String(r.kills), score: String(r.score), floor: String(r.floor), overtime: r.overtime ? 'yes' : '-', seed: String(r.seed),
  }));
}
export function drawHistory(g) {
  dim(g, 0.84);
  heading(g, 'RUN HISTORY', 40, 32);
  const runs = store.data.runs;
  const rows = historyRows(runs);
  g.TXT.align = 'left';
  g.TXT.size = TEXT.body;
  if (!rows.length) {
    heading(g, store.notice() ? 'Runs cannot be saved here, so there is no history.' : 'No runs yet. Finish a run and it shows up here.', 230, TEXT.small, '#ccc');
    storageNotice(g, 262);
  } else {
    g.fill(GOLD);
    for (const c of HISTORY_COLS) g.txt(c.title, c.x, 88);
    rows.forEach((row, i) => {
      g.fill(i === 0 ? '#fff' : '#cfd8ff');
      for (const c of HISTORY_COLS) g.txt(row[c.key], c.x, 110 + i * 18);
    });
    storageNotice(g, 470);
  }
  buttons(g, 'history');
}

function storageNotice(g, y) {
  const n = store.notice();
  if (!n) return;
  heading(g, n, y, TEXT.small, '#ffb347');
}

export function drawSettings(g) {
  dim(g, 0.82);
  heading(g, 'SETTINGS', 64, 32);
  menuRects('settings').forEach((r, i) => {
    const selected = i === ui.sel;
    if (r.kind === 'button') { button(g, r, selected); return; }
    if (selected) {
      g.fill('rgba(255,255,255,0.07)');
      g.ctx.fillRect(r.x, r.y, r.w, r.h);
      g.ctx.strokeStyle = GOLD;
      g.ctx.lineWidth = 2;
      g.ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    g.TXT.align = 'left';
    g.TXT.size = TEXT.body;
    g.fill(selected ? GOLD : '#fff');
    g.txt(r.label, r.x + 12, r.y + 24);
    const v = settingValue(r.id);
    if (r.kind === 'slider') {
      const ty = r.y + r.h / 2;
      g.fill('rgba(255,255,255,0.22)');
      g.ctx.fillRect(TRACK.x, ty - 3, TRACK.w, 6);
      g.fill(GOLD);
      g.ctx.fillRect(TRACK.x, ty - 3, TRACK.w * v, 6);
      g.fill('#fff');
      g.ctx.fillRect(Math.round(TRACK.x + TRACK.w * v) - 4, ty - 10, 8, 20);
      g.TXT.align = 'left';
      g.fill('#fff');
      g.txt(`${Math.round(v * 100)}%`, TRACK.x + TRACK.w + 20, r.y + 24);
    } else {
      g.fill(v ? GOLD : '#999');
      g.TXT.align = 'left';
      g.txt(r.id === 'mute' ? (v ? 'Muted' : 'Sound on') : (v ? 'On (F)' : 'Off (F)'), TRACK.x, r.y + 24);
    }
  });
  const msg = currentNotice();
  if (msg) heading(g, msg, 470, TEXT.small, '#ffb347');
  storageNotice(g, 494);
  heading(g, 'Arrows or W and S choose, A and D change, Esc goes back', 524, TEXT.small, '#999');
}

// The controls hint for the first seconds of a first run.
export function drawHint(g) {
  const w = 600;
  const x = (g.VIEW_W - w) / 2;
  const y = 384;
  g.fill('rgba(0,0,0,0.6)');
  g.ctx.fillRect(x, y, w, 62);
  g.TXT.align = 'center';
  g.TXT.size = TEXT.body;
  g.fill('#fff');
  g.txt('Move: WASD or arrows     Aim: mouse', g.VIEW_W / 2, y + 22);
  g.TXT.size = TEXT.body;
  g.fill('#ccc');
  g.txt('Weapons fire on their own.   Tab: map   Esc: pause', g.VIEW_W / 2, y + 48);
}

// Captions around the full map (the map itself is drawn by minimap.js).
export function drawMapCaptions(g, rect) {
  g.TXT.align = 'left';
  g.TXT.size = TEXT.body;
  g.fill(GOLD);
  g.txt('MAP', rect.x - 8, 16);
  g.TXT.align = 'center';
  g.TXT.size = TEXT.body;
  g.fill('#ccc');
  g.txt('Tab or Esc closes the map. The game keeps running.', g.VIEW_W / 2, rect.y + rect.h + 22);
}
