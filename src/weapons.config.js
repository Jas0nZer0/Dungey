// Weapon types. Plain data. The player starts with `bolt`; the others come from pick cards.
// A loadout fires every weapon it owns, all automatically along the aim direction (the orbit
// weapon spins around the player). Upgrades scale them through src/build.js.
import {
  FIRE_INTERVAL, BULLET_SPEED, BULLET_LIFE, BULLET_DAMAGE, BULLET_RADIUS,
} from './config.js';

export const WEAPONS = {
  // The standard weapon (M2 numbers).
  bolt: {
    name: 'Bolt', kind: 'projectile', card: false,
    interval: FIRE_INTERVAL, damage: BULLET_DAMAGE, count: 1, spread: 0.1, speed: BULLET_SPEED,
    life: BULLET_LIFE, radius: BULLET_RADIUS, pierce: 0, color: '#ffe98a',
  },
  // A short-range fan of pellets. Strong up close.
  scatter: {
    name: 'Scattershot', kind: 'projectile', card: true, weight: 6,
    desc: 'A fan of 3 pellets, short range',
    interval: 0.6, damage: 0.8, count: 3, spread: 0.2, speed: 480,
    life: 0.5, radius: 3, pierce: 0, color: '#ffb36b',
  },
  // A slow, heavy spear that passes through a line of enemies.
  lance: {
    name: 'Lance', kind: 'projectile', card: true, weight: 6,
    desc: 'Heavy spear, pierces 3 enemies',
    interval: 0.85, damage: 2.5, count: 1, spread: 0.08, speed: 420,
    life: 1.4, radius: 7, pierce: 3, color: '#9fd8ff',
  },
  // Blades that circle the player and cut whatever they touch (area weapon, uses the spatial hash).
  orbit: {
    name: 'Orbiting Blades', kind: 'orbit', card: true, weight: 6,
    desc: '2 blades circle you and cut what they touch',
    damage: 0.8, blades: 2, radius: 56, spin: 3.4, size: 9, hitCd: 0.4, color: '#d7a8ff',
  },
};
