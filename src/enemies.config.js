// Enemy roster tuning. Plain data; edit the numbers to retune without touching code.
//
// Base HP and speed for every type come from the difficulty director (difficulty.config.js)
// at the director time the enemy spawns. Each type here only holds a multiplier on top of
// those two numbers, plus its own behaviour numbers. Times are seconds, distances pixels.
import { PLAYER_SPEED } from './config.js';

// No ground enemy walks faster than this, so the player can always out-walk one. Charges and
// dashes are the exception and always show a telegraph first.
export const MAX_WALK_SPEED = PLAYER_SPEED * 0.85;

// Every body must be at most TILE - 2 = 30 px wide. Flow-field steering walks tile centre to
// tile centre, and a body that fits inside one tile can always make that move without touching
// a wall; the 2 px of slack absorbs rounding. A wider body would snag in the 2-wide corridors
// (tests/flowfield.test.mjs checks the limit).
export const ENEMIES = {
  // Walks straight at you. Teaches kiting.
  chaser: {
    size: 20, hpMul: 1, speedMul: 1, contact: 1, knock: 1,
  },
  // Keeps its distance, stops, aims (the windup), then fires one slow bolt. Break line of
  // sight, close in, or sidestep the bolt.
  shooter: {
    size: 18, hpMul: 0.7, speedMul: 0.85, contact: 1, knock: 1,
    keepMin: 150, keepMax: 250, // walks toward you beyond keepMax, backs off inside keepMin
    // Pinned in a corner with the player inside keepMin, it closes in and fights at melee range with
    // contact damage (no bolts inside meleeRange) until the player is beyond keepMin x cornerRelease.
    cornerClose: true, cornerRelease: 1.5, meleeRange: 48,
    windup: 0.55, cooldown: 1.6, boltSpeed: 230, boltDamage: 1, boltLife: 2.5, boltRadius: 4,
  },
  // Small, quick and weak, arrives in a pack and weaves from side to side. Needs crowd
  // control: back into a corridor so they queue, or burn them down before they surround you.
  swarmer: {
    size: 12, hpMul: 0.34, speedMul: 1.15, contact: 1, knock: 1.5,
    wobble: 0.45, wobbleHz: 1.6, // sideways weave as a share of its speed
  },
  // Slow and heavy. Telegraphs a straight charge, then recovers, dazed. Sidestep the charge
  // and shoot it while it is stuck.
  tank: {
    size: 28, hpMul: 4, speedMul: 0.5, contact: 2, knock: 0.15,
    chargeRange: 230, windup: 0.7, chargeSpeed: 320, chargeTime: 0.5, recover: 0.9, cooldown: 2.2,
  },
  // Stays back and calls swarmers after a visible windup. Kill it first.
  summoner: {
    size: 22, hpMul: 2, speedMul: 0.6, contact: 1, knock: 0.6,
    keepMin: 190, keepMax: 300,
    windup: 0.9, cooldown: 6, count: 2, maxMinions: 6, minion: 'swarmer',
  },
};

// Which types the spawner may pick. `from` is the director time (seconds) at which the type
// joins the pool, `weight` its share once it is there, `pack` how many appear per spawn.
// Deeper floors start later on the curve (DIFFICULTY.floorOffset), so they unlock types sooner.
export const SPAWN_TABLE = [
  { type: 'chaser', from: 0, weight: 6, pack: 1 },
  { type: 'shooter', from: 45, weight: 3, pack: 1 },
  { type: 'swarmer', from: 90, weight: 3, pack: 4 },
  { type: 'tank', from: 150, weight: 2, pack: 1 },
  { type: 'summoner', from: 240, weight: 1, pack: 1 },
];

// One boss per floor. HP is hpBase + hpPerDirectorHp x the director's enemy HP, so it grows
// with run time and depth. Phase 1 runs above `phase2At` of its HP, phase 2 below.
export const BOSS = {
  size: 30, contact: 2, knock: 0, // see the size rule above ENEMIES
  hpBase: 60, hpPerDirectorHp: 12,
  speed: 70, phase2Speed: 95, // px/s while walking
  wakeTime: 0.6, // roar on arrival, then it hunts the player from anywhere on the floor
  phase2At: 0.5,
  transitionTime: 1.2, // invulnerable roar between phases
  thinkTime: 1.3, phase2ThinkTime: 0.8, // walking time between attacks
  // Every attack has a windup (the tell) during which it does no damage.
  slam: { range: 120, windup: 0.9, radius: 105, damage: 2, recover: 0.8 },
  fan: {
    windup: 0.7, bolts: 5, phase2Bolts: 7, spread: 0.9, boltSpeed: 250, boltDamage: 1, boltLife: 2.5, boltRadius: 4, recover: 0.6,
  },
  charge: {
    windup: 0.8, speed: 380, time: 0.55, recover: 1.0, damage: 2,
  },
  summon: {
    windup: 1.0, count: 3, maxMinions: 6, minion: 'swarmer', recover: 0.8,
  },
  // Attack order in each phase. 'slam' only runs when the player is within slam.range;
  // otherwise it is skipped to the next entry.
  phase1Attacks: ['fan', 'slam', 'fan'],
  phase2Attacks: ['charge', 'fan', 'summon', 'slam'],
};

// Safety net against any snag the steering misses. An enemy that is trying to walk but moves
// under 30% of its intended step for `time` seconds, with no other enemy touching it, is
// "stuck": for `recover` seconds it walks tile centre to tile centre (which cannot touch a wall
// for a body of 30 px or less) and ignores crowd push. Each rescue is logged in game.stuckLog.
export const STUCK = { time: 0.5, recover: 0.5, ratio: 0.3 };

// Flow field steering. The field is one BFS from the player's tile; an enemy follows it by
// picking the farthest waypoint, up to `lookahead` tiles along the route, that a body can
// reach in a straight line without touching a wall (clearance px of margin).
export const FLOW = {
  lookahead: 5,
  clearance: 3,
  sample: 8, // px between collision samples along a sight line
  repath: 6, // ticks between waypoint refreshes per enemy (staggered)
};

// T7: one boss per floor theme, fought only in the boss arena (src/bossarena.js), so its body may be far wider than the
// 30 px cap that every other enemy keeps. `size` is its hitbox (a square, px) and `look` names its atlas keys. Attacks
// are `fan` (bolts), `slam` (a ring round it), `sweep` (a cone swung in front), `charge` and `summon` (minions: the
// "turn spawning back on" attack; `lowHpAt` of its health or less it calls `lowCount` at once). Every attack has a
// windup, the tell, during which it does no damage. A theme without an entry here fights the Keep's warden until
// its own boss is built (`bossDef`).
export const BOSSES = {
  keep: {
    id: 'keep', name: 'WARDEN', look: 'big', size: 80, contact: 2, knock: 0,
    hurt: { w: 80, h: 98, dy: -6 }, // where a shot can hit him: the whole sprite
    fx: { danger: '255,84,48', light: '255,236,170', dust: '160,150,140', lair: '150,8,28', track: '232,30,40' }, // attack effect colours (src/bossfx.js); `lair` is the colour of its room and the light that spills from it
    // T7 (owner, 2026-12-15: "much harder"): about four times the health of the first pass, three phases, quicker pacing.
    hpBase: 100, hpPerDirectorHp: 30,
    speeds: [66, 88, 110], // px/s walking, per phase
    thinks: [1.1, 0.7, 0.45], // s of walking between attacks, per phase
    wakeTime: 0.9, phase2At: 0.65, phase3At: 0.3, transitionTime: 1.2,
    slam: { range: 140, windup: 0.8, radius: 112, damage: 2, recover: 0.6, ring: 12, ringSpeed: 180 },
    sweep: { range: 150, windup: 0.95, radius: 125, arc: 2.2, damage: 2, recover: 0.7 },
    fan: { windup: 0.7, bolts: 5, phase2Bolts: 7, phase3Bolts: 9, rows2: 1, rows3: 2, spread: 0.95, boltSpeed: 260, boltDamage: 1, boltLife: 3, boltRadius: 4, recover: 0.5 },
    // the charge runs until it touches the player or meets a wall or an object (`maxTime` is only a failsafe); a wall stuns it for `stun` s
    charge: { windup: 0.9, speed: 380, maxTime: 2.6, recover: 0.8, stun: 1.3, damage: 2, twice: true },
    summon: { windup: 0.9, count: 8, lowCount: 12, maxMinions: 20, minion: 'swarmer', recover: 0.6 }, // a wave of 8, 12 in the last phase
    waveEvery: [16, 11, 7],
    // how it looks as it grows stronger (draw-time only, src/render.js drawBoss): a colour wash `tint` (r,g,b) of strength `a`,
    // an additive `glow` colour for the eyes, the blade's flames and the aura, and `cracks` of light across the chest.
    looks: [
      null,
      { tint: '255,110,40', a: 0.24, glow: '255,160,60', flames: 1, aura: 5 },
      { tint: '190,20,20', a: 0.38, glow: '255,70,50', flames: 2, aura: 10, cracks: true },
    ], // s between squire waves, per phase (none in phase 1)
    attacks: [
      ['fan', 'sweep', 'slam', 'fan', 'summon', 'sweep'],
      ['charge', 'sweep', 'fan', 'slam', 'fan', 'sweep'],
      ['charge', 'fan', 'slam', 'sweep', 'fan', 'charge', 'slam'],
    ],
  },
};

// T7 Sunken Halls: the Sea Hag. Her own attacks: `eel` (sinuous bolts that wobble across their line), `whirl` (whirlpools that open round the
// player, pull and hurt at the core), `tide` (a wall of water crossing the room with gaps to stand in), `slam` (tentacles erupting round her) and
// `summon` (piranha). Every attack has a windup and a telegraph that shows exactly what it will cover.
BOSSES.sunken = {
  id: 'sunken', name: 'SEA HAG', look: 'big', size: 80, contact: 2, knock: 0,
  fx: { danger: '40,210,190', light: '200,255,240', dust: '120,170,170', lair: '70,18,130', track: '40,200,190', water: '40,160,190', foam: '235,255,250', tent: '112,46,160', tentLight: '190,120,235' },
  hpBase: 100, hpPerDirectorHp: 30,
  // A caster, not a fighter: she floats (`hover` native px off the floor, tentacles writhing at `legFps`), keeps her distance (`keep`: backs away inside
  // keepMin, glides closer beyond keepMax, and when cornered closes in) and punishes anyone who rushes her with the tentacle slam.
  hover: 4, legFps: 7,
  // Her nine tentacles (src/tentacles.js): each has its own hit points (`hp` plus `hpPerDirectorHp` x the director's HP, rounded) and can be shot off. The fewer she has,
  // the fewer rays the tentacle lash throws (one per tentacle, at most `lash.rays`), the tentacle slam and the lash vanish from her attacks when none are left, and she
  // slows down to `slowFloor` of her speed with none. `speeds` is therefore for a hag with all nine. The rest is shape: where they leave her (`originDy` above her feet),
  // their length (centre to outer), how far the outer ones splay and curl, the wave that runs down them, the slow sway, how much moving drags the tips, their radius at
  // the base and tip, and how much forgiveness a shot gets.
  tentacle: { count: 9, hp: 10, hpPerDirectorHp: 4, originDy: 42, length: [84, 128], splay: 1.25, curl: 0.55, waveRate: 2.6, waveLength: 4.2, waveAmp: 0.34, sway: 0.1, drag: 0.55, radius: [7, 2], forgive: 5, slowFloor: 0.42 },
  // Where a shot can hit her body: the whole upper body, the mantle down to the tentacle roots (the sprite is drawn up and out of her ground position; `dy` lifts the box to it).
  hurt: { w: 92, h: 112, dy: -92 },
  keep: { keepMin: 210, keepMax: 330, cornerClose: true, cornerRelease: 1.4 },
  speeds: [100, 124, 148], // with all nine tentacles (see `tentacle`)
  thinks: [1.0, 0.65, 0.4],
  wakeTime: 1.0, phase2At: 0.65, phase3At: 0.3, transitionTime: 1.2,
  slam: { range: 190, windup: 0.85, radius: 150, damage: 2, recover: 0.7, ring: 10, ringSpeed: 170 }, // tentacles burst up all round her
  // a band `thick` px across, `speed` px/s, over the whole room, with `gaps` safe gaps (`gapW` px wide) per band; `bands` of them per phase, `bandDelay` apart
  tide: { windup: 1.2, thick: 64, speed: 230, damage: 2, recover: 0.8, bands: [1, 2, 2], gaps: [1, 1, 2], gapW: [150, 140, 120], bandDelay: 0.9 },
  // `count` whirlpools per phase: pull radius `pullR`, a hurting core of `core` px, open for `life` s, pulling up to `pull` px/s
  whirl: { windup: 1.0, count: [2, 3, 4], pullR: 125, core: 30, life: 4.4, pull: 150, damage: 1, recover: 0.7 },
  // The tentacle lash: her tentacles whip out along `rays` (4, 6, 8 by phase) evenly spaced strips `width` px wide and `length` px long, the first set turned so that
  // the player stands in a gap, and slam down. From phase 2 they sweep again `again` s later, turned half a gap: where the safe gap was is now a ray.
  lash: { windup: 1.1, rays: [4, 6, 8], width: 46, length: 310, damage: 2, recover: 0.9, again: [0, 0.6, 0.6] },
  eel: { windup: 0.8, count: [3, 5, 7], spread: 0.9, speed: 235, damage: 1, life: 3, r: 5, amp: 24, freq: 7, recover: 0.55 },
  summon: { windup: 0.9, count: 6, lowCount: 10, maxMinions: 16, minion: 'swarmer', recover: 0.6 }, // piranha
  waveEvery: [20, 13, 9],
  looks: [
    null,
    { tint: '40,210,180', a: 0.22, glow: '120,255,220', flames: 1, aura: 5 },
    { tint: '110,40,190', a: 0.34, glow: '190,120,255', flames: 2, aura: 10, cracks: true },
  ],
  attacks: [
    ['eel', 'whirl', 'lash', 'tide', 'eel', 'slam'],
    ['tide', 'lash', 'eel', 'whirl', 'slam', 'summon', 'lash', 'eel'],
    ['lash', 'tide', 'whirl', 'eel', 'lash', 'slam', 'tide', 'whirl', 'lash', 'eel'],
  ],
};

// T7 Crypt: the Lich. A tall, still caster: he floats, drifts slowly and keeps his distance, and BLINKS across the room between spells. His own attacks:
// `souls` (a fan of wisps that wobble across their line), `hands` (skeletal hands burst from the floor under circles that were marked a moment before: the first
// under the player, the rest around), `nova` (rings of bone-bolts with gaps), `summon` (the dead rise) and `blink` (he vanishes and returns elsewhere; the telegraph
// marks where). Every attack has a windup and a telegraph that shows exactly what it will cover.
BOSSES.crypt = {
  id: 'crypt', name: 'THE LICH', look: 'big', size: 64, contact: 2, knock: 0,
  fx: { danger: '70,230,130', light: '210,255,225', dust: '120,140,130', lair: '20,110,60', track: '60,220,120', soul: '130,255,180', bone: '236,226,196', void: '8,24,16' },
  hpBase: 150, hpPerDirectorHp: 44, // a tall target (his hurtbox is the whole figure), so he has the most health of the bosses so far
  hover: 6, legFps: 4,
  hurt: { w: 100, h: 184, dy: -80 }, // the whole tall figure, crown to hem
  keep: { keepMin: 230, keepMax: 380, cornerClose: false, cornerRelease: 1.4 },
  speeds: [30, 40, 52], thinks: [1.1, 0.7, 0.45],
  wakeTime: 1.1, phase2At: 0.65, phase3At: 0.3, transitionTime: 1.2,
  // `count` wisps per phase, spread over `spread` rad, weaving `amp` px across their line at `freq`
  souls: { windup: 0.8, count: [3, 5, 7], spread: 1.0, speed: 215, damage: 1, life: 3.2, r: 5, amp: 14, freq: 5, recover: 0.55 },
  // `count` hands per phase, each a circle `radius` px across, one `stagger` s after the last; the grave opens `erupt` s after it fires and the hand lingers `linger` s
  hands: { windup: 1.1, count: [3, 5, 7], radius: 46, stagger: 0.16, erupt: 0.45, linger: 0.9, damage: 2, recover: 0.8 },
  // rings of `bolts` bone-bolts with `gaps` evenly spaced gaps; later rings are slower and turned half a step
  nova: { windup: 1.0, rings: [1, 2, 2], bolts: 16, gaps: 2, speed: 160, slower: 0.3, damage: 1, life: 3.2, r: 5, recover: 0.9 },
  summon: { windup: 0.9, count: 5, lowCount: 8, maxMinions: 12, minion: 'chaser', recover: 0.6 }, // the dead rise
  blink: { windup: 0.6, minDist: 220, maxDist: 440, recover: 0.4 },
  waveEvery: [18, 12, 8],
  looks: [
    null,
    { tint: '60,230,130', a: 0.2, glow: '140,255,190', flames: 1, aura: 5 },
    { tint: '130,70,210', a: 0.32, glow: '210,150,255', flames: 2, aura: 10, cracks: true },
  ],
  attacks: [
    ['souls', 'hands', 'blink', 'souls', 'summon', 'hands'],
    ['hands', 'blink', 'souls', 'nova', 'hands', 'summon', 'blink', 'souls'],
    ['nova', 'hands', 'blink', 'souls', 'hands', 'nova', 'summon', 'blink', 'souls', 'hands'],
  ],
};

// T7 Fungal Caverns: the Mother Cap. A wide, low, planted fungus: she barely creeps, so she fills the room with growth instead of chasing. Her own attacks: `spores` (spore
// bombs lobbed onto marked spots that burst into lingering clouds of poison), `roots` (thorned roots that erupt along rays and run outward from her in a wave, the player
// starting in a gap between two rays), `slam` (her cap crashes down, a ring of spore orbs from phase 2) and `summon` (sporelings). Every attack has a windup and a telegraph
// that shows exactly what it will cover.
BOSSES.caverns = {
  id: 'caverns', name: 'MOTHER CAP', look: 'big', size: 80, contact: 2, knock: 0,
  fx: { danger: '140,220,60', light: '232,255,170', dust: '150,130,95', lair: '44,96,20', track: '130,210,50', tent: '110,72,40', tentLight: '206,170,110' },
  hpBase: 130, hpPerDirectorHp: 38,
  hurt: { w: 204, h: 160, dy: -42 }, // the whole of her: cap, stalk and roots
  rooted: true, // she breathes rather than walks, and has a cap and a face that move (src/bossrig.js)
  speeds: [14, 18, 24], thinks: [1.0, 0.65, 0.4],
  wakeTime: 1.1, phase2At: 0.65, phase3At: 0.3, transitionTime: 1.2,
  // `count` spore bombs per phase; each bursts `flight` s after the last windup tick (`stagger` s apart) into a cloud `radius` px across that lasts `life` s and hurts `damage`
  // every `tick` s while the player stands in it
  spores: { windup: 1.0, count: [3, 4, 6], radius: 50, flight: 0.6, stagger: 0.12, life: 5, tick: 1, damage: 1, recover: 0.7 },
  // `rays` evenly spaced rays per phase, a root every `gap` px from `start` to `length` px, each `delay` s after the one before it (a wave running outward); a root is
  // `radius` px round, hurts once as it breaks the floor (`erupt` s after its delay) and stands for `linger` s
  roots: { windup: 1.1, rays: [4, 5, 6], start: 90, length: 400, gap: 46, delay: 0.07, radius: 24, erupt: 0.18, linger: 0.6, damage: 2, recover: 0.8 },
  slam: { range: 210, windup: 0.95, radius: 165, damage: 2, recover: 0.7, ring: 14, ringSpeed: 165 },
  summon: { windup: 0.9, count: 6, lowCount: 9, maxMinions: 14, minion: 'swarmer', recover: 0.6 }, // sporelings
  waveEvery: [18, 12, 8],
  looks: [
    null,
    { recolor: 1, tint: '165,18,44', a: 0, glow: '244,255,90', aura: 5 }, // repainted (`recolor` in her design), not tinted
    { recolor: 2, tint: '63,26,94', a: 0, glow: '255,90,180', aura: 10 },
  ],
  attacks: [
    ['spores', 'roots', 'slam', 'spores', 'summon', 'roots'],
    ['roots', 'spores', 'slam', 'summon', 'spores', 'roots', 'slam'],
    ['spores', 'roots', 'slam', 'roots', 'summon', 'spores', 'roots', 'slam'],
  ],
};

export const bossDef = (theme) => BOSSES[theme] ?? BOSSES.keep;
