// Boss lair tuning (T7). Plain data. The lair is the floor's boss room grown into the surrounding rock.
export const LAIR = {
  w: 24, h: 14, // interior tiles to grow toward (768 x 448 px); a room that cannot grow that far stays as large as it got
  goodArea: 22 * 13, // a grown room at least this big is as good as any; ties go to the room floorgen chose
  minPath: 60, // walking steps from the spawn (the same bar as FLOOR.minBossPath in floorgen.config.js)
  trail: 200, // the halls, and the rock beside them, take on the lair's colour within this many walking steps of it, stronger the closer
  doorClose: 0.65, // s from the doors starting to drop to the gates landing (the room's palette wave runs from the same moment)
  wipe: 1.1, // s for the palette change to sweep across the lair from where the player came in
  release: 1.4, // s for the lair's palette and the gates to let go after the boss dies
  inset: 2, // the fight starts when the player is this many tiles inside the lair, past the doorway
  grace: 1.2, // s after the doors seal in which no enemy attack lands (the boss is still waking)
};
