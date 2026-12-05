// T6: each theme's own drawings of the five regular enemies (chaser, shooter, swarmer, tank,
// summoner). Same shape of data as CREATURES in data.js: `parts` (row sets) and `anims` (frames of
// [part, dx, dy] layers), drawn facing right in a 3/4 view, in the creature legend (ramp chars 1-5,
// a/b/c the second ramp, o ink, w white, e/p eyes and the shared tokens). Every design fills the same
// atlas keys as the Keep's (same sprite size, same loops and frame counts; tested), so a type keeps
// its size class, tell pose and colour family on every floor. The Keep has no entry here: it draws
// the grids in data.js. The boss is not here (T7).
export const ENEMY_DESIGNS = {};
