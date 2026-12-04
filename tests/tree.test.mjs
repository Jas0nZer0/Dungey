// P2: the skill tree config matches design/skill-tree.md, and the buy rules hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const { TREE, NODE, BRANCHES } = await import('../src/tree.config.js');
const T = await import('../src/tree.js');
const { createStore } = await import('../src/storage.js');
const { HOURGLASS, MAGNET } = await import('../src/meta.config.js');
const { rulesFrom, MAX_HOURGLASS } = await import('../src/meta.js');

// ---------- the design document, parsed ----------
// A node starts with a line "**NAME** (cost-or-ranks[, needs ...][, passive|active])", then one effect
// line, then the quip(s) in *italics* (Hourglass numbers one per rank).
function parseDesign() {
  const md = fs.readFileSync(path.join(root, 'design', 'skill-tree.md'), 'utf8');
  const nodes = [];
  let cur = null;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const h = line.match(/^\*\*([A-Z0-9 ]+)\*\* \((.+)\)$/);
    if (h) {
      cur = { name: h[1], effect: null, quips: [], needs: [], any: [] };
      nodes.push(cur);
      let spec = h[2];
      const ranks = spec.match(/^(\d+) ranks: ([\d /]+)/);
      if (ranks) { cur.costs = ranks[2].split('/').map((s) => Number(s.trim())); assert.equal(cur.costs.length, Number(ranks[1])); spec = spec.slice(ranks[0].length); } else {
        const one = spec.match(/^(\d+)/);
        cur.costs = [Number(one[1])];
        spec = spec.slice(one[0].length);
      }
      const needs = spec.match(/needs ([^,]+)/);
      if (needs) {
        if (/ or /.test(needs[1])) cur.any = needs[1].split(' or ').map((s) => s.trim());
        else cur.needs = needs[1].split(' and ').map((s) => s.trim());
      }
      continue;
    }
    if (!cur) continue;
    if (!line || line === '---' || line.startsWith('#')) { if (line.startsWith('#')) cur = null; continue; }
    const q = line.match(/^(?:\d+\. )?\*(.+)\*$/);
    if (q) cur.quips.push(q[1]);
    else if (cur.effect === null) cur.effect = line;
  }
  return nodes;
}

// "Hourglass IX" -> ['hourglass', 9]; "Marksman" -> ['marksman', 1] (matches MARKSMAN CARDS by prefix).
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
function needOf(text) {
  const m = text.match(/^(.+?)(?: ([IVX]+))?$/);
  const name = m[1].toUpperCase();
  const node = TREE.find((n) => n.name === name) ?? TREE.find((n) => n.name.startsWith(`${name} `));
  assert.ok(node, `need "${text}" names a node`);
  return [node.id, m[2] ? ROMAN[m[2]] : 1];
}

const design = parseDesign();

test('design: the parser found every node in design/skill-tree.md', () => {
  assert.equal(design.length, 45); // 42, plus MAP (owner, 0.2.0), plus FLOOR 6 and FLOOR 7 (T1)
  for (const d of design) {
    assert.ok(d.effect, `${d.name}: effect`);
    assert.ok(d.quips.length >= 1, `${d.name}: quip`);
  }
});

test('config matches the design: names, costs, needs, effect and quips, in the same order', () => {
  assert.deepEqual(TREE.map((n) => n.name).sort(), design.map((d) => d.name).sort());
  for (const d of design) {
    const n = TREE.find((x) => x.name === d.name);
    assert.deepEqual(n.costs, d.costs, `${d.name}: costs`);
    assert.equal(n.effect, d.effect, `${d.name}: effect`);
    assert.deepEqual(n.quips, d.quips, `${d.name}: quips`);
    assert.deepEqual(n.needs ?? [], d.needs.map(needOf), `${d.name}: needs`);
    assert.deepEqual(n.any ?? [], d.any.map((a) => needOf(a)[0]), `${d.name}: any`);
  }
});

test('config: ids are storage-safe and unique, every need points at a real rank, quips fit the ranks', () => {
  const ids = new Set();
  const branches = new Set([...BRANCHES.map((b) => b.id), 'core']);
  for (const n of TREE) {
    assert.match(n.id, /^[a-z][a-z0-9]{0,23}$/, n.id);
    assert.ok(!ids.has(n.id), `duplicate ${n.id}`);
    ids.add(n.id);
    assert.ok(branches.has(n.branch), `${n.id}: branch ${n.branch}`);
    assert.ok(n.quips.length === 1 || n.quips.length === n.costs.length, `${n.id}: one quip, or one per rank`);
    for (const [need, r] of n.needs ?? []) {
      assert.ok(NODE[need], `${n.id} needs unknown ${need}`);
      assert.ok(r >= 1 && r <= NODE[need].costs.length, `${n.id} needs ${need} rank ${r}`);
    }
    for (const a of n.any ?? []) assert.ok(NODE[a], `${n.id} any unknown ${a}`);
    for (const c of n.costs) assert.ok(Number.isInteger(c) && c > 0, `${n.id}: cost ${c}`);
    assert.ok(/^[\x20-\x7e]+$/.test(n.effect + n.quips.join('')), `${n.id}: ASCII only (the pixel font)`);
  }
  for (const b of BRANCHES) assert.ok(T.branchNodes(b.id).length > 0, b.id);
  assert.deepEqual(TREE.filter((n) => n.branch === 'core').map((n) => n.id), ['skilltree']);
});

test('config: the ids meta.js reads exist, and Hourglass ranks match the timer table', () => {
  assert.equal(NODE.hourglass.costs.length, MAX_HOURGLASS);
  assert.equal(HOURGLASS.length, NODE.hourglass.costs.length + 1);
  assert.equal(NODE.overtime.costs.length, 1);
  assert.equal(NODE.kindling.costs.length, 3);
  assert.deepEqual(rulesFrom({ hourglass: 9, overtime: 1, kindling: 3 }), { timeLimit: 600, overtime: true, emberMul: 1.3, map: false, pullRadius: 0 });
  assert.equal(NODE.magnet.costs.length, MAGNET.length - 1);
  assert.deepEqual([0, 1, 2].map((r) => rulesFrom({ magnet: r }).pullRadius), MAGNET);
  assert.equal(rulesFrom({ map: 1 }).map, true);
});

test('config: only nodes a run reads are live (the rest are Coming soon until P3 to P6)', () => {
  assert.deepEqual(TREE.filter((n) => n.live).map((n) => n.id).sort(), ['hourglass', 'kindling', 'magnet', 'map', 'overtime', 'skilltree']);
});

test('config: the tree has no cycles (every node is reachable from nodes with no needs)', () => {
  const ok = new Set();
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of TREE) {
      if (ok.has(n.id)) continue;
      const allMet = (n.needs ?? []).every(([id]) => ok.has(id)) && (!n.any || n.any.some((a) => ok.has(a)));
      if (allMet) { ok.add(n.id); grew = true; }
    }
  }
  assert.equal(ok.size, TREE.length);
});

// ---------- rules ----------

test('rules: next cost walks the ranks, then null once maxed; ranks clamp', () => {
  assert.equal(T.nextCost('hourglass', {}), 10);
  assert.equal(T.nextCost('hourglass', { hourglass: 2 }), 50);
  assert.equal(T.nextCost('hourglass', { hourglass: 9 }), null);
  assert.equal(T.nextCost('hourglass', { hourglass: 40 }), null);
  assert.equal(T.rankOf({ hourglass: 40 }, 'hourglass'), 9);
  assert.equal(T.rankOf({ hourglass: 'x' }, 'hourglass'), 0);
  assert.equal(T.nextCost('nope', {}), null);
});

test('rules: needs with ranks, all-of and any-of, and their labels', () => {
  assert.deepEqual(T.missingNeeds('overtime', { hourglass: 8 }), ['Hourglass IX']);
  assert.deepEqual(T.missingNeeds('overtime', { hourglass: 9 }), []);
  assert.deepEqual(T.missingNeeds('endless', { hourglass: 3 }), ['Floor 7', 'Hourglass IX']);
  assert.deepEqual(T.missingNeeds('relicfinds', { embercaches: 1 }), ['Awakening']);
  assert.deepEqual(T.missingNeeds('tactician', {}), ['Marksman cards or Guardian cards']);
  assert.deepEqual(T.missingNeeds('tactician', { guardian: 1 }), []);
  assert.deepEqual(T.missingNeeds('hourglass', {}), ['Skill tree'], 'a node with no needs needs the root');
  assert.deepEqual(T.missingNeeds('hourglass', { skilltree: 1 }), []);
  assert.deepEqual(T.missingNeeds('skilltree', {}), []);
  assert.deepEqual(T.needsOf('overtime'), [['hourglass', 9]], 'listed needs replace the root');
});

test('rules: node states', () => {
  assert.equal(T.nodeState('skilltree', {}, 4), 'short');
  assert.equal(T.nodeState('skilltree', {}, 5), 'available');
  assert.equal(T.nodeState('hourglass', {}, 1e9), 'locked', 'the root comes first');
  assert.equal(T.nodeState('hourglass', { skilltree: 1 }, 0), 'short');
  assert.equal(T.nodeState('hourglass', { skilltree: 1 }, 10), 'available');
  assert.equal(T.nodeState('hourglass', { hourglass: 9 }, 1e9), 'maxed');
  assert.equal(T.nodeState('overtime', { hourglass: 8 }, 1e9), 'locked');
  assert.equal(T.nodeState('overtime', { hourglass: 9 }, 1499), 'short');
  assert.equal(T.nodeState('overtime', { hourglass: 9 }, 1500), 'available');
  assert.equal(T.nodeState('shooters', {}, 1e9), 'soon', 'not live yet');
  assert.equal(T.nodeState('nope', {}, 1e9), 'locked');
});

test('buy: spends the right cost, saves, and refuses short, locked, soon and maxed', () => {
  const mem = new Map();
  const ls = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const s = createStore({ getStorage: () => ls });
  s.data.embers = 105;
  assert.equal(T.buy(s, 'hourglass'), false, 'needs the root');
  assert.equal(T.buy(s, 'skilltree'), true);
  assert.equal(T.buy(s, 'skilltree'), false, 'one rank');
  assert.equal(T.buy(s, 'overtime'), false, 'locked');
  assert.equal(T.buy(s, 'shooters'), false, 'coming soon');
  assert.equal(T.buy(s, 'hourglass'), true);
  assert.equal(T.buy(s, 'hourglass'), true);
  assert.equal(s.data.embers, 65);
  assert.equal(s.rank('hourglass'), 2);
  assert.equal(T.buy(s, 'hourglass'), true); // 50
  assert.equal(s.data.embers, 15);
  assert.equal(T.buy(s, 'hourglass'), false, 'short: 90 needed');
  assert.equal(s.data.embers, 15);
  const saved = JSON.parse([...mem.values()][0]);
  assert.equal(saved.ranks.hourglass, 3);
  assert.equal(saved.embers, 15);
  s.data.embers = 1e6;
  for (let i = 0; i < 20; i++) T.buy(s, 'hourglass');
  assert.equal(s.rank('hourglass'), 9);
  assert.equal(T.nodeState('hourglass', s.data.ranks, s.data.embers), 'maxed');
  assert.equal(T.buy(s, 'overtime'), true);
  assert.deepEqual(rulesFrom(s.data.ranks), { timeLimit: 600, overtime: true, emberMul: 1, map: false, pullRadius: 0 });
  assert.equal(saved.ranks.skilltree, 1);
});

test('quips: Hourglass shows the quip of the next rank, the last one once maxed', () => {
  assert.equal(T.quipFor('hourglass', {}), NODE.hourglass.quips[0]);
  assert.equal(T.quipFor('hourglass', { hourglass: 4 }), NODE.hourglass.quips[4]);
  assert.equal(T.quipFor('hourglass', { hourglass: 9 }), NODE.hourglass.quips[8]);
  assert.equal(T.quipFor('toughness', { toughness: 2 }), NODE.toughness.quips[0]);
});

// ---------- the web ----------

test('web: no two boxes overlap; lines are metro-style legs that never run through a box they do not join', async () => {
  const L = await import('../src/sanctumLayout.js');
  const boxes = TREE.map((n) => ({ id: n.id, ...L.worldBox(n.id), c: n.web }));
  const pad = 4;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]; const b = boxes[j];
    assert.ok(!(a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad), `${a.id} overlaps ${b.id}`);
  }
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  const lines = L.webLines({});
  for (const l of lines) {
    assert.ok(same(l.pts[0], l.a) && same(l.pts[l.pts.length - 1], l.b), 'a route runs from a to b');
    assert.ok(l.pts.length <= 3, 'two legs at most');
    for (let i = 1; i < l.pts.length; i++) {
      const dx = Math.abs(l.pts[i][0] - l.pts[i - 1][0]); const dy = Math.abs(l.pts[i][1] - l.pts[i - 1][1]);
      assert.ok(dx === 0 || dy === 0 || dx === dy, `leg ${l.pts[i - 1]} to ${l.pts[i]} is horizontal, vertical or 45 degrees`);
      for (const b of boxes) if (!same(b.c, l.a) && !same(b.c, l.b)) assert.ok(!L.segHits(l.pts[i - 1], l.pts[i], b), `line ${l.a} to ${l.b} runs through ${b.id}`);
    }
    assert.ok(BRANCHES.some((b) => b.id === l.branch), 'every line has a branch colour');
  }
  // lines of different branches never share track (they would read as one line in two colours)
  const legs = lines.flatMap((l) => l.pts.slice(1).map((p, i) => ({ a: l.pts[i], b: p, branch: l.branch })));
  const overlapLen = (s, t) => { // length two collinear legs share, else 0
    const d = [s.b[0] - s.a[0], s.b[1] - s.a[1]]; const len = Math.hypot(...d); const u = [d[0] / len, d[1] / len];
    const cross = (p) => (p[0] - s.a[0]) * u[1] - (p[1] - s.a[1]) * u[0];
    if (Math.abs(cross(t.a)) > 0.5 || Math.abs(cross(t.b)) > 0.5) return 0;
    const proj = (p) => (p[0] - s.a[0]) * u[0] + (p[1] - s.a[1]) * u[1];
    const lo = Math.max(0, Math.min(proj(t.a), proj(t.b))); const hi = Math.min(len, Math.max(proj(t.a), proj(t.b)));
    return Math.max(0, hi - lo);
  };
  for (let i = 0; i < legs.length; i++) for (let j = i + 1; j < legs.length; j++) {
    if (legs[i].branch === legs[j].branch) continue;
    assert.ok(overlapLen(legs[i], legs[j]) < 1, `${legs[i].branch} and ${legs[j].branch} share track near ${legs[i].a}`);
  }
  // every node hangs on a line: the root to each branch's junction, and something to every other node
  for (const n of TREE) if (n.id !== 'skilltree') assert.ok(lines.some((l) => same(l.b, n.web)), `${n.id} has a line in`);
  assert.equal(lines.filter((l) => same(l.a, NODE.skilltree.web)).length, BRANCHES.length);
  assert.equal(new Set(BRANCHES.map((b) => b.color)).size, BRANCHES.length, 'seven different colours');
});

test('web: the camera starts on the root, clamps to the web, and follows a selected node into view', async () => {
  const L = await import('../src/sanctumLayout.js');
  const c0 = L.clampCam({ x: 0, y: 0 });
  const root = L.sanctumRects(c0).find((r) => r.id === 'skilltree');
  assert.ok(root.full, 'the root is in view at the start');
  const far = L.clampCam({ x: 1e6, y: -1e6 });
  assert.ok(far.x < 1e6 && far.y > -1e6);
  for (const n of TREE) {
    const cam = L.follow(c0, n.id);
    const r = L.sanctumRects(cam).find((x) => x.id === n.id);
    assert.ok(r.full, `${n.id} in view after follow`);
  }
  const keep = L.follow(c0, 'skilltree');
  assert.deepEqual(keep, c0, 'a node already in view does not move the camera');
});

test('the small font (Sanctum node boxes) has every character the boxes draw', async () => {
  const { SMALL_FONT, FONTS, measureText } = await import('../src/art/font.js');
  const L = await import('../src/sanctumLayout.js');
  const strings = [L.MYSTERY, 'MAX', 'SOON', ...TREE.map((n) => n.name)];
  for (const n of TREE) for (let r = 0; r <= n.costs.length; r++) { strings.push(`${r}/${n.costs.length}`); if (r < n.costs.length) strings.push(String(n.costs[r])); }
  for (const t of strings) for (const ch of t) assert.ok(SMALL_FONT[ch], `small font lacks "${ch}" (in "${t}")`);
  for (const [ch, g] of Object.entries(SMALL_FONT)) {
    assert.equal(g.length, 5, `${ch}: 5 rows`);
    assert.ok(g.every((row) => row.length === g[0].length && /^[#.]+$/.test(row)), `${ch}: even rows`);
  }
  // names and the bottom line fit inside a box with its padding
  for (const n of TREE) assert.ok(measureText(n.name, 2, FONTS.small) <= L.BOX.w - 2 * L.BOX.pad, `${n.name} fits its box`);
  assert.ok(measureText('99/99', 2, FONTS.small) + measureText('9999', 2, FONTS.small) + 12 <= L.BOX.w - 2 * L.BOX.pad);
  assert.ok(L.BOX.nameY - 10 >= 6 && L.BOX.subY - 10 >= L.BOX.nameY + 4 && L.BOX.subY + 2 <= L.BOX.h - 4, 'padding above, between and below the lines');
});

test('fog: a fresh save sees the root and one ring of ????; buying reveals the next ring', () => {
  const vis = (ranks) => Object.fromEntries(TREE.map((n) => [n.id, T.visibility(n.id, ranks)]));
  let v = vis({});
  assert.equal(v.skilltree, 'shown');
  assert.equal(v.hourglass, 'mystery');
  assert.equal(v.toughness, 'mystery');
  assert.equal(v.overtime, 'hidden');
  assert.equal(v.bosslair, 'hidden', 'its only need (Hourglass) is not shown yet');
  v = vis({ skilltree: 1 });
  assert.equal(v.hourglass, 'shown');
  assert.equal(v.shooters, 'shown', 'coming soon nodes show once their needs are met');
  assert.equal(v.overtime, 'mystery');
  assert.equal(v.bosslair, 'mystery');
  assert.equal(v.swarmers, 'mystery');
  assert.equal(v.tanks, 'hidden');
  assert.equal(v.endless, 'hidden', 'its own-branch need (Floor 7) decides, not Hourglass');
  assert.equal(v.borrowedtime, 'mystery', 'one step out from Awakening (shown)');
  assert.equal(T.visibility('borrowedtime', {}), 'hidden', 'before the root, Awakening is ???? itself');
  v = vis({ skilltree: 1, hourglass: 3 });
  assert.equal(v.bosslair, 'shown');
  assert.equal(v.stairs, 'mystery');
  assert.equal(v.overtime, 'mystery', 'needs Hourglass IX: still ????');
  v = vis({ skilltree: 1, marksman: 1 });
  assert.equal(v.tactician, 'shown', 'any-of needs');
  for (const n of TREE) assert.equal(T.visibility(n.id, Object.fromEntries(TREE.map((x) => [x.id, x.costs.length]))), 'shown');
});
