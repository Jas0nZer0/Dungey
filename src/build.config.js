// Player build tuning: base stats, hard limits, XP and the pick screen. Plain data.
// The player's stats change only through upgrades (src/upgrades.config.js), never through depth.
import { PLAYER_HP, PLAYER_IFRAMES } from './config.js';

// Stats before any upgrade. Every upgrade and synergy is a list of { stat, op, value } effects on these.
export const BASE = {
  maxHp: PLAYER_HP,
  iframes: PLAYER_IFRAMES, // s of invulnerability after a hit
  damageMul: 1, // all weapons
  fireRateMul: 1, // shots per second for projectile weapons; blade hit rate for the orbit weapon
  projectiles: 0, // extra projectiles per shot (extra blades for the orbit weapon)
  pierce: 0, // extra enemies a projectile passes through
  speedMul: 1, // projectile speed
  rangeMul: 1, // projectile life
  sizeMul: 1, // projectile radius
  moveMul: 1, // player walk speed
  regenRate: 0, // HP per second
  shieldRate: 0, // barrier recharge per second (1 = one full barrier per second)
  healPerKill: 0, // HP per kill
  critChance: 0,
  critMul: 2,
  xpMul: 1,
  knockMul: 1, // enemy knockback per hit
  orbitMul: 1, // orbit weapon spin speed
};

// Derived stats are clamped to [min, max] so no stack of upgrades can break the game.
export const LIMITS = {
  maxHp: [1, 14],
  iframes: [PLAYER_IFRAMES, 2],
  damageMul: [1, 6],
  fireRateMul: [1, 3.5],
  projectiles: [0, 4],
  pierce: [0, 5],
  speedMul: [1, 1.7], // 520 px/s x 1.7 = 884, under MAX_BULLET_SPEED
  rangeMul: [1, 2],
  sizeMul: [1, 2.5],
  moveMul: [1, 1.4],
  regenRate: [0, 0.5],
  shieldRate: [0, 0.3],
  healPerKill: [0, 0.2],
  critChance: [0, 0.75],
  critMul: [2, 4],
  xpMul: [1, 2.5],
  knockMul: [1, 4],
  orbitMul: [1, 2.5],
};

// Collision safety for player projectiles. The spatial hash looks at the 3x3 tiles around a
// bullet, so a bullet radius plus half a body (up to 15 px) must stay within one tile (32 px),
// and one tick of travel must stay under the smallest hit window (the 12 px swarmer plus two
// bullet radii = 18 px at the smallest radius). tests/build.test.mjs checks both limits.
export const MAX_BULLET_RADIUS = 16;
export const MAX_BULLET_SPEED = 900;

// Experience. Every kill drops an orb worth xp by enemy type (minions of a summoner or boss give none, so they
// cannot be farmed); reaching level L + 1 needs round(base x growth^(L - 1)) xp and grants one pick.
// The geometric growth keeps the number of picks bounded however fast a strong build kills.
export const XP = {
  base: 6,
  growth: 1.15,
  byType: { chaser: 1, shooter: 1.5, swarmer: 0.4, tank: 3, summoner: 3, boss: 0 },
  // A kill drops an orb worth the enemy's xp; the player collects it by touching it (xpMul applies then).
  orb: {
    pickupRadius: 16, // px from the player's centre: touching (half the hitbox plus the orb)
    // Orbs inside the run's pull radius (Magnet, meta.config.js MAGNET) drift towards the player...
    pullSpeed: 240, // ...at this px/s (faster than the player walks, so a nearby orb cannot be outrun)
    life: 40, // s before an uncollected orb fades away
    max: 250, // alive at once; past this the oldest orb merges its xp into the newest, so no xp is lost
  },
};

// The pick screen. The world (enemies, spawns, bullets, floor timer) and the run clock and timer
// freeze (0.2.0), so a pick costs no run time and stalling gains nothing. A pick that is not made in `timeLimit` seconds is
// made for the player: the first card.
export const PICK = { options: 3, timeLimit: 8 };

// Barrier absorbs one hit and then grants this many seconds of invulnerability.
export const SHIELD_IFRAMES = 0.5;
