// Where things sit on the Sanctum (the skill tree screen). Pure, no DOM. Shared by the renderer
// (menus.js) and by mouse and keyboard handling (ui.js), so what is drawn is what is clicked.
//
// The tree is a web: SKILL TREE in the centre, a spoke to a labelled hub per branch, the branch's
// nodes beyond it. Node positions are world pixels from the root (`web` in tree.config.js); the view
// is a window onto that world, moved by `cam` (the world point at the view's centre).
//
//   y   0..40   SANCTUM heading, the ember bank
//   y  44..404  the web (clipped to VIEW)
//   y 412..518  the tooltip (left), New run and Title (right)
//   y 536       the key hint
import { BRANCHES, NODE, TREE, ROOT } from './tree.config.js';
import {
  rankOf, nextCost, nodeState, missingNeeds, quipFor, needsOf, visibility,
} from './tree.js';
import { wrapText, measureText } from './art/font.js';
import { rulesFrom } from './meta.js';
import { HOURGLASS } from './meta.config.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
// A node's current value, shown in its tooltip under the effect (owner, 0.2.0). '' when it has none.
export function nowLine(id, ranks) {
  if (id !== 'hourglass') return '';
  const now = rulesFrom(ranks).timeLimit;
  const next = HOURGLASS[rankOf(ranks, id) + 1];
  return next ? `Run time: ${mmss(now)}. Next: ${mmss(next)}.` : `Run time: ${mmss(now)}.`;
}

export const VIEW = { x: 0, y: 44, w: 960, h: 360 };
export const BOX = { w: 180, h: 50, pad: 14, nameY: 22, subY: 38 }; // node text: the small font at 2x
// Zoom steps (owner, 0.2.0): whole font scales only (the renderer has 2x and 4x), so three fixed steps
// rather than a smooth zoom.
// `s` scales world distances; each step has its own box size and text scale `k` (the small font, so
// capitals are 5k px tall). Zoomed out, boxes show the name only. `cam.z` indexes this (default 1).
export const ZOOMS = [
  { s: 0.7, w: 128, h: 26, k: 2, nameY: 18, subY: null },
  { s: 1, w: BOX.w, h: BOX.h, k: 2, nameY: BOX.nameY, subY: BOX.subY },
  { s: 2, w: 360, h: 100, k: 4, nameY: 44, subY: 76 },
];
export const DEFAULT_ZOOM = 1;
export const zoomOf = (cam) => ZOOMS[cam?.z ?? DEFAULT_ZOOM] ?? ZOOMS[DEFAULT_ZOOM];
export const MYSTERY = '????';
export const TIP = { x: 16, y: 412, w: 696, h: 106, pad: 14, line: 18 };
export const SANCTUM_HINT_Y = 536;
export const BUTTONS = [
  { id: 'newrun', label: 'New run', kind: 'button', x: 728, y: 412, w: 216, h: 40 },
  { id: 'title', label: 'Title', kind: 'button', x: 728, y: 464, w: 216, h: 40 },
];
const MARGIN = 24; // the camera keeps a selected node this far inside the view

// World box of a node.
export function worldBox(id) {
  const [x, y] = NODE[id].web;
  return { x: x - BOX.w / 2, y: y - BOX.h / 2, w: BOX.w, h: BOX.h };
}

// The world rectangle the camera may show: the visible part of the web (all of it when `ranks` is
// omitted), plus a margin.
const visibleNodes = (ranks) => (ranks ? TREE.filter((n) => visibility(n.id, ranks) !== 'hidden') : TREE);
export const hubVisible = (b, ranks) => !ranks || TREE.some((n) => n.branch === b.id && visibility(n.id, ranks) !== 'hidden');
// In world units at zoom step `z` (box and label sizes are screen pixels, so they grow in world units
// as the view zooms out).
export function worldBounds(ranks, z = DEFAULT_ZOOM) {
  const Z = ZOOMS[z];
  const half = (cx, cy, w, h) => ({ x: cx - w / 2, y: cy - h / 2, w, h });
  const boxes = visibleNodes(ranks).map((n) => half(n.web[0], n.web[1], Z.w / Z.s, Z.h / Z.s));
  const m = 40 / Z.s;
  const x0 = Math.min(...boxes.map((b) => b.x)) - m;
  const y0 = Math.min(...boxes.map((b) => b.y)) - m;
  const x1 = Math.max(...boxes.map((b) => b.x + b.w)) + m;
  const y1 = Math.max(...boxes.map((b) => b.y + b.h)) + m;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
export const WORLD = worldBounds();

// Keep the camera where the view stays over the (visible) web; centred on an axis where it is smaller.
// The zoom step is kept.
export function clampCam(cam, ranks) {
  const z = cam.z ?? DEFAULT_ZOOM;
  const { s } = ZOOMS[z];
  const W = ranks ? worldBounds(ranks, z) : worldBounds(undefined, z);
  const fit = (c, lo, size, view) => (size <= view ? lo + size / 2 : Math.max(lo + view / 2, Math.min(lo + size - view / 2, c)));
  const out = { x: fit(cam.x, W.x, W.w, VIEW.w / s), y: fit(cam.y, W.y, W.h, VIEW.h / s) };
  if (cam.z !== undefined) out.z = cam.z;
  return out;
}

// Zoom one step in (dir 1) or out (dir -1), keeping the world point under screen point (px, py) still.
export function zoomCam(cam, dir, px, py, ranks) {
  const z0 = cam.z ?? DEFAULT_ZOOM;
  const z1 = Math.max(0, Math.min(ZOOMS.length - 1, z0 + dir));
  if (z1 === z0) return cam;
  const ox = px - (VIEW.x + VIEW.w / 2);
  const oy = py - (VIEW.y + VIEW.h / 2);
  const wx = cam.x + ox / ZOOMS[z0].s;
  const wy = cam.y + oy / ZOOMS[z0].s;
  return clampCam({ x: wx - ox / ZOOMS[z1].s, y: wy - oy / ZOOMS[z1].s, z: z1 }, ranks);
}

// World to screen for a camera.
export const toScreen = (cam, x, y) => {
  const { s } = zoomOf(cam);
  return [Math.round((x - cam.x) * s + VIEW.x + VIEW.w / 2), Math.round((y - cam.y) * s + VIEW.y + VIEW.h / 2)];
};
// A node's screen box for a camera (its size depends on the zoom step).
export function nodeRect(cam, id) {
  const Z = zoomOf(cam);
  const [cx, cy] = toScreen(cam, ...NODE[id].web);
  return { x: cx - Z.w / 2, y: cy - Z.h / 2, w: Z.w, h: Z.h };
}

const inside = (r, v) => r.x >= v.x && r.y >= v.y && r.x + r.w <= v.x + v.w && r.y + r.h <= v.y + v.h;
const hits = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
export const inView = (x, y) => hits(VIEW, x, y);

// Every selectable thing for a camera: the nodes that are not hidden (screen rects; `full` when wholly
// in view; `vis` 'shown' or 'mystery'), then the buttons. ui.sel indexes this list: it does not change
// with the camera, only when a purchase reveals more of the web. Without `ranks` every node is listed.
export function sanctumRects(cam, ranks) {
  const rects = visibleNodes(ranks).map((n) => {
    const r = nodeRect(cam, n.id);
    const vis = ranks ? visibility(n.id, ranks) : 'shown';
    return { id: n.id, kind: 'node', label: vis === 'mystery' ? MYSTERY : n.name, vis, ...r, full: inside(r, VIEW) };
  });
  return [...rects, ...BUTTONS.map((b) => ({ ...b }))];
}

// The item under a point: nodes only inside the view (a box cut off by the edge is clickable on its
// visible part), buttons anywhere. -1 when nothing.
export function sanctumItemAt(cam, x, y, ranks) {
  const rects = sanctumRects(cam, ranks);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r.kind === 'node' && !inView(x, y)) continue;
    if (hits(r, x, y)) return i;
  }
  return -1;
}

// The camera after selecting node `id`: unchanged if its box is already inside the view (with a
// margin), else moved just enough.
export function follow(cam, id, ranks) {
  const r = nodeRect(cam, id);
  const { s } = zoomOf(cam);
  const v = { x0: VIEW.x + MARGIN, y0: VIEW.y + MARGIN, x1: VIEW.x + VIEW.w - MARGIN, y1: VIEW.y + VIEW.h - MARGIN };
  let dx = 0;
  let dy = 0;
  if (r.x < v.x0) dx = r.x - v.x0; else if (r.x + r.w > v.x1) dx = r.x + r.w - v.x1;
  if (r.y < v.y0) dy = r.y - v.y0; else if (r.y + r.h > v.y1) dy = r.y + r.h - v.y1;
  return clampCam({ ...cam, x: cam.x + dx / s, y: cam.y + dy / s }, ranks);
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

// The first visible node of each branch in config order, for branches with one (Q and E jump between these).
export const branchHeads = (ranks) => BRANCHES.map((b) => TREE.find((n) => n.branch === b.id && (!ranks || visibility(n.id, ranks) !== 'hidden'))?.id).filter(Boolean);

// Lines run like a metro map (owner, 0.2.0): only horizontal, vertical and 45 degree legs. A link from
// a to b is two legs, one diagonal and one straight; `octilinear` puts the diagonal first or last.
export function octilinear(a, b, diagFirst) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.min(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const mid = diagFirst ? [a[0] + sx * d, a[1] + sy * d] : [b[0] - sx * d, b[1] - sy * d];
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  return same(mid, a) || same(mid, b) ? [a, b] : [a, mid, b];
}
// Does segment p0-p1 pass through box r (grown by `g` px)? Liang-Barsky clipping.
export function segHits([x0, y0], [x1, y1], r, g = 3) {
  let t0 = 0; let t1 = 1;
  const dx = x1 - x0; const dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - (r.x - g)], [dx, r.x + r.w + g - x0], [-dy, y0 - (r.y - g)], [dy, r.y + r.h + g - y0]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
// The route for a link: diagonal first unless that runs through a box it does not join, then diagonal
// last; if both do, diagonal first (a test keeps the web free of those). Fixed for the whole web, so a
// purchase never moves a line.
const ROUTES = new Map();
function route(a, b) {
  const key = `${a.join(',')}>${b.join(',')}`;
  if (ROUTES.has(key)) return ROUTES.get(key);
  const ends = (n) => (n.web[0] === a[0] && n.web[1] === a[1]) || (n.web[0] === b[0] && n.web[1] === b[1]);
  const others = TREE.filter((n) => !ends(n)).map((n) => worldBox(n.id));
  const clear = (pts) => pts.slice(1).every((p, i) => others.every((r) => !segHits(pts[i], p, r)));
  const first = octilinear(a, b, true);
  const pts = clear(first) ? first : (clear(octilinear(a, b, false)) ? octilinear(a, b, false) : first);
  ROUTES.set(key, pts);
  return pts;
}

// The web's lines, in world pixels: root to each hub, hub to each node of its branch that needs nothing
// else on that branch, and node to node within a branch. Needs on another branch are only named in the
// tooltip. [{ a: [x, y], b: [x, y], pts: the route's points (a ... b), branch, met }] where `met` is
// true once the line's start is owned. With `fog` true, only lines whose two ends are on the visible web.
export function webLines(ranks, fog = false) {
  const out = [];
  const root = NODE[ROOT].web;
  const rootOwned = rankOf(ranks, ROOT) >= 1;
  const seen = (id) => !fog || visibility(id, ranks) !== 'hidden';
  const line = (a, b, branch, met) => out.push({ a, b, pts: route(a, b), branch, met });
  for (const b of BRANCHES) if (!fog || hubVisible(b, ranks)) line(root, b.hub, b.id, rootOwned);
  for (const n of TREE) {
    if (n.id === ROOT || !seen(n.id)) continue;
    const parents = [...needsOf(n.id), ...(n.any ?? []).map((id) => [id, 1])].filter(([id]) => NODE[id].branch === n.branch);
    if (!parents.length) line(BRANCHES.find((b) => b.id === n.branch).hub, n.web, n.branch, rootOwned);
    for (const [id, r] of parents) if (seen(id)) line(NODE[id].web, n.web, n.branch, rankOf(ranks, id) >= r);
  }
  return out;
}
export const branchColor = (branch) => BRANCHES.find((b) => b.id === branch)?.color ?? '#ffd86b';

// What a node box says under its name: rank on the left, cost or state on the right.
export function nodeLabels(id, ranks, embers) {
  if (visibility(id, ranks) === 'mystery') return { rank: '', right: '', state: 'locked' };
  const n = NODE[id];
  const r = rankOf(ranks, id);
  const s = nodeState(id, ranks, embers);
  const rank = n.costs.length > 1 || r > 0 ? `${r}/${n.costs.length}` : '';
  const right = s === 'maxed' ? 'MAX' : s === 'soon' ? 'SOON' : `${nextCost(id, ranks)}`;
  return { rank, right, state: s };
}

// The tooltip for a node, laid out: [{ text, role, x, y, align, slant }]. Roles: 'name', 'status',
// 'effect', 'now' (the node's current value, if it has one), 'quip', 'footer' (only when something is missing). Everything wraps inside TIP.
export function tooltipLines(id, ranks, embers) {
  const n = NODE[id];
  if (!n) return [];
  const lines = [];
  let row = 0; // lines are laid out by row, then the rows are spread evenly down the box
  if (visibility(id, ranks) === 'mystery') {
    lines.push({ text: MYSTERY, role: 'name', x: TIP.x + TIP.pad, row: 0, align: 'left' });
    lines.push({ text: 'Hidden until you unlock what leads here.', role: 'effect', x: TIP.x + TIP.pad, row: 1, align: 'left' });
    return spread(lines, 2);
  }
  const k = 2;
  const w = TIP.w - TIP.pad * 2;
  const left = TIP.x + TIP.pad;
  const r = rankOf(ranks, id);
  const s = nodeState(id, ranks, embers);
  const cost = nextCost(id, ranks);
  lines.push({ text: n.costs.length > 1 ? `${n.name}  ${r}/${n.costs.length}` : n.name, role: 'name', x: left, row, align: 'left' });
  lines.push({
    text: s === 'maxed' ? 'Maxed' : s === 'soon' ? 'Coming soon' : `Cost: ${cost}`, role: 'status', x: TIP.x + TIP.w - TIP.pad, row, align: 'right',
  });
  row++;
  const effect = wrapText(n.effect, w, k);
  effect.forEach((t) => { lines.push({ text: t, role: 'effect', x: left, row, align: 'left' }); row++; });
  // The current value goes after the effect's last line when it fits there, else on its own line.
  const now = nowLine(id, ranks);
  if (now) {
    const end = left + measureText(effect[effect.length - 1], k) + 16;
    if (end + measureText(now, k) <= left + w) lines.push({ text: now, role: 'now', x: end, row: row - 1, align: 'left' });
    else { lines.push({ text: now, role: 'now', x: left, row, align: 'left' }); row++; }
  }
  for (const t of wrapText(quipFor(id, ranks), w - 8, k)) { lines.push({ text: t, role: 'quip', x: left, row, align: 'left', slant: true }); row++; }
  const missing = missingNeeds(id, ranks);
  let footer = '';
  if ((s === 'locked' || s === 'soon') && missing.length) footer = `Needs: ${missing.join(', ')}`;
  else if (s === 'short') footer = `Need ${cost - embers} more`;
  if (footer) { lines.push({ text: footer, role: 'footer', state: s, x: left, row, align: 'left' }); row++; }
  return spread(lines, row);
}

// Rows spread evenly from top to bottom of the tooltip (owner, 0.2.0): equal gaps above, between and
// below. A row is the 2x main font: 18 px tall, its baseline 14 px below its top.
const ROW_H = 18;
const ROW_ASCENT = 14;
function spread(lines, rows) {
  const gap = (TIP.h - rows * ROW_H) / (rows + 1);
  return lines.map(({ row, ...l }) => ({ ...l, y: Math.round(TIP.y + gap * (row + 1) + ROW_H * row + ROW_ASCENT) }));
}
