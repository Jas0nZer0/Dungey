// The skill tree (the Sanctum): every node, its cost per rank, what it needs, its text. Plain data.
// Source of truth for the wording and the first-guess costs is design/skill-tree.md; a test reads that
// file and fails if this one drifts from it. Costs are tuned in P7.
//
// Node fields:
//   id      storage key (lowercase letters and digits, see RANK_ID in storage.js). Never rename one:
//           saves hold ranks by id. meta.js reads 'hourglass', 'overtime' and 'kindling'.
//   name    shown in capitals, as in the design
//   branch  which spoke of the web it hangs off (BRANCHES below); the root is 'core'
//   costs   embers per rank; costs.length is the number of ranks
//   needs   all of these: [id, rank] pairs (rank 1 = owned at all). A node with no needs and no `any`
//           needs the root, SKILL TREE (tree.js adds that; it is not written here)
//   any     at least one of these node ids (Tactician: Marksman or Guardian)
//   effect  one short line
//   quips   one per rank (quips[rank - 1] belongs to that rank); a single quip covers every rank
//   web     [x, y] of the box centre in the Sanctum web, in pixels from the root (layout only)
//   live    true once a run actually reads the node. The rest show "Coming soon" and cannot be
//           bought yet; P3 to P6 switch them on as their effects land.

export const ROOT = 'skilltree';

// The seven spokes. `hub` is the (unlabelled) junction where the branch's line splits: a line runs
// from the root to the hub, and from the hub to each node of the branch that needs nothing else on its
// own branch. `color` is the branch's line colour on the web (owner, 0.2.0: colours, no labels).
export const BRANCHES = [
  { id: 'time', name: 'TIME', hub: [0, -80], color: '#7fa6cf' },
  { id: 'horde', name: 'HORDE', hub: [200, -110], color: '#cf8181' },
  { id: 'depths', name: 'DEPTHS', hub: [210, 0], color: '#a593cc' },
  { id: 'arsenal', name: 'ARSENAL', hub: [190, 170], color: '#cfa274' },
  { id: 'abilities', name: 'ABILITIES', hub: [0, 90], color: '#74b8b0' },
  { id: 'body', name: 'BODY', hub: [-200, 0], color: '#8fbd84' },
  { id: 'plunder', name: 'PLUNDER', hub: [-170, -130], color: '#c999b8' },
];

export const TREE = [
  // ---------- the root ----------
  {
    id: 'skilltree', name: 'SKILL TREE', branch: 'core', web: [0, 0], live: true,
    costs: [5],
    effect: 'Opens every branch.',
    quips: ['Every legend starts somewhere. Yours starts with five embers.'],
  },

  // ---------- TIME ----------
  {
    id: 'hourglass', name: 'HOURGLASS', branch: 'time', web: [0, -150], live: true,
    costs: [10, 25, 50, 90, 150, 250, 400, 650, 1000],
    effect: 'Longer runs, up to 10:00.',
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
    id: 'overtime', name: 'OVERTIME', branch: 'time', web: [0, -220], live: true,
    costs: [1500], needs: [['hourglass', 9]],
    effect: 'Runs go on past 0:00. Harder every second, x2 embers.',
    quips: ['You have refused to leave the party. The party has been informed.'],
  },

  // ---------- HORDE ----------
  {
    id: 'shooters', name: 'SHOOTERS', branch: 'horde', web: [400, -150],
    costs: [20],
    effect: 'Adds shooters. Worth more embers.',
    quips: ['They have ranged attacks now. You may wish to stop standing still. Just a thought.'],
  },
  {
    id: 'swarmers', name: 'SWARMERS', branch: 'horde', web: [630, -150],
    costs: [40], needs: [['shooters', 1]],
    effect: 'Adds swarmers: small, fast, in packs.',
    quips: ['Individually harmless. Collectively, a very bad afternoon.'],
  },
  {
    id: 'tanks', name: 'TANKS', branch: 'horde', web: [860, -150],
    costs: [120], needs: [['swarmers', 1]],
    effect: 'Adds tanks: slow, armoured, worth a lot.',
    quips: ['It will not dodge. It will not hurry. It will simply arrive.'],
  },
  {
    id: 'summoners', name: 'SUMMONERS', branch: 'horde', web: [1090, -150],
    costs: [300], needs: [['tanks', 1]],
    effect: 'Adds summoners. They raise minions.',
    quips: ['Middle management, but with necromancy.'],
  },
  {
    id: 'spawnrate', name: 'SPAWN RATE', branch: 'horde', web: [330, -240],
    costs: [30, 100, 300],
    effect: '+25% spawn rate and enemy cap per rank.',
    quips: ['More monsters means more embers. It also means more monsters. Read that twice.'],
  },

  // ---------- DEPTHS ----------
  // One long chain from Stairs through Floor 7 to Endless Depths; the web scrolls to follow it.
  {
    id: 'map', name: 'MAP', branch: 'depths', web: [400, -80], live: true,
    costs: [15],
    effect: 'The corner map, and the full map on Tab.',
    quips: ['Turns out the dungeon had a layout all along.'],
  },
  {
    id: 'bosslair', name: 'BOSS LAIR', branch: 'depths', web: [380, 30],
    costs: [60], needs: [['hourglass', 3]],
    effect: 'A boss sleeps on every floor. Kill it for a pick and embers.',
    quips: ['Congratulations on poking the bear. The bear has a sword.'],
  },
  {
    id: 'trophies', name: 'TROPHIES', branch: 'depths', web: [610, -50],
    costs: [150], needs: [['bosslair', 1]],
    effect: 'Bosses drop a big XP orb. Boss embers x2.',
    quips: ['Mount the head above the fireplace. You do not have a fireplace. Mount it anyway.'],
  },
  {
    id: 'stairs', name: 'STAIRS', branch: 'depths', web: [610, 30],
    costs: [200], needs: [['bosslair', 1]],
    effect: 'Stairs open when the boss dies.',
    quips: ['Congratulations. You have found the exit. It goes further in.'],
  },
  {
    id: 'floor2', name: 'FLOOR 2', branch: 'depths', web: [840, 30],
    costs: [300], needs: [['stairs', 1]],
    effect: 'Stairs go down to floor 2: the Sunken Halls.',
    quips: ['Mind the step. It is wet. Everything down here is wet.'],
  },
  {
    id: 'floor3', name: 'FLOOR 3', branch: 'depths', web: [1070, 30],
    costs: [600], needs: [['floor2', 1]],
    effect: 'Stairs go down to floor 3: the Crypt.',
    quips: ['The decor has gone goth. Do not comment on it. It is sensitive.'],
  },
  {
    id: 'floor4', name: 'FLOOR 4', branch: 'depths', web: [1300, 30],
    costs: [900], needs: [['floor3', 1]],
    effect: 'Stairs go down to floor 4: the Fungal Caverns.',
    quips: ['Population: fewer every time you visit.'],
  },
  {
    id: 'floor5', name: 'FLOOR 5', branch: 'depths', web: [1530, 30],
    costs: [1300], needs: [['floor4', 1]],
    effect: 'Stairs go down to floor 5: the Ember Forge.',
    quips: ['You are now deeper than anyone who wrote a guidebook. Write one. Make it short.'],
  },
  {
    id: 'floor6', name: 'FLOOR 6', branch: 'depths', web: [1760, 30],
    costs: [1800], needs: [['floor5', 1]],
    effect: 'Stairs go down to floor 6: the Abyss.',
    quips: ['You looked into it. It is still making up its mind about you.'],
  },
  {
    id: 'floor7', name: 'FLOOR 7', branch: 'depths', web: [1990, 30],
    costs: [2400], needs: [['floor6', 1]],
    effect: 'Stairs go down to floor 7: Hell.',
    quips: ['The heating bill down here is somebody else\'s problem.'],
  },
  {
    id: 'endless', name: 'ENDLESS DEPTHS', branch: 'depths', web: [2220, 30],
    costs: [3200], needs: [['floor7', 1], ['hourglass', 9]],
    effect: 'No bottom floor. Hell goes on, each floor harder.',
    quips: ['There is no bottom. Gravity sends its regards.'],
  },

  // ---------- ARSENAL: WEAPONS AND CARDS ----------
  {
    id: 'scatter', name: 'SCATTER', branch: 'arsenal', web: [380, 110],
    costs: [40],
    effect: 'Scatter in level-up picks: short spread shot.',
    quips: ['For when aiming feels like a commitment.'],
  },
  {
    id: 'lance', name: 'LANCE', branch: 'arsenal', web: [610, 110],
    costs: [80], needs: [['scatter', 1]],
    effect: 'Lance in level-up picks: slow piercing bolt.',
    quips: ['Line them up. They will cooperate. They always do.'],
  },
  {
    id: 'orbit', name: 'ORBIT', branch: 'arsenal', web: [840, 110],
    costs: [150], needs: [['lance', 1]],
    effect: 'Orbiting Blades in level-up picks.',
    quips: ['Hug a monster. Just once. See what happens.'],
  },
  {
    id: 'marksman', name: 'MARKSMAN CARDS', branch: 'arsenal', web: [380, 190],
    costs: [60],
    effect: 'Cards: Twin Shot, Piercing, Swift Bolts, Big Shot, Keen Eye.',
    quips: ['Chapter one: point the dangerous end at them.'],
  },
  {
    id: 'guardian', name: 'GUARDIAN CARDS', branch: 'arsenal', web: [380, 270],
    costs: [60],
    effect: 'Cards: Second Wind, Ward, Barrier, Siphon.',
    quips: ['Surviving is a skill. Here are several.'],
  },
  {
    id: 'tactician', name: 'TACTICIAN CARDS', branch: 'arsenal', web: [610, 230],
    costs: [100], any: ['marksman', 'guardian'],
    effect: 'Cards: Stagger, Scholar, Whirlwind.',
    quips: ['Nerd. Effective nerd, though.'],
  },

  // ---------- ARSENAL: ABILITIES ----------
  {
    id: 'awakening', name: 'AWAKENING', branch: 'abilities', web: [0, 160],
    costs: [120],
    effect: 'Abilities in level-up picks. Unlocks Nova: a burst every 6 s.',
    quips: ['You now have a "power". Please do not let it go to your head. It will anyway.'],
  },
  {
    id: 'activeslot', name: 'ACTIVE SLOT', branch: 'abilities', web: [120, 260],
    costs: [150], needs: [['awakening', 1]],
    effect: 'Active ability on Space or left click. Unlocks Dash (3 s).',
    quips: ['Running away is a valid strategy. Nobody saw. Probably.'],
  },
  {
    id: 'frostaura', name: 'FROST AURA', branch: 'abilities', web: [-230, 200],
    costs: [150], needs: [['awakening', 1]],
    effect: 'Nearby enemies are 30% slower.',
    quips: ['Chill out. No, really. Everything near you has to.'],
  },
  {
    id: 'chainspark', name: 'CHAIN SPARK', branch: 'abilities', web: [-200, 290],
    costs: [250], needs: [['awakening', 1]],
    effect: 'Every 4th hit arcs to 2 enemies.',
    quips: ['Sharing is caring. Electrocution is also caring, in a way.'],
  },
  {
    id: 'borrowedtime', name: 'BORROWED TIME', branch: 'abilities', web: [-150, 390],
    costs: [400], needs: [['awakening', 1], ['hourglass', 3]],
    effect: 'Tank, summoner and boss kills add time.',
    quips: ['Time is a loan. You are paying it back with interest, and the interest is murder.'],
  },
  {
    id: 'bomb', name: 'BOMB', branch: 'abilities', web: [230, 420],
    costs: [200], needs: [['activeslot', 1]],
    effect: 'Throw a bomb at the cursor. Area damage, 8 s cooldown.',
    quips: ['Throw it at them, not near you. This advice has a 60% success rate.'],
  },
  {
    id: 'wardpulse', name: 'WARD PULSE', branch: 'abilities', web: [350, 340],
    costs: [300], needs: [['activeslot', 1]],
    effect: 'Knock enemies back, clear their bolts. 12 s cooldown.',
    quips: ['Personal space, but louder.'],
  },
  {
    id: 'timestop', name: 'TIME STOP', branch: 'abilities', web: [580, 340],
    costs: [600], needs: [['wardpulse', 1]],
    effect: 'Freeze enemies for 2 s. The timer keeps going. 25 s cooldown.',
    quips: ['Everyone freeze! Except the clock. The clock is not a team player.'],
  },
  {
    id: 'secondslot', name: 'SECOND SLOT', branch: 'abilities', web: [40, 400],
    costs: [800], needs: [['activeslot', 1]],
    effect: 'Second active ability, on right click.',
    quips: ['Why have one panic button when you can have two?'],
  },

  // ---------- BODY ----------
  {
    id: 'toughness', name: 'TOUGHNESS', branch: 'body', web: [-420, -170],
    costs: [30, 80, 200],
    effect: '+1 max HP per rank.',
    quips: ['You are now slightly harder to kill. Slightly.'],
  },
  {
    id: 'whetstone', name: 'WHETSTONE', branch: 'body', web: [-510, -105],
    costs: [20, 50, 100, 200, 400],
    effect: '+8% damage per rank.',
    quips: ['Sharper bolts. Same aim. Work on the aim.'],
  },
  {
    id: 'lightstep', name: 'LIGHT STEP', branch: 'body', web: [-560, -40],
    costs: [40, 100, 250],
    effect: '+4% move speed per rank.',
    quips: ['Nobody is impressed by speed until something is chasing them.'],
  },
  {
    id: 'lore', name: 'LORE', branch: 'body', web: [-570, 25],
    costs: [40, 100, 250],
    effect: '+10% XP per rank.',
    quips: ['Learning from your mistakes is good. Learning from theirs is better.'],
  },
  {
    id: 'magnet', name: 'MAGNET', branch: 'body', web: [-560, 90], live: true,
    costs: [30, 80],
    effect: 'XP orbs drift to you. Rank 2: from further away.',
    quips: ['Wisdom comes to those who wait. Now it comes a bit faster.'],
  },
  {
    id: 'headstart', name: 'HEAD START', branch: 'body', web: [-510, 155],
    costs: [300, 800],
    effect: 'Start at level 2, then 3.',
    quips: ['Skipping the tutorial. Bold.'],
  },
  {
    id: 'kindling', name: 'KINDLING', branch: 'body', web: [-440, 220], live: true,
    costs: [50, 200, 600],
    effect: '+10% embers per rank.',
    quips: ['Greed is a sin. Luckily, nobody down here is keeping score. Except you. Constantly.'],
  },

  // ---------- PLUNDER ----------
  {
    id: 'breakables', name: 'BREAKABLES', branch: 'plunder', web: [-330, -230],
    costs: [50],
    effect: 'Shots break wooden clutter. Drops a little XP.',
    quips: ['The previous tenants left their furniture. They will not be needing it.'],
  },
  {
    id: 'embercaches', name: 'EMBER CACHES', branch: 'plunder', web: [-560, -230],
    costs: [120], needs: [['breakables', 1]],
    effect: 'Broken clutter can drop embers.',
    quips: ['Every barrel is a lottery ticket. Most of them lose. Smash them anyway.'],
  },
  {
    id: 'stonebreaker', name: 'STONE BREAKER', branch: 'plunder', web: [-560, -300],
    costs: [250], needs: [['breakables', 1]],
    effect: 'Stone clutter breaks too. Takes more hits.',
    quips: ['The statue had it coming. Look at its smug little face.'],
  },
  {
    id: 'relicfinds', name: 'RELIC FINDS', branch: 'plunder', web: [-790, -230],
    costs: [300], needs: [['embercaches', 1], ['awakening', 1]],
    effect: 'Clutter can drop a relic: a heal or a free pick.',
    quips: ['You found a relic in a bookcase. The librarian\'s ghost would like a word.'],
  },
];

export const NODE = Object.fromEntries(TREE.map((n) => [n.id, n]));
