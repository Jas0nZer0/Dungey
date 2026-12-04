// Where things sit on the Sanctum (the skill tree screen), in view pixels. Pure, no DOM. Shared by the
// renderer (menus.js) and by mouse and keyboard handling (ui.js), so what is drawn is what is clicked.
//
//   y   0..40   SANCTUM heading, the ember bank
//   y  52..82   one tab per branch
//   y  96..316  the branch's nodes: a grid of 4 columns by up to 4 rows (pos in tree.config.js)
//   y 326..466  the tooltip panel for the focused node
//   y 476..516  New run, Title
//   y 534       the key hint
import { VIEW_W } from './config.js';
import { MENU } from './ui.config.js';
import { BRANCHES, NODE } from './tree.config.js';
import {
  branchNodes, rankOf, nextCost, nodeState, missingNeeds, quipFor,
} from './tree.js';
import { wrapText } from './art/font.js';

export const TAB = { y: 52, w: 124, h: 30, gap: 6 };
TAB.x0 = (VIEW_W - (BRANCHES.length * TAB.w + (BRANCHES.length - 1) * TAB.gap)) / 2;
export const NODE_BOX = { x0: 40, y0: 96, w: 200, h: 46, dx: 230, dy: 58 };
export const TIP = { x: 30, y: 326, w: VIEW_W - 60, h: 140, pad: 16, line: 18 };
const BTN_Y = 476;
export const SANCTUM_HINT_Y = 534;
export const BUTTONS = [
  { id: 'newrun', label: 'New run', kind: 'button' },
  { id: 'title', label: 'Title', kind: 'button' },
];

export function nodeRect(n) {
  return { x: NODE_BOX.x0 + n.pos[0] * NODE_BOX.dx, y: NODE_BOX.y0 + n.pos[1] * NODE_BOX.dy, w: NODE_BOX.w, h: NODE_BOX.h };
}

// Every clickable rectangle for the tab `tab` (an index into BRANCHES), in one list: the tabs, the
// tab's nodes, then the buttons. ui.sel indexes this list.
export function sanctumRects(tab) {
  const rects = BRANCHES.map((b, i) => ({
    id: `tab:${b.id}`, kind: 'tab', tab: i, label: b.name, x: TAB.x0 + i * (TAB.w + TAB.gap), y: TAB.y, w: TAB.w, h: TAB.h,
  }));
  for (const n of branchNodes(BRANCHES[tab]?.id)) rects.push({ id: n.id, kind: 'node', label: n.name, ...nodeRect(n) });
  const { w, h } = MENU.button;
  const gap = 20;
  const x0 = (VIEW_W - (BUTTONS.length * w + (BUTTONS.length - 1) * gap)) / 2;
  BUTTONS.forEach((b, i) => rects.push({ ...b, x: x0 + i * (w + gap), y: BTN_Y, w, h }));
  return rects;
}

export function sanctumItemAt(tab, x, y) {
  const rects = sanctumRects(tab);
  return rects.findIndex((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}

// Keyboard: the nearest rectangle in direction (dx, dy) from rects[i]. Items that line up with it
// (overlapping on the other axis) win, nearest first; otherwise the closest by centre distance, with
// sideways distance counting double. Stays put when nothing lies that way.
export function moveSel(rects, i, dx, dy) {
  const a = rects[i];
  const c = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const from = c(a);
  const lined = (r) => (dx ? r.y < a.y + a.h && a.y < r.y + r.h : r.x < a.x + a.w && a.x < r.x + r.w);
  let best = i;
  let bestD = Infinity;
  rects.forEach((r, j) => {
    if (j === i) return;
    const p = c(r);
    const along = (p.x - from.x) * dx + (p.y - from.y) * dy;
    if (along <= 1) return;
    const side = Math.abs((p.x - from.x) * dy) + Math.abs((p.y - from.y) * dx);
    const d = (lined(r) ? 0 : 1e6) + along + side * 2;
    if (d < bestD) { bestD = d; best = j; }
  });
  return best;
}

// Lines between a node and the nodes it needs on the same tab (needs on another tab are listed in the
// tooltip instead). Elbow paths through the gap between columns, drawn behind the boxes.
// [{ from, to, met, pts: [[x, y], ...] }]
export function connectors(branch, ranks) {
  const out = [];
  for (const n of branchNodes(branch)) {
    const parents = [...(n.needs ?? []).map(([id, r]) => [id, r]), ...(n.any ?? []).map((id) => [id, 1])];
    for (const [id, r] of parents) {
      const p = NODE[id];
      if (p.branch !== branch) continue;
      const a = nodeRect(p);
      const b = nodeRect(n);
      const ax = a.x + a.w / 2; const ay = a.y + a.h / 2;
      const bx = b.x + b.w / 2; const by = b.y + b.h / 2;
      const mx = (ax + bx) / 2;
      const pts = ax === bx ? [[ax, ay], [bx, by]] : [[ax, ay], [mx, ay], [mx, by], [bx, by]];
      out.push({ from: id, to: n.id, met: rankOf(ranks, id) >= r, pts });
    }
  }
  return out;
}

// What a node box says under its name: rank on the left, cost or state on the right.
export function nodeLabels(id, ranks, embers) {
  const n = NODE[id];
  const r = rankOf(ranks, id);
  const s = nodeState(id, ranks, embers);
  const rank = n.costs.length > 1 || r > 0 ? `${r}/${n.costs.length}` : '';
  const right = s === 'maxed' ? 'MAX' : s === 'soon' ? 'Soon' : `${nextCost(id, ranks)}`;
  return { rank, right, state: s };
}

// The tooltip for a node, laid out: [{ text, role, x, y, align, slant }]. Roles: 'name', 'status',
// 'effect', 'quip', 'footer'. Everything wraps inside TIP.
export function tooltipLines(id, ranks, embers) {
  const n = NODE[id];
  if (!n) return [];
  const k = 2;
  const w = TIP.w - TIP.pad * 2;
  const left = TIP.x + TIP.pad;
  const r = rankOf(ranks, id);
  const s = nodeState(id, ranks, embers);
  const cost = nextCost(id, ranks);
  const lines = [];
  let y = TIP.y + 26;
  lines.push({ text: n.costs.length > 1 ? `${n.name}   ${r}/${n.costs.length}` : n.name, role: 'name', x: left, y, align: 'left' });
  lines.push({
    text: s === 'maxed' ? 'Maxed' : s === 'soon' ? 'Coming soon' : `Cost ${cost} embers`, role: 'status', x: TIP.x + TIP.w - TIP.pad, y, align: 'right',
  });
  y += TIP.line + 4;
  for (const t of wrapText(n.effect, w, k)) { lines.push({ text: t, role: 'effect', x: left, y, align: 'left' }); y += TIP.line; }
  y += 4;
  for (const t of wrapText(quipFor(id, ranks), w - 8, k)) { lines.push({ text: t, role: 'quip', x: left, y, align: 'left', slant: true }); y += TIP.line; }
  y += 4;
  const footer = {
    maxed: 'Every rank owned.',
    soon: missingNeeds(id, ranks).length ? `Not in the dungeon yet. Needs ${missingNeeds(id, ranks).join(', ')}.` : 'Not in the dungeon yet. It arrives in a later update.',
    locked: `Needs ${missingNeeds(id, ranks).join(', ')}.`,
    short: `${cost - embers} more embers needed.`,
    available: 'Enter or click to buy.',
  }[s];
  lines.push({ text: footer, role: 'footer', state: s, x: left, y, align: 'left' });
  return lines;
}
