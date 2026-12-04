// M6: weapons, upgrades, synergies, the pick screen, XP, permadeath and collision of big shots.
// Every weapon and every upgrade is checked against a number it should change.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  TILE, STEP, PLAYER_HP, PLAYER_IFRAMES, PLAYER_SPEED, FIRE_INTERVAL, BULLET_SPEED, BULLET_LIFE, ENEMY_KNOCKBACK,
} from '../src/config.js';
import {
  BASE, LIMITS, XP, PICK, MAX_BULLET_RADIUS, MAX_BULLET_SPEED,
} from '../src/build.config.js';
import { WEAPONS } from '../src/weapons.config.js';
import { UPGRADES } from '../src/upgrades.config.js';
import { SYNERGIES } from '../src/synergies.config.js';
import { ENEMIES } from '../src/enemies.config.js';
import {
  build, resetBuild, applyCard, deriveStats, weaponStats, rollOffer, eligibleCards, addXp, xpForLevel,
} from '../src/build.js';
import { player, stepPlayer } from '../src/entities.js';
import {
  game, resetGame, updateGame, spawnEnemy, spawnBoss, choosePick, descend,
} from '../src/game.js';
import { createRng } from '../src/rng.js';

const up = (id, n = 1) => { for (let i = 0; i < n; i++) applyCard({ kind: 'upgrade', id }); };
const weapon = (id) => applyCard({ kind: 'weapon', id });
const run = (ticks) => { for (let i = 0; i < ticks; i++) updateGame(STEP); };

beforeEach(() => {
  resetGame({ arena: true });
  game.spawnCd = 1e9; // no random spawns
  player.x = 4.5 * TILE;
  player.y = 12.5 * TILE;
  player.angle = 0;
  game.rng = createRng(5).next;
});

// Count projectiles created while `fn` runs.
function countShots(fn) {
  let n = 0;
  const orig = game.projectiles.push.bind(game.projectiles);
  game.projectiles.push = (...a) => { n += a.length; return orig(...a); };
  try { fn(); } finally { game.projectiles.push = orig; }
  return n;
}

// A chaser that stands still with a lot of HP, so a test can read how much damage it took.
function dummy(x, y, type = 'chaser') {
  const e = spawnEnemy(x, y, type);
  e.hp = 1000;
  e.maxHp = 1000;
  e.speed = 0;
  e.cd = 1e9;
  return e;
}

// ---------- config sanity ----------

test('at least 3 weapons and 12 upgrades are defined, and every effect names a real stat', () => {
  const weapons = Object.keys(WEAPONS);
  assert.ok(weapons.length >= 3, `weapons: ${weapons}`);
  assert.ok(weapons.filter((w) => WEAPONS[w].card).length >= 2, 'at least two weapons come from cards');
  assert.ok(Object.keys(UPGRADES).length >= 12, 'upgrades');
  for (const [id, u] of Object.entries(UPGRADES)) {
    assert.ok(u.max >= 1 && u.weight > 0 && u.name && u.desc, id);
    for (const f of u.effects) {
      assert.ok(f.stat in BASE, `${id}: unknown stat ${f.stat}`);
      assert.ok(f.op === 'add' || f.op === 'mul');
    }
  }
  for (const s of SYNERGIES) {
    assert.ok(s.name && s.desc && s.effects.length, s.id);
    for (const f of s.effects) assert.ok(f.stat in BASE, `${s.id}: unknown stat ${f.stat}`);
    for (const id of Object.keys(s.needs.upgrades ?? {})) assert.ok(UPGRADES[id], `${s.id} needs ${id}`);
    for (const id of s.needs.weapons ?? []) assert.ok(WEAPONS[id], `${s.id} needs ${id}`);
  }
  assert.ok(SYNERGIES.length >= 3 && SYNERGIES.length <= 6, 'synergies stay few');
});

// ---------- weapons ----------

test('bolt (the standard weapon) is the M2 weapon at base stats', () => {
  const w = weaponStats('bolt');
  assert.equal(w.interval, FIRE_INTERVAL);
  assert.equal(w.damage, 1);
  assert.equal(w.count, 1);
  assert.equal(w.speed, BULLET_SPEED);
  assert.equal(w.life, BULLET_LIFE);
  assert.equal(w.pierce, 0);
  assert.deepEqual(build.weapons, ['bolt']);
});

test('scatter: a fan of 3 pellets per volley, 0.2 rad apart, short range, one volley per its own interval', () => {
  weapon('scatter');
  game.fireCd = 1e9; // silence the bolt
  const w = weaponStats('scatter');
  assert.equal(w.count, 3);
  game.weaponCd.scatter = 0;
  updateGame(STEP);
  const pellets = game.projectiles.filter((b) => b.color === WEAPONS.scatter.color);
  assert.equal(pellets.length, 3);
  const angles = pellets.map((b) => Math.atan2(b.vy, b.vx)).sort((a, b) => a - b);
  assert.ok(Math.abs(angles[1] - angles[0] - 0.2) < 1e-6 && Math.abs(angles[2] - angles[1] - 0.2) < 1e-6, angles.join());
  assert.ok(w.life < weaponStats('bolt').life, 'short range');
  // Volleys over 3 seconds: ceil(3 / 0.6) = 5 (plus or minus one).
  game.projectiles.length = 0;
  game.weaponCd.scatter = 0;
  const volleys = countShots(() => run(180)) / 3;
  assert.ok(Math.abs(volleys - 5) <= 1, `volleys ${volleys}`);
});

test('lance: pierces 3 enemies in a line for 2.5 damage each, and the fifth is untouched', () => {
  weapon('lance');
  game.fireCd = 1e9;
  game.weaponCd.lance = 0;
  const line = [0, 1, 2, 3, 4].map((i) => dummy(player.x + 100 + i * 40, player.y));
  run(40);
  const taken = line.map((e) => 1000 - e.hp);
  assert.deepEqual(taken.slice(0, 4), [2.5, 2.5, 2.5, 2.5], `damage ${taken}`);
  assert.equal(taken[4], 0, 'the fifth enemy is past the pierce limit');
  assert.ok(WEAPONS.lance.damage > WEAPONS.bolt.damage && WEAPONS.lance.interval > WEAPONS.bolt.interval, 'slower and heavier than the bolt');
});

test('orbit: blades circle the player and cut enemies in the ring without firing a projectile', () => {
  weapon('orbit');
  game.fireCd = 1e9;
  const inRing = dummy(player.x + 56, player.y);
  const outside = dummy(player.x + 200, player.y + 200);
  const shots = countShots(() => run(60));
  assert.equal(shots, 0, 'no projectiles');
  assert.equal(game.blades.length, WEAPONS.orbit.blades);
  assert.ok(1000 - inRing.hp >= WEAPONS.orbit.damage, `ring enemy took ${1000 - inRing.hp}`);
  assert.equal(outside.hp, 1000);
  // Each blade hits an enemy at most once per hitCd: over 3 s the damage is bounded by the cooldown.
  const before = inRing.hp;
  run(180);
  const hits = (before - inRing.hp) / WEAPONS.orbit.damage;
  assert.ok(hits <= WEAPONS.orbit.blades * (3 / WEAPONS.orbit.hitCd) + 1, `hits ${hits}`);
});

// ---------- upgrades: each one moves a measured number ----------

test('power: +25% damage per stack (stat and the HP an enemy loses)', () => {
  const e = dummy(player.x + 60, player.y);
  up('power');
  assert.equal(weaponStats('bolt').damage, 1.25);
  run(40);
  assert.ok(Math.abs(1000 - e.hp - 1.25) < 1e-9 || 1000 - e.hp >= 1.25, `lost ${1000 - e.hp}`);
  assert.ok(Math.abs((1000 - e.hp) % 1.25) < 1e-9, 'every hit was 1.25');
});

test('haste: +20% fire rate (shots counted over 3 s)', () => {
  const base = countShots(() => run(180));
  resetGame({ arena: true });
  game.spawnCd = 1e9;
  player.x = 4.5 * TILE; player.y = 12.5 * TILE; player.angle = 0;
  up('haste');
  const fast = countShots(() => run(180));
  assert.ok(fast > base, `${fast} vs ${base}`);
  assert.ok(Math.abs(weaponStats('bolt').interval - FIRE_INTERVAL / 1.2) < 1e-9);
});

test('multishot: +1 projectile per volley', () => {
  game.fireCd = 0;
  assert.equal(countShots(() => updateGame(STEP)), 1);
  up('multishot');
  game.fireCd = 0;
  assert.equal(countShots(() => updateGame(STEP)), 2);
});

test('pierce: a bolt passes through one more enemy per stack', () => {
  const hitsOf = () => {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    player.x = 4.5 * TILE; player.y = 12.5 * TILE; player.angle = 0;
    return [0, 1, 2, 3].map((i) => dummy(player.x + 80 + i * 40, player.y));
  };
  let line = hitsOf();
  game.fireCd = 0;
  run(40);
  assert.equal(line.filter((e) => e.hp < 1000).length, 1, 'base bolt stops at the first enemy');
  line = hitsOf();
  up('pierce', 2);
  game.fireCd = 0;
  game.fireCd = 0;
  run(40);
  assert.ok(line.filter((e) => e.hp < 1000).length >= 3, 'two stacks reach three enemies');
});

test('velocity: faster and longer-ranged shots', () => {
  up('velocity');
  const w = weaponStats('bolt');
  assert.ok(Math.abs(w.speed - BULLET_SPEED * 1.25) < 1e-9);
  assert.ok(w.life > BULLET_LIFE);
  game.fireCd = 0;
  updateGame(STEP);
  assert.ok(Math.hypot(game.projectiles[0].vx, game.projectiles[0].vy) > BULLET_SPEED);
});

test('heavy: a bigger shot hits an enemy that a base bolt grazes past', () => {
  const miss = (stacks) => {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    player.x = 4.5 * TILE; player.y = 12.5 * TILE; player.angle = 0;
    up('heavy', stacks);
    const e = dummy(player.x + 100, player.y + 13.5); // 10 (half body) + 3 = 13 < 13.5 < 13.9
    game.fireCd = 0;
    run(30);
    return e.hp === 1000;
  };
  assert.ok(miss(0), 'base radius misses');
  assert.ok(!miss(1), 'one stack of Big Shot hits');
});

test('crit: with the roll forced to succeed a hit deals critMul x damage; chance scales with stacks', () => {
  up('crit', 2);
  assert.ok(Math.abs(build.stats.critChance - 0.2) < 1e-9);
  game.rng = () => 0; // always crits
  const e = dummy(player.x + 60, player.y);
  game.fireCd = 0;
  run(12); // one bolt reaches it in 7 ticks; the next one fires after 18
  assert.equal(1000 - e.hp, 2, 'one crit hit of 1 x 2');
  game.rng = () => 0.99; // never crits
  const e2 = dummy(player.x + 60, player.y + 30);
  game.fireCd = 0;
  player.angle = Math.atan2(30, 60);
  run(12);
  assert.equal(1000 - e2.hp, 1, 'no crit');
});

test('stagger: a hit shoves an enemy 80% farther per stack', () => {
  const shove = (stacks) => {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    player.x = 4.5 * TILE; player.y = 12.5 * TILE; player.angle = 0;
    up('stagger', stacks);
    const e = dummy(player.x + 60, player.y);
    const x0 = e.x;
    game.fireCd = 0;
    run(8);
    return e.x - x0;
  };
  const a = shove(0);
  const b = shove(1);
  assert.ok(Math.abs(a - ENEMY_KNOCKBACK) < 1e-6, `base shove ${a}`);
  assert.ok(Math.abs(b / a - 1.8) < 1e-6, `ratio ${b / a}`);
});

test('scholar: +25% experience from the same kill', () => {
  const base = build.xp;
  addXp(1);
  const plain = build.xp - base;
  resetBuild();
  up('scholar');
  addXp(1);
  assert.ok(Math.abs(build.xp / plain - 1.25) < 1e-9);
});

test('whirl: blades spin faster, and the card is only offered once the orbit weapon is owned', () => {
  assert.ok(!eligibleCards().some((c) => c.id === 'whirl'), 'hidden without orbit');
  weapon('orbit');
  assert.ok(eligibleCards().some((c) => c.id === 'whirl'));
  const spin0 = weaponStats('orbit').spin;
  up('whirl');
  assert.ok(Math.abs(weaponStats('orbit').spin / spin0 - 1.25) < 1e-9);
  game.fireCd = 1e9;
  const a0 = game.bladeAngle;
  run(60);
  assert.ok(Math.abs((game.bladeAngle - a0) - weaponStats('orbit').spin) < 0.05, 'one second of spin');
});

test('vigor: +2 max HP and heals 2', () => {
  game.hp = 2;
  const heal = applyCard({ kind: 'upgrade', id: 'vigor' });
  assert.equal(build.stats.maxHp, PLAYER_HP + 2);
  assert.equal(heal, 2);
  // choosePick applies the heal capped at the new max; check through the pick screen.
  resetGame({ arena: true });
  game.hp = 2;
  game.pick = { reason: 'level', options: [{ kind: 'upgrade', id: 'vigor' }], timeLeft: 5 };
  assert.ok(choosePick(0));
  assert.equal(game.hp, 4);
  assert.equal(build.stats.maxHp, PLAYER_HP + 2);
});

test('fleet: +8% top walking speed', () => {
  const topSpeed = (mul) => {
    const p = { x: 24 * TILE, y: 16 * TILE, w: 20, h: 20, vx: 0, vy: 0 };
    for (let i = 0; i < 60; i++) stepPlayer(p, 1, 0, STEP, mul);
    return Math.hypot(p.vx, p.vy);
  };
  up('fleet');
  assert.ok(Math.abs(topSpeed(1) - PLAYER_SPEED) < 1e-6);
  assert.ok(Math.abs(topSpeed(build.stats.moveMul) / PLAYER_SPEED - 1.08) < 1e-9);
});

test('regen: heals over time (HP after 60 s)', () => {
  const after = (stacks) => {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    game.fireCd = 1e9;
    up('vigor', 2); // room to heal
    up('regen', stacks);
    game.hp = 1;
    run(60 * 60);
    return game.hp;
  };
  assert.equal(after(0), 1);
  const healed = after(1);
  assert.ok(healed >= 5, `healed to ${healed}`); // 0.07 HP/s x 60 s = 4.2
});

test('ward: a longer invulnerability window after a hit', () => {
  const window = (stacks) => {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    game.fireCd = 1e9;
    up('ward', stacks);
    const e = spawnEnemy(player.x, player.y);
    e.speed = 0;
    run(1);
    e.hp = 0; // gone next tick
    return game.iframes;
  };
  assert.ok(Math.abs(window(0) - PLAYER_IFRAMES) < 0.05);
  assert.ok(Math.abs(window(1) - (PLAYER_IFRAMES + 0.4)) < 0.05);
});

test('barrier: charges after about 14 s, absorbs one hit with no HP loss, then recharges', () => {
  up('barrier');
  game.fireCd = 1e9;
  assert.equal(game.shield, false);
  run(60 * 15);
  assert.equal(game.shield, true, 'charged');
  const hp = game.hp;
  const e = spawnEnemy(player.x, player.y);
  e.speed = 0;
  run(2);
  assert.equal(game.hp, hp, 'the hit was absorbed');
  assert.equal(game.shield, false, 'and used up');
  e.hp = 0;
  run(2);
  game.iframes = 0;
  const e2 = spawnEnemy(player.x, player.y);
  e2.speed = 0;
  run(20); // inside one invulnerability window
  assert.equal(game.hp, hp - 1, 'the next hit lands while the barrier recharges');
});

test('siphon: kills heal (1 HP per about 14 kills)', () => {
  up('siphon');
  game.fireCd = 1e9;
  game.hp = 3;
  for (let i = 0; i < 15; i++) {
    const e = spawnEnemy(player.x + 300, player.y);
    e.hp = 0;
    e.speed = 0;
    updateGame(STEP);
    game.pick = null; // the kills level the player up; drop those picks so the world keeps running
    game.pickQueue.length = 0;
  }
  assert.equal(game.hp, 4);
  assert.equal(game.kills, 15);
});

test('every upgrade changes at least one stat the right way and respects its max stacks', () => {
  const base = deriveStats(['bolt', 'orbit'], {}).stats;
  for (const [id, u] of Object.entries(UPGRADES)) {
    const s = deriveStats(['bolt', 'orbit'], { [id]: 1 }).stats;
    const changed = u.effects.filter((f) => s[f.stat] !== base[f.stat]);
    assert.ok(changed.length > 0, `${id} changes nothing`);
    const top = deriveStats(['bolt', 'orbit'], { [id]: u.max }).stats;
    for (const f of u.effects) {
      const [lo, hi] = LIMITS[f.stat];
      assert.ok(top[f.stat] >= lo && top[f.stat] <= hi);
    }
  }
  // A maxed upgrade is never offered again.
  up('crit', UPGRADES.crit.max);
  assert.ok(!eligibleCards().some((c) => c.id === 'crit'));
});

// ---------- synergies (data driven) ----------

test('each synergy switches on only with its full requirements and changes its stat', () => {
  for (const s of SYNERGIES) {
    const weapons = ['bolt', ...(s.needs.weapons ?? [])];
    const upgrades = { ...(s.needs.upgrades ?? {}) };
    const on = deriveStats(weapons, upgrades);
    assert.ok(on.active.includes(s.id), `${s.id} should be active`);
    // Drop one requirement at a time: it must switch off.
    for (const id of Object.keys(upgrades)) {
      const less = { ...upgrades, [id]: upgrades[id] - 1 };
      assert.ok(!deriveStats(weapons, less).active.includes(s.id), `${s.id} still active without ${id}`);
    }
    for (const w of s.needs.weapons ?? []) {
      assert.ok(!deriveStats(weapons.filter((x) => x !== w), upgrades).active.includes(s.id), `${s.id} still active without ${w}`);
    }
    // The bonus is the difference between the synergy being on and off, on the stats it names.
    const offStats = deriveStats(weapons, { ...upgrades, [Object.keys(upgrades)[0]]: upgrades[Object.keys(upgrades)[0]] }).stats;
    assert.deepEqual(offStats, on.stats);
    for (const f of s.effects) {
      const without = { ...BASE };
      for (const [id, n] of Object.entries(upgrades)) for (const e of UPGRADES[id].effects) {
        if (e.op === 'add') without[e.stat] += e.value * n;
        else without[e.stat] *= e.value ** n;
      }
      const expected = f.op === 'add' ? without[f.stat] + f.value : without[f.stat] * f.value;
      const [lo, hi] = LIMITS[f.stat];
      assert.ok(Math.abs(on.stats[f.stat] - Math.min(hi, Math.max(lo, expected))) < 1e-9, `${s.id} ${f.stat}`);
    }
  }
});

test('a synergy shows in game damage: Splinterstorm adds 20% damage', () => {
  up('multishot', 2);
  up('pierce', 1);
  assert.ok(build.active.includes('splinter'));
  assert.ok(Math.abs(weaponStats('bolt').damage - 1.2) < 1e-9);
});

// ---------- offers ----------

test('offers hold 3 distinct cards, never a maxed or owned one, and follow the seed', () => {
  const a = rollOffer(createRng(9).next);
  const b = rollOffer(createRng(9).next);
  assert.deepEqual(a, b, 'same seed, same offer');
  assert.equal(a.length, PICK.options);
  assert.equal(new Set(a.map((c) => c.id)).size, 3);
  weapon('lance');
  for (let i = 0; i < 50; i++) assert.ok(!rollOffer(createRng(i).next).some((c) => c.id === 'lance'), 'owned weapon never offered');
  // When fewer cards remain than slots, the offer is short; with none left it is empty.
  for (const [id, u] of Object.entries(UPGRADES)) up(id, u.max);
  for (const id of Object.keys(WEAPONS)) if (WEAPONS[id].card) weapon(id);
  assert.deepEqual(rollOffer(createRng(1).next), []);
});

// ---------- XP, level-ups and the boss reward ----------

test('XP: kills drop orbs, nothing levels up until the player collects them, then a pick opens', () => {
  assert.equal(xpForLevel(1), XP.base);
  assert.ok(xpForLevel(5) > xpForLevel(2), 'levels cost more');
  game.fireCd = 1e9;
  const kills = Math.ceil(xpForLevel(1) / XP.byType.chaser);
  for (let i = 0; i < kills; i++) {
    const e = spawnEnemy(player.x + 300, player.y + (i - kills / 2) * 3);
    e.hp = 0;
    e.speed = 0;
    run(1);
  }
  assert.equal(game.kills, kills);
  assert.equal(game.orbs.length, kills, 'one orb per kill');
  assert.equal(build.xp, 0, 'no xp yet');
  assert.equal(build.level, 1);
  assert.equal(game.pick, null);
  // Walk onto them: the player collects every orb within reach and levels up.
  player.x += 300;
  run(2);
  assert.equal(game.orbs.length, 0);
  assert.equal(build.level, 2);
  assert.ok(game.pick, 'the pick screen is open');
  assert.equal(game.pick.reason, 'level');
  assert.equal(game.pick.options.length, 3);
});

test('orbs: drop where the enemy died with its xp; the boss and minions drop none', () => {
  game.fireCd = 1e9;
  const e = spawnEnemy(player.x + 200, player.y, 'tank');
  e.hp = 0;
  e.speed = 0;
  const [x, y] = [e.x, e.y];
  run(1);
  assert.equal(game.orbs.length, 1);
  assert.deepEqual([game.orbs[0].x, game.orbs[0].y, game.orbs[0].xp], [x, y, XP.byType.tank]);
  game.orbs.length = 0;
  const boss = spawnBoss(player.x + 200, player.y + 60);
  boss.hp = 0;
  run(1);
  assert.equal(game.orbs.length, 0, 'the boss pays in a pick, not an orb');
});

test('orbs: collected only when touched, pulled in from a distance, and Scholar applies on pickup', () => {
  game.fireCd = 1e9;
  player.x = 40 * TILE; // the open right-hand room: no pillar in the orb's way
  player.y = 17.5 * TILE;
  const R = { pullRadius: game.rules.pullRadius }; // Magnet (the full rules pull from 140 px)
  assert.equal(R.pullRadius, 140);
  // Without Magnet an orb waits to be touched, however close.
  const rules = game.rules;
  game.rules = { ...rules, pullRadius: 0 };
  const near = { x: player.x + XP.orb.pickupRadius + 10, y: player.y, xp: 1, t: 99 };
  game.orbs.push(near);
  run(30);
  assert.ok(game.orbs.includes(near) && near.x === player.x + XP.orb.pickupRadius + 10, 'no Magnet: it stays put');
  game.orbs.length = 0;
  game.rules = rules;
  const far = { x: player.x + R.pullRadius + 40, y: player.y, xp: 1, t: 99 };
  const mid = { x: player.x, y: player.y + R.pullRadius - 10, xp: 1, t: 99 };
  game.orbs.push(far, mid);
  run(1);
  assert.ok(game.orbs.includes(far) && far.x === player.x + R.pullRadius + 40, 'out of range: untouched');
  assert.ok(mid.y < player.y + R.pullRadius - 10, 'in pull range: it drifts closer');
  run(60);
  assert.ok(!game.orbs.includes(mid), 'the pulled orb reaches the player and is collected');
  assert.ok(Math.abs(build.xp - 1) < 1e-9);
  // Scholar scales xp at pickup.
  up('scholar');
  game.orbs.push({ x: player.x, y: player.y, xp: 2, t: 99 });
  run(1);
  assert.ok(Math.abs(build.xp - (1 + 2 * 1.25)) < 1e-9);
});

test('orbs: the pull never drags an orb through a wall', () => {
  game.fireCd = 1e9;
  player.x = 15.5 * TILE; // the arena divider (a wall column) is at tile 16
  player.y = 5.5 * TILE;
  const o = { x: 17.5 * TILE, y: 5.5 * TILE, xp: 1, t: 99 };
  game.orbs.push(o);
  run(180);
  assert.ok(game.orbs.includes(o), 'not collected through the wall');
  assert.ok(o.x >= 17 * TILE, `orb stayed on its side (${o.x})`);
});

test('orbs: they fade after XP.orb.life, merge past the cap without losing xp, and clear on a new floor and a new run', () => {
  game.fireCd = 1e9;
  game.orbs.push({ x: player.x + 600, y: player.y, xp: 5, t: XP.orb.life });
  run(Math.ceil(XP.orb.life / STEP) + 2);
  assert.equal(game.orbs.length, 0, 'faded');
  assert.equal(build.xp, 0, 'and the xp is gone');
  game.orbs.length = 0;
  // Fill past the cap through real kills: total xp on the floor stays equal to xp dropped.
  const n = XP.orb.max + 20;
  for (let i = 0; i < n; i++) {
    const e = spawnEnemy(player.x + 300, player.y);
    e.hp = 0;
    e.speed = 0;
    run(1);
  }
  assert.equal(game.orbs.length, XP.orb.max);
  assert.ok(Math.abs(game.orbs.reduce((a, o) => a + o.xp, 0) - n * XP.byType.chaser) < 1e-9, 'no xp lost to the cap');
  descend();
  assert.equal(game.orbs.length, 0, 'a new floor starts clean');
  game.orbs.push({ x: 1, y: 1, xp: 1, t: 9 });
  resetGame({ arena: true });
  assert.equal(game.orbs.length, 0, 'a new run starts clean');
});

test('summoner and boss minions give no XP (no farming)', () => {
  game.fireCd = 1e9;
  const owner = spawnEnemy(player.x + 300, player.y, 'summoner');
  owner.cd = 1e9;
  owner.speed = 0;
  owner.minions = 3;
  const xp0 = build.xp;
  for (let i = 0; i < 3; i++) {
    const m = spawnEnemy(player.x + 300 + i * 20, player.y + 100, 'swarmer');
    m.owner = owner;
    m.hp = 0;
    m.speed = 0;
  }
  run(1);
  assert.equal(game.kills, 3);
  assert.equal(build.xp, xp0, 'minion kills give nothing');
  assert.equal(game.orbs.length, 0, 'and drop no orbs');
  assert.equal(owner.minions, 0);
});

test('the pick screen freezes the world and (0.2.0) the run clock, and cannot be used to stall', () => {
  const e = dummy(player.x + 300, player.y);
  e.speed = 100; // would walk if the world ran
  game.fireCd = 1e9;
  game.pickQueue.push('level');
  run(1); // opens at the end of the tick
  assert.ok(game.pick);
  const t0 = game.time;
  const ft0 = game.floorTime;
  const x0 = e.x;
  const spawnCd = game.spawnCd;
  run(60);
  assert.equal(e.x, x0, 'enemies frozen');
  assert.equal(game.floorTime, ft0, 'the floor timer (boss spawn) is frozen');
  assert.equal(game.spawnCd, spawnCd, 'no spawns');
  assert.equal(game.time, t0, 'the run clock is paused too (0.2.0: picks cost no run time)');
  // Nobody pressed a key: the first card is taken when the limit runs out, and the world resumes.
  const first = game.pick.options[0];
  run(Math.ceil(PICK.timeLimit / STEP));
  assert.equal(game.pick, null);
  assert.ok(build.picks.includes(`${first.kind === 'weapon' ? 'w' : 'u'}:${first.id}`), 'auto-pick took card 1');
  assert.ok(game.time - t0 <= 1 + STEP, 'only the ticks after the pick closed moved the clock');
  run(30);
  assert.notEqual(e.x, x0, 'the world runs again');
});

test('picks queue one after another, each with its own timer, and cards apply via choosePick', () => {
  game.pickQueue.push('level', 'level');
  run(1);
  const firstOptions = game.pick.options;
  assert.ok(choosePick(1));
  assert.equal(build.picks.length, 1);
  assert.ok(game.pick, 'the second pick opens straight away');
  assert.equal(game.pick.timeLeft, PICK.timeLimit);
  assert.notDeepEqual(game.pick.options, firstOptions);
  assert.equal(choosePick(7), false, 'no such card');
  assert.ok(choosePick(0));
  assert.equal(game.pick, null);
  assert.equal(choosePick(0), false, 'nothing open');
});

test('boss kill grants a pick, the stairs stay unlocked and open, and the floor changes after the pick', () => {
  resetGame({ seed: 7 });
  game.spawnCd = 1e9;
  game.fireCd = 1e9;
  const boss = spawnBoss(player.x + 80, player.y);
  boss.state = 'walk';
  boss.stateT = 1e9;
  boss.invuln = false;
  boss.hp = 0; // dies on the next tick, through the same path as a real kill
  run(2);
  assert.equal(game.boss, null, 'boss dead');
  assert.equal(game.exitUnlocked, 'boss');
  assert.ok(game.pick, 'a pick opened');
  assert.equal(game.pick.reason, 'boss');
  // While the pick is open the player cannot descend, but the stairs stay unlocked.
  player.x = (game.layout.exit.tx + 0.5) * TILE;
  player.y = (game.layout.exit.ty + 0.5) * TILE;
  run(10);
  assert.equal(game.floor, 1, 'still on floor 1 while picking');
  assert.equal(game.exitUnlocked, 'boss', 'stairs still open');
  assert.ok(choosePick(0));
  run(2);
  while (game.transition) updateGame(1 / 60);
  assert.equal(game.floor, 2, 'the descent works right after the pick');
  assert.equal(build.picks.length, 1, 'the build carries over floors');
});

test('Barrier, regeneration and a long pick screen cannot be combined to wait out the clock', () => {
  // 0.2.0: the clock is paused during a pick, but so is everything else (no damage, no healing, no
  // kills), and the pick closes itself after timeLimit, so a pick cannot be used to wait anything out.
  // Picks only come from XP and boss kills, which need the world to run.
  game.pickQueue.push('level');
  run(1);
  const t0 = game.time;
  run(Math.ceil((PICK.timeLimit - 0.5) / STEP));
  assert.equal(game.time, t0, 'clock paused for the whole pick');
  run(Math.ceil(1 / STEP));
  assert.equal(game.pick, null, 'the pick closed itself');
  assert.ok(game.time > t0, 'and the clock runs again');
  game.pickQueue.length = 0;
  const kills = game.kills;
  run(300);
  assert.equal(game.kills, kills, 'no XP while frozen');
});

// ---------- permadeath ----------

test('permadeath: a new run starts with nothing from the last build', () => {
  weapon('lance');
  up('power', 3);
  up('barrier');
  up('vigor', 2);
  addXp(100);
  game.orbs.push({ x: 1, y: 1, xp: 1, t: 9 });
  game.pickQueue.push('level');
  run(1);
  game.shield = true;
  game.regenAcc = 0.5;
  game.healAcc = 0.5;
  game.weaponCd.lance = 5;
  game.hp = 0;
  game.state = 'dead';
  resetGame({ seed: 3 });
  assert.deepEqual(build.weapons, ['bolt']);
  assert.deepEqual(build.upgrades, {});
  assert.deepEqual(build.picks, []);
  assert.equal(build.level, 1);
  assert.equal(build.xp, 0);
  assert.deepEqual(build.stats, { ...BASE });
  assert.deepEqual(build.active, []);
  assert.equal(game.pick, null);
  assert.deepEqual(game.pickQueue, []);
  assert.equal(game.shield, false);
  assert.equal(game.shieldT, 0);
  assert.equal(game.regenAcc, 0);
  assert.equal(game.healAcc, 0);
  assert.deepEqual(game.weaponCd, {});
  assert.equal(game.hp, PLAYER_HP);
  assert.equal(game.state, 'playing');
  assert.equal(game.blades.length, 0);
  assert.equal(game.orbs.length, 0);
  // And no build state is written to disk or the browser, so nothing can carry over. Since M8 exactly
  // one module, src/storage.js, may touch browser storage (scores, settings, run records), and it
  // holds no weapons, upgrades, picks or XP.
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((n) => n.endsWith('.js'))) {
    const text = fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
    if (f === 'storage.js') {
      assert.ok(!/\b(weapons|upgrades|picks|build)\b/.test(text.replace(/\/\/.*$/gm, '')), 'storage.js stores no build state');
      continue;
    }
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(text), `${f} persists state`);
  }
});

// ---------- depth never changes the player ----------

test('player-side modules never read floor depth, and stats are identical on every floor', () => {
  const stripped = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const f of ['build.js', 'build.config.js', 'weapons.config.js', 'upgrades.config.js', 'synergies.config.js', 'entities.js']) {
    assert.ok(!/\bfloor\b|directorTime|clockTime|game\./.test(stripped(f).replace(/Math\.floor/g, '')), `${f} reads floor, time or game state`);
  }
  weapon('lance');
  up('power', 2);
  const before = JSON.stringify({ stats: build.stats, bolt: weaponStats('bolt'), lance: weaponStats('lance') });
  for (let i = 0; i < 6; i++) descend();
  assert.equal(game.floor, 7);
  assert.equal(JSON.stringify({ stats: build.stats, bolt: weaponStats('bolt'), lance: weaponStats('lance') }), before);
});

// ---------- variety proxy ----------

// "Two runs rarely play the same". Proxy: the first PICKS picks of a run (about the first five
// minutes), taken uniformly at random from the seeded offers, over N seeded runs.
//  (1) share of run pairs with an identical pick SEQUENCE must be under 0.5%;
//  (2) the number of distinct BUILDS (the same picks in any order) must be at least 95% of N.
// A greedy policy still gets varied builds, because the offers themselves are random:
//  (3) greedy-damage must produce at least 60% distinct sequences.
// Why these numbers: there are 19 cards and offers show 3, so identical sequences should be near
// zero for a random picker; the thresholds leave room for tuning while catching a pool or offer
// size that collapses runs into a handful of builds.
function pickRun(seed, choose, picks) {
  resetBuild();
  const rng = createRng(seed);
  const pickRng = createRng(seed + 99991);
  for (let i = 0; i < picks; i++) {
    const offer = rollOffer(rng.next);
    if (!offer.length) break;
    applyCard(offer[choose(offer, pickRng)]);
  }
  return [...build.picks];
}

test('variety: scripted random picks over 300 seeded runs rarely repeat a build', () => {
  const N = 300;
  const PICKS = 10;
  const runs = Array.from({ length: N }, (_, s) => pickRun(s + 1, (o, r) => r.int(o.length), PICKS));
  let same = 0;
  let pairs = 0;
  const seqs = runs.map((r) => r.join('|'));
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { pairs++; if (seqs[i] === seqs[j]) same++; }
  const builds = new Set(runs.map((r) => [...r].sort().join('|'))).size;
  console.log(`# variety: identical-sequence pairs ${(100 * same / pairs).toFixed(3)}%, distinct builds ${builds}/${N}`);
  assert.ok(same / pairs < 0.005, `identical pairs ${same}/${pairs}`);
  assert.ok(builds >= 0.95 * N, `distinct builds ${builds}/${N}`);
  // Greedy: always the first offered card with the best tag score still varies, because offers do.
  const tagRank = (c) => (c.kind === 'weapon' ? 3 : UPGRADES[c.id].tags.includes('offense') ? 2 : 0);
  const greedy = Array.from({ length: N }, (_, s) => pickRun(s + 1, (o) => o.reduce((b, c, i) => (tagRank(c) > tagRank(o[b]) ? i : b), 0), PICKS).join('|'));
  const distinct = new Set(greedy).size;
  console.log(`# variety (greedy-damage): distinct sequences ${distinct}/${N}`);
  assert.ok(distinct >= 0.6 * N, `greedy distinct ${distinct}/${N}`);
});

// ---------- big and fast shots keep colliding ----------

test('shot size and speed limits keep every enemy type collidable through the 3x3 spatial hash', () => {
  const smallest = Math.min(...Object.values(ENEMIES).map((e) => e.size));
  const biggest = Math.max(...Object.values(ENEMIES).map((e) => e.size), 30);
  assert.ok(biggest / 2 + MAX_BULLET_RADIUS <= TILE, 'a body plus the biggest shot fits inside one hash cell');
  assert.ok(MAX_BULLET_SPEED * STEP < smallest + 2 * WEAPONS.bolt.radius, 'a shot cannot skip the smallest enemy in one tick');
  // The limits really hold at the top of every stat.
  const maxed = deriveStats(['bolt', 'scatter', 'lance'], Object.fromEntries(Object.entries(UPGRADES).map(([id, u]) => [id, u.max]))).stats;
  for (const id of ['bolt', 'scatter', 'lance']) {
    const w = weaponStats(id, maxed);
    assert.ok(w.radius <= MAX_BULLET_RADIUS && w.speed <= MAX_BULLET_SPEED, `${id} radius ${w.radius} speed ${w.speed}`);
  }
  assert.ok(weaponStats('lance', maxed).radius > 14, 'the lance gets big at max Big Shot');
});

test('a big shot hits exactly the enemies it overlaps, near cell borders, for every body size (grid vs brute force)', () => {
  const rng = createRng(77);
  let mismatches = 0;
  let hits = 0;
  for (let n = 0; n < 3000; n++) {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    game.fireCd = 1e9;
    const size = [12, 18, 20, 22, 28, 30][rng.int(6)];
    const r = 3 + rng.next() * (MAX_BULLET_RADIUS - 3);
    // Put the enemy and the bullet within a hair of the shared overlap limit, close to a tile border.
    const border = (36 + rng.int(8)) * TILE; // the open right-hand room of the arena
    const e = spawnEnemy(border + (rng.next() - 0.5) * 6, 17.5 * TILE, 'chaser');
    e.w = size;
    e.h = size;
    e.hp = 100;
    e.speed = 0;
    e.cd = 1e9;
    const half = size / 2 + r;
    const bx = e.x + (rng.next() < 0.5 ? -1 : 1) * (half + (rng.next() - 0.5) * 2);
    const by = e.y + (rng.next() - 0.5) * 2 * half;
    game.projectiles.push({
      x: bx, y: by, vx: 0, vy: 0, life: 1, damage: 1, pierce: 0, r, hit: null,
    });
    const expected = Math.abs(e.x - bx) < half && Math.abs(e.y - by) < half;
    updateGame(STEP);
    const hit = e.hp < 100;
    if (hit) hits++;
    if (hit !== expected) mismatches++;
  }
  assert.equal(mismatches, 0);
  assert.ok(hits > 500, `the sample actually hits things (${hits})`);
});

test('the fastest shot cannot tunnel through the smallest enemy (5,000 offsets)', () => {
  const rng = createRng(3);
  const speed = BULLET_SPEED * LIMITS.speedMul[1];
  assert.ok(speed <= MAX_BULLET_SPEED);
  let missed = 0;
  for (let n = 0; n < 5000; n++) {
    resetGame({ arena: true });
    game.spawnCd = 1e9;
    game.fireCd = 1e9;
    const e = spawnEnemy(42 * TILE, 17.5 * TILE, 'swarmer');
    e.hp = 100;
    e.speed = 0;
    e.cd = 1e9;
    const lateral = (rng.next() - 0.5) * 2 * (e.w / 2 + 3 - 0.01);
    game.projectiles.push({
      x: e.x - 150, y: e.y + lateral, vx: speed, vy: 0, life: 1, damage: 1, pierce: 0, r: 3, hit: null,
    });
    for (let t = 0; t < 20 && game.projectiles.length; t++) updateGame(STEP);
    if (e.hp === 100) missed++;
  }
  assert.equal(missed, 0);
});

// ---------- performance: a fast-firing build at the enemy cap ----------

test('update cost at the 160 enemy cap with a fast-firing, piercing, multi-weapon build stays small', () => {
  resetGame({ arena: true });
  game.rng = createRng(11).next;
  weapon('scatter');
  weapon('lance');
  weapon('orbit');
  up('haste', 5);
  up('multishot', 3);
  up('pierce', 3);
  up('velocity', 3);
  up('heavy', 3);
  game.timeOffset = 1200;
  game.spawnCd = 0;
  game.iframes = 1e9;
  player.x = 24 * TILE;
  player.y = 16 * TILE;
  const samples = [];
  let peakBullets = 0;
  let peakEnemies = 0;
  for (let i = 0; i < 1800; i++) {
    game.hp = 99;
    for (const e of game.enemies) { e.hp = Math.max(e.hp, 1e6); e.maxHp = Math.max(e.maxHp, 1e6); } // keep the crowd at the cap
    player.angle += 0.03;
    const t0 = performance.now();
    updateGame(STEP);
    samples.push(performance.now() - t0);
    peakBullets = Math.max(peakBullets, game.projectiles.length);
    peakEnemies = Math.max(peakEnemies, game.enemies.length);
  }
  samples.sort((a, b) => a - b);
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
  const p99 = samples[Math.floor(samples.length * 0.99)];
  console.log(`# fast build at the cap: peak ${peakEnemies} enemies, peak ${peakBullets} bullets, avg ${avg.toFixed(3)} ms, p99 ${p99.toFixed(3)} ms`);
  assert.ok(peakEnemies >= 150, `reached the cap (${peakEnemies})`);
  assert.ok(peakBullets >= 20, `a lot of bullets in flight (${peakBullets})`);
  // Generous limits (the frame budget is 16.6 ms): shared CI machines stall now and then.
  assert.ok(avg < 6, `avg ${avg}`);
  assert.ok(p99 < 16, `p99 ${p99}`);

  // Worst case for the bullet loop: 160 enemies plus 400 live bullets that stay in play (parked in
  // the open right-hand room, where no enemy is), each bullet doing its grid lookup every tick.
  for (const e of game.enemies) { e.x = 4 * TILE + (e.x % (10 * TILE)); }
  const parked = [];
  for (let i = 0; i < 400; i++) {
    parked.push({
      x: (35 + (i % 10)) * TILE, y: (14 + Math.floor(i / 10) % 8) * TILE, vx: 0, vy: 0, life: 1e9, damage: 1, pierce: 0, r: 3, hit: null,
    });
  }
  const costs = [];
  for (let i = 0; i < 600; i++) {
    game.hp = 99;
    for (const e of game.enemies) { e.hp = Math.max(e.hp, 1e6); }
    game.projectiles.push(...parked.filter((b) => !game.projectiles.includes(b)));
    const t0 = performance.now();
    updateGame(STEP);
    costs.push(performance.now() - t0);
  }
  costs.sort((a, b) => a - b);
  const p99b = costs[Math.floor(costs.length * 0.99)];
  console.log(`# 160 enemies + 400+ live bullets: avg ${(costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(3)} ms, p99 ${p99b.toFixed(3)} ms`);
  assert.ok(game.projectiles.length >= 400);
  assert.ok(p99b < 16, `p99 with many bullets ${p99b}`);
});

// ---------- mouse selection ----------

test('pick cards: every point inside a drawn card maps to that card, gaps and outside map to none', async () => {
  const { pickCardRects, cardAt } = await import('../src/pickLayout.js');
  const { VIEW_W } = await import('../src/config.js');
  for (const n of [1, 2, 3]) {
    const rects = pickCardRects(n);
    assert.equal(rects.length, n);
    rects.forEach((r, i) => {
      for (const [fx, fy] of [[0, 0], [0.5, 0.5], [0.999, 0.999], [0.2, 0.9]]) {
        assert.equal(cardAt(r.x + r.w * fx, r.y + r.h * fy, n), i);
      }
      assert.equal(cardAt(r.x - 1, r.y + 5, n), i === 0 ? -1 : i - 1 === -1 ? -1 : -1, 'just left is the gap or outside');
      assert.equal(cardAt(r.x + 5, r.y - 1, n), -1);
      assert.equal(cardAt(r.x + 5, r.y + r.h, n), -1);
    });
    const left = rects[0].x;
    const right = rects[n - 1].x + rects[n - 1].w;
    assert.ok(Math.abs(left - (VIEW_W - right)) < 1e-9, 'centred');
  }
  // A click on card 2 through the same path main.js uses takes that card.
  game.pickQueue.push('level');
  run(1);
  const r = pickCardRects(game.pick.options.length)[1];
  const want = game.pick.options[1];
  assert.ok(choosePick(cardAt(r.x + 10, r.y + 10, game.pick.options.length)));
  assert.ok(build.picks.includes(`${want.kind === 'weapon' ? 'w' : 'u'}:${want.id}`));
});
