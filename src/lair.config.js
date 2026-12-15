// Boss lair tuning (T7). Plain data. The lair is the floor's boss room grown into the surrounding rock.
export const LAIR = {
  w: 24, h: 14, // interior tiles to grow toward (768 x 448 px); a room that cannot grow that far stays as large as it got
  goodArea: 22 * 13, // a grown room at least this big is as good as any; ties go to the room floorgen chose
  minPath: 60, // walking steps from the spawn (the same bar as FLOOR.minBossPath in floorgen.config.js)
  trail: 70, // the floor takes on the lair's colour within this many walking steps of it, stronger the closer
  inset: 2, // the fight starts when the player is this many tiles inside the lair, past the doorway
  grace: 1.2, // s after the doors seal in which no enemy attack lands (the boss is still waking)
};
