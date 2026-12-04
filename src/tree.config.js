// The skill tree (the Sanctum): every node, its cost per rank, what it needs, its text. Plain data.
// Source of truth for the wording and the first-guess costs is design/skill-tree.md; a test reads that
// file and fails if this one drifts from it. Costs are tuned in P7.
//
// Node fields:
//   id      storage key (lowercase letters and digits, see RANK_ID in storage.js). Never rename one:
//           saves hold ranks by id. meta.js reads 'hourglass', 'overtime' and 'kindling'.
//   name    shown in capitals, as in the design
//   branch  which Sanctum tab it sits on (BRANCHES below)
//   costs   embers per rank; costs.length is the number of ranks
//   needs   all of these: [id, rank] pairs (rank 1 = owned at all)
//   any     at least one of these node ids (Tactician: Marksman or Guardian)
//   effect  one short line (wrapped in the tooltip)
//   quips   one per rank (quips[rank - 1] belongs to that rank); a single quip covers every rank
//   pos     [column, row] on its tab (layout only)
//   live    true once a run actually reads the node. The rest show "Coming soon" and cannot be
//           bought yet; P3 to P6 switch them on as their effects land.

export const BRANCHES = [
  { id: 'time', name: 'TIME' },
  { id: 'horde', name: 'HORDE' },
  { id: 'depths', name: 'DEPTHS' },
  { id: 'arsenal', name: 'ARSENAL' },
  { id: 'abilities', name: 'ABILITIES' },
  { id: 'body', name: 'BODY' },
  { id: 'plunder', name: 'PLUNDER' },
];

export const TREE = [
  // ---------- TIME ----------
  {
    id: 'hourglass', name: 'HOURGLASS', branch: 'time', pos: [0, 0], live: true,
    costs: [10, 25, 50, 90, 150, 250, 400, 650, 1000],
    effect: 'Run timer: 20 s > 30 s > 45 s > 1:00 > 1:30 > 2:00 > 3:00 > 5:00 > 7:30 > 10:00.',
    quips: [
      'Ten more seconds. Use them to reflect on your choices.',
      'You can now die at a more leisurely pace.',
      'A full minute. Some heroes never get one.',
      'Long enough to make a plan. Not long enough to follow it.',
      'Two minutes. Enough time to learn what the boss is for.',
      'Three minutes in a dungeon is roughly a lifetime. Several, statistically.',
      'Five minutes. Bring a snack.',
      'Seven and a half minutes. The dungeon is starting to take this personally.',
      'Ten minutes. The full shift. The monsters have unionised and they want overtime pay.',
    ],
  },
  {
    id: 'overtime', name: 'OVERTIME', branch: 'time', pos: [1, 0], live: true,
    costs: [1500], needs: [['hourglass', 9]],
    effect: 'The run no longer ends at 0:00. Difficulty climbs without limit. Embers x2. Only death ends it.',
    quips: ['You have refused to leave the party. The party has been informed.'],
  },

  // ---------- HORDE ----------
  {
    id: 'shooters', name: 'SHOOTERS', branch: 'horde', pos: [0, 0],
    costs: [20],
    effect: 'Adds shooters. They pay more embers than chasers.',
    quips: ['They have ranged attacks now. You may wish to stop standing still. Just a thought.'],
  },
  {
    id: 'swarmers', name: 'SWARMERS', branch: 'horde', pos: [1, 0],
    costs: [40], needs: [['shooters', 1]],
    effect: 'Adds swarm packs: small, fast, many.',
    quips: ['Individually harmless. Collectively, a very bad afternoon.'],
  },
  {
    id: 'tanks', name: 'TANKS', branch: 'horde', pos: [2, 0],
    costs: [120], needs: [['swarmers', 1]],
    effect: 'Adds tanks: slow, armoured, worth a lot.',
    quips: ['It will not dodge. It will not hurry. It will simply arrive.'],
  },
  {
    id: 'summoners', name: 'SUMMONERS', branch: 'horde', pos: [3, 0],
    costs: [300], needs: [['tanks', 1]],
    effect: 'Adds summoners, who call minions.',
    quips: ['Middle management, but with necromancy.'],
  },
  {
    id: 'spawnrate', name: 'SPAWN RATE', branch: 'horde', pos: [0, 1],
    costs: [30, 100, 300],
    effect: '+25% wave rate and enemy cap per rank.',
    quips: ['More monsters means more embers. It also means more monsters. Read that twice.'],
  },

  // ---------- DEPTHS ----------
  // Laid out as a snake so the chain to Endless Depths fits four columns.
  {
    id: 'bosslair', name: 'BOSS LAIR', branch: 'depths', pos: [0, 0],
    costs: [60], needs: [['hourglass', 3]],
    effect: 'A boss sleeps in a lair on every floor and wakes when you enter. Killing it gives a pick and embers.',
    quips: ['Congratulations on poking the bear. The bear has a sword.'],
  },
  {
    id: 'trophies', name: 'TROPHIES', branch: 'depths', pos: [0, 1],
    costs: [150], needs: [['bosslair', 1]],
    effect: 'Bosses drop a large XP orb. Boss embers x2.',
    quips: ['Mount the head above the fireplace. You do not have a fireplace. Mount it anyway.'],
  },
  {
    id: 'stairs', name: 'STAIRS', branch: 'depths', pos: [1, 0],
    costs: [200], needs: [['bosslair', 1]],
    effect: 'Stairs appear behind the boss lair and open when the boss dies.',
    quips: ['Congratulations. You have found the exit. It goes further in.'],
  },
  {
    id: 'floor2', name: 'FLOOR 2', branch: 'depths', pos: [2, 0],
    costs: [300], needs: [['stairs', 1]],
    effect: 'The stairs on floor 1 lead down. Half dungeon, half crypt.',
    quips: ['Mind the step. And the skeletons. Mostly the skeletons.'],
  },
  {
    id: 'floor3', name: 'FLOOR 3', branch: 'depths', pos: [3, 0],
    costs: [600], needs: [['floor2', 1]],
    effect: 'The stairs on floor 2 lead down. The gothic depths begin.',
    quips: ['The decor has gone goth. Do not comment on it. It is sensitive.'],
  },
  {
    id: 'floor4', name: 'FLOOR 4', branch: 'depths', pos: [3, 1],
    costs: [900], needs: [['floor3', 1]],
    effect: 'The stairs on floor 3 lead down.',
    quips: ['Population: fewer every time you visit.'],
  },
  {
    id: 'floor5', name: 'FLOOR 5', branch: 'depths', pos: [2, 1],
    costs: [1300], needs: [['floor4', 1]],
    effect: 'The stairs on floor 4 lead down.',
    quips: ['You are now deeper than anyone who wrote a guidebook. Write one. Make it short.'],
  },
  {
    id: 'endless', name: 'ENDLESS DEPTHS', branch: 'depths', pos: [1, 1],
    costs: [2000], needs: [['floor5', 1], ['hourglass', 9]],
    effect: 'The stairs never stop. Every floor is harder than the last.',
    quips: ['There is no bottom. Gravity sends its regards.'],
  },

  // ---------- ARSENAL: WEAPONS AND CARDS ----------
  {
    id: 'scatter', name: 'SCATTER', branch: 'arsenal', pos: [0, 0],
    costs: [40],
    effect: 'Adds the Scatter to level-up picks: a spread of short shots.',
    quips: ['For when aiming feels like a commitment.'],
  },
  {
    id: 'lance', name: 'LANCE', branch: 'arsenal', pos: [1, 0],
    costs: [80], needs: [['scatter', 1]],
    effect: 'Adds the Lance to level-up picks: a slow, piercing bolt.',
    quips: ['Line them up. They will cooperate. They always do.'],
  },
  {
    id: 'orbit', name: 'ORBIT', branch: 'arsenal', pos: [2, 0],
    costs: [150], needs: [['lance', 1]],
    effect: 'Adds Orbiting Blades to level-up picks: knives that circle you.',
    quips: ['Hug a monster. Just once. See what happens.'],
  },
  {
    id: 'marksman', name: 'MARKSMAN CARDS', branch: 'arsenal', pos: [0, 1],
    costs: [60],
    effect: 'Adds Twin Shot, Piercing, Swift Bolts, Big Shot and Keen Eye to level-up picks.',
    quips: ['Chapter one: point the dangerous end at them.'],
  },
  {
    id: 'guardian', name: 'GUARDIAN CARDS', branch: 'arsenal', pos: [0, 2],
    costs: [60],
    effect: 'Adds Second Wind, Ward, Barrier and Siphon to level-up picks.',
    quips: ['Surviving is a skill. Here are several.'],
  },
  {
    id: 'tactician', name: 'TACTICIAN CARDS', branch: 'arsenal', pos: [1, 1],
    costs: [100], any: ['marksman', 'guardian'],
    effect: 'Adds Stagger, Scholar and Whirlwind to level-up picks.',
    quips: ['Nerd. Effective nerd, though.'],
  },

  // ---------- ARSENAL: ABILITIES ----------
  {
    id: 'awakening', name: 'AWAKENING', branch: 'abilities', pos: [0, 0],
    costs: [120],
    effect: 'Abilities can appear on level-up. Unlocks Nova (passive): a burst around you every 6 s.',
    quips: ['You now have a "power". Please do not let it go to your head. It will anyway.'],
  },
  {
    id: 'activeslot', name: 'ACTIVE SLOT', branch: 'abilities', pos: [1, 0],
    costs: [150], needs: [['awakening', 1]],
    effect: 'Space or left click uses an active ability. Unlocks Dash: a quick invulnerable dash, 3 s cooldown.',
    quips: ['Running away is a valid strategy. Nobody saw. Probably.'],
  },
  {
    id: 'frostaura', name: 'FROST AURA', branch: 'abilities', pos: [1, 1],
    costs: [150], needs: [['awakening', 1]],
    effect: 'Nearby enemies are 30% slower.',
    quips: ['Chill out. No, really. Everything near you has to.'],
  },
  {
    id: 'chainspark', name: 'CHAIN SPARK', branch: 'abilities', pos: [1, 2],
    costs: [250], needs: [['awakening', 1]],
    effect: 'Every 4th hit arcs to 2 nearby enemies.',
    quips: ['Sharing is caring. Electrocution is also caring, in a way.'],
  },
  {
    id: 'borrowedtime', name: 'BORROWED TIME', branch: 'abilities', pos: [1, 3],
    costs: [400], needs: [['awakening', 1], ['hourglass', 3]],
    effect: 'Tank, summoner and boss kills add seconds to the timer.',
    quips: ['Time is a loan. You are paying it back with interest, and the interest is murder.'],
  },
  {
    id: 'bomb', name: 'BOMB', branch: 'abilities', pos: [2, 0],
    costs: [200], needs: [['activeslot', 1]],
    effect: 'Throws a bomb at the cursor for area damage. 8 s cooldown.',
    quips: ['Throw it at them, not near you. This advice has a 60% success rate.'],
  },
  {
    id: 'wardpulse', name: 'WARD PULSE', branch: 'abilities', pos: [2, 1],
    costs: [300], needs: [['activeslot', 1]],
    effect: 'Knocks nearby enemies back and wipes their bolts. 12 s cooldown.',
    quips: ['Personal space, but louder.'],
  },
  {
    id: 'timestop', name: 'TIME STOP', branch: 'abilities', pos: [3, 1],
    costs: [600], needs: [['wardpulse', 1]],
    effect: 'Freezes all enemies for 2 s. The timer keeps running. 25 s cooldown.',
    quips: ['Everyone freeze! Except the clock. The clock is not a team player.'],
  },
  {
    id: 'secondslot', name: 'SECOND SLOT', branch: 'abilities', pos: [2, 2],
    costs: [800], needs: [['activeslot', 1]],
    effect: 'A second active ability, on right click.',
    quips: ['Why have one panic button when you can have two?'],
  },

  // ---------- BODY ----------
  {
    id: 'toughness', name: 'TOUGHNESS', branch: 'body', pos: [0, 0],
    costs: [30, 80, 200],
    effect: '+1 max HP per rank.',
    quips: ['You are now slightly harder to kill. Slightly.'],
  },
  {
    id: 'whetstone', name: 'WHETSTONE', branch: 'body', pos: [1, 0],
    costs: [20, 50, 100, 200, 400],
    effect: '+8% damage per rank.',
    quips: ['Sharper bolts. Same aim. Work on the aim.'],
  },
  {
    id: 'lightstep', name: 'LIGHT STEP', branch: 'body', pos: [2, 0],
    costs: [40, 100, 250],
    effect: '+4% move speed per rank.',
    quips: ['Nobody is impressed by speed until something is chasing them.'],
  },
  {
    id: 'lore', name: 'LORE', branch: 'body', pos: [3, 0],
    costs: [40, 100, 250],
    effect: '+10% XP per rank.',
    quips: ['Learning from your mistakes is good. Learning from theirs is better.'],
  },
  {
    id: 'magnet', name: 'MAGNET', branch: 'body', pos: [0, 1],
    costs: [30, 80],
    effect: '+50% XP pickup range per rank.',
    quips: ['Wisdom comes to those who wait. Now it comes a bit faster.'],
  },
  {
    id: 'headstart', name: 'HEAD START', branch: 'body', pos: [1, 1],
    costs: [300, 800],
    effect: 'Start every run at level 2, then level 3.',
    quips: ['Skipping the tutorial. Bold.'],
  },
  {
    id: 'kindling', name: 'KINDLING', branch: 'body', pos: [2, 1], live: true,
    costs: [50, 200, 600],
    effect: '+10% embers per rank.',
    quips: ['Greed is a sin. Luckily, nobody down here is keeping score. Except you. Constantly.'],
  },

  // ---------- PLUNDER ----------
  {
    id: 'breakables', name: 'BREAKABLES', branch: 'plunder', pos: [0, 0],
    costs: [50],
    effect: 'Your shots break wooden clutter (barrels, bookcases, tables, wardrobes, racks, urns, cauldrons, mushrooms). Each drops a little XP.',
    quips: ['The previous tenants left their furniture. They will not be needing it.'],
  },
  {
    id: 'embercaches', name: 'EMBER CACHES', branch: 'plunder', pos: [1, 0],
    costs: [120], needs: [['breakables', 1]],
    effect: 'Broken clutter can drop embers.',
    quips: ['Every barrel is a lottery ticket. Most of them lose. Smash them anyway.'],
  },
  {
    id: 'stonebreaker', name: 'STONE BREAKER', branch: 'plunder', pos: [1, 1],
    costs: [250], needs: [['breakables', 1]],
    effect: 'Stone clutter breaks too but takes more hits (statues, braziers, altars, tombs, rubble, bones).',
    quips: ['The statue had it coming. Look at its smug little face.'],
  },
  {
    id: 'relicfinds', name: 'RELIC FINDS', branch: 'plunder', pos: [2, 0],
    costs: [300], needs: [['embercaches', 1], ['awakening', 1]],
    effect: 'Broken clutter can rarely drop a relic: a heal, or a free pick that may include abilities.',
    quips: ['You found a relic in a bookcase. The librarian\'s ghost would like a word.'],
  },
];

export const NODE = Object.fromEntries(TREE.map((n) => [n.id, n]));
