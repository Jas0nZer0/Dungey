// Upgrades. Plain data: edit numbers to tune, no code changes.
// An upgrade has `max` stacks; each stack applies its `effects` once:
//   { stat, op: 'add', value }  adds value per stack
//   { stat, op: 'mul', value }  multiplies by value per stack
// `heal` HP is restored when the upgrade is taken. `needs` hides the card until the loadout has
// that weapon. `tags` are for the scripted policies in scripts/sim-lib.mjs ('offense', 'defense').
// `weight` is how often the card is offered relative to the others.
export const UPGRADES = {
  power: {
    name: 'Heavy Rounds', desc: '+25% damage', max: 6, weight: 10, tags: ['offense'],
    effects: [{ stat: 'damageMul', op: 'mul', value: 1.25 }],
  },
  haste: {
    name: 'Quick Hands', desc: '+20% fire rate', max: 5, weight: 10, tags: ['offense'],
    effects: [{ stat: 'fireRateMul', op: 'mul', value: 1.2 }],
  },
  multishot: {
    name: 'Twin Shot', desc: '+1 projectile per shot', max: 3, weight: 7, tags: ['offense'],
    effects: [{ stat: 'projectiles', op: 'add', value: 1 }],
  },
  pierce: {
    name: 'Piercing', desc: 'Shots pass through 1 more enemy', max: 3, weight: 7, tags: ['offense'],
    effects: [{ stat: 'pierce', op: 'add', value: 1 }],
  },
  velocity: {
    name: 'Swift Bolts', desc: '+25% shot speed, +15% range', max: 3, weight: 6, tags: ['offense'],
    effects: [{ stat: 'speedMul', op: 'mul', value: 1.25 }, { stat: 'rangeMul', op: 'mul', value: 1.15 }],
  },
  heavy: {
    name: 'Big Shot', desc: '+30% shot size', max: 3, weight: 5, tags: ['offense'],
    effects: [{ stat: 'sizeMul', op: 'mul', value: 1.3 }],
  },
  crit: {
    name: 'Keen Eye', desc: '+10% crit chance (x2 damage)', max: 4, weight: 7, tags: ['offense'],
    effects: [{ stat: 'critChance', op: 'add', value: 0.1 }],
  },
  stagger: {
    name: 'Stagger', desc: 'Hits knock enemies back 80% farther', max: 3, weight: 5, tags: ['utility'],
    effects: [{ stat: 'knockMul', op: 'mul', value: 1.8 }],
  },
  scholar: {
    name: 'Scholar', desc: '+25% experience', max: 3, weight: 5, tags: ['utility'],
    effects: [{ stat: 'xpMul', op: 'mul', value: 1.25 }],
  },
  whirl: {
    name: 'Whirlwind', desc: 'Blades spin 25% faster', max: 3, weight: 6, tags: ['offense'], needs: 'orbit',
    effects: [{ stat: 'orbitMul', op: 'mul', value: 1.25 }],
  },
  vigor: {
    name: 'Vitality', desc: '+2 max HP, heal 2', max: 4, weight: 9, tags: ['defense'], heal: 2,
    effects: [{ stat: 'maxHp', op: 'add', value: 2 }],
  },
  fleet: {
    name: 'Fleet Foot', desc: '+8% move speed', max: 4, weight: 6, tags: ['defense'],
    effects: [{ stat: 'moveMul', op: 'mul', value: 1.08 }],
  },
  regen: {
    name: 'Second Wind', desc: 'Heal 1 HP every 14 s', max: 3, weight: 6, tags: ['defense'],
    effects: [{ stat: 'regenRate', op: 'add', value: 0.07 }],
  },
  ward: {
    name: 'Ward', desc: '+0.4 s invulnerability after a hit', max: 3, weight: 6, tags: ['defense'],
    effects: [{ stat: 'iframes', op: 'add', value: 0.4 }],
  },
  barrier: {
    name: 'Barrier', desc: 'Absorb one hit, recharges in 14 s', max: 3, weight: 6, tags: ['defense'],
    effects: [{ stat: 'shieldRate', op: 'add', value: 0.07 }],
  },
  siphon: {
    name: 'Siphon', desc: 'Heal 1 HP per 14 kills', max: 3, weight: 6, tags: ['defense'],
    effects: [{ stat: 'healPerKill', op: 'add', value: 0.07 }],
  },
};
