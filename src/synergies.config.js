// Synergies: a bonus that switches on when the build holds the required weapons and upgrade
// stacks. Plain data, evaluated by src/build.js. Keep the list short: each one should be easy to
// read on the pick screen. `effects` use the same { stat, op, value } form as upgrades and apply once.
export const SYNERGIES = [
  {
    id: 'splinter', name: 'Splinterstorm', desc: 'Twin Shot x2 + Piercing: +20% damage',
    needs: { upgrades: { multishot: 2, pierce: 1 } },
    effects: [{ stat: 'damageMul', op: 'mul', value: 1.2 }],
  },
  {
    id: 'razorwind', name: 'Razor Wind', desc: 'Orbiting Blades + Quick Hands x2: blades spin 30% faster',
    needs: { weapons: ['orbit'], upgrades: { haste: 2 } },
    effects: [{ stat: 'orbitMul', op: 'mul', value: 1.3 }],
  },
  {
    id: 'bastion', name: 'Bastion', desc: 'Ward + Barrier: barrier recharges 50% faster',
    needs: { upgrades: { ward: 1, barrier: 1 } },
    effects: [{ stat: 'shieldRate', op: 'mul', value: 1.5 }],
  },
  {
    id: 'deadeye', name: 'Deadeye', desc: 'Lance + Keen Eye x2: crits deal x3',
    needs: { weapons: ['lance'], upgrades: { crit: 2 } },
    effects: [{ stat: 'critMul', op: 'add', value: 1 }],
  },
  {
    id: 'bloodpact', name: 'Blood Pact', desc: 'Siphon x2 + Heavy Rounds x2: kills heal 50% more',
    needs: { upgrades: { siphon: 2, power: 2 } },
    effects: [{ stat: 'healPerKill', op: 'mul', value: 1.5 }],
  },
];
