// Progression tuning between runs: the run timer and how embers are earned. Plain data.
// The skill tree's nodes (names, costs, needs) come in P2 (src/tree.config.js); this file holds the
// numbers the run itself reads. Costs and rates are first guesses until the P7 balance pass.

// Run timer by Hourglass rank (index = rank, 0 = nothing bought), in seconds.
export const HOURGLASS = [20, 30, 45, 60, 90, 120, 180, 300, 450, 600];

// XP orb pull radius (px) by Magnet rank. Without Magnet, orbs are collected only by touching them.
export const MAGNET = [0, 140, 210];

// Embers earned during a run. Kills pay by enemy type (minions of a summoner or boss pay nothing, so
// they cannot be farmed); the boss pays `boss`; reaching a new floor pays `perFloor`. Everything earned
// past the timer (Overtime) is multiplied by `overtimeMul`. Fractions add up; the bank gets the floor.
export const EMBERS = {
  perKill: { chaser: 1, shooter: 2, swarmer: 0.5, tank: 4, summoner: 5 },
  boss: 25,
  perFloor: 10,
  overtimeMul: 2,
  kindlingPerRank: 0.1, // Kindling: +10% embers per rank
};
