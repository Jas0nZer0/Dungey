// M7 art data: every sprite, tile, icon and effect in the game is a palette-indexed text grid in
// this file, or is built here from short deterministic rules. It is the recorded origin of all art
// (see assets/ORIGINS.md). src/art/sheet.js turns it into one atlas canvas at load, for the
// current theme blend.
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
//             a red glow through the eye tokens.
//
// Grid characters: '.' is transparent. Each grid names its legend (character -> palette token).
import { SPRITE_SIZE, ANIM } from '../art.config.js';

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

function buildFrames(name, decals) {
  const c = CREATURES[name];
  const { w, h } = SPRITE_SIZE[name];
  const deco = CREATURE_DECALS[name] ?? {};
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
export const creatureFrames = (name) => buildFrames(name, false);
// The matching decal layer for every frame (same shape; mostly transparent).
export const creatureDecals = (name) => buildFrames(name, true);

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
// Props are sprites on a transparent ground, drawn over the floor tile under them. They may be up
// to 20 rows tall: rows above the bottom 16 hang over the tile to the north (a 3/4 view), but
// collision is still the one tile. Legend shared by all props.
const PROP_LEGEND = {
  o: 'ink', w: 'white',
  1: 'stone1', 2: 'stone2', 3: 'stone3', 4: 'stone4',
  q: 'wood1', r: 'wood2', t: 'wood3', T: 'wood4',
  i: 'iron1', I: 'iron2', j: 'iron3',
  g: 'gold1', G: 'gold2', Y: 'gold3',
  u: 'bone1', v: 'bone2', V: 'bone3',
  C: 'cloth1', D: 'cloth2', E: 'cloth3',
  R: 'book1', B: 'book2', N: 'book3',
  f: 'flame1', F: 'flame2', y: 'flame3',
  k: 'cap1', K: 'cap2', h: 'cap3',
  z: 'ooze1', Z: 'ooze2', x: 'ooze3',
  l: 'leaf1', L: 'leaf2', e: 'leaf3',
  m: 'moss', M: 'moss2', c: 'crack', b: 'blood', d: 'blood2', W: 'web', s: 'skull',
};

const PROPS = [
  { // a squared block of masonry
    name: 'block',
    rows: [
      '................',
      '.oooooooooooooo.',
      '.o444444444443o.',
      '.o433333333332o.',
      '.o433333333332o.',
      '.o333333333322o.',
      '.oo2222222222oo.',
      '.o32221o322221o.',
      '.o32221o322221o.',
      '.o11111111111oo.',
      '.o3221o3222221o.',
      '.o3221o3222221o.',
      '.o3221o3222211o.',
      '.o1111111111111.',
      '..oooooooooooo..',
      '................',
    ],
    decals: ['................', '................', '...mm.........W.', '..mMm........WW.', '...m.........W..', '................', '................', '........c.......', '.........c......', '................', '..m....b........', '.mMm...bd.......', '................', '................', '................', '................'],
  },
  { // a barrel with iron hoops
    name: 'barrel',
    rows: [
      '................',
      '....oooooooo....',
      '..ooIjjjjjjIoo..',
      '.oIrtttTttrrrIo.',
      '.oIrrtttttrrrIo.',
      '.oiIjjjjjjjIIio.',
      'oqtTTtttrtrrrrqo',
      'oqtTTtttrtrrrqqo',
      'oiIjjIIIIIIiiiio',
      'oqtTTtttrtrrrqqo',
      'oqtTTtttrtrrrqqo',
      'oqtTTtttrtrrrqqo',
      '.oiIjjIIIIIiiio.',
      '.oqtTtttrtrrrqo.',
      '..ooqqqqqqqqoo..',
      '....oooooooo....',
    ],
    decals: ['................', '................', '................', '..........ccc...', '................', '................', '...m............', '..mM............', '................', '...........b....', '..........bd....', '...........d....', '................', '................', '................', '................'],
  },
  { // a heap of rubble
    name: 'rubble', free: true,
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.....ooooo......',
      '....o43332o.....',
      '...o4332221oooo.',
      '..oo3222211o432o',
      '.o43o2111oo33221',
      'o4332o11o4332211',
      'o3322o1o43222111',
      'o2221oo4322211oo',
      '.o111o.o211111o.',
      '..ooo...oooooo..',
      '................',
      '................',
    ],
    decals: ['................', '................', '................', '................', '................', '.....mm.........', '....mMm.........', '..........m.....', '..m......mM.....', '.mM.....c.......', '.........c......', '..........c.....', '................', '................', '................', '................'],
  },
  { // a bookshelf (hangs 4 rows over the tile behind)
    name: 'books',
    rows: [
      '.oooooooooooooo.',
      '.oTTTTTTTTTTTto.',
      '.otrrrrrrrrrrqo.',
      '.otRoBBoNRoBoqo.',
      '.otRoBBoNRoBoqo.',
      '.otRoBBoNRoBoqo.',
      '.otTTTTTTTTTTqo.',
      '.otNNoRoBBoRRqo.',
      '.otNNoRoBBoRRqo.',
      '.otNNoRoBBoRRqo.',
      '.otTTTTTTTTTTqo.',
      '.otBoRRRoNoBBqo.',
      '.otBoRRRoNoBBqo.',
      '.otBoRRRoNoBBqo.',
      '.otTTTTTTTTTTqo.',
      '.otqqqqqqqqqqqo.',
      '.otq........tqo.',
      '.otq........tqo.',
      '.oqo........oqo.',
      '.ooo........ooo.',
    ],
    decals: ['................', '..WW.........W..', '..W..........WW.', '...............W', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................'],
  },
  { // an altar with two candles and a chalice
    name: 'altar',
    rows: [
      '...F........F...',
      '..FyF......Fyf..',
      '...f........f...',
      '..owo......owo..',
      '..owo..oo..owo..',
      '.oowoooYGoowooo.',
      '.o444444GG44443o',
      '.o4333333333332o',
      '.ooooooooooooooo',
      '.o3DEEEEEEEEDD1o',
      '.o3DEEEEEEEEDD1o',
      '.o2DEEEEEEEEDC1o',
      '.o2DEEYGYEEEDC1o',
      '.o2CDDDDDDDDCC1o',
      '.o2221111111111o',
      '.ooooooooooooooo',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '......b.........', '.....bdb........', '......d.........', '......d.......b.', '..............d.', '................', '................'],
  },
  { // a stone sarcophagus with a carved cross
    name: 'tomb',
    rows: [
      '................',
      '..oooooooooooo..',
      '.o444444444443o.',
      '.o433333433332o.',
      '.o433333433332o.',
      '.o434444444332o.',
      '.o433333433332o.',
      '.o433333433332o.',
      '.o333333333322o.',
      '.oo2222222222oo.',
      '.o32o222222o21o.',
      '.o32o2oooo2o21o.',
      '.o32o222222o21o.',
      '.o22111111111oo.',
      '..oooooooooooo..',
      '................',
    ],
    decals: ['................', '................', '...m..........W.', '..mMm........WW.', '...m........W...', '................', '..........c.....', '...........c....', '................', '................', '.........b......', '.........d......', '................', '................', '................', '................'],
  },
  { // a pile of bones and a skull
    name: 'bones', free: true,
    rows: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '.....ooooo......',
      '....oVVVVvo.....',
      '...oVVVVVvvo....',
      '...oVooVoovo.oo.',
      '...oVooVoouooVVo',
      '.oo.oVVVVvoovuo.',
      'oVVooovovuoovo..',
      'ouvVVVVoouvvVvoo',
      '.oooovVVVVvuuuVo',
      '....oooooooooooo',
      '................',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '...b........b...', '..bdb......bd...', '................'],
  },
  { // a cluster of spotted mushrooms
    name: 'mushrooms', free: true,
    rows: [
      '................',
      '................',
      '................',
      '.....oooooo.....',
      '....ohhwKKko....',
      '...ohwwhKKKko...',
      '...oKhKKKwKko...',
      '...okkkkkkkko...',
      '....ooovvoo.ooo.',
      '..oooo.ovuo.ohKo',
      '.ohwKKo.oVuoKkko',
      '.okkkko.ovuoovuo',
      '..oovoo.ovuo.ou.',
      '...ovo..oVuo.ovo',
      '...oVuo.oVVuooVo',
      '....ooo..oooo.oo',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '.m..........m...', 'mMm........mMm..', '.m..............'],
  },
  { // a thorny bramble with red berries
    name: 'thorns', free: true,
    rows: [
      '................',
      '................',
      '......o.........',
      '.....ovo..o.....',
      '...o.oLo.oVo....',
      '..ovooLLooLo.o..',
      '...oLLeLLLLooVo.',
      '.o.oLeLLLlLLLLo.',
      'oVooLLLKLLlLlo..',
      '.oLLLLLLLlLKllo.',
      '..oLeLlLLLLllloo',
      '.oVLLLlLlLllLLVo',
      '..oLLlKllLllllo.',
      '...olllllllloo..',
      '....oooooooo....',
      '................',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '.......b........', '......bdb.......', '.......d........', '................', '................', '................', '................'],
  },
  { // a pool of green slime with a bulging blob
    name: 'ooze', free: true,
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.......ooo......',
      '.....ooxxZoo....',
      '....oxxZZZZzo...',
      '...oxZZZZZZZzo..',
      '..oxZZZxZZZZzo..',
      '.ooZZZZZZZZZzoo.',
      'oxZZZZZZZZZZZzxo',
      'oZZZZZZZZZZZzzzo',
      'ozZZZZZZZZZzzzzo',
      '.ozzzzzzzzzzzzo.',
      '..oooooooooooo..',
      '................',
    ],
    decals: [],
  },
  { // a table with a candle, a plate and a mug
    name: 'table',
    rows: [
      '................',
      '................',
      '.....F..........',
      '....FyF.........',
      '.....f..........',
      '....owo...oooo..',
      '.ooooooooojIIjoo',
      '.oTTTTTTTojIIjTo',
      '.oTTovvvoToooo1o',
      '.otovVVVvottttro',
      '.ottoooootttttro',
      '.orrrrrrrrrrrrqo',
      '.oqoooooooooooqo',
      '.oto........oto.',
      '.oto........oto.',
      '.ooo........ooo.',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '...........b....', '...........d....', '................', '................', '................', '................', '................', '................', '................'],
  },
  { // a tall wardrobe with gold handles (hangs over the tile behind)
    name: 'wardrobe',
    rows: [
      'oooooooooooooooo',
      'oTTTTTTTTTTTTTto',
      'orrrrrrrrrrrrrqo',
      '.ottttttottttqo.',
      '.otTTTTroTTTTqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrGYoGYrrqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrrroTrrrqo.',
      '.otTrrrroTrrrqo.',
      '.otqqqqqoqqqqqo.',
      '.ottttttttttttqo',
      '.oqqqqqqqqqqqqqo',
      '.oto........oto.',
      '.ooo........ooo.',
    ],
    decals: ['................', '.W...........WW.', '.WW...........W.', '.W..............', '................', '................', '.....c..........', '......c.........', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................'],
  },
  { // a rack of a sword, a spear and an axe (hangs over the tile behind)
    name: 'weaponrack',
    rows: [
      '.......oo.......',
      '......ojIo......',
      '......ojIo......',
      '..o....oo..oooo.',
      '.ojo...to.ojjIo.',
      '.ojo...to.ojIIio',
      '.ojo...to.ojIio.',
      '.ojo...to..oto..',
      'oooooooooooooooo',
      'oTTTTTTTTTTTTTto',
      'orrrrrrrrrrrrrqo',
      'oGYGo..to..oto..',
      '.oqo...to..oto..',
      'oooooooooooooooo',
      'oTTTTTTTTTTTTTto',
      'orrrrrrrrrrrrrqo',
      'oqo..........oqo',
      'ooo..........ooo',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................'],
  },
  { // an iron cauldron over a fire, brimming with brew
    name: 'cauldron',
    rows: [
      '................',
      '................',
      '.....x....x.....',
      '....oo.oo.......',
      '..ooxZZZZZxoo...',
      '.oIjZZZxZZZZjIo.',
      '.oijxZZZZZZxjio.',
      'oijIIjjIIIIIIiio',
      'oIjjIIIIIIIIIiio',
      'oIjIIIIIIIIIIiio',
      'oiIIIIIIIIIIiiio',
      '.oiIIIIIIIIiiio.',
      '.oiiiiiiiiiiiio.',
      '..oioFfyFFfoio..',
      '..ooFyyFyfFFoo..',
      '...ooooooooooo..',
    ],
    decals: [],
  },
  { // a pair of clay urns
    name: 'urn', free: true,
    rows: [
      '................',
      '.....oooooo.....',
      '....oTTttrro....',
      '.....oTtrro.....',
      '.....oTtrro.....',
      '...ooTTttrrqoo..',
      '..oTTTtttrrrqqo.',
      '.oTTwTttttrrrqqo',
      '.oGGYGGGGGGgggqo',
      '.oTTTttttrrrrqqo',
      '.otTttttrrrrrqqo',
      '..otttttrrrrqqo.',
      '...ottttrrrqqo..',
      '....ootrrrqoo...',
      '......oooooo....',
      '................',
    ],
    decals: ['................', '................', '................', '................', '................', '................', '................', '.........c......', '..........c.....', '................', '................', '................', '................', '................', '................', '................'],
  },
  { // a knight statue on a plinth (hangs over the tile behind)
    name: 'statue',
    rows: [
      '......oooo......',
      '.....o4433o.....',
      '.....o4oo3o.....',
      '.....o4332o.....',
      '...ooo4322ooo...',
      '..o44333332222o.',
      '..o43o3444o321o.',
      '..o43o33433o21o.',
      '..oo4o32422o1oo.',
      '....o432421o....',
      '....o432421o....',
      '...oo32o4o21o...',
      '.oooooooooooooo.',
      '.o444444444443o.',
      '.o333333333332o.',
      '.o322222222221o.',
      '.o211111111111o.',
      '.oooooooooooooo.',
    ],
    decals: ['................', '................', '.....m..........', '....mM..........', '.....m..........', '................', '..........c.....', '...........c....', '................', '..W.............', '.WW.............', '................', '................', '..mm.........W..', '.mMm........WW..', '................', '................', '................'],
  },
  { // an iron brazier full of fire
    name: 'brazier',
    rows: [
      '.......F........',
      '......FyF..F....',
      '...F.FyyFFyF....',
      '..FyFyyyyyyF.F..',
      '..FyyyyyyyyyFyF.',
      '..fFyyyyyyyFFF..',
      '.ofFFFFFFFFFFfo.',
      '.oIjjjjjjjjjjio.',
      '.oiIIIIIIIIIiio.',
      '..oiIIIIIIIiio..',
      '...ooiiiiiioo...',
      '.....oIjio......',
      '.....oIio.......',
      '....oIjIio......',
      '...oIo..oio.....',
      '..oio....oio....',
      '..oo......oo....',
    ],
    decals: [],
  },
];
export const OBSTACLE_NAMES = PROPS.map((o) => o.name);
// Pieces that may also stand free in the middle of a room (small organic mess and rubble).
export const FREE_OBSTACLES = PROPS.map((o, i) => (o.free ? i : -1)).filter((i) => i >= 0);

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

// Tile entries: key -> { legend, layers: [rows, rows...], h? } (layers are composited in order).
// Props are transparent sprites; `h` is their height in native rows (16 to 20).
export function tileEntries() {
  const out = {};
  const { f, g } = floorPattern();
  const fill = blank(16, 16, 'b').map((r) => r.join(''));
  for (let cy = 0; cy < FLOOR_CELLS; cy++) {
    for (let cx = 0; cx < FLOOR_CELLS; cx++) {
      const c = cy * FLOOR_CELLS + cx;
      const layers = [fill, cellOf(f, cx, cy), cellOf(g, cx, cy)];
      out[`floor${c}`] = { legend: FLOOR_LEGEND, layers };
      out[`floorD${c}`] = { legend: FLOOR_LEGEND, layers: [...layers, placed(FLOOR_DECOR[c])] };
      for (const side of ['N', 'W', 'NW']) out[`floorShade${side}${c}`] = { legend: FLOOR_LEGEND, layers: [...layers, SHADE[side]] };
    }
  }
  for (let v = 0; v < FACE_VARIANTS; v++) {
    for (let mask = 0; mask < 4; mask++) out[`wallFace${v}_${mask}`] = { legend: WALL_LEGEND, layers: wallFaceTile(v, mask) };
  }
  for (let mask = 0; mask < 32; mask++) out[`wallTop${mask}`] = { legend: WALL_LEGEND, layers: wallTopTile(mask) };
  out.crate0 = { legend: PROP_LEGEND, layers: [CHEST] };
  out.crate1 = { legend: PROP_LEGEND, layers: [CHEST_OPEN] };
  for (const o of PROPS) {
    const h = o.rows.length;
    const layers = [o.rows];
    if (o.decals && o.decals.length) layers.push(o.decals.slice(0, h).concat(Array(Math.max(0, h - o.decals.length)).fill('.'.repeat(16))));
    out[`cover_${o.name}`] = { legend: PROP_LEGEND, layers, h };
  }
  out.stairsLocked = { legend: STAIR_LEGEND, layers: [STAIR_BASE, STAIR_GRATE] };
  for (let k = 0; k < ANIM.stairsOpen.frames; k++) out[`stairsOpen${k}`] = { legend: STAIR_LEGEND, layers: [stairOpen(k)] };
  return out;
}
