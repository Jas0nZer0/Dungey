// Skill tree rules: what a node needs, what its next rank costs, and buying it. Pure functions over
// tree.config.js and a `ranks` map ({ id: rank }); `buy` is the one place that spends embers, through
// the store's buyRank. No DOM, no drawing: the Sanctum screen (menus.js, ui.js) and tests call these.
import { TREE, NODE, ROOT } from './tree.config.js';

export const maxRank = (id) => NODE[id]?.costs.length ?? 0;
const owned = (ranks, id) => {
  const n = ranks?.[id];
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
};
export const rankOf = (ranks, id) => Math.min(owned(ranks, id), maxRank(id));

// Cost of the next rank, or null when maxed (or unknown).
export function nextCost(id, ranks) {
  const n = NODE[id];
  if (!n) return null;
  const r = rankOf(ranks, id);
  return r < n.costs.length ? n.costs[r] : null;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
// "Hourglass III" for a rank need on a node with several ranks, else just the name ("Shooters").
export function needLabel(id, rank = 1) {
  const n = NODE[id];
  const name = n.name.charAt(0) + n.name.slice(1).toLowerCase();
  return n.costs.length > 1 ? `${name} ${ROMAN[rank] ?? rank}` : name;
}

// What a node needs, all of: its own `needs`, or the root when it lists none (and no `any`).
export function needsOf(id) {
  const n = NODE[id];
  if (!n || id === ROOT) return [];
  if (n.needs?.length || n.any?.length) return n.needs ?? [];
  return [[ROOT, 1]];
}

// The needs a node still lacks, as labels: [] when it can be bought (cost aside).
// An `any` group that is unmet shows as one label: "Marksman cards or Guardian cards".
export function missingNeeds(id, ranks) {
  const n = NODE[id];
  if (!n) return [];
  const out = [];
  for (const [need, r] of needsOf(id)) if (rankOf(ranks, need) < r) out.push(needLabel(need, r));
  if (n.any && !n.any.some((a) => rankOf(ranks, a) >= 1)) out.push(n.any.map((a) => needLabel(a)).join(' or '));
  return out;
}

// One of:
//   'maxed'     every rank owned
//   'soon'      not in the game yet (no `live` flag); shown, never bought
//   'locked'    needs unmet
//   'short'     needs met, not enough embers
//   'available' can be bought now
export function nodeState(id, ranks, embers) {
  const n = NODE[id];
  if (!n) return 'locked';
  if (rankOf(ranks, id) >= n.costs.length) return 'maxed';
  if (!n.live) return 'soon';
  if (missingNeeds(id, ranks).length) return 'locked';
  return embers >= nextCost(id, ranks) ? 'available' : 'short';
}

export const canBuy = (id, ranks, embers) => nodeState(id, ranks, embers) === 'available';

// Buy the next rank of `id` with the store's bank. Returns true when a rank was bought (and saved).
export function buy(store, id) {
  const d = store.data;
  if (!canBuy(id, d.ranks, d.embers)) return false;
  return store.buyRank(id, nextCost(id, d.ranks));
}

// Nodes on one Sanctum tab, in config order.
// Floor numbers (HUD, end screen, history) show once the player can leave floor 1 (owner, 0.2.0).
export const floorsShown = (ranks) => rankOf(ranks, 'floor2') >= 1;

export const branchNodes = (branch) => TREE.filter((n) => n.branch === branch);

// The quip to show for a node: the one for the next rank, or the last one once maxed.
export function quipFor(id, ranks) {
  const n = NODE[id];
  const i = Math.min(rankOf(ranks, id), n.costs.length - 1);
  return n.quips[Math.min(i, n.quips.length - 1)];
}

// Fog of war on the web. 'shown': owned, or every need met (buyable now, or "Coming soon" once its
// needs are met). 'mystery': not shown, but one step out from a shown node (below); drawn as ????.
// 'hidden': further out; not drawn at all. The root is always shown.
export function visibility(id, ranks) {
  if (!NODE[id]) return 'hidden';
  const shown = (x) => x === ROOT || rankOf(ranks, x) >= 1 || !missingNeeds(x, ranks).length;
  if (shown(id)) return 'shown';
  // One step out along the web: a need on the node's own branch decides when it has one (so Endless
  // Depths waits for Floor 5, not for Hourglass); otherwise any need does (Boss Lair, via Hourglass).
  const all = [...needsOf(id).map(([p]) => p), ...(NODE[id].any ?? [])];
  const own = all.filter((p) => NODE[p].branch === NODE[id].branch);
  return (own.length ? own : all).some(shown) ? 'mystery' : 'hidden';
}
