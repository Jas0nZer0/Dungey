// M7 art data: every sprite, tile, icon and effect in the game is a palette-indexed text grid in
// this file, or is built here from short deterministic rules. It is the recorded origin of all art
// (see assets/ORIGINS.md). src/art/sheet.js turns it into one atlas canvas per floor theme.
//
// ---------- STYLE GUIDE ----------
// Resolution  2x pixel art: a native pixel is 2x2 screen pixels, a tile is 16x16 native (32 px).
// Light       One key light from the top left. Surfaces facing up and left take the light ramp
//             steps, surfaces facing down and right the dark ones. Every sprite obeys it, so a
//             flipped sprite is the one exception (a creature walking left keeps its own shading).
// Outlines    Creatures, props, projectiles and pickups have a closed outline in the shared ink.
//             Inside a sprite, edges between parts use the darkest step of the part's own ramp,
//             never ink, except for eyes and mouths. Tiles have no outline, except where a wall
//             meets the floor: there an ink line and a lit rim close the wall off.
// Ramps       Creatures: 5 steps (1 darkest, 5 highlight) plus 3 steps of a second material.
//             Materials (stone, wood, iron, bone, gold, cloth): 3 or 4 steps. Floor: one fill and
//             four pattern steps per theme. Ramps shift hue: shadows lean toward blue or purple,
//             lights toward yellow in fantasy (torchlight) and toward lavender in gothic (moonlight).
// Dithering   None on sprites. Tiles use none either: a shadow is a flat alpha band, not a checker.
// Clusters    No lone pixels except eye glints, gem glints and sparks. Highlights are runs of 2+.
//             Floor detail is small clusters (2 to 6 px) on a low-contrast ground, so creatures
//             and shots always stand out from it.
// Themes      Fantasy and gothic share every grid. Tokens with alpha 0 in one theme carry
//             theme-only detail: the floor and wall brickwork differ (flagstones and small bricks
//             in fantasy; large slabs and ashlar in gothic), and decals differ (moss, grass and
//             ivy in fantasy; cracks, blood, cobwebs and skulls in gothic). Eyes turn from white to
//             a red glow through the eye tokens. Keep and Crypt use this `classic` tile set; T3
//             gave Sunken Halls and Fungal Caverns their own floor, decal and wall-face grids
//             (TILE_SETS, near tileEntries), which fill the same atlas keys; T4 did the same for
//             Ember Forge and The Abyss, and T5 for Hell.
//
// Grid characters: '.' is transparent. Each grid names its legend (character -> palette token).
import { SPRITE_SIZE, ANIM } from '../art.config.js';
import {
  PROP_LEGEND, PROP_SLOTS, PROP_VARIANTS, PROP_FRAMES, PROP_H, propSprite, PROP_SETS,
} from './props.js';
import { ENEMY_DESIGNS } from './enemies.js';
import { BOSS_DESIGNS } from './bosses.js';

// ---------- helpers ----------
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const blank = (w, h, ch = '.') => Array.from({ length: h }, () => Array(w).fill(ch));
const toRows = (g) => g.map((r) => r.join(''));
const mirror = (r) => r + [...r].reverse().join('');
// Paint rows over a grid at (dx, dy); '.' leaves the grid as it was.
function paint(g, rows, dx = 0, dy = 0) {
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const gy = y + dy;
      const gx = x + dx;
      if (r[x] !== '.' && gy >= 0 && gy < g.length && gx >= 0 && gx < g[0].length) g[gy][gx] = r[x];
    }
  });
  return g;
}
const decal = (w, h, list) => { const g = blank(w, h); for (const [x, y, c] of list) g[y][x] = c; return toRows(g); };

// ---------- creatures ----------
// Creatures are drawn facing right in a 3/4 view; the atlas also holds the mirror image for facing
// left. Each creature lists `parts` (row sets) and `anims` (frames). A frame is a list of
// [part, dx, dy] layers painted in order. `walk` loops while moving; `idle` (player only) while
// standing; `tell` replaces the walk while an attack is wound up (the telegraph pose).
const CREATURE_CHARS = {
  o: 'ink', w: 'white', e: 'eyeW', p: 'eyeP', x: 'accent',
  k: 'skin1', l: 'skin2', m: 'skin3', u: 'bone1', v: 'bone2', y: 'bone3',
  i: 'iron1', I: 'iron2', j: 'iron3', q: 'gold1', Q: 'gold2', Y: 'gold3',
  z: 'magic1', Z: 'magic2', X: 'magic3', H: 'blood2', W: 'web',
  s: 'sclera1', S: 'sclera2', r: 'iris1', R: 'iris2', f: 'hair1', g: 'hair2', t: 'hair3',
};
export const creatureLegend = (ramp) => ({
  ...CREATURE_CHARS,
  1: `${ramp}1`, 2: `${ramp}2`, 3: `${ramp}3`, 4: `${ramp}4`, 5: `${ramp}5`, a: `${ramp}B1`, b: `${ramp}B2`, c: `${ramp}B3`,
});

export const CREATURES = {
  // The hooded mage in a green cloak with a gem-topped staff. The first player sprite; kept in the
  // atlas (keys `mage:*`) for a future character select, but nothing draws it yet.
  mage: {
    ramp: 'player',
    parts: {
      top: [
        '....oooo...oo.',
        '..oo4554o.oXZo',
        '.o3445554oozZo',
        'o2344444443obo',
        'o2o33333221obo',
        'o12o3331lmmobo',
        '.o1o3331lomobo',
        '.o12o331kllobo',
        '.o122331kkoolo',
        '.o112333322oko',
        'o1o12223322obo',
        'o1o11aaxaa1obo',
        '.oo11222221obo',
      ],
      gemDim: ['..............', '...........Zz.'],
      legs0: ['..o1o..o2o.obo', '.oaao..obbo.bo', '.ooo...oooo.o.'],
      legs1: ['....o12o...obo', '...oabbo...obo', '....oooo....o.'],
      legs2: ['..o2o..o1o.obo', '.obbo..oaao.bo', '.ooo...oooo.o.'],
      legs3: ['....o21o...obo', '....obao...obo', '....ooo.....o.'],
      legsIdle: ['...o12o....obo', '..oaobbo...obo', '..oooooo....o.'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['top', 0, 1]],
        [['legs1', 0, 13], ['top', 0, 0]],
        [['legs2', 0, 13], ['top', 0, 1]],
        [['legs3', 0, 13], ['top', 0, 0]],
      ],
      idle: [
        [['legsIdle', 0, 13], ['top', 0, 1]],
        [['legsIdle', 0, 13], ['top', 0, 1], ['gemDim', 0, 1]],
      ],
    },
  },
  // The player: a young human adventurer, brown-haired, in a green tunic, trousers and boots.
  player: {
    ramp: 'player',
    parts: {
      top: [
        '....ooooo.....',
        '...offggto....',
        '..offgggtto...',
        '..offgftttgo..',
        '..offgfflmmo..',
        '..offklmmomk..',
        '..offglmmmko..',
        '...offkllko...',
        '....o21kk1o...',
        '..o3o44433o2o.',
        '..o3o44332o2o.',
        '..olo2axa2olo.',
        '...oo32221oo..',
      ],
      blink: ['', '', '', '', '', '.........m'],
      legs0: ['...obo...oco..', '..oaao...oaao.', '..ooo....oooo.'],
      legs1: ['.....obbo.....', '.....oaaao....', '.....oooo.....'],
      legs2: ['...oco...obo..', '..oaao...oaao.', '..ooo....oooo.'],
      legs3: ['.....ocbo.....', '.....oaaao....', '.....oooo.....'],
      legsIdle: ['....obooco....', '....oaaoaao...', '....ooooooo...'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['top', 0, 1]],
        [['legs1', 0, 13], ['top', 0, 0]],
        [['legs2', 0, 13], ['top', 0, 1]],
        [['legs3', 0, 13], ['top', 0, 0]],
      ],
      idle: [
        [['legsIdle', 0, 13], ['top', 0, 1]],
        [['legsIdle', 0, 13], ['top', 0, 1], ['blink', 0, 1]],
      ],
    },
  },
  // Chaser: a red imp, all horns, grin and claws, that sprints at you.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '..ov.....ov...',
        '..ovo...ovy...',
        '...ovooovyo...',
        '..o4555443o...',
        '.o455544443o..',
        '.o44oep4ep3o..',
        'o344oo44oo32o.',
        'o3444444443o..',
        '.o3wowowow2o..',
        '..o2oooooo1o..',
      ],
      armsA: ['o33o.....o2o..', 'ovyo.....ovo..'],
      armsB: ['.o33o...o22o..', '.ovyo...ovvo..'],
      body: ['...o3332211o..', '..o33322111o..'],
      legs0: ['..o32o..o21o..', '.o32o....o21o.', '.ovo......ovo.'],
      legs1: ['...o32oo21o...', '...o2oo1o.....', '...ovo.ovo....'],
      legs2: ['...o32oo21o...', '..o32o..o1o...', '..ovo...ovo...'],
      tail: ['...........o3o', '............oo'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['body', 0, 11], ['armsA', 0, 11], ['top', 0, 1], ['tail', 0, 11]],
        [['legs1', 0, 13], ['body', 0, 10], ['armsB', 0, 10], ['top', 0, 0], ['tail', 0, 10]],
        [['legs2', 0, 13], ['body', 0, 11], ['armsA', 0, 11], ['top', 0, 1], ['tail', 0, 11]],
        [['legs1', 0, 13], ['body', 0, 10], ['armsB', 0, 10], ['top', 0, 0], ['tail', 0, 10]],
      ],
    },
  },
  // Shooter: a floating gazer. One great eye, a fanged mouth and trailing tentacles; the eye flares
  // while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '...oooooo...',
        '..o455544o..',
        '.o45555544o.',
        'o4555oooo43o',
        'o455o4444o3o',
        'o455oSrRro3o',
        'o445oSRoRo3o',
        'o344osrRro2o',
        'o3444oooo32o',
        'o334owvwvo1o',
        '.o33oaaaao1o',
        '..oo2211oo..',
      ],
      flare: ['', '', '', '', '......SS.', '.....RRRR', '.....RRwR', '.....sRRs'],
      tent0: ['..obooboobo.', '..oao.ob.oao', '...o..o...o.'],
      tent1: ['..obooboobo.', '.oao..ob..ao', '.o....o...o.'],
      tent2: ['..obooboobo.', '..ao..bo.oa.', '..o...o..o..'],
    },
    anims: {
      walk: [
        [['tent0', 0, 12], ['body', 0, 1]],
        [['tent1', 0, 12], ['body', 0, 0]],
        [['tent2', 0, 12], ['body', 0, 1]],
        [['tent1', 0, 12], ['body', 0, 2]],
      ],
      tell: [
        [['tent0', 0, 12], ['body', 0, 1], ['flare', 0, 1]],
        [['tent2', 0, 12], ['body', 0, 0], ['flare', 0, 0]],
      ],
    },
  },
  // Swarmer: a wasp. Striped abdomen, glassy wings, a sting.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: [
        '..........',
        '..........',
        '.......o.o',
        '.......oo.',
        '.ooo..ooo.',
        'o5a55o45eo',
        'o4a44o34ao',
        'ooooo.ooo.',
        '..o..o.o..',
      ],
      wingUp: ['.obbo.', 'obccbo', 'obccco', '.oooo.'],
      wingMid: ['.oooo..', 'obcccbo', '.obbbo.'],
      wingDown: ['.obbo.', '..oo..'],
    },
    anims: {
      walk: [
        [['body', 0, 1], ['wingUp', 2, 0]],
        [['body', 0, 1], ['wingMid', 0, 3]],
        [['body', 0, 0], ['wingDown', 2, 4]],
        [['body', 0, 1], ['wingMid', 0, 3]],
      ],
    },
  },
  // Tank: an armoured brute with a horned iron helm. It lowers its head to charge.
  tank: {
    ramp: 'tank',
    parts: {
      top: [
        '..ouo......ouo....',
        '..ovyo....ovyo....',
        '...ovyoooovyo.....',
        '...oijjjjjjIio....',
        '..oijjIIIIIIiio...',
        '..oiIIooeoooIio...',
        '..oiIIIIIIIIIio...',
        '.ooijjjoooojiioo..',
        'oijjjo344432oIIjo.',
        'ojIIIo4555432oIio.',
        'oIIiio3444332oiio.',
      ],
      armsA: ['o44o.........o21o.', 'o343o.......o3211o', 'o433o........o321o', 'ojIIo........oIiio', '.ooo..........ooo.'],
      armsB: ['.o44o.......o21o..', 'o4343o.....o3221o.', 'o4333o.....o3321o.', 'ojjIIo.....oIIiio.', '.oooo.......oooo..'],
      belly: ['....o334433221o...', '....oiijjIIiiio...', '....o333322211o...'],
      legs0: ['...o3321o.o3211o..', '...oiiio...oiiio..'],
      legs1: ['....o3321o3211o...', '....oiiio.oiiio...'],
      headDown: [
        '..................',
        '..................',
        '..................',
        '..ouo......ouo....',
        '..ovyooooooovyo...',
        '..oijjjjjjjjIio...',
        '..oiIIooeoooIio...',
        '.ooijjjIIIIjiioo..',
      ],
    },
    anims: {
      walk: [
        [['legs0', 0, 15], ['belly', 0, 12], ['top', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 15], ['belly', 0, 12], ['top', 0, 1], ['armsB', 0, 11]],
        [['legs0', 0, 15], ['belly', 0, 12], ['top', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 15], ['belly', 0, 12], ['top', 0, 1], ['armsB', 0, 11]],
      ],
      tell: [
        [['legs0', 0, 15], ['belly', 0, 12], ['top', 0, 2], ['headDown', 0, 1], ['armsB', 0, 11]],
        [['legs1', 0, 15], ['belly', 0, 12], ['top', 0, 2], ['headDown', 0, 1], ['armsB', 0, 11]],
      ],
    },
  },
  // Summoner: a hooded cultist with glowing eyes and a staff crowned with green witchfire.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '.....oooo.....',
        '....o3443o....',
        '...o344443o...',
        '..o3443333o...',
        '..o34aaaaa2o..',
        '.o344aeaeaa2o.',
        '.o34aaaaaaa2o.',
        '.o344aaaa222o.',
        'o3444222222o..',
        'o34333322221o.',
        'o3433332x2221o',
        'o3433322x2221o',
        'o343332222211o',
        'o33332222211o.',
        '.oooo1111ooo..',
      ],
      staff: ['ob.', 'cbo', 'ob.', '.u.', '.v.', '.v.', '.u.', '.v.', '.v.', '.u.', '.v.', '.u.', '.o.'],
      staffUp: ['occo', 'cXco', 'occo', '.vo.', '.v..', '.u..', '.v..', '.v..', '.u..', '.v..', '.u..'],
      staffUp2: ['obbo', 'bcbo', 'obbo', '.vo.', '.v..', '.u..', '.v..', '.v..', '.u..', '.v..', '.u..'],
      spark: ['c..c', '....', '....', 'c...'],
      hands: ['.........olo..'],
    },
    anims: {
      walk: [
        [['top', 0, 2], ['staff', 11, 2]],
        [['top', 0, 1], ['staff', 11, 1]],
        [['top', 0, 2], ['staff', 11, 2]],
        [['top', 0, 3], ['staff', 11, 3]],
      ],
      tell: [
        [['top', 0, 2], ['staffUp', 10, 0], ['spark', 9, 0]],
        [['top', 0, 1], ['staffUp2', 10, 0]],
      ],
    },
  },
  // Boss, the Warden: a crowned, caped knight of the deep with a glowing eye slit.
  boss: {
    ramp: 'boss',
    parts: {
      top: [
        '.......o.o.o......',
        '......oYoYoQo.....',
        '.oy..oqYQQQQQqoyo.',
        '.ovyo5544444443ovo',
        '.ouo5444444432ouo.',
        '...o4oooooooo32o..',
        '...o4oeeeeeeo32o..',
        '...o44ooooeoo32o..',
        '...o444333e33321o.',
        '..ooo4333o33321ooo',
        '.o5544o33333o2244o',
        'o55444o44443o2243o',
        'o4443oo4QQ43oo322o',
        '.ooooa44QYQ32oooo.',
        '.oba5443QQ332o32o.',
        '.obao4433332o432o.',
        '.obbo44322221oooo.',
        '.obbbo4322211obo..',
        '..obbo433o211obo..',
        '..oaao43o.o21oao..',
      ],
      legs0: ['....o432o.o21o....', '....oooo..ooo.....'],
      legs1: ['.....o43oo21o.....', '.....oooooooo.....'],
      legs2: ['...o432o...o21o...', '...oooo....ooo....'],
      mace: ['.oIo.', '.oIo.', 'oojoo', 'ojjIo', 'oIIio', '.ooo.'],
      maceUp: ['.ooo.', 'ojjIo', 'oIIio', 'oojoo', '.oIo.', '.oIo.', '.oIo.', '.oIo.', '.o4o.', 'o43o.'],
    },
    anims: {
      walk: [
        [['legs0', 0, 20], ['top', 0, 1], ['mace', 13, 16]],
        [['legs1', 0, 20], ['top', 0, 0], ['mace', 13, 15]],
        [['legs2', 0, 20], ['top', 0, 1], ['mace', 13, 16]],
        [['legs1', 0, 20], ['top', 0, 0], ['mace', 13, 15]],
      ],
      tell: [
        [['legs2', 0, 20], ['top', 0, 1], ['maceUp', 13, 0]],
        [['legs2', 0, 20], ['top', 0, 2], ['maceUp', 13, 1]],
      ],
    },
  },
};

// Gothic-only detail drawn over a creature: [x, y, char] in the coordinates of one part, so it
// moves with that part. 'H' is blood, 'W' cobweb; both have alpha 0 in the fantasy palette, which
// is why they sit in a layer of their own over the sprite instead of replacing its pixels.
const CREATURE_DECALS = {
  chaser: { top: [[4, 9, 'H'], [8, 9, 'H'], [8, 8, 'H']], armsA: [[1, 1, 'H'], [10, 1, 'H']], armsB: [[2, 1, 'H'], [9, 1, 'H']] },
  shooter: { body: [[6, 9, 'H'], [6, 10, 'H'], [8, 10, 'H']] },
  tank: { belly: [[6, 0, 'H'], [7, 0, 'H'], [8, 2, 'H']], armsA: [[1, 1, 'H']] },
  summoner: { top: [[1, 9, 'W'], [1, 10, 'W'], [2, 10, 'W'], [9, 13, 'H']] },
  boss: { mace: [[1, 3, 'H'], [2, 4, 'H'], [3, 3, 'H']], maceUp: [[1, 1, 'H'], [2, 2, 'H']], top: [[1, 14, 'W'], [1, 15, 'W'], [2, 15, 'W'], [1, 16, 'W']] },
};

// T6: a theme can draw its own design of a creature (src/art/enemies.js ENEMY_DESIGNS); otherwise
// the shared grid above is used. Own designs carry their own decals (none by default).
export const BIG_BOSS = 'big';
// The boss of `theme` (src/art/bosses.js), the Keep's warden where a theme has none yet.
const bossOf = (theme) => BOSS_DESIGNS[theme] ?? BOSS_DESIGNS.keep;
export const designOf = (name, theme) => (name === BIG_BOSS ? bossOf(theme) : ENEMY_DESIGNS[theme]?.[name] ?? CREATURES[name]);

function buildFrames(name, decals, theme) {
  const own = name === BIG_BOSS ? bossOf(theme) : ENEMY_DESIGNS[theme]?.[name];
  const c = own ?? CREATURES[name];
  const { w, h } = SPRITE_SIZE[name];
  const deco = (own ? own.decals : CREATURE_DECALS[name]) ?? {};
  const out = {};
  for (const [anim, frames] of Object.entries(c.anims)) {
    out[anim] = frames.map((layers) => {
      const g = blank(w, h);
      for (const [part, dx, dy] of layers) {
        if (!decals) paint(g, c.parts[part], dx, dy);
        else for (const [x, y, ch] of deco[part] ?? []) if (g[y + dy]?.[x + dx] !== undefined) g[y + dy][x + dx] = ch;
      }
      return toRows(g);
    });
  }
  return out;
}

// Frames for creature `name`: { walk: [rows...], idle?: [...], tell?: [...] }, each a full grid of
// SPRITE_SIZE[name] (w x h), built by painting the listed parts in order.
// `theme` picks that theme's own design where it has one.
export const creatureFrames = (name, theme) => buildFrames(name, false, theme);
// The matching decal layer for every frame (same shape; mostly transparent).
export const creatureDecals = (name, theme) => buildFrames(name, true, theme);

// ---------- projectiles, pickups, effects ----------
// Each entry: legend (char -> token) plus frames (arrays of rows). Native size = rows. Player shots
// glow: their outline is their own darkest step, not ink. Enemy shots keep an ink outline and a
// white-hot core so they read as danger on any floor.
const L = (ramp, extra = {}) => ({ o: 'ink', w: 'white', 1: `${ramp}1`, 2: `${ramp}2`, 3: `${ramp}3`, ...extra });
// Rotate a square grid 90 degrees clockwise.
const rot90 = (rows) => rows[0].split('').map((_, x) => rows.map((r) => r[x]).reverse().join(''));

const BLADE = [
  '..1111.',
  '.12333.',
  '1233...',
  '123....',
  '12w....',
  '.1.....',
  '.......',
];

export const SMALL = {
  bolt: { legend: L('bolt'), frames: [
    ['..11..', '.1221.', '12w321', '123321', '.1221.', '..11..'],
    ['.1..1.', '..22..', '.2ww3.', '.2332.', '..22..', '.1..1.'],
  ] },
  pellet: { legend: L('pellet'), frames: [
    ['.11.', '1w31', '1321', '.11.'],
    ['.11.', '1331', '13w1', '.11.'],
  ] },
  lance: { legend: L('lance'), frames: [
    ['.......11.', '1122233331', '.12233www3', '1122233331', '.......11.'],
    ['........1.', '.112233331', '1122333ww3', '.112233331', '........1.'],
  ] },
  blade: { legend: L('blade'), frames: [BLADE, rot90(BLADE), rot90(rot90(BLADE)), rot90(rot90(rot90(BLADE)))] },
  ebolt: { legend: L('ebolt'), frames: [
    ['.oooo.', 'o2332o', 'o3ww3o', 'o3ww2o', 'o2321o', '.oooo.'],
    ['.oooo.', 'o1221o', 'o23w2o', 'o2332o', 'o1221o', '.oooo.'],
  ] },
  // XP gems: a faceted crystal with a glint that runs across it.
  orbSmall: { legend: L('orb'), frames: [
    ['..o..', '.o3o.', 'o3w2o', 'o322o', '.o2o.', '..o..'],
    ['..o..', '.o3o.', 'o332o', 'o3w2o', '.o2o.', '..o..'],
    ['..o..', '.o3o.', 'o332o', 'o322o', '.o1o.', '..o..'],
    ['..o..', '.owo.', 'o332o', 'o322o', '.o2o.', '..o..'],
  ] },
  orbBig: { legend: L('orb'), frames: [
    ['...o...', '..o3o..', '.o3w32o', 'o33322o', 'o33222o', '.o3221o', '..o21o.', '...o...'],
    ['...o...', '..o3o..', '.o332o.', 'o3w322o', 'o33222o', '.o322o.', '..o2o..', '...o...'],
    ['...o...', '..o3o..', '.o332o.', 'o33322o', 'o33w22o', '.o322o.', '..o2o..', '...o...'],
    ['...o...', '..owo..', '.o332o.', 'o33322o', 'o33222o', '.o322o.', '..o1o..', '...o...'],
  ] },
  arrow: { legend: { o: 'ink', 1: 'glow1', 2: 'glow2', 3: 'glow3' }, frames: [[
    '.....oo..',
    '.....o1oo',
    'oooooo12o',
    'o1223333o',
    'oooooo12o',
    '.....o1oo',
    '.....oo..',
  ]] },
  // Hit spark: a white flash with gold rays that fly apart.
  spark: { legend: { 1: 'white', 2: 'uiGold2', 3: 'uiGold' }, frames: [
    ['........', '...2....', '..212...', '.21112..', '..212...', '...2....', '........', '........'],
    ['...3....', '...2....', '.3.1.3..', '32111233', '.3.1.3..', '...2....', '...3....', '........'],
    ['3..3..3.', '.2...2..', '........', '32...23.', '........', '.2...2..', '3..3..3.', '........'],
    ['3.....3.', '........', '........', '3.....3.', '........', '........', '3.....3.', '........'],
  ] },
  // Death puff: a cloud that swells, breaks into wisps and thins out.
  puff: { legend: { 1: 'uiGrey1', 2: 'uiGrey2', 3: 'uiGrey3', 4: 'uiGrey4' }, frames: [
    ['..........', '...44.....', '..4443....', '.444433...', '..43332...', '...332....', '..........', '..........'],
    ['....44....', '..444433..', '.4444433..', '.44443332.', '.3443332..', '..33322...', '...222....', '..........'],
    ['..44..44..', '.444434433', '44443.3332', '4443...332', '.333..3322', '.3322.322.', '..22..22..', '..........'],
    ['.44....44.', '4433..4332', '33.....322', '3.......22', '.3.....22.', '.22...22..', '..........', '..........'],
    ['.3......3.', '32......22', '2........2', '..........', '2........2', '.2......2.', '..........', '..........'],
    ['..........', '2........2', '..........', '..........', '..........', '2........2', '..........', '..........'],
  ] },
};

// ---------- telegraph glyphs ----------
export const TELEGRAPH = {
  hatch: { legend: { 1: 'hazard', 2: 'hazard2' }, frames: [
    ['1.......', '.1......', '..1.....', '...1....', '....1...', '.....1..', '......1.', '.......1'],
  ] },
  chevron: { legend: { 1: 'hazard', 2: 'hazard2' }, frames: [
    ['12......', '.12.....', '..12....', '...12...', '..12....', '.12.....', '12......', '........'],
  ] },
  dot: { legend: { 1: 'hazard2', 2: 'white' }, frames: [['.11.', '1221', '1221', '.11.']] },
  rune: { legend: { 1: 'rune', 2: 'white' }, frames: [
    ['.1111.', '12..21', '1.22.1', '1.22.1', '12..21', '.1111.'],
    ['..11..', '.1221.', '12..21', '12..21', '.1221.', '..11..'],
  ] },
};

// ---------- cursor: red corner brackets around a white dot ----------
export const CURSOR = {
  legend: { 1: 'cursor', 2: 'white', o: 'ink' },
  frames: [[
    'oooo.....oooo',
    'o11o.....o11o',
    'o1oo.....oo1o',
    'ooo.......ooo',
    '.............',
    '.....ooo.....',
    '.....o2o.....',
    '.....ooo.....',
    '.............',
    'ooo.......ooo',
    'o1oo.....oo1o',
    'o11o.....o11o',
    'oooo.....oooo',
  ]],
};

// ---------- icons ----------
// HUD icons are 8x8 (drawn at x2). Weapon and upgrade icons are 12x12: x2 in the HUD build row,
// x4 on the pick cards (48 px, a whole-number scale).
const IC = {
  o: 'ink', 1: 'uiGrey2', 2: 'uiGrey3', 3: 'uiGrey4', k: 'uiGrey1', w: 'white', t: 'wood3', T: 'wood4',
  r: 'uiRed', R: 'uiRed2', d: 'uiRed0', b: 'uiBlue', B: 'uiBlue2', e: 'uiBlue0', y: 'uiGold', Y: 'uiGold2', z: 'uiGold0',
  n: 'uiGreen', N: 'uiGreen2', g: 'uiGreen0', p: 'uiPurple', P: 'uiPurple2', h: 'uiPurple0',
};
export const HUD_ICONS = ['heart', 'heartEmpty', 'clock', 'skull', 'coin', 'stairs', 'ember'];
export const ICONS = {
  heart: ['.oo.oo..', 'oRRorro.', 'oRrrrdo.', 'orrrrdo.', '.orrdo..', '..odo...', '...o....', '........'],
  heartEmpty: ['.oo.oo..', 'o11o11o.', 'o1kkk1o.', 'o1kkk1o.', '.o1k1o..', '..o1o...', '...o....', '........'],
  clock: ['..oooo..', '.o3333o.', 'o33o332o', 'o33oo32o', 'o333332o', '.o2222o.', '..oooo..', '........'],
  skull: ['..oooo..', '.o3333o.', 'o333332o', 'o3kk3kko', 'o3kk3kko', '.o3332o.', '.o2o2oo.', '..oooo..'],
  coin: ['..oooo..', '.oYYyyo.', 'oYyzyyzo', 'oYyzyyzo', 'oyyzyyzo', '.oyyzzo.', '..oooo..', '........'],
  ember: ['...oo...', '..oYo...', '..oYyo..', '.oyYyro.', '.oyYYro.', 'oryYYyro', 'oRryyrRo', '.oooooo.'],
  stairs: ['ooo.....', 'o3ooo...', 'o233ooo.', 'o22233oo', 'o222223o', 'o111111o', 'oooooooo', '........'],
  w_bolt: ['............', '........ooo.', '.......oYwYo', '......oyYYYo', '.....oyyYyo.', '....ozyyoo..', '...ozyo.....', '..ozzo......', '.ozo........', '.oo.........', '............', '............'],
  w_scatter: ['........ooo.', '......zoYwYo', '....zz.oyyyo', '..zz....ooo.', '.z......ooo.', 'zzzzzzzoYwYo', '.z.....oyyyo', '..zz....ooo.', '....zz..ooo.', '......zoYwYo', '.......oyyyo', '........ooo.'],
  w_lance: ['.........ooo', '........oBwo', '.......oBBBo', '......oBbBo.', '.....oBbbo..', '....oBbbo...', '...oBbbo....', '..oBbeo.....', '.oyeeo......', 'oyyoo.......', 'ooo.........', '............'],
  w_orbit: ['............', '...oooo.....', '..oPPPPo....', '.oPhoooo....', '.oPo..oo....', '.oho.oPwo...', '.oo..ohpo...', '......oo.oo.', '.........oPo', '....ooooohPo', '....ohhhhPo.', '.....ooooo..'],
  u_power: ['.....oo.....', '....o32o....', '....o32o....', '....o32o....', '....o32o....', '....o32o....', '..oooooooo..', '..oRrrrrdo..', '..oooRdooo..', '....oRdo....', '....oRdo....', '.....oo.....'],
  u_haste: ['......ooooo.', '.....oYYYyo.', '....oYYyyo..', '...oYYyyo...', '..oYYYyyooo.', '..ooooYYyyo.', '.....oYyyo..', '....oYyyo...', '...oYyzo....', '..oYzo......', '..ozo.......', '..oo........'],
  u_multishot: ['............', '............', '.oo..oo..oo.', 'oYwooYwooYwo', 'oyyooyyooyyo', '.oo..oo..oo.', '..z...z...z.', '..z...z...z.', '..z...z...z.', '............', '............', '............'],
  u_pierce: ['............', '..oooo......', '.obBBbo.....', 'obo..obo....', 'obo..obo.oo.', 'ooyyyyyyyYwo', 'obo..obo.oo.', 'obo..obo....', '.obbbbo.....', '..oooo......', '............', '............'],
  u_velocity: ['............', '............', '............', 'bbbb...ooo..', '......oBBBo.', '.bbbbboBwBBo', '......obBbo.', 'bbbb...ooo..', '............', '............', '............', '............'],
  u_heavy: ['............', '...oooooo...', '..o332221o..', '.o3w3222211o', '.o33222221ko', '.o32222211ko', '.o22222111ko', '.o22221111ko', '..o21111kko.', '...oooooo...', '............', '............'],
  u_crit: ['.....oo.....', '.....oYo....', '....oYYyo...', 'oooooYYyoooo', 'oYYYYYwYyyyo', '.oyYYYYYyyo.', '..oyYYYyyo..', '..oYYyoyyo..', '.oYyo..oyyo.', '.ooo....ooo.', '............', '............'],
  u_stagger: ['..........y.', '.oooooooo..y', 'o3332222ko..', 'o3w32222ko.y', 'o2222211ko..', '.ooooooooo.y', '....oTto....', '....oTto....', '....oTto....', '....oTto....', '....oyzo....', '.....oo.....'],
  u_scholar: ['............', '..oooooooo..', '.oBBBBBBbbo.', '.oBbyyyybbo.', '.oBBBBBBbbo.', '.oBBbbbbbbo.', '.oBBbbbbbeo.', '.oBbbbbbbeo.', '.oeeeeeeeeo.', '.o33333332o.', '..oooooooo..', '............'],
  u_whirl: ['...oooooo...', '..oPPPPPPo..', '.oPphhhhpPo.', 'oPpo....ohPo', 'oPo.oooo.oPo', 'oPo.oPPo.oPo', 'oPo..ohPo.Po', 'oPho..oo.oPo', '.oPho...oPo.', '..oPhooohPo.', '...oPPPPPo..', '....ooooo...'],
  u_vigor: ['............', '..oo...oo...', '.oRRo.orro..', 'oRRrrorrrro.', 'oRrrrwrrrdo.', 'orrrwwwrrdo.', 'orrrrwrrddo.', '.orrrrrrdo..', '..orrrrdo...', '...orrdo....', '....odo.....', '.....o......'],
  u_fleet: ['oo..........', 'oNo.oooo....', 'oNNooNno....', '.oNNoNno....', '..oooNno....', '....oNnno...', '....oNnnnoo.', '....oNnnnnno', '....oggggggo', '....oooooooo', '............', '............'],
  u_regen: ['......oo....', '.....oNNo...', '..oo.oNnno..', '.oNNooNnngo.', 'oNnngoNngo..', '.onngoogo...', '..oogogo....', '....ogo.....', '....ogo.....', '...ooooo....', '..ottttto...', '...ooooo....'],
  u_ward: ['...oooooo...', '..oBBBBbbo..', '.oBBoooobeo.', 'oBBoyYYyobeo', 'oBoyYwYyyobo', 'oBoyYYYyyobo', 'oBoyyyyyzobo', 'oBBoyyyzobeo', '.oBBoooobeo.', '..obbbbeeo..', '...oooooo...', '............'],
  u_barrier: ['oooooooooooo', 'oBBBBBBbbbeo', 'oBBBBwBbbbeo', 'oBBBwwwbbbeo', 'oBBBBwBbbbeo', '.oBBBwbbbeo.', '.oBBBbbbbeo.', '..oBBbbbeo..', '...oBbbeo...', '....obeo....', '.....oo.....', '............'],
  u_siphon: ['.....oo.....', '....oRro....', '....oRro....', '...oRrrro...', '..oRRrrrro..', '..oRrrrrdo..', '.oRwrrrrrdo.', '.oRwrrrrrdo.', '.orrrrrrddo.', '..orrrrddo..', '...oddddo...', '....oooo....'],
};
export const ICON_LEGEND = IC;

// ---------- 9-slice panel for pick cards (12x12 native, 4 px corners) ----------
// A bevelled frame (light top and left, dark bottom and right) with a rivet in each corner.
export const PANEL = {
  legend: { o: 'ink', 1: 'panelEdge2', 2: 'panelEdge', 3: 'panel', 4: 'panel2', Y: 'uiGold2', y: 'uiGold', z: 'uiGold0' },
  frames: [
    [ // upgrade cards
      '.oooooooooo.',
      'oY11111111Yo',
      'o1oooooooo2o',
      'o1o444444o2o',
      'o1o433333o2o',
      'o1o433333o2o',
      'o1o433333o2o',
      'o1o433333o2o',
      'o1o333333o2o',
      'o1oooooooo2o',
      'oY22222222Yo',
      '.oooooooooo.',
    ],
    [ // weapon cards: gold trim
      '.oooooooooo.',
      'oYYYYYYYYYYo',
      'oYoooooooozo',
      'oYo444444ozo',
      'oyo433333ozo',
      'oyo433333ozo',
      'oyo433333ozo',
      'oyo433333ozo',
      'oyo333333ozo',
      'oyoooooooozo',
      'oYzzzzzzzzYo',
      '.oooooooooo.',
    ],
  ],
};

// The round recess an icon sits in on a pick card (drawn at x4 behind the 48 px icon).
export const SOCKET = {
  legend: { o: 'ink', 1: 'panelEdge2', 2: 'panelEdge', k: 'uiGrey1' },
  frames: [[
    '....oooooo....',
    '..oo111111oo..',
    '.o11kkkkkk12o.',
    '.o1kkkkkkkk2o.',
    'o1kkkkkkkkkk2o',
    'o1kkkkkkkkkk2o',
    'o1kkkkkkkkkk2o',
    'o1kkkkkkkkkk2o',
    'o1kkkkkkkkkk2o',
    'o1kkkkkkkkkk2o',
    '.o1kkkkkkkk2o.',
    '.o12kkkkkk22o.',
    '..oo222222oo..',
    '....oooooo....',
  ]],
};

// ---------- tiles (16x16 native) ----------
// The floor is one seamless 64x64 pattern (4x4 tiles), so stone seams cross tile edges and no
// tiling grid shows. A map cell draws the tile at (x mod 4, y mod 4) of the pattern. Each of those
// 16 cells exists plain, with a decal (moss, grass, pebbles; blood, bones, cracks) and in the
// shade of a wall to the north, west or both. Fantasy and gothic draw different stonework over
// the same fill: theme-only tokens (f* and g*) carry each pattern.
export const FLOOR_CELLS = 4;
const MACRO = 16 * FLOOR_CELLS;
const FLOOR_LEGEND = {
  b: 'fl3', s: 'fSeam', d: 'fDark', l: 'fLite', h: 'fHi', S: 'gSeam', D: 'gDark', L: 'gLite', H: 'gHi',
  m: 'moss', M: 'moss2', t: 'grass', p: 'pebble', c: 'crack', r: 'blood', R: 'blood2', k: 'skull', K: 'ink', x: 'shadow', y: 'shadow2',
};

// Fantasy: irregular flagstones (crazy paving). Stone centres sit on a jittered grid that wraps
// around the 64x64 pattern; each pixel belongs to the nearest centre. Seams are 1 px, the pixel
// under or right of a seam is lit, the pixel over or left of one is in shade, and stones vary a
// little in tone. A few carry a chip or a hairline crack.
function fantasyFloor() {
  const rnd = lcg(9127);
  const N = 5; // centres per side
  const step = MACRO / N;
  const pts = [];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const sx = (j % 2) * step * 0.5;
      pts.push([(i * step + sx + step * (0.2 + rnd() * 0.6)) % MACRO, j * step + step * (0.2 + rnd() * 0.6), rnd()]);
    }
  }
  const id = blank(MACRO, MACRO, 0);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      let best = 1e9;
      let bi = 0;
      pts.forEach(([px, py], k) => {
        let dx = Math.abs(x + 0.5 - px); dx = Math.min(dx, MACRO - dx);
        let dy = Math.abs(y + 0.5 - py); dy = Math.min(dy, MACRO - dy);
        const d = dx * dx * 1.15 + dy * dy; // slightly wider than tall
        if (d < best) { best = d; bi = k; }
      });
      id[y][x] = bi;
    }
  }
  const at = (x, y) => id[(y + MACRO) % MACRO][(x + MACRO) % MACRO];
  const seam = (x, y) => at(x, y) !== at(x + 1, y) || at(x, y) !== at(x, y + 1);
  const g = blank(MACRO, MACRO);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      const tone = pts[at(x, y)][2];
      let c = '.';
      if (seam(x, y)) c = 's';
      else if (seam(x, y - 1) || seam(x - 1, y)) c = 'l';
      else if (seam(x, y + 1) || seam(x + 1, y)) c = 'd';
      else if (tone < 0.22) c = 'd';
      else if (tone > 0.84) c = 'l';
      g[y][x] = c;
    }
  }
  // glints on the lit edge of some stones, hairline cracks in others
  pts.forEach(([px, py, tone], k) => {
    const r = (tone * 7.31) % 1;
    const cx = Math.floor(px);
    const cy = Math.floor(py);
    if (r < 0.25) {
      for (let y = cy; y > cy - 8; y--) if (g[(y + MACRO) % MACRO][cx % MACRO] === 'l') { for (let d = -1; d <= 1; d++) if (at(cx + d, y) === k && g[(y + MACRO) % MACRO][(cx + d + MACRO) % MACRO] === 'l') g[(y + MACRO) % MACRO][(cx + d + MACRO) % MACRO] = 'h'; break; }
    } else if (r < 0.4) {
      let x = cx;
      for (let y = cy - 2; y < cy + 3; y++) { if (at(x, y) === k) g[(y + MACRO) % MACRO][(x + MACRO) % MACRO] = 's'; if (y % 2) x += 1; }
    }
  });
  return g;
}

// Gothic: large square slabs, offset by half a slab on alternate rows, some split into halves or
// quarters, some cracked across, a few engraved with a cross. Shifted so slab joints never sit on
// tile edges.
function gothicFloor() {
  const g = blank(MACRO, MACRO);
  const rnd = lcg(5501);
  const SX = 5;
  const SY = 3;
  const set = (x, y, c) => { g[(((y + SY) % MACRO) + MACRO) % MACRO][(((x + SX) % MACRO) + MACRO) % MACRO] = c; };
  const slab = (x0, y0, w, h, engrave) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        let c = '.';
        if (y === y0 || x === x0) c = 'S';
        else if (y === y0 + 1 || x === x0 + 1) c = 'H';
        else if (y === y0 + h - 1 || x === x0 + w - 1) c = 'D';
        set(x, y, c);
      }
    }
    if (engrave && w >= 12 && h >= 12) {
      const cx = x0 + Math.floor(w / 2);
      const cy = y0 + Math.floor(h / 2) - 1;
      for (let d = -3; d <= 3; d++) { set(cx, cy + d, 'S'); set(cx + 1, cy + d, 'L'); }
      for (let d = -2; d <= 2; d++) { set(cx + d, cy - 1, 'S'); set(cx + d, cy, 'L'); }
      set(cx, cy - 1, 'S');
    } else if (rnd() < 0.16 && w >= 12) {
      // a hairline crack across part of the slab
      let x = x0 + 3 + Math.floor(rnd() * (w - 6));
      const len = 5 + Math.floor(rnd() * (h - 6));
      for (let y = y0 + 2; y < y0 + 2 + len; y++) {
        set(x, y, 'S');
        if (rnd() < 0.35) { x += rnd() < 0.5 ? 1 : -1; x = Math.max(x0 + 2, Math.min(x0 + w - 3, x)); }
      }
    }
  };
  for (let r = 0; r < 4; r++) {
    const y0 = r * 16;
    const off = (r % 2) * 8;
    for (let i = 0; i < 4; i++) {
      const x0 = i * 16 + off;
      const t = rnd();
      if (t < 0.25) { slab(x0, y0, 8, 16); slab(x0 + 8, y0, 8, 16); } else if (t < 0.38) {
        slab(x0, y0, 8, 8); slab(x0 + 8, y0, 8, 8); slab(x0, y0 + 8, 8, 8); slab(x0 + 8, y0 + 8, 8, 8);
      } else slab(x0, y0, 16, 16, false);
    }
  }
  return g;
}

let floorMacro = null;
function floorPattern() {
  if (floorMacro) return floorMacro;
  const f = fantasyFloor();
  const gth = gothicFloor();
  floorMacro = { f, g: gth };
  return floorMacro;
}
const cellOf = (g, cx, cy) => g.slice(cy * 16, cy * 16 + 16).map((r) => r.slice(cx * 16, cx * 16 + 16).join(''));

// Small decal shapes, drawn at a position in a 16x16 grid.
const DECALS = {
  moss: ['.mm.', 'mMMm', '.mMm', '..m.'],
  moss2: ['mm..', 'mMm.', '.mmm'],
  grass: ['t.t', 't.t.', '.t.'],
  tuft: ['.t..', 't.t.', 't.tt'],
  pebbles: ['p...', 'pp.p', '....'],
  pebble2: ['.pp', 'pp.'],
  blood: ['..r.', '.rRr', 'rRRr', '.rr.', '..r.'],
  splat: ['r...r', '.rRr.', 'rRRRr', '.rRr.', '..r..'],
  drip: ['rr', 'r.', 'r.'],
  bone: ['k..', 'kkk', '..k'],
  bones: ['k...k', '.kkk.', 'k...k'],
  skull: ['.kkk.', 'kKkKk', 'kkkkk', '.k.k.'],
  crack: ['c...', '.cc.', '...c', '...c'],
  crack2: ['..c', '.c.', 'cc.', 'c..'],
  cross: ['..c..', '..c..', 'ccccc', '..c..', '..c..', '..c..'],
};
const FLOOR_DECOR = [
  [['moss', 2, 9], ['blood', 10, 3]], [['tuft', 9, 4], ['bones', 3, 10]], [['pebbles', 5, 11], ['crack', 9, 2]],
  [['moss2', 10, 10], ['splat', 3, 4]], [['grass', 4, 3], ['skull', 9, 9]], [['moss', 11, 2], ['cross', 4, 6]],
  [['pebble2', 3, 6], ['drip', 11, 11]], [['tuft', 2, 11], ['blood', 8, 7]], [['moss2', 6, 5], ['bone', 11, 12]],
  [['grass', 11, 9], ['cross', 3, 4]], [['pebbles', 9, 3], ['splat', 4, 10]], [['moss', 4, 11], ['bones', 9, 3]],
  [['tuft', 10, 6], ['crack2', 4, 4]], [['moss2', 2, 2], ['blood', 11, 10]], [['pebble2', 11, 11], ['skull', 3, 3]],
  [['grass', 6, 10], ['drip', 10, 2]],
];
const placed = (list) => { const g = blank(16, 16); for (const [name, x, y] of list) paint(g, DECALS[name], x, y); return toRows(g); };

// Shade cast by a wall to the north, west, or both (light comes from the top left).
const SHADE = {
  N: Array.from({ length: 16 }, (_, y) => (y < 3 ? 'x' : (y < 5 ? 'y' : '.')).repeat(16)),
  W: Array.from({ length: 16 }, () => `xxy${'.'.repeat(13)}`),
};
SHADE.NW = SHADE.N.map((r, y) => r.split('').map((c, x) => (c !== '.' ? c : SHADE.W[y][x])).join(''));

// ---------- walls ----------
// A wall face is the vertical front of a wall seen from the south: a lit coping row on top, three
// courses of small bricks (fantasy) or two courses of chamfered ashlar (gothic) and a dark plinth.
// Five variants: two plain, one with growth or decay, one torch, one banner. `mask` bits draw an
// end cap on a side that is not wall (1 west, 2 east).
const WALL_LEGEND = {
  o: 'ink', b: 'wl3', A: 'wl1', B: 'wl2', C: 'wl4', D: 'wl5', 1: 'fw1', 2: 'fw2', 3: 'fw3', 4: 'gw1', 5: 'gw2', 6: 'gw3',
  m: 'moss', M: 'moss2', i: 'ivy', I: 'ivy2', c: 'crack', r: 'blood', R: 'blood2', W: 'web', k: 'skull',
  f: 'torch', F: 'torch2', j: 'iron2', J: 'iron3', h: 'iron1', g: 'cloth1', G: 'cloth2', E: 'cloth3', q: 'gold2', Q: 'gold3',
  t: 'top1', u: 'top2', v: 'top3', x: 'shadow', y: 'shadow2', 7: 'rim1', 8: 'rim2', 9: 'rim3',
};
export const FACE_VARIANTS = 5;

function wallFaceBase(seed) {
  const rnd = lcg(seed);
  const g = blank(16, 16, 'b');
  for (let x = 0; x < 16; x++) { g[0][x] = 'D'; g[1][x] = 'C'; g[14][x] = 'B'; g[15][x] = 'A'; }
  // fantasy bricks: courses at rows 2-5, 6-9, 10-13; 8 wide, offset 4 on alternate courses
  const fan = blank(16, 16);
  for (let c = 0; c < 3; c++) {
    const y0 = 2 + c * 4;
    const off = (c % 2) * 4;
    for (let x = 0; x < 16; x++) fan[y0 + 3][x] = '1';
    for (let b = -1; b < 2; b++) {
      const x0 = b * 8 + off;
      const tone = rnd();
      for (let y = y0; y < y0 + 3; y++) {
        for (let x = x0; x < x0 + 8; x++) {
          if (x < 0 || x > 15) continue;
          if (x === x0 + 7) fan[y][x] = '1';
          else if (y === y0) fan[y][x] = '3';
          else if (x === x0 + 6 || y === y0 + 2) fan[y][x] = '2';
          else if (tone < 0.25) fan[y][x] = '2';
        }
      }
      if (rnd() < 0.35) { const cx = x0 + 1 + Math.floor(rnd() * 5); if (cx >= 0 && cx < 16) fan[y0 + 1][cx] = '1'; }
    }
  }
  // gothic ashlar: rows 2-7 and 8-13, 8 wide, offset 4, with a lit chamfer on top and left
  const goth = blank(16, 16);
  for (let c = 0; c < 2; c++) {
    const y0 = 2 + c * 6;
    const off = (c % 2) * 4;
    for (let b = -1; b < 2; b++) {
      const x0 = b * 8 + off;
      for (let y = y0; y < y0 + 6; y++) {
        for (let x = x0; x < x0 + 8; x++) {
          if (x < 0 || x > 15) continue;
          if (y === y0 + 5 || x === x0 + 7) goth[y][x] = '4';
          else if (y === y0 || x === x0) goth[y][x] = '6';
          else if (y === y0 + 4 || x === x0 + 6) goth[y][x] = '5';
        }
      }
    }
  }
  return { base: toRows(g), fan: toRows(fan), goth: toRows(goth) };
}

const FACE_DECOR = [
  null,
  null,
  // growth (fantasy) and decay (gothic)
  [
    '.iIi.......Wc.W.',
    '.iIi........W.W.',
    '..i..........W..',
    '..I.......c.....',
    '..i........c....',
    '...........c....',
    '..........c.....',
    '........r.......',
    '........r.......',
    '........R.......',
    '................',
    '................',
    'mm..............',
    'mMm.......r.....',
    '.mmm.....rRr....',
    '................',
  ],
  // a torch in an iron sconce
  [
    '................',
    '.......FF.......',
    '......FfFf......',
    '......fFFf......',
    '.......ff.......',
    '......JjjJ......',
    '.......jh.......',
    '.......jh.......',
    '......hjjh......',
    '.......hh.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  // a hanging banner with a gold device
  [
    '....hJJJJJJh....',
    '....gGGGGGGg....',
    '....gEEEEEGg....',
    '....gEEqEEGg....',
    '....gEqQqEGg....',
    '....gEEqEEGg....',
    '....gEEqEEGg....',
    '....gEEEEEGg....',
    '....gGEEEGGg....',
    '....g.GEGG.g....',
    '.......GG.......',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
];

function wallFaceTile(v, mask) {
  const { base, fan, goth } = wallFaceBase(40 + v * 13);
  const decor = FACE_DECOR[v] ?? blank(16, 16).map((r) => r.join(''));
  const cap = blank(16, 16);
  for (let y = 0; y < 16; y++) {
    if (mask & 1) { cap[y][0] = 'o'; cap[y][1] = y < 2 ? 'D' : 'C'; }
    if (mask & 2) { cap[y][15] = 'o'; cap[y][14] = y < 2 ? 'C' : 'B'; }
  }
  return [base, fan, goth, decor, toRows(cap)];
}

// A wall top is the dark cap of a wall seen from above, with faint masonry. Where a side borders
// floor it gets an ink outline and a lit rim. `mask` bits: 1 north, 2 east, 4 west are not wall;
// 8 and 16 close an inner corner when only the north-east or north-west diagonal is not wall.
function wallTopTile(mask) {
  const g = blank(16, 16, 't');
  const rnd = lcg(733);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const course = Math.floor(y / 8);
      if (y % 8 === 7 || (x + course * 5) % 11 === 0) g[y][x] = 'u';
      else if (rnd() < 0.04) g[y][x] = 'v';
    }
  }
  const N = mask & 1; const E = mask & 2; const W = mask & 4;
  if (N) for (let x = 0; x < 16; x++) { g[0][x] = 'o'; g[1][x] = '9'; g[2][x] = '8'; g[3][x] = '7'; }
  if (W) for (let y = 0; y < 16; y++) { g[y][0] = 'o'; g[y][1] = '9'; g[y][2] = '7'; }
  if (E) for (let y = 0; y < 16; y++) { g[y][15] = 'o'; g[y][14] = '8'; g[y][13] = '7'; }
  if (N && W) { g[1][1] = 'o'; g[0][1] = 'o'; g[1][0] = 'o'; g[2][1] = '9'; g[1][2] = '9'; }
  if (N && E) { g[1][14] = 'o'; g[0][14] = 'o'; g[1][15] = 'o'; g[1][13] = '9'; g[2][14] = '8'; }
  if ((mask & 8) && !N && !E) { g[0][15] = 'o'; g[0][14] = '8'; g[1][15] = '9'; g[2][15] = '8'; }
  if ((mask & 16) && !N && !W) { g[0][0] = 'o'; g[0][1] = '9'; g[1][0] = '9'; g[2][0] = '8'; }
  return [toRows(g)];
}

// ---------- props (room clutter) ----------
// Every theme's prop set, its variants and its animation frames live in src/art/props.js (T2).
export {
  PROP_SETS, PROP_SET_IDS, PROP_SLOTS, PROP_VARIANTS, PROP_FRAMES, PROP_H, PROP_ANIM_FPS, propSetInfo, propSprite,
} from './props.js';

// The chest: kept in the atlas for later use (no room draws it). 0 closed, 1 open with gold.
const CHEST = [
  '................',
  '................',
  '...oooooooooo...',
  '..oTTTTTTTTTto..',
  '.oTttttttttttro.',
  '.otjjjjYGjjjjio.',
  '.oqqqqoYGoqqqqo.',
  '.oooooooooooooo.',
  '.oTtttoGGottrro.',
  '.otttroYGorrrqo.',
  '.otttroooorrrqo.',
  '.ojIIIIIIIIIIio.',
  '.otttttrrrrrrqo.',
  '.oqqqqqqqqqqqqo.',
  '..oooooooooooo..',
  '................',
];
const CHEST_OPEN = [
  '...oooooooooo...',
  '..oTttttttttro..',
  '..otrrrrrrrrqo..',
  '..oiiiiiiiiiio..',
  '.oGYGYGYGYGYGGo.',
  '.oYGYYGGYGYGGgo.',
  '.oooooooooooooo.',
  '.oTtttoGGottrro.',
  '.otttroYGorrrqo.',
  '.otttroooorrrqo.',
  '.otttrrrrrrrrqo.',
  '.ojIIIIIIIIIIio.',
  '.otttttrrrrrrqo.',
  '.oqqqqqqqqqqqqo.',
  '..oooooooooooo..',
  '................',
];

// ---------- stairs ----------
// A stairwell going down into the dark, framed in stone. Locked: an iron grate with a padlock.
// Open: the depths glow and pulse.
const STAIR_LEGEND = {
  o: 'ink', 1: 'stair1', 2: 'stair2', 3: 'stair3', 4: 'stair4', w: 'stone1', W: 'stone2', T: 'stone3', U: 'stone4',
  i: 'iron1', I: 'iron2', j: 'iron3', G: 'gold2', Y: 'gold3', a: 'glow1', b: 'glow2', c: 'glow3',
};
// Seen from above: an opening in the floor whose steps go down and away to the north, the well
// narrowing and darkening with depth. The near step is level with the floor (no frame below it).
const STAIR_BASE = [
  '................',
  '.oooooooooooooo.',
  '.owww111111WWWo.',
  '.owww111111WWWo.',
  '.oww22222222WWo.',
  '.oww11111111WWo.',
  '.ow3333333333Wo.',
  '.ow2222222222Wo.',
  '.ow1111111111Wo.',
  '.oU4444444444Uo.',
  '.oT3333333333To.',
  '.oT2222222222To.',
  '.oUUUUUUUUUUUUo.',
  '.oTTTTTTTTTTTTo.',
  '.o............o.',
  '................',
];
const STAIR_GRATE = [
  '................',
  '................',
  '..ojojojojojojo.',
  '..ojIoIoIoIoIjo.',
  '.ojjjjjjjjjjjjjo',
  '..ojIoIoIoIoIjo.',
  '..ojIoIoGGoIIjo.',
  '..ojIoIGooGIIjo.',
  '.ojjjjjYGGYjjjjo',
  '..ojIoGYYGGoIjo.',
  '..ojIooooooIIjo.',
  '..ojIoIoIoIoIjo.',
  '.oiiiiiiiiiiiiio',
  '................',
  '................',
  '................',
];
// Open: light wells up from the depths, a band of it climbing the steps each frame, motes rising.
function stairOpen(k) {
  const g = STAIR_BASE.map((r) => r.split(''));
  const glow = ['c', 'b', 'a', 'a'];
  for (let y = 2; y <= 11; y++) {
    for (let x = 2; x <= 13; x++) {
      const band = (y - 2 + k * 2) % 8;
      if (g[y][x] === '1') g[y][x] = y <= 3 ? (band < 3 ? 'c' : 'b') : glow[Math.min(3, Math.floor(band / 2))];
      else if (g[y][x] === '2' && band < 2) g[y][x] = 'a';
    }
  }
  const motes = [[5, 9], [10, 7], [7, 5], [9, 10], [4, 6], [11, 4]];
  motes.forEach(([x, y], i) => { const yy = y - ((k + i) % 4); if (yy >= 2) g[yy][x] = 'c'; });
  return toRows(g);
}

// ---------- T3 tile sets: Sunken Halls and Fungal Caverns ----------
// Keep and Crypt share the `classic` set above (two stoneworks over one fill, picked by alpha). The
// T3 themes draw their own floor pattern, decals and wall faces; the wall tops are shared and take the
// theme's top* and rim* colours. Every set fills the same atlas keys, so the sheet layout never changes.
export const TILE_SETS = ['classic', 'sunken', 'caverns', 'forge', 'abyss', 'hell'];
const T3_FLOOR_LEGEND = {
  ...FLOOR_LEGEND,
  P: 'pud1', Q: 'pud2', a: 'alg1', A: 'alg2', w: 'drp', n: 'brn1', N: 'brn2',
  g: 'gcap1', G: 'gcap2', v: 'gstem', z: 'spore', o: 'root1', O: 'root2',
};
const T3_WALL_LEGEND = {
  ...WALL_LEGEND,
  a: 'alg1', z: 'alg2', w: 'drp', n: 'brn1', N: 'brn2', P: 'pud1',
  K: 'gcap1', L: 'gcap2', s: 'gstem', p: 'spore', e: 'root1', H: 'root2',
};

// Sunken: worn square tiles, 8 native px with a 1 px grout line, a few large 16 px slabs, tone
// varying tile to tile, chipped corners, wet glints. Shifted so the grout never sits on a map tile edge.
function sunkenFloor() {
  const rnd = lcg(4421);
  const g = blank(MACRO, MACRO);
  const set = (x, y, c) => { g[(((y + 5) % MACRO) + MACRO) % MACRO][(((x + 3) % MACRO) + MACRO) % MACRO] = c; };
  const n8 = MACRO / 8;
  const used = blank(n8, n8, 0);
  const tile = (x0, y0, n) => {
    const tone = rnd();
    const worn = rnd();
    for (let y = y0; y < y0 + n; y++) {
      for (let x = x0; x < x0 + n; x++) {
        let c = '.';
        if (x === x0 || y === y0) c = 's';
        else if (x === x0 + 1 || y === y0 + 1) c = 'l';
        else if (x === x0 + n - 1 || y === y0 + n - 1) c = 'd';
        else if (tone < 0.22) c = 'd';
        else if (tone > 0.86) c = 'l';
        set(x, y, c);
      }
    }
    if (worn < 0.45) { // a chipped corner
      const k = Math.floor(rnd() * 4);
      const cx = k & 1 ? x0 + n - 1 : x0 + 1;
      const cy = k & 2 ? y0 + n - 1 : y0 + 1;
      const sx = k & 1 ? -1 : 1;
      const sy = k & 2 ? -1 : 1;
      set(cx, cy, 's'); set(cx + sx, cy, 's'); set(cx, cy + sy, 's');
    } else if (worn > 0.8) { set(x0 + 2, y0 + 2, 'h'); set(x0 + 3, y0 + 2, 'h'); set(x0 + 2, y0 + 3, 'h'); } // a wet glint
    if (n === 16 && rnd() < 0.6) { // a crack across a big slab
      let x = x0 + 4 + Math.floor(rnd() * 8);
      for (let y = y0 + 2; y < y0 + 13; y++) { set(x, y, 's'); if (rnd() < 0.4) x = Math.max(x0 + 2, Math.min(x0 + 13, x + (rnd() < 0.5 ? 1 : -1))); }
    }
  };
  for (let j = 0; j < n8; j++) {
    for (let i = 0; i < n8; i++) {
      if (used[j][i]) continue;
      if (i % 2 === 0 && j % 2 === 0 && i + 1 < n8 && j + 1 < n8 && rnd() < 0.3) {
        used[j][i] = used[j][i + 1] = used[j + 1][i] = used[j + 1][i + 1] = 1;
        tile(i * 8, j * 8, 16);
      } else { used[j][i] = 1; tile(i * 8, j * 8, 8); }
    }
  }
  return g;
}

// Caverns: rough cave floor. Smooth value noise for broad light and dark patches, broken fissures
// along the edges of large rock plates, grit and pits.
function cavernsFloor() {
  const rnd = lcg(6607);
  const L = 8;
  const n = MACRO / L;
  const lat = Array.from({ length: n * n }, () => rnd());
  const lv = (i, j) => lat[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
  const noise = (x, y) => {
    const i = Math.floor(x / L);
    const j = Math.floor(y / L);
    const fx = (x % L) / L;
    const fy = (y % L) / L;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = lv(i, j) + (lv(i + 1, j) - lv(i, j)) * sx;
    const b = lv(i, j + 1) + (lv(i + 1, j + 1) - lv(i, j + 1)) * sx;
    return a + (b - a) * sy;
  };
  const N = 4;
  const step = MACRO / N;
  const pts = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([i * step + step * (0.15 + rnd() * 0.7), j * step + step * (0.15 + rnd() * 0.7)]);
  const id = blank(MACRO, MACRO, 0);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      let best = 1e9;
      pts.forEach(([px, py], k) => {
        let dx = Math.abs(x + 0.5 - px); dx = Math.min(dx, MACRO - dx);
        let dy = Math.abs(y + 0.5 - py); dy = Math.min(dy, MACRO - dy);
        const d = dx * dx + dy * dy * 1.3;
        if (d < best) { best = d; id[y][x] = k; }
      });
    }
  }
  const at = (x, y) => id[(y + MACRO) % MACRO][(x + MACRO) % MACRO];
  const g = blank(MACRO, MACRO);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      const v = noise(x, y);
      const r = rnd();
      const fissure = (at(x, y) !== at(x + 1, y) || at(x, y) !== at(x, y + 1)) && noise(x + 32, y + 17) > 0.38;
      let c = '.';
      if (fissure) c = 's';
      else if (r < 0.025) c = 's';
      else if (r < 0.05) c = 'h';
      else if (v < 0.3) c = 'd';
      else if (v > 0.7) c = 'l';
      else if (r < 0.15) c = v < 0.5 ? 'd' : 'l';
      g[y][x] = c;
    }
  }
  // the pixel under a fissure catches the light
  for (let y = 0; y < MACRO; y++) for (let x = 0; x < MACRO; x++) if (g[y][x] === 's' && g[(y + 1) % MACRO][x] === '.') g[(y + 1) % MACRO][x] = 'l';
  return g;
}

const T3_DECALS = {
  puddle: ['.PPPP.', 'PPQQPP', 'PPPPQP', '.PPPP.'],
  puddle2: ['..PPP..', '.PPPQPP', 'PPQPPPP', '.PPPPP.', '...PP..'],
  algae: ['.a..', 'aAa.', 'aAAa', '.aa.'],
  algae2: ['aa.a', '.aAa', '..a.'],
  drip: ['.w.', 'wPw', '.w.'],
  drips: ['w...', '....', '..w.', '.wPw'],
  barnacle: ['.n.', 'nNn', '.n.'],
  barnacles: ['nN.n', 'Nn.N', '.nNn'],
  cap: ['.gGg.', 'gGGGg', '..v..', '..v..'],
  caps: ['gG...', 'vgGg.', 'v.v..', '..v..'],
  spores: ['z..z.', '..z..', 'z...z'],
  spore2: ['.z.', 'z.z'],
  roots: ['oo....', '.oOo..', '...ooO', '.....o'],
  roots2: ['o...', 'Oo..', '.oo.', '..Oo', '...o'],
};
const T3_FLOOR_DECOR = {
  sunken: [
    [['puddle', 3, 9], ['algae', 11, 3]], [['barnacles', 9, 4], ['drip', 3, 11]], [['puddle2', 5, 3], ['algae2', 2, 11]],
    [['algae', 10, 10], ['drips', 3, 3]], [['barnacle', 4, 4], ['puddle', 8, 9]], [['puddle2', 7, 8], ['barnacle', 3, 2]],
    [['algae2', 3, 6], ['drip', 11, 11]], [['drips', 2, 10], ['barnacles', 9, 3]], [['puddle', 6, 5], ['algae', 11, 11]],
    [['barnacle', 11, 9], ['puddle2', 2, 2]], [['algae', 9, 3], ['drip', 4, 10]], [['puddle', 3, 10], ['barnacles', 10, 3]],
    [['drips', 10, 6], ['algae2', 4, 4]], [['algae', 2, 2], ['puddle', 9, 10]], [['barnacles', 11, 11], ['puddle2', 3, 3]],
    [['algae2', 6, 10], ['drip', 10, 2]],
  ],
  caverns: [
    [['cap', 2, 9], ['spores', 10, 3]], [['roots', 9, 4], ['spore2', 3, 10]], [['caps', 5, 10], ['roots2', 10, 2]],
    [['spores', 10, 10], ['cap', 3, 3]], [['roots2', 4, 3], ['spore2', 10, 10]], [['cap', 11, 2], ['roots', 3, 8]],
    [['spore2', 3, 6], ['caps', 10, 10]], [['roots', 2, 11], ['spores', 9, 6]], [['caps', 6, 4], ['spore2', 11, 12]],
    [['spores', 11, 9], ['roots2', 3, 3]], [['cap', 9, 3], ['roots', 3, 10]], [['roots2', 4, 9], ['spores', 9, 3]],
    [['caps', 10, 6], ['spore2', 4, 4]], [['spores', 2, 2], ['cap', 11, 10]], [['roots', 9, 11], ['caps', 3, 3]],
    [['spore2', 6, 10], ['roots2', 10, 2]],
  ],
};
const t3Placed = (list) => { const g = blank(16, 16); for (const [name, x, y] of list) paint(g, T3_DECALS[name], x, y); return toRows(g); };

// Sunken wall face: a lit coping, four courses of small green-stained bricks (6 wide, 2 rows and a
// mortar line), algae streaks running down from the joints, a slimy band at the old waterline.
function sunkenFace(seed) {
  const rnd = lcg(seed);
  const g = blank(16, 16, 'b');
  for (let x = 0; x < 16; x++) { g[0][x] = 'D'; g[1][x] = 'C'; g[14][x] = 'B'; g[15][x] = 'A'; }
  const br = blank(16, 16);
  for (let c = 0; c < 4; c++) {
    const y0 = 2 + c * 3;
    const off = (c % 2) * 3;
    for (let x = 0; x < 16; x++) br[y0 + 2][x] = '1';
    for (let b = -1; b < 3; b++) {
      const x0 = b * 6 + off;
      const tone = rnd();
      for (let x = x0; x < x0 + 6; x++) {
        if (x < 0 || x > 15) continue;
        if (x === x0 + 5) { br[y0][x] = '1'; br[y0 + 1][x] = '1'; } else {
          br[y0][x] = tone < 0.3 ? '2' : '3';
          br[y0 + 1][x] = tone > 0.75 ? '3' : '2';
        }
      }
    }
  }
  const st = blank(16, 16);
  for (let k = 0; k < 3; k++) { // algae streaks
    const x = Math.floor(rnd() * 16);
    let y = 2 + Math.floor(rnd() * 5);
    const len = 3 + Math.floor(rnd() * 6);
    for (let i = 0; i < len && y < 14; i++, y++) if (rnd() < 0.85) st[y][x] = i === 0 ? 'z' : 'a';
  }
  for (let x = 0; x < 16; x++) { // the waterline: slime below, a wet glint along it
    if (rnd() < 0.8) st[12][x] = rnd() < 0.3 ? 'z' : 'a';
    if (rnd() < 0.55) st[13][x] = 'a';
    if (rnd() < 0.2) st[11][x] = 'w';
  }
  return [toRows(g), toRows(br), toRows(st)];
}
const SUNKEN_FACE_DECOR = [
  null,
  null,
  [ // barnacles and hanging weed
    '..a.........n...',
    '..za.......nNn..',
    '..a.........n...',
    '..a.............',
    '...a............',
    '................',
    '.........nn.....',
    '........nNNn....',
    '.........nNn....',
    '................',
    'nn..............',
    'Nnn.............',
    '.nNn......a.....',
    '..........za....',
    '................',
    '................',
  ],
  [ // a lantern on a rusted bracket, green flame
    '................',
    '.......FF.......',
    '......jFfj......',
    '......jfFj......',
    '......jffj......',
    '.......jj.......',
    '.......hh.......',
    '......hj........',
    '.....hj..n......',
    '........nNn.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  [ // a drain grate pouring water down the face
    '................',
    '.....hhhhhh.....',
    '.....hjhjhh.....',
    '.....hPhPhh.....',
    '.....hhhhhh.....',
    '.......ww.......',
    '.......wP.......',
    '.......Pw.......',
    '.......wP.......',
    '.......Pw.......',
    '.......wP.......',
    '.......Pw.......',
    '......wPPw......',
    '.....wPPPPw.....',
    '................',
    '................',
  ],
];

// Caverns wall face: raw rock. Boulders (nearest of a few centres) with a dark crevice between them,
// a lit top-left edge and shaded lower-right, under a ragged lit lip.
function cavernsFace(seed) {
  const rnd = lcg(seed);
  const g = blank(16, 16, 'b');
  for (let x = 0; x < 16; x++) { g[0][x] = rnd() < 0.7 ? 'D' : 'C'; g[1][x] = 'C'; g[14][x] = 'B'; g[15][x] = 'A'; }
  const pts = Array.from({ length: 5 }, (_, k) => [((k * 3.3 + rnd() * 3) % 16), 2 + rnd() * 12, rnd()]);
  const id = blank(16, 16, 0);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      let best = 1e9;
      pts.forEach(([px, py], k) => {
        let dx = Math.abs(x + 0.5 - px); dx = Math.min(dx, 16 - dx); // wraps sideways, so faces join
        const d = dx * dx + (y + 0.5 - py) ** 2 * 1.6;
        if (d < best) { best = d; id[y][x] = k; }
      });
    }
  }
  const at = (x, y) => id[Math.max(0, Math.min(15, y))][(x + 16) % 16];
  const r = blank(16, 16);
  for (let y = 1; y < 14; y++) {
    for (let x = 0; x < 16; x++) {
      const k = at(x, y);
      if (k !== at(x + 1, y) || k !== at(x, y + 1)) r[y][x] = '4';
      else if (k !== at(x, y - 1) || k !== at(x - 1, y)) r[y][x] = '6';
      else if (k !== at(x, y + 2) || k !== at(x + 2, y)) r[y][x] = '5';
      else if (pts[k][2] < 0.3) r[y][x] = '5';
    }
  }
  return [toRows(g), toRows(r), toRows(blank(16, 16))];
}
const CAVERNS_FACE_DECOR = [
  null,
  null,
  [ // a glowing shelf fungus and roots through a crack
    '..e.............',
    '..He............',
    '...e........e...',
    '...H.......eH...',
    '...e........e...',
    '..........KKLK..',
    '.........KLLLLK.',
    '..........ss.p..',
    '.............p..',
    '................',
    'p...............',
    'KK..............',
    'LLK.............',
    'sK..............',
    '................',
    '................',
  ],
  [ // a glowing crystal vein
    '................',
    '.........F......',
    '........fF......',
    '.......fFf......',
    '......fFy.......',
    '.....fyF........',
    '.....Ff.........',
    '....fFf.........',
    '....Fy..........',
    '...fF...........',
    '...f............',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  [ // a curtain of hanging roots, spores glowing on them
    'eeHeeHeeeHeeHee.',
    '.e.H.e.eH.e.H.e.',
    '.e.e.H..e.H.e.H.',
    '.H.e.e..p.e.e.e.',
    '.e.p.e....H.p.e.',
    '...e.H....e...H.',
    '...e.e....p...e.',
    '...H.p........p.',
    '...e............',
    '...p............',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
];

function t3FaceTile(set, v, mask) {
  const [base, pat, extra] = set === 'sunken' ? sunkenFace(140 + v * 17) : cavernsFace(270 + v * 19);
  const decor = (set === 'sunken' ? SUNKEN_FACE_DECOR : CAVERNS_FACE_DECOR)[v] ?? blank(16, 16).map((r) => r.join(''));
  const cap = blank(16, 16);
  for (let y = 0; y < 16; y++) {
    if (mask & 1) { cap[y][0] = 'o'; cap[y][1] = y < 2 ? 'D' : 'C'; }
    if (mask & 2) { cap[y][15] = 'o'; cap[y][14] = y < 2 ? 'C' : 'B'; }
  }
  return [base, pat, extra, decor, toRows(cap)];
}
const t3Macro = {};
const t3Floor = (set) => (t3Macro[set] ??= set === 'sunken' ? sunkenFloor() : cavernsFloor());

// ---------- T4 tile sets: Ember Forge and The Abyss ----------
// Built like the T3 sets: an own floor pattern, decals and wall faces over the shared fill, wall tops
// and stairs. Forge: columnar basalt with glowing lava in some of its joints; iron-banded wall faces.
// Abyss: broken black slabs over a void that glows pale violet in the gaps; crumbling pale walls.
const T4_FLOOR_LEGEND = {
  ...FLOOR_LEGEND,
  e: 'lava1', E: 'lava2', F: 'lava3', u: 'soot', U: 'slag1', V: 'slag2',
  i: 'void1', I: 'void2', J: 'void3', n: 'bone1', N: 'bone2', O: 'bone3',
};
const T4_WALL_LEGEND = {
  ...WALL_LEGEND,
  a: 'lava1', e: 'lava2', l: 'lava3', n: 'soot', p: 'slag1', s: 'slag2',
  w: 'void1', z: 'void2', K: 'void3', L: 'bone1', N: 'bone2', O: 'bone3', T: 'wood3', U: 'wood2',
};

// Smooth value noise that wraps around the 64x64 pattern (lattice step L).
function wrapNoise(rnd, L) {
  const n = MACRO / L;
  const lat = Array.from({ length: n * n }, () => rnd());
  const lv = (i, j) => lat[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
  return (x, y) => {
    const i = Math.floor(x / L);
    const j = Math.floor(y / L);
    const fx = (x % L) / L;
    const fy = (y % L) / L;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = lv(i, j) + (lv(i + 1, j) - lv(i, j)) * sx;
    const b = lv(i, j + 1) + (lv(i + 1, j + 1) - lv(i, j + 1)) * sx;
    return a + (b - a) * sy;
  };
}
// Nearest and second-nearest centre of every pixel (distances wrap around the pattern).
function voronoi(pts, sy = 1) {
  const id = blank(MACRO, MACRO, 0);
  const gap = blank(MACRO, MACRO, 0);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      let b1 = 1e9;
      let b2 = 1e9;
      pts.forEach(([px, py], k) => {
        let dx = Math.abs(x + 0.5 - px); dx = Math.min(dx, MACRO - dx);
        let dy = Math.abs(y + 0.5 - py); dy = Math.min(dy, MACRO - dy);
        const d = Math.sqrt(dx * dx + dy * dy * sy);
        if (d < b1) { b2 = b1; b1 = d; id[y][x] = k; } else if (d < b2) b2 = d;
      });
      gap[y][x] = b2 - b1;
    }
  }
  return { id, gap, at: (x, y) => id[(y + MACRO) % MACRO][(x + MACRO) % MACRO] };
}

// Forge: columnar basalt seen from above, six-sided columns on a staggered grid. Seams are dark, the
// pixel under or right of one is lit; some columns sit lower (darker). About one joint in twelve has split
// open and lava glows in it: a hot core, a red rim, now and then a white-hot fleck.
function forgeFloor() {
  const rnd = lcg(5153);
  const N = 6;
  const step = MACRO / N;
  const pts = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i * step + (j % 2) * step * 0.5 + step * (0.25 + rnd() * 0.5)) % MACRO, j * step + step * (0.25 + rnd() * 0.5), rnd()]);
  const { id, at } = voronoi(pts);
  const open = new Set(); // the joints between columns that have split open: about one in twelve
  for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) if (rnd() < 0.08) open.add(a * 64 + b);
  const joint = (a, b) => open.has(Math.min(a, b) * 64 + Math.max(a, b));
  const lava = (x, y) => { const k = at(x, y); const r = at(x + 1, y); const d = at(x, y + 1); return (k !== r && joint(k, r)) || (k !== d && joint(k, d)); };
  const g = blank(MACRO, MACRO);
  const seam = (x, y) => at(x, y) !== at(x + 1, y) || at(x, y) !== at(x, y + 1);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      const k = id[y][x];
      let c = '.';
      if (seam(x, y)) c = lava(x, y) ? 'E' : 's';
      else if (seam(x - 1, y) || seam(x, y - 1)) c = 'l';
      else if (seam(x + 1, y) || seam(x, y + 1)) c = 'd';
      else if (pts[k][2] < 0.3) c = 'd';
      else if (pts[k][2] > 0.85 && rnd() < 0.3) c = 'l';
      g[y][x] = c;
    }
  }
  // the lava glows into the stone beside it, and is white-hot where the noise peaks
  const out = g.map((r) => r.slice());
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      if (g[y][x] === 'E') { if (rnd() < 0.08) out[y][x] = 'F'; continue; }
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[(y + dy + MACRO) % MACRO][(x + dx + MACRO) % MACRO] === 'E');
      if (near && rnd() < 0.25) out[y][x] = 'e';
    }
  }
  return out;
}

// Abyss: big broken black slabs with wide gaps between them. In the gaps the void shows: black, with a
// faint pale violet glow where a slow noise runs high. Slab edges catch the light top left; some slabs
// sit lower and darker, some carry a crack, and one is gone, leaving a hole.
function abyssFloor() {
  const rnd = lcg(8819);
  const N = 4;
  const step = MACRO / N;
  const pts = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([i * step + step * (0.2 + rnd() * 0.6), j * step + step * (0.2 + rnd() * 0.6), rnd()]);
  const { id, gap } = voronoi(pts, 1.15);
  const glow = wrapNoise(rnd, 16);
  const lost = 6; // the slab that fell into the void
  const g = blank(MACRO, MACRO);
  const isGap = (x, y) => { const xx = (x + MACRO) % MACRO; const yy = (y + MACRO) % MACRO; return gap[yy][xx] < 1.5 || id[yy][xx] === lost; };
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      const k = id[y][x];
      let c = '.';
      if (isGap(x, y)) {
        c = 's';
        const v = glow(x, y);
        if (id[y][x] === lost) c = v > 0.55 ? 'i' : 's';
        else if (v > 0.66) c = v > 0.78 ? 'I' : 'i';
      } else if (isGap(x - 1, y) || isGap(x, y - 1)) c = pts[k][2] < 0.3 ? 'l' : 'h';
      else if (isGap(x + 1, y) || isGap(x, y + 1)) c = 'd';
      else if (pts[k][2] < 0.3) c = 'd';
      g[y][x] = c;
    }
  }
  for (let k = 0; k < pts.length; k++) { // hairline cracks across a few slabs
    if (k === lost || pts[k][2] < 0.45) continue;
    let x = Math.floor(pts[k][0]) - 4;
    let y = Math.floor(pts[k][1]) - 3;
    for (let i = 0; i < 9; i++, x++) {
      const xx = (x + MACRO) % MACRO;
      const yy = (y + MACRO) % MACRO;
      if (g[yy][xx] === '.' || g[yy][xx] === 'd') g[yy][xx] = 's';
      if (rnd() < 0.45) y += rnd() < 0.5 ? 1 : -1;
    }
  }
  return g;
}

const T4_DECALS = {
  ember: ['E...', '.eE.', '..Ee', '...F'],
  ember2: ['..e', '.EF', 'Ee.', 'e..'],
  embers: ['F..e', '....', '.e.F'],
  soot: ['.uu.', 'uuuu', 'uuu.', '.u..'],
  soot2: ['uu...', 'uuuu.', '.uuuu', '..uu.'],
  slag: ['.UU.', 'UVVU', 'UUVU', '.UU.'],
  slag2: ['.U..', 'UVU.', 'UUEU', '.UU.'],
  voidcrack: ['i....', '.IJ..', '..iI.', '...Ji', '....i'],
  voidcrack2: ['..i', '.Ji', 'iI.', 'J..', 'i..'],
  voidspot: ['.ii.', 'iJIi', '.ii.'],
  bone: ['n..', 'NNO', '..n'],
  bones: ['O...n', '.NNN.', 'n...O'],
  skull: ['.NNO.', 'NKNKO', 'nNNNN', '.n.n.'],
  ribs: ['N.N.N', 'O.O.O', 'n.n.n'],
};
const T4_FLOOR_DECOR = {
  forge: [
    [['ember', 2, 9], ['soot', 10, 3]], [['slag', 9, 4], ['embers', 3, 11]], [['soot2', 5, 10], ['ember2', 10, 2]],
    [['embers', 10, 10], ['slag2', 3, 3]], [['soot', 4, 3], ['ember', 10, 10]], [['slag', 11, 2], ['soot2', 3, 8]],
    [['ember2', 3, 6], ['slag', 10, 10]], [['soot', 2, 11], ['embers', 9, 6]], [['slag2', 6, 4], ['ember2', 11, 11]],
    [['embers', 11, 9], ['soot', 3, 3]], [['ember', 9, 3], ['slag2', 3, 10]], [['soot2', 4, 9], ['ember', 9, 3]],
    [['slag', 10, 6], ['embers', 4, 4]], [['ember2', 2, 2], ['soot', 11, 10]], [['soot', 9, 11], ['slag', 3, 3]],
    [['embers', 6, 10], ['soot2', 10, 2]],
  ],
  abyss: [
    [['voidcrack', 2, 9], ['bone', 10, 3]], [['bones', 9, 4], ['voidspot', 3, 11]], [['skull', 5, 10], ['voidcrack2', 11, 2]],
    [['voidspot', 10, 10], ['ribs', 3, 3]], [['voidcrack2', 4, 3], ['bone', 10, 10]], [['bones', 10, 2], ['voidcrack', 3, 8]],
    [['bone', 3, 6], ['skull', 10, 10]], [['voidcrack', 2, 10], ['bones', 9, 5]], [['ribs', 6, 4], ['voidspot', 11, 12]],
    [['voidspot', 11, 9], ['bone', 3, 3]], [['skull', 9, 3], ['voidcrack', 3, 9]], [['voidcrack2', 4, 8], ['ribs', 9, 3]],
    [['bones', 10, 6], ['voidspot', 4, 4]], [['voidcrack', 2, 2], ['skull', 10, 10]], [['ribs', 9, 11], ['voidcrack2', 3, 3]],
    [['bone', 6, 10], ['voidcrack', 10, 2]],
  ],
};
const t4Placed = (list) => { const g = blank(16, 16); for (const [name, x, y] of list) paint(g, T4_DECALS[name], x, y); return toRows(g); };

// Forge wall face: dark stone blocks bound by two iron bands with rivets, soot rising from the plinth.
function forgeFace(seed) {
  const rnd = lcg(seed);
  const g = blank(16, 16, 'b');
  for (let x = 0; x < 16; x++) { g[0][x] = 'D'; g[1][x] = 'C'; g[14][x] = 'B'; g[15][x] = 'A'; }
  const st = blank(16, 16);
  for (const [y0, y1, off] of [[2, 4, 0], [8, 10, 5]]) { // two courses of big blocks between the bands
    for (let b = -1; b < 3; b++) {
      const x0 = b * 10 + off;
      const tone = rnd();
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x < x0 + 10; x++) {
          if (x < 0 || x > 15) continue;
          if (x === x0 + 9) st[y][x] = '1';
          else if (y === y0 || x === x0) st[y][x] = '3';
          else if (y === y1 || tone < 0.3) st[y][x] = '2';
        }
      }
    }
  }
  for (const y of [5, 11]) { // the iron bands: a lit top edge, rivets every 5 px, a shadow under
    for (let x = 0; x < 16; x++) { st[y][x] = 'J'; st[y + 1][x] = (x + (y === 11 ? 2 : 0)) % 5 === 1 ? 'J' : 'j'; st[y + 2][x] = y === 5 ? 'h' : 'x'; }
  }
  for (let y = 12; y < 14; y++) for (let x = 0; x < 16; x++) if (rnd() < 0.5) st[y][x] = 'n';
  const extra = blank(16, 16);
  for (let k = 0; k < 2; k++) { const x = Math.floor(rnd() * 16); for (let y = 2; y < 5; y++) if (rnd() < 0.6) extra[y][x] = 'n'; } // soot streaks
  return [toRows(g), toRows(st), toRows(extra)];
}
const FORGE_FACE_DECOR = [
  null,
  null,
  [ // lava seeping from a split block, soot above it
    '...nn...........',
    '..nnn...........',
    '...n............',
    '...c............',
    '....c...........',
    '................',
    '................',
    '..........c.....',
    '.........cea....',
    '........cela....',
    '.........ea.....',
    '................',
    '.........a......',
    '.........ea.....',
    '........aela....',
    '................',
  ],
  [ // a furnace mouth glowing behind an iron grate
    '................',
    '................',
    '.....hhhhhh.....',
    '....hjaaaajh....',
    '....hjelleJh....',
    '....hJelljJh....',
    '....hjjjjjjh....',
    '....hjaeeajh....',
    '....hjjjjjjh....',
    '.....hhhhhh.....',
    '.....nnnnnn.....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  [ // tongs and a hammer hung on pegs
    '................',
    '...h......h.....',
    '...j......j.....',
    '..jJj....oJo....',
    '..j.j....JJJo...',
    '..j.j....jjjo...',
    '..j.j.....T.....',
    '..j.j.....T.....',
    '.j...j....T.....',
    '.J...J....U.....',
    '..........U.....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
];

// Abyss wall face: pale grey ashlar, worn and cracked, crumbling at the foot where chunks have fallen
// away into black.
function abyssFace(seed) {
  const rnd = lcg(seed);
  const g = blank(16, 16, 'b');
  for (let x = 0; x < 16; x++) { g[0][x] = rnd() < 0.8 ? 'D' : 'C'; g[1][x] = 'C'; g[14][x] = 'B'; g[15][x] = 'A'; }
  const st = blank(16, 16);
  for (let c = 0; c < 2; c++) {
    const y0 = 2 + c * 6;
    const off = c * 5;
    for (let b = -1; b < 3; b++) {
      const x0 = b * 9 + off;
      for (let y = y0; y < y0 + 6; y++) {
        for (let x = x0; x < x0 + 9; x++) {
          if (x < 0 || x > 15) continue;
          if (y === y0 + 5 || x === x0 + 8) st[y][x] = '4';
          else if (y === y0 || x === x0) st[y][x] = '6';
          else if (y === y0 + 4) st[y][x] = '5';
        }
      }
    }
  }
  const ex = blank(16, 16);
  let x = 2 + Math.floor(rnd() * 12);
  for (let y = 2; y < 12; y++) { if (rnd() < 0.8) ex[y][x] = 'c'; if (rnd() < 0.4) x = Math.max(0, Math.min(15, x + (rnd() < 0.5 ? 1 : -1))); }
  for (let k = 0; k < 2; k++) { // chunks broken off the foot
    const x0 = Math.floor(rnd() * 13);
    const w = 2 + Math.floor(rnd() * 2);
    for (let xx = x0; xx < x0 + w; xx++) { ex[13][xx] = 'w'; ex[12][xx] = xx === x0 || xx === x0 + w - 1 ? '.' : 'w'; ex[14][xx] = 'w'; }
  }
  return [toRows(g), toRows(st), toRows(ex)];
}
const ABYSS_FACE_DECOR = [
  null,
  null,
  [ // a skull and bones set into the wall
    '................',
    '..........L.....',
    '.........NOL....',
    '..........L.....',
    '................',
    '....oNNOo.......',
    '...oNoNoOo......',
    '...oNNNNNo......',
    '....oLoLo.......',
    '................',
    '..........LNNO..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  [ // a pale violet soul flame in an iron sconce
    '................',
    '.......FF.......',
    '......FfFf......',
    '......fFFf......',
    '.......ff.......',
    '......JjjJ......',
    '.......jh.......',
    '.......jh.......',
    '......hjjh......',
    '.......hh.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  [ // a rift in the stone, the void glowing through
    '.......w........',
    '.......ww.......',
    '......wzw.......',
    '......wKzw......',
    '.....wzKKw......',
    '.....wKzw.......',
    '......wzw.......',
    '......wKzw......',
    '.......wzw......',
    '.......wKw......',
    '........ww......',
    '........w.......',
    '................',
    '................',
    '................',
    '................',
  ],
];

function t4FaceTile(set, v, mask) {
  const [base, pat, extra] = set === 'forge' ? forgeFace(410 + v * 23) : abyssFace(530 + v * 29);
  const decor = (set === 'forge' ? FORGE_FACE_DECOR : ABYSS_FACE_DECOR)[v] ?? blank(16, 16).map((r) => r.join(''));
  const cap = blank(16, 16);
  for (let y = 0; y < 16; y++) {
    if (mask & 1) { cap[y][0] = 'o'; cap[y][1] = y < 2 ? 'D' : 'C'; }
    if (mask & 2) { cap[y][15] = 'o'; cap[y][14] = y < 2 ? 'C' : 'B'; }
  }
  return [base, pat, extra, decor, toRows(cap)];
}
const t4Floor = (set) => (t3Macro[set] ??= set === 'forge' ? forgeFloor() : abyssFloor());

// ---------- T5 tile set: Hell ----------
// Built like the T3 and T4 sets. Hell: cracked crimson brimstone plates with black cracks, a few of them
// glowing dim sulphur; blood pools, sulphur crust, scorch, bone, chains and blood runes as decals. Wall
// faces are blood-black rock with an iron spike band; shackles, a hellfire cradle and a skull on a spike
// by a sulphur rift. The floor is kept calm (low contrast inside a plate) so the creatures read on it.
const T5_FLOOR_LEGEND = {
  ...FLOOR_LEGEND,
  e: 'sulf1', E: 'sulf2', F: 'sulf3', u: 'brim1', U: 'brim2', a: 'ash',
  n: 'bone1', N: 'bone2', O: 'bone3', i: 'iron1', j: 'iron2', J: 'iron3',
};
const T5_WALL_LEGEND = {
  ...WALL_LEGEND,
  a: 'sulf1', e: 'sulf2', l: 'sulf3', n: 'ash', p: 'brim1', s: 'brim2',
  L: 'bone1', N: 'bone2', O: 'bone3', T: 'wood3', U: 'wood2',
};

// Hell: big irregular brimstone plates (a jittered 4x4 Voronoi) split by 1 px black cracks; the pixel
// under or right of a crack is lit, some plates sit a shade darker, a few carry a short hairline crack.
// About one joint in twenty has opened onto sulphur fire: a dim yellow core that seldom flares, with a
// faint glow on the stone beside it.
function hellFloor() {
  const rnd = lcg(6661);
  const N = 4;
  const step = MACRO / N;
  const pts = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([i * step + step * (0.2 + rnd() * 0.6), j * step + step * (0.2 + rnd() * 0.6), rnd()]);
  const { id, at } = voronoi(pts);
  const open = new Set();
  for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) if (rnd() < 0.05) open.add(a * 64 + b);
  const joint = (a, b) => open.has(Math.min(a, b) * 64 + Math.max(a, b));
  const fire = (x, y) => { const k = at(x, y); const r = at(x + 1, y); const d = at(x, y + 1); return (k !== r && joint(k, r)) || (k !== d && joint(k, d)); };
  const seam = (x, y) => at(x, y) !== at(x + 1, y) || at(x, y) !== at(x, y + 1);
  const glow = wrapNoise(rnd, 16); // only part of an open joint glows
  const g = blank(MACRO, MACRO);
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      const k = id[y][x];
      let c = '.';
      if (seam(x, y)) c = fire(x, y) && glow(x, y) > 0.45 ? (glow(x, y) > 0.7 ? 'F' : 'E') : 's';
      else if (seam(x - 1, y) || seam(x, y - 1)) c = 'l';
      else if (pts[k][2] < 0.3) c = 'd';
      g[y][x] = c;
    }
  }
  for (let k = 0; k < pts.length; k++) { // short hairline cracks across a few plates
    if (pts[k][2] < 0.8) continue;
    let x = Math.floor(pts[k][0]) - 3;
    let y = Math.floor(pts[k][1]) - 2;
    for (let i = 0; i < 6; i++, x++) {
      const xx = (x + MACRO) % MACRO;
      const yy = (y + MACRO) % MACRO;
      if (id[yy][xx] === k && (g[yy][xx] === '.' || g[yy][xx] === 'd')) g[yy][xx] = 's';
      if (rnd() < 0.5) y += rnd() < 0.5 ? 1 : -1;
    }
  }
  const out = g.map((r) => r.slice());
  for (let y = 0; y < MACRO; y++) {
    for (let x = 0; x < MACRO; x++) {
      if (g[y][x] === 'E' || g[y][x] === 'F') continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'EF'.includes(g[(y + dy + MACRO) % MACRO][(x + dx + MACRO) % MACRO]));
      if (near && rnd() < 0.2) out[y][x] = 'e';
    }
  }
  return out;
}

const T5_DECALS = {
  pool: ['.rr.', 'rRRr', 'rRrr', '.rr.'],
  pool2: ['.rrr.', 'rRRRr', '.rRr.', '..r..'],
  drips: ['r..', '.R.', 'r.r'],
  crust: ['.uU.', 'uUUu', '.uu.'],
  crust2: ['u.U', '.Uu', 'uE.'],
  scorch: ['.aa.', 'aaaa', 'aaa.', '.a..'],
  scorch2: ['aa...', 'aaaa.', '.aaaa', '..aa.'],
  bone: ['n..', 'NNO', '..n'],
  bones: ['O...n', '.NNN.', 'n...O'],
  skull: ['.NNO.', 'NKNKO', 'nNNNN', '.n.n.'],
  chain: ['Jj....', 'j.J...', '.Jj.J.', '...jJj', '....J.'],
  rune: ['.rrr.', 'r.R.r', 'rRRRr', 'r.R.r', '.rrr.'],
};
const T5_FLOOR_DECOR = [
  [['pool', 2, 9], ['crust', 10, 3]], [['scorch', 9, 4], ['bone', 3, 11]], [['crust2', 5, 10], ['drips', 11, 2]],
  [['chain', 9, 9], ['scorch2', 2, 2]], [['bones', 4, 3], ['pool2', 10, 10]], [['crust', 11, 2], ['scorch', 3, 8]],
  [['rune', 3, 5], ['bone', 11, 11]], [['scorch2', 2, 11], ['crust2', 10, 5]], [['skull', 6, 4], ['drips', 11, 11]],
  [['pool2', 10, 9], ['crust', 3, 3]], [['chain', 2, 2], ['bones', 9, 11]], [['scorch', 4, 9], ['pool', 10, 3]],
  [['crust2', 10, 6], ['scorch2', 3, 3]], [['drips', 2, 2], ['skull', 10, 10]], [['bone', 9, 11], ['crust', 3, 3]],
  [['scorch', 6, 10], ['rune', 10, 2]],
];
const t5Placed = (list) => { const g = blank(16, 16); for (const [name, x, y] of list) paint(g, T5_DECALS[name], x, y); return toRows(g); };

// Hell wall face: rough blood-black rock in two courses under a lit coping, a riveted iron band near the
// foot with two big spikes rising from it, a shadow under the band and a dark plinth.
function hellFace(seed) {
  const rnd = lcg(seed);
  const g = blank(16, 16, 'b');
  for (let x = 0; x < 16; x++) { g[0][x] = rnd() < 0.85 ? 'D' : 'C'; g[1][x] = 'C'; g[14][x] = 'B'; g[15][x] = 'A'; }
  const st = blank(16, 16);
  for (const [y0, y1, off] of [[2, 5, 0], [6, 9, 4]]) {
    for (let b = -1; b < 3; b++) {
      const x0 = b * 7 + off + Math.floor(rnd() * 2);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x < x0 + 7; x++) {
          if (x < 0 || x > 15) continue;
          if (y === y1 || x === x0 + 6) st[y][x] = '4';
          else if (y === y0 || x === x0) st[y][x] = '6';
          else if (y === y1 - 1 && rnd() < 0.6) st[y][x] = '5';
        }
      }
    }
  }
  const ex = blank(16, 16);
  const sx = Math.floor(rnd() * 8);
  for (let x = 0; x < 16; x++) { ex[11][x] = (x + sx) % 5 === 2 ? 'J' : 'j'; ex[12][x] = 'h'; ex[13][x] = 'x'; } // the iron band, riveted
  const SPIKE = ['..J..', '..J..', '..Jj.', '.JJj.', '.JJjh', 'hJJjh']; // lit from the top left
  for (const x0 of [sx, sx + 8]) for (let y = 0; y < SPIKE.length; y++) for (let i = 0; i < 5; i++) if (SPIKE[y][i] !== '.') ex[5 + y][(x0 + i) % 16] = SPIKE[y][i];
  if (rnd() < 0.5) { const x = (sx + 2 + 8 * Math.floor(rnd() * 2)) % 16; ex[6][x] = 'r'; ex[7][x] = 'R'; } // blood down one spike
  return [toRows(g), toRows(st), toRows(ex)];
}
const pad16 = (rows) => [...rows, ...Array(16 - rows.length).fill('.'.repeat(16))];
const HELL_FACE_DECOR = [
  null,
  null,
  pad16([ // shackles hung on chains
    '................',
    '..h.........h...',
    '..j.........j...',
    '..J.........J...',
    '..j.........j...',
    '..J.........J...',
    '..j.........j...',
    '.hJh.......hJh..',
    '.j.J.......j.J..',
    '.hJh.......hJh..',
  ]),
  pad16([ // a hellfire cradle: crimson flames round a sulphur core
    '................',
    '......F..F......',
    '.....FfFFfF.....',
    '.....fFllFf.....',
    '....hJjjjjJh....',
    '.....hjjjjh.....',
    '......hjjh......',
    '.......jh.......',
    '.......jh.......',
    '......hhhh......',
  ]),
  pad16([ // a skull on a spike beside a rift glowing sulphur
    '................',
    '.....oNNOo......',
    '....oNoNoOo.....',
    '....oNNNNNo.....',
    '.....oLoLo..a...',
    '.......J....ea..',
    '.......j...ael..',
    '.......J....ea..',
    '.......j...aela.',
    '.......J....ea..',
    '.......j.....a..',
  ]),
];
function t5FaceTile(v, mask) {
  const [base, pat, extra] = hellFace(640 + v * 31);
  const decor = HELL_FACE_DECOR[v] ?? blank(16, 16).map((r) => r.join(''));
  const cap = blank(16, 16);
  for (let y = 0; y < 16; y++) {
    if (mask & 1) { cap[y][0] = 'o'; cap[y][1] = y < 2 ? 'D' : 'C'; }
    if (mask & 2) { cap[y][15] = 'o'; cap[y][14] = y < 2 ? 'C' : 'B'; }
  }
  return [base, pat, extra, decor, toRows(cap)];
}
const t5Floor = () => (t3Macro.hell ??= hellFloor());

const EMPTY_PROP = { rows: Array(PROP_H).fill('.'.repeat(16)), decals: Array(PROP_H).fill('.'.repeat(16)) };

// Tile entries: key -> { legend, layers: [rows, rows...], h? } (layers are composited in order).
// Props are transparent sprites; `h` is their height in native rows (PROP_H). `propSet` names the
// theme's prop set (THEMES[id].props); everything else is the same for every theme.
export function tileEntries(propSet = 'keep', tileSet = 'classic') {
  if (!TILE_SETS.includes(tileSet)) throw new Error(`unknown tile set ${tileSet}`);
  const out = {};
  const classic = tileSet === 'classic';
  const { f, g } = floorPattern();
  const t4 = tileSet === 'forge' || tileSet === 'abyss';
  const t5 = tileSet === 'hell';
  const t3 = classic ? null : (t5 ? t5Floor() : (t4 ? t4Floor(tileSet) : t3Floor(tileSet)));
  const fl = classic ? FLOOR_LEGEND : (t5 ? T5_FLOOR_LEGEND : (t4 ? T4_FLOOR_LEGEND : T3_FLOOR_LEGEND));
  const fill = blank(16, 16, 'b').map((r) => r.join(''));
  for (let cy = 0; cy < FLOOR_CELLS; cy++) {
    for (let cx = 0; cx < FLOOR_CELLS; cx++) {
      const c = cy * FLOOR_CELLS + cx;
      const layers = classic ? [fill, cellOf(f, cx, cy), cellOf(g, cx, cy)] : [fill, cellOf(t3, cx, cy)];
      const decor = classic ? placed(FLOOR_DECOR[c]) : (t5 ? t5Placed(T5_FLOOR_DECOR[c]) : (t4 ? t4Placed(T4_FLOOR_DECOR[tileSet][c]) : t3Placed(T3_FLOOR_DECOR[tileSet][c])));
      out[`floor${c}`] = { legend: fl, layers };
      out[`floorD${c}`] = { legend: fl, layers: [...layers, decor] };
      for (const side of ['N', 'W', 'NW']) out[`floorShade${side}${c}`] = { legend: fl, layers: [...layers, SHADE[side]] };
    }
  }
  for (let v = 0; v < FACE_VARIANTS; v++) {
    for (let mask = 0; mask < 4; mask++) {
      if (classic) out[`wallFace${v}_${mask}`] = { legend: WALL_LEGEND, layers: wallFaceTile(v, mask) };
      else if (t5) out[`wallFace${v}_${mask}`] = { legend: T5_WALL_LEGEND, layers: t5FaceTile(v, mask) };
      else if (t4) out[`wallFace${v}_${mask}`] = { legend: T4_WALL_LEGEND, layers: t4FaceTile(tileSet, v, mask) };
      else out[`wallFace${v}_${mask}`] = { legend: T3_WALL_LEGEND, layers: t3FaceTile(tileSet, v, mask) };
    }
  }
  for (let mask = 0; mask < 32; mask++) out[`wallTop${mask}`] = { legend: WALL_LEGEND, layers: wallTopTile(mask) };
  out.crate0 = { legend: PROP_LEGEND, layers: [CHEST] };
  out.crate1 = { legend: PROP_LEGEND, layers: [CHEST_OPEN] };
  // Prop slots: every sheet has PROP_SLOTS x PROP_VARIANTS x PROP_FRAMES of them, filled from the
  // theme's set (slots past the end of a set stay empty), so every theme shares one layout.
  const set = PROP_SETS[propSet];
  for (let slot = 0; slot < PROP_SLOTS; slot++) {
    for (let v = 0; v < PROP_VARIANTS; v++) {
      for (let f = 0; f < PROP_FRAMES; f++) {
        const sp = slot < set.length ? propSprite(propSet, slot, v, f) : EMPTY_PROP;
        out[`prop${slot}_${v}_${f}`] = { legend: PROP_LEGEND, layers: [sp.rows, sp.decals], h: PROP_H };
      }
    }
  }
  out.stairsLocked = { legend: STAIR_LEGEND, layers: [STAIR_BASE, STAIR_GRATE] };
  for (let k = 0; k < ANIM.stairsOpen.frames; k++) out[`stairsOpen${k}`] = { legend: STAIR_LEGEND, layers: [stairOpen(k)] };
  return out;
}
