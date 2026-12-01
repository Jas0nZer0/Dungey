// The player's build: weapons, upgrades, derived stats, XP and pick offers.
// Pure of the DOM and of game state, so tests and the balance sim can drive it directly.
// Player stats change ONLY here (through picks). Nothing in this file reads floor depth.
import {
  BASE, LIMITS, XP, MAX_BULLET_RADIUS, MAX_BULLET_SPEED,
} from './build.config.js';
import { WEAPONS } from './weapons.config.js';
import { UPGRADES } from './upgrades.config.js';
import { SYNERGIES } from './synergies.config.js';

// One live build per run. `stats` and `active` (synergy ids) are derived and kept in sync.
export const build = {
  weapons: ['bolt'], // owned weapon ids, in pick order
  upgrades: {}, // id -> stacks
  picks: [], // 'w:lance', 'u:power', ... in the order taken (the build fingerprint)
  level: 1,
  xp: 0, // xp towards the next level
  stats: { ...BASE },
  active: [], // ids of active synergies
};

function apply(stats, effects, times = 1) {
  for (const f of effects) {
    if (f.op === 'add') stats[f.stat] += f.value * times;
    else stats[f.stat] *= f.value ** times;
  }
}

// True when `weapons` and `upgrades` meet a synergy's `needs`.
function meets(needs, weapons, upgrades) {
  for (const w of needs.weapons ?? []) if (!weapons.includes(w)) return false;
  for (const [id, n] of Object.entries(needs.upgrades ?? {})) if ((upgrades[id] ?? 0) < n) return false;
  return true;
}

// Stats and active synergies for a loadout. Order: base, upgrades, synergies, then the limits.
export function deriveStats(weapons, upgrades) {
  const stats = { ...BASE };
  for (const [id, n] of Object.entries(upgrades)) apply(stats, UPGRADES[id].effects, n);
  const active = [];
  for (const s of SYNERGIES) {
    if (!meets(s.needs, weapons, upgrades)) continue;
    active.push(s.id);
    apply(stats, s.effects);
  }
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) stats[k] = Math.min(hi, Math.max(lo, stats[k]));
  return { stats, active };
}

function refresh() {
  const d = deriveStats(build.weapons, build.upgrades);
  build.stats = d.stats;
  build.active = d.active;
}

export function resetBuild() {
  build.weapons = ['bolt'];
  build.upgrades = {};
  build.picks = [];
  build.level = 1;
  build.xp = 0;
  refresh();
}

// What a weapon does under the current stats. Projectile weapons give damage, interval, count,
// spread, speed, life, radius and pierce; the orbit weapon gives damage, blades, radius, spin,
// size and hitCd. Bullet radius and speed are clamped so large or fast shots keep colliding.
export function weaponStats(id, stats = build.stats) {
  const w = WEAPONS[id];
  if (w.kind === 'orbit') {
    return {
      kind: 'orbit',
      damage: w.damage * stats.damageMul,
      blades: w.blades + stats.projectiles,
      radius: w.radius,
      spin: w.spin * stats.orbitMul,
      size: w.size,
      hitCd: w.hitCd / stats.fireRateMul,
      color: w.color,
    };
  }
  return {
    kind: 'projectile',
    damage: w.damage * stats.damageMul,
    interval: w.interval / stats.fireRateMul,
    count: w.count + stats.projectiles,
    spread: w.spread,
    speed: Math.min(MAX_BULLET_SPEED, w.speed * stats.speedMul),
    life: w.life * stats.rangeMul,
    radius: Math.min(MAX_BULLET_RADIUS, w.radius * stats.sizeMul),
    pierce: w.pierce + stats.pierce,
    color: w.color,
  };
}

export const stacksOf = (id) => build.upgrades[id] ?? 0;

// Cards the player may be offered now: weapons not yet owned, and upgrades below their max
// whose `needs` weapon is owned. A card is { kind: 'weapon' | 'upgrade', id }.
export function eligibleCards() {
  const out = [];
  for (const [id, w] of Object.entries(WEAPONS)) {
    if (w.card && !build.weapons.includes(id)) out.push({ kind: 'weapon', id, weight: w.weight });
  }
  for (const [id, u] of Object.entries(UPGRADES)) {
    if (stacksOf(id) >= u.max) continue;
    if (u.needs && !build.weapons.includes(u.needs)) continue;
    out.push({ kind: 'upgrade', id, weight: u.weight });
  }
  return out;
}

// Draw up to `n` distinct cards, weighted, using `rng` (a function returning [0, 1)).
export function rollOffer(rng, n = 3) {
  const pool = eligibleCards();
  const out = [];
  while (out.length < n && pool.length) {
    let total = 0;
    for (const c of pool) total += c.weight;
    let roll = rng() * total;
    let i = 0;
    for (; i < pool.length - 1; i++) {
      roll -= pool[i].weight;
      if (roll < 0) break;
    }
    const [c] = pool.splice(i, 1);
    out.push({ kind: c.kind, id: c.id });
  }
  return out;
}

export const cardName = (c) => (c.kind === 'weapon' ? WEAPONS[c.id].name : UPGRADES[c.id].name);
export const cardDesc = (c) => (c.kind === 'weapon' ? WEAPONS[c.id].desc : UPGRADES[c.id].desc);
export const cardTags = (c) => (c.kind === 'weapon' ? ['offense', 'weapon'] : UPGRADES[c.id].tags);
export const cardKey = (c) => `${c.kind === 'weapon' ? 'w' : 'u'}:${c.id}`;

// Take a card. Returns the HP it heals (the caller applies it, capped at the new max HP).
export function applyCard(card) {
  let heal = 0;
  if (card.kind === 'weapon') {
    if (!build.weapons.includes(card.id)) build.weapons.push(card.id);
  } else {
    build.upgrades[card.id] = stacksOf(card.id) + 1;
    heal = UPGRADES[card.id].heal ?? 0;
  }
  build.picks.push(cardKey(card));
  refresh();
  return heal;
}

// Synergies that taking `card` would switch on (names), for the pick screen.
export function synergiesGained(card) {
  const weapons = card.kind === 'weapon' ? [...build.weapons, card.id] : build.weapons;
  const upgrades = card.kind === 'upgrade' ? { ...build.upgrades, [card.id]: stacksOf(card.id) + 1 } : build.upgrades;
  return SYNERGIES.filter((s) => !build.active.includes(s.id) && meets(s.needs, weapons, upgrades)).map((s) => s.name);
}

export const xpForLevel = (level) => Math.round(XP.base * XP.growth ** (level - 1));

// Add xp (already scaled by the caller or not: this applies xpMul). Returns the number of levels gained.
export function addXp(amount) {
  build.xp += amount * build.stats.xpMul;
  let gained = 0;
  while (build.xp >= xpForLevel(build.level)) {
    build.xp -= xpForLevel(build.level);
    build.level++;
    gained++;
  }
  return gained;
}
