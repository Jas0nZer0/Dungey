// P2: the skill tree config matches design/skill-tree.md, and the buy rules hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const { TREE, NODE, BRANCHES } = await import('../src/tree.config.js');
const T = await import('../src/tree.js');
const { createStore } = await import('../src/storage.js');
const { HOURGLASS } = await import('../src/meta.config.js');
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
  assert.equal(design.length, 41);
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
  const branches = new Set(BRANCHES.map((b) => b.id));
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
  // Every branch is used, and no two nodes share a slot on a tab.
  for (const b of BRANCHES) {
    const slots = T.branchNodes(b.id).map((n) => n.pos.join(','));
    assert.ok(slots.length > 0, b.id);
    assert.equal(new Set(slots).size, slots.length, `${b.id}: overlapping nodes`);
  }
});

test('config: the ids meta.js reads exist, and Hourglass ranks match the timer table', () => {
  assert.equal(NODE.hourglass.costs.length, MAX_HOURGLASS);
  assert.equal(HOURGLASS.length, NODE.hourglass.costs.length + 1);
  assert.equal(NODE.overtime.costs.length, 1);
  assert.equal(NODE.kindling.costs.length, 3);
  assert.deepEqual(rulesFrom({ hourglass: 9, overtime: 1, kindling: 3 }), { timeLimit: 600, overtime: true, emberMul: 1.3 });
});

test('config: only nodes a run reads are live (the rest are Coming soon until P3 to P6)', () => {
  assert.deepEqual(TREE.filter((n) => n.live).map((n) => n.id).sort(), ['hourglass', 'kindling', 'overtime']);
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
  assert.deepEqual(T.missingNeeds('endless', { hourglass: 3 }), ['Floor 5', 'Hourglass IX']);
  assert.deepEqual(T.missingNeeds('relicfinds', { embercaches: 1 }), ['Awakening']);
  assert.deepEqual(T.missingNeeds('tactician', {}), ['Marksman cards or Guardian cards']);
  assert.deepEqual(T.missingNeeds('tactician', { guardian: 1 }), []);
  assert.deepEqual(T.missingNeeds('hourglass', {}), []);
});

test('rules: node states', () => {
  assert.equal(T.nodeState('hourglass', {}, 0), 'short');
  assert.equal(T.nodeState('hourglass', {}, 10), 'available');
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
  s.data.embers = 100;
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
  assert.deepEqual(rulesFrom(s.data.ranks), { timeLimit: 600, overtime: true, emberMul: 1 });
});

test('quips: Hourglass shows the quip of the next rank, the last one once maxed', () => {
  assert.equal(T.quipFor('hourglass', {}), NODE.hourglass.quips[0]);
  assert.equal(T.quipFor('hourglass', { hourglass: 4 }), NODE.hourglass.quips[4]);
  assert.equal(T.quipFor('hourglass', { hourglass: 9 }), NODE.hourglass.quips[8]);
  assert.equal(T.quipFor('toughness', { toughness: 2 }), NODE.toughness.quips[0]);
});
