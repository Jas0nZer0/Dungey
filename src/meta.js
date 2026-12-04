// Run rules from the skill tree: which ranks the player owns becomes what a run allows.
// Pure data in, pure data out. No DOM, no storage, no game state, so tests and the sim call it directly.
//
// `FULL` is everything unlocked with the 0.1.1 run shape (10:00, then overtime). Tests and `?unlock=all`
// use it, so the existing tests keep checking the full game.
import { HOURGLASS, EMBERS, MAGNET } from './meta.config.js';

export const MAX_HOURGLASS = HOURGLASS.length - 1;

export const FULL = Object.freeze({
  timeLimit: HOURGLASS[MAX_HOURGLASS],
  overtime: true,
  emberMul: 1,
  map: true,
  pullRadius: MAGNET[1], // the 0.1.1 pull
});

const rank = (ranks, id, max) => {
  const n = ranks?.[id];
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0;
};

// Rules for a run from owned ranks ({ id: rank }). Unknown ids are ignored; out-of-range ranks clamp.
export function rulesFrom(ranks = {}) {
  const hg = rank(ranks, 'hourglass', MAX_HOURGLASS);
  return {
    timeLimit: HOURGLASS[hg],
    overtime: hg === MAX_HOURGLASS && rank(ranks, 'overtime', 1) === 1,
    emberMul: 1 + EMBERS.kindlingPerRank * rank(ranks, 'kindling', 3),
    map: rank(ranks, 'map', 1) === 1, // the corner map and Tab
    pullRadius: MAGNET[rank(ranks, 'magnet', MAGNET.length - 1)],
  };
}
