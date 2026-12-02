// M7 art data: every sprite, tile, icon and effect in the game is a palette-indexed text grid in
// this file. It is the recorded origin of all art (see assets/ORIGINS.md). src/art/sheet.js turns
// these grids into one atlas canvas at load, for the current theme blend.
//
// Grid characters. '.' is transparent. Every grid names a `ramp` or a `legend`:
//   creatures (ramp R): o ink, w white, e eye, x accent, k skin, 1..4 ramp R shades,
//                       n bone decal, h blood decal (decals exist only in the gothic theme)
//   other grids use their own legend object, character -> palette token.
// `half: true` grids give the left half of each row; the right half is the mirror image.
// `deco` is a list of [x, y, char] decals drawn over the base (x counts in the half for half grids).
import { SPRITE_SIZE, ANIM } from '../art.config.js';

const CREATURE_CHARS = {
  o: 'ink', w: 'white', e: 'eye', x: 'accent', k: 'skin', n: 'bone', h: 'blood',
};
export const creatureLegend = (ramp) => ({
  ...CREATURE_CHARS, 1: `${ramp}1`, 2: `${ramp}2`, 3: `${ramp}3`, 4: `${ramp}4`,
});

// A creature: `body` rows plus one of two lower variants `a` / `b` (legs or wing beats).
export const CREATURES = {
  player: {
    ramp: 'player',
    half: false,
    // faces right; the renderer mirrors it for left
    body: [
      '...oooooo...',
      '..o222222o..',
      '.o2233322o..',
      '.o23kkkk2oo.',
      '.o2kkekkkko.',
      '.o2kkkkkkoo.',
      '..o2kkkk2o..',
      '.oo2222223o.',
      '.o22x22xx2o.',
      '.o2222222oxo',
    ],
    a: ['..o22oo22o..', '..o11oo11o..', '.ooo.oo.ooo.', '............'],
    b: ['..o22oo22o..', '..o11.o11o..', '.ooo..oooo..', '............'],
    deco: [],
  },
  chaser: {
    ramp: 'chaser',
    half: true,
    body: [
      '..o...',
      '.o2o..',
      '.o22oo',
      'o22222',
      'o22e22',
      'o22222',
      'o22www',
      '.o2222',
      '.o1112',
    ],
    a: ['.o11oo', 'o11o..', 'oo....'],
    b: ['..o11o', '.o11oo', '.oo...'],
    deco: [[2, 1, 'n'], [2, 2, 'n'], [3, 6, 'h'], [4, 6, 'h']],
  },
  shooter: {
    ramp: 'shooter',
    half: true,
    body: [
      '.....o',
      '...ooo',
      '..o222',
      '.o2333',
      '.o23oo',
      '.o2ee3',
      '..o233',
      '.o2222',
      'o22x22',
    ],
    a: ['o22222', '.o2222', '..ooo.'],
    b: ['.o2222', '..o222', '...oo.'],
    deco: [[4, 2, 'n'], [3, 8, 'h']],
  },
  swarmer: {
    ramp: 'swarmer',
    half: true,
    body: [],
    a: ['o...', 'oo.o', 'o22o', 'o22e', '.o22', '..o2', '...o', '....'],
    b: ['....', 'o..o', 'oo2o', 'o22e', 'oo22', '..o2', '...o', '....'],
    deco: [[2, 3, 'n']],
  },
  tank: {
    ramp: 'tank',
    half: true,
    body: [
      '..ooooo',
      '.o44444',
      'o433333',
      'o4oooee',
      'o43oooo',
      'oo33333',
      'o4o2222',
      'o4o22x2',
      'oo22222',
      '.o22222',
    ],
    a: ['.o11111', '.o1oooo', '.oo....', '.......'],
    b: ['.o11111', '..o1ooo', '..oo...', '.......'],
    deco: [[1, 2, 'n'], [6, 3, 'h']],
  },
  summoner: {
    ramp: 'summoner',
    half: true,
    body: [
      '....oo',
      '...o33',
      '..o333',
      '.o2222',
      '.o2oee',
      '.o2oow',
      '..o222',
      '.o3222',
      'o23x22',
      'o22222',
      '.o2222',
    ],
    a: ['..o111', '.o1.o1', '..o...'],
    b: ['.o1111', '..o.o1', '...o..'],
    deco: [[3, 1, 'n'], [5, 4, 'h']],
  },
  boss: {
    ramp: 'boss',
    half: true,
    body: [
      '....x.x.x',
      '....xxxxx',
      '...ooooox',
      '..o333333',
      '.o3333333',
      '.o3oo3ooe',
      '.o3o33ooe',
      '..o333333',
      '.oo444433',
      'ooxo33333',
      'o33o22222',
      'o3oo2222x',
      'o3o222222',
      'oo.o22222',
      '...o11111',
    ],
    a: ['..o11.o11', '..o11.o11', '..ooo.ooo'],
    b: ['..o11.o11', '..o1o.o1o', '..oo...oo'],
    deco: [[2, 3, 'n'], [3, 3, 'n'], [4, 12, 'h']],
  },
};

// ---------- projectiles, pickups, effects ----------
// Each entry: legend (char -> token) plus frames (arrays of rows). Native size = rows.
const L = (ramp, extra = {}) => ({ o: 'ink', 1: `${ramp}1`, 2: `${ramp}2`, 3: `${ramp}3`, ...extra });

export const SMALL = {
  bolt: { legend: L('bolt'), frames: [
    ['.oooo.', 'o2332o', 'o3333o', 'o2332o', '.oooo.', '......'],
    ['.oooo.', 'o1221o', 'o2332o', 'o1221o', '.oooo.', '......'],
  ] },
  pellet: { legend: L('pellet'), frames: [
    ['.oo.', 'o33o', 'o23o', '.oo.'],
    ['.oo.', 'o23o', 'o22o', '.oo.'],
  ] },
  lance: { legend: L('lance'), frames: [
    ['......oo', 'o....o3o', 'o2233332', 'o....o3o', '......oo'],
    ['......oo', '.....o3o', 'o2233332', '.....o3o', '......oo'],
  ] },
  blade: { legend: L('blade'), frames: [
    ['.oooo.', 'o3322o', 'o322o.', '.o2oo.', '..oo..', '......'],
    ['..oo..', '.o22o.', 'o2233o', 'o3322o', '.oooo.', '......'],
    ['.oooo.', '.o223o', '.o223o', 'o3322o', '.oooo.', '......'],
    ['.oo...', 'o22o..', 'o233oo', 'o3322o', '.oooo.', '......'],
  ] },
  ebolt: { legend: L('ebolt'), frames: [
    ['.oooo.', 'o2332o', 'o3333o', 'o2332o', '.oooo.'],
    ['.oooo.', 'o1221o', 'o2332o', 'o1221o', '.oooo.'],
  ] },
  orbSmall: { legend: L('orb'), frames: [
    ['..oo..', '.o33o.', 'o3223o', '.o22o.', '..oo..'],
    ['..oo..', '.o23o.', 'o2323o', '.o22o.', '..oo..'],
    ['..oo..', '.o23o.', 'o3223o', '.o22o.', '..oo..'],
    ['..oo..', '.o33o.', 'o2223o', '.o22o.', '..oo..'],
  ] },
  orbBig: { legend: L('orb'), frames: [
    ['...oo...', '..o33o..', '.o3333o.', 'o332233o', '.o2222o.', '..o22o..', '...oo...'],
    ['...oo...', '..o23o..', '.o3333o.', 'o323323o', '.o2222o.', '..o22o..', '...oo...'],
    ['...oo...', '..o33o..', '.o3223o.', 'o333223o', '.o2222o.', '..o22o..', '...oo...'],
    ['...oo...', '..o33o..', '.o2333o.', 'o322333o', '.o2222o.', '..o22o..', '...oo...'],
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
  // Hit spark and death puff: ramp is chosen per use (white sparks, ember puffs).
  spark: { legend: { 1: 'white', 2: 'uiGold2', 3: 'uiGold' }, frames: [
    ['...1....', '..121...', '.12321..', '1233321.', '.12321..', '..121...', '...1....', '........'],
    ['1..1..1.', '.1.2.1..', '..131...', '1123211.', '..131...', '.1.2.1..', '1..1..1.', '........'],
    ['1.....1.', '........', '...1....', '.1...1..', '...1....', '........', '1.....1.', '........'],
    ['........', '.1....1.', '........', '........', '........', '.1....1.', '........', '........'],
  ] },
  puff: { legend: { 1: 'uiGrey1', 2: 'uiGrey2', 3: 'uiGrey3', 4: 'uiGrey4' }, frames: [
    ['....33....', '...3443...', '..344443..', '.34444443.', '..344443..', '...3443...', '....33....', '..........'],
    ['...3333...', '..344443..', '.34444443.', '3444444443', '.34444443.', '..344443..', '...3333...', '..........'],
    ['..333333..', '.34444443.', '3444..4443', '344....443', '3444..4443', '.34444443.', '..333333..', '..........'],
    ['.3333.333.', '34..4..443', '3......443', '34....4.43', '3.4...4.43', '.33.33.33.', '..........', '..........'],
    ['3..3...3..', '.3.....3.3', '..........', '3.......3.', '..........', '.3...3..3.', '..........', '..........'],
    ['..........', '.3.....3..', '..........', '..........', '..........', '..3...3...', '..........', '..........'],
  ] },
};

// ---------- telegraph glyphs ----------
export const TELEGRAPH = {
  hatch: { legend: { 1: 'hazard', 2: 'hazard2' }, frames: [
    ['1.......', '.1......', '..1.....', '...1....', '....1...', '.....1..', '......1.', '.......1'],
  ] },
  chevron: { legend: { 1: 'hazard', 2: 'hazard2' }, frames: [
    ['....1...', '.....1..', '......1.', '.....1..', '....1...', '........', '........', '........'],
  ] },
  dot: { legend: { 1: 'hazard2', 2: 'white' }, frames: [['.11.', '1221', '1221', '.11.']] },
  rune: { legend: { 1: 'rune', 2: 'white' }, frames: [
    ['..11..', '.1221.', '12..21', '12..21', '.1221.', '..11..'],
    ['..11..', '.1221.', '12..21', '1.22.1', '.1221.', '..11..'],
  ] },
};

// ---------- cursor ----------
export const CURSOR = {
  legend: { 1: 'cursor', 2: 'white', o: 'ink' },
  frames: [[
    '.......ooo.......',
    '.......o1o.......',
    '.......o1o.......',
    '.......o1o.......',
    '.................',
    '.................',
    '.................',
    'ooooo.......ooooo',
    'o111o.......o111o',
    'ooooo.......ooooo',
    '.................',
    '.................',
    '.................',
    '.......ooo.......',
    '.......o1o.......',
    '.......o1o.......',
    '.......ooo.......',
  ]],
};

// ---------- icons (8x8; HUD at x2, pick cards at x4) ----------
const IC = {
  o: 'ink', 1: 'uiGrey2', 2: 'uiGrey3', 3: 'uiGrey4', w: 'white',
  r: 'uiRed', R: 'uiRed2', b: 'uiBlue', B: 'uiBlue2', y: 'uiGold', Y: 'uiGold2', n: 'uiGreen', N: 'uiGreen2', p: 'uiPurple', P: 'uiPurple2',
};
export const ICONS = {
  // HUD
  heart: ['.oo.oo..', 'orRoRro.', 'orRrrro.', 'orrrrro.', '.orrro..', '..oro...', '...o....', '........'],
  heartEmpty: ['.oo.oo..', 'o11o11o.', 'o11111o.', 'o11111o.', '.o111o..', '..o1o...', '...o....', '........'],
  clock: ['..oooo..', '.o3333o.', 'o33o333o', 'o33oo33o', 'o333333o', '.o3333o.', '..oooo..', '........'],
  skull: ['..oooo..', '.o3333o.', 'o3o33o3o', 'o3o33o3o', '.o3333o.', '..o33o..', '..o.o.o.', '........'],
  coin: ['..oooo..', '.oyYYyo.', 'oyYyyYyo', 'oyYyyYyo', 'oyYyyYyo', '.oyYYyo.', '..oooo..', '........'],
  stairs: ['oooooooo', 'o111111o', 'o2oooo2o', 'o22oo22o', 'o222222o', 'o2oooo2o', 'oooooooo', '........'],
  // weapons
  w_bolt: ['........', '..oooo..', '.oyYYyo.', '.oYwwYo.', '.oyYYyo.', '..oooo..', '........', '........'],
  w_scatter: ['o...o..o', '.o..o.o.', '..o.oo..', 'yyyyyyo.', '..o.oo..', '.o..o.o.', 'o...o..o', '........'],
  w_lance: ['.......o', '......oB', 'o....oB.', '.oyyoB..', '..yyBo..', '.oyBo...', 'oy.o....', 'o.......'],
  w_orbit: ['..oooo..', '.opoopo.', 'oPo..oPo', 'op....po', 'oPo..oPo', '.opoopo.', '..oooo..', '........'],
  // upgrades
  u_power: ['..r..r..', '.rRr.rRr', 'rRRrrRRr', '.rRRRRr.', '..rRRr..', '..rrrr..', '...rr...', '........'],
  u_haste: ['....yyy.', '...yYy..', '..yYy...', '.yYYYYy.', '...yYy..', '..yYy...', '.yYy....', '.y......'],
  u_multishot: ['..y.....', '..yy..y.', 'yyyyy.yy', '..yy.yyy', 'yyyyy.yy', '..yy..y.', '..y.....', '........'],
  u_pierce: ['......BB', '.....BB.', 'oo..BB..', 'yyyyyyY.', 'oo..BB..', '.....BB.', '......BB', '........'],
  u_velocity: ['.....Bb.', '..bbbbBb', 'BbbBBbbB', '.....Bb.', '.bb..b..', 'bBBbb...', '.bb.....', '........'],
  u_heavy: ['..oooo..', '.o2332o.', 'o233332o', 'o233332o', 'o222222o', '.o2222o.', '..oooo..', '........'],
  u_crit: ['...yy...', '...yY...', 'yyyyYYyy', '.yYYYYy.', '..yYYy..', '.yy..yy.', '.y....y.', '........'],
  u_stagger: ['.....yy.', '...yyYy.', '..yYy...', '.yyYYyy.', '...yYy..', '..yy....', '.yy.....', 'y.......'],
  u_scholar: ['.oooooo.', 'obbBbbbo', 'obBbbBbo', 'obbBbbbo', 'obBbbBbo', 'obbbbbbo', '.oooooo.', '........'],
  u_whirl: ['..PPPP..', '.P....P.', 'P..pp..P', 'P.p..p.P', 'P..pp.P.', '.P....P.', '..PPPP..', '........'],
  u_vigor: ['.rr.rr..', 'rRRrRRr.', 'rRrrrRr.', 'rrrRrrr.', '.rrRrr..', '..rrr...', '...r....', '........'],
  u_fleet: ['........', '..nn....', '..nN....', '..nNnn..', '.nNNNNnn', 'nNNnnnnn', 'nnnn....', '........'],
  u_regen: ['....nn..', '..nnNNn.', '.nNNNn..', 'nNNNnn..', 'nNnn....', 'nn......', 'n.......', '........'],
  u_ward: ['..oooo..', '.obBBbo.', 'oBbooBbo', 'oBbBBbBo', 'obBbbBbo', '.obbbbo.', '..oooo..', '........'],
  u_barrier: ['oooooooo', 'obBBBBbo', 'obBbbBbo', 'obBbbBbo', '.obBBbo.', '..obbo..', '...oo...', '........'],
  u_siphon: ['...rr...', '..rRRr..', '.rRRRRr.', '.rRrrRr.', '.rrRRrr.', '..rrrr..', '...rr...', '........'],
};
export const ICON_LEGEND = IC;

// ---------- 9-slice panel for pick cards (9x9 native, 3 px corners) ----------
export const PANEL = {
  legend: { o: 'ink', 1: 'panelEdge', 2: 'panel', 3: 'uiGrey2' },
  frames: [[
    'ooooooooo',
    'o1111111o',
    'o1222222o',
    'o1222222o',
    'o1222222o',
    'o1222222o',
    'o1222222o',
    'o1222222o',
    'ooooooooo',
  ]],
};

// ---------- tiles (16x16 native) ----------
// Tiles are built from a base grid plus decals. The floor and wall bases are generated here from
// short rules, deterministically (a fixed LCG per variant), so there is nothing random at run time.
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

function floorBase() {
  const rows = [];
  for (let y = 0; y < 16; y++) {
    let r = '';
    for (let x = 0; x < 16; x++) {
      const seam = y === 0 || y === 8 || (y < 8 && (x === 0 || x === 8)) || (y > 8 && (x === 4 || x === 12));
      let c = 'b';
      if (seam) c = 'a';
      else if (y === 1 || y === 9) c = 'c';
      else if (y === 7 || y === 15) c = 'd';
      r += c;
    }
    rows.push(r);
  }
  return rows;
}

function speckle(rows, seed, n) {
  const rnd = lcg(seed);
  const out = rows.map((r) => r.split(''));
  for (let i = 0; i < n; i++) {
    const x = 1 + Math.floor(rnd() * 14);
    const y = 1 + Math.floor(rnd() * 14);
    if (out[y][x] === 'b') out[y][x] = rnd() < 0.5 ? 'c' : 'd';
  }
  return out.map((r) => r.join(''));
}

const FLOOR_LEGEND = { a: 'floorA', b: 'floorB', c: 'floorC', d: 'floorD', m: 'moss', g: 'crack', h: 'blood', n: 'bone', s: 'shadow' };
const decoRows = (list) => {
  const g = Array.from({ length: 16 }, () => Array(16).fill('.'));
  for (const [x, y, c] of list) g[y][x] = c;
  return g.map((r) => r.join(''));
};

function wallFaceBase(seed) {
  const rnd = lcg(seed);
  const rows = [];
  for (let y = 0; y < 16; y++) {
    const course = Math.floor(y / 4);
    const off = (course % 2) * 4;
    let r = '';
    for (let x = 0; x < 16; x++) {
      let c = 'B';
      if (y % 4 === 3) c = 'A';
      else if ((x + off) % 8 === 7) c = 'A';
      else if (y % 4 === 0) c = 'C';
      else if (y % 4 === 2) c = rnd() < 0.15 ? 'D' : 'B';
      else if (rnd() < 0.1) c = 'D';
      if (y >= 13 && c !== 'A') c = 'D';
      r += c;
    }
    rows.push(r);
  }
  return rows;
}
const WALL_LEGEND = { o: 'ink', A: 'wallA', B: 'wallB', C: 'wallC', D: 'wallD', m: 'ivy', g: 'crack', h: 'blood', n: 'bone', s: 'shadow', E: 'topA', F: 'topB', G: 'topC' };

// Wall top: a flat, darker surface with diagonal hatching (the floor is flagstones, so the two never
// share a texture). `mask` bits say which neighbours are floor: 1 north, 2 east, 4 west. Those sides get
// an ink outline and a lit rim, so a wall always reads as a solid block against the floor.
function wallTopTile(mask) {
  const g = [];
  for (let y = 0; y < 16; y++) {
    const row = [];
    for (let x = 0; x < 16; x++) row.push((x + y) % 6 === 0 ? 'G' : (y % 5 === 2 && x % 7 === 3 ? 'F' : 'E'));
    g.push(row);
  }
  const edge = (cells, rim, ink) => {
    for (const [x, y] of rim) g[y][x] = 'F';
    for (const [x, y] of ink) g[y][x] = 'o';
    void cells;
  };
  if (mask & 1) edge(0, Array.from({ length: 16 }, (_, x) => [x, 1]).concat(Array.from({ length: 16 }, (_, x) => [x, 2])), Array.from({ length: 16 }, (_, x) => [x, 0]));
  if (mask & 2) edge(0, Array.from({ length: 16 }, (_, y) => [14, y]), Array.from({ length: 16 }, (_, y) => [15, y]));
  if (mask & 4) edge(0, Array.from({ length: 16 }, (_, y) => [1, y]), Array.from({ length: 16 }, (_, y) => [0, y]));
  return g.map((r) => r.join(''));
}

// Wall face with an ink outline on a side that borders floor (bit 1 west, 2 east).
function wallFaceTile(seed, mask) {
  const rows = wallFaceBase(seed).map((r) => r.split(''));
  for (let y = 0; y < 16; y++) {
    if (mask & 1) rows[y][0] = 'o';
    if (mask & 2) rows[y][15] = 'o';
  }
  return rows.map((r) => r.join(''));
}

const COVER_LEGEND = { o: 'ink', 1: 'crate1', 2: 'crate2', 3: 'crate3', 4: 'crate4', b: 'band', g: 'crack', h: 'blood', n: 'bone', s: 'shadow' };
const COVER = [
  'oooooooooooooooo',
  'o44444444444444o',
  'o43333333333334o',
  'o43333333333332o',
  'o43333333333332o',
  'oo222222222222oo',
  'o2b2222bb2222b2o',
  'o2b2222bb2222b2o',
  'o22222222222222o',
  'o2b2222bb2222b2o',
  'o2b2222bb2222b2o',
  'o1b1111bb1111b1o',
  'o11111111111111o',
  'o11111111111111o',
  'oooooooooooooooo',
  '................',
];

const STAIR_LEGEND = { o: 'ink', 1: 'stair1', 2: 'stair2', 3: 'stair3', l: 'stairLock', a: 'glow1', b: 'glow2', c: 'glow3', g: 'crack', h: 'blood', n: 'bone' };
const STAIR_BASE = [
  'oooooooooooooooo',
  'o33333333333333o',
  'o22222222222222o',
  'o11111111111111o',
  'o33333333333333o',
  'o22222222222222o',
  'o11111111111111o',
  'o33333333333333o',
  'o22222222222222o',
  'o11111111111111o',
  'o33333333333333o',
  'o22222222222222o',
  'o11111111111111o',
  'o33333333333333o',
  'o22222222222222o',
  'oooooooooooooooo',
];
// The locked stairs: the same steps behind an iron grille. The open stairs glow from within.
const STAIR_LOCK = STAIR_BASE.map((r, y) => r.split('').map((c, x) => {
  if (c === 'o') return 'o';
  if (x % 3 === 1 || y % 5 === 2) return 'l';
  return c;
}).join(''));
const stairOpen = (k) => STAIR_BASE.map((r, y) => r.split('').map((c, x) => {
  if (c === 'o') return 'o';
  const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
  const ring = (d + k * 2) % 8;
  if (d < 6) return ring < 2 ? 'c' : 'b';
  if (d < 10) return ring < 4 ? 'b' : 'a';
  return c === '3' ? 'a' : c;
}).join(''));

// ---------- room obstacles ----------
// Each is a left half (8 columns) mirrored to 16. Legend: o ink, 1..4 stone, q r t wood (dark to
// light), x iron band, R B G book colours, f F candle flame, W wax, and the floor decals m g h n
// (moss in fantasy; cracks, blood and bone in gothic).
const mirror = (r) => r + [...r].reverse().join('');
const OBJ_LEGEND = {
  ...FLOOR_LEGEND, o: 'ink', 1: 'stone1', 2: 'stone2', 3: 'stone3', 4: 'stone4', q: 'crate2', r: 'crate3', t: 'crate4', x: 'band', R: 'book1', B: 'book2', G: 'book3', f: 'flame1', F: 'flame2', W: 'white',
  u: 'bone1', v: 'bone2', V: 'bone3', k: 'cap1', K: 'cap2', z: 'ooze1', Z: 'ooze2', y: 'ooze3', l: 'leaf1', L: 'leaf2', e: 'leaf3', i: 'iron1', I: 'iron2', j: 'iron3',
};
const OBSTACLES = [
  { // a block of masonry
    name: 'block',
    rows: ['........', '.ooooooo', '.o444444', '.o433333', '.o433333', '.o433333', '.oo22222', '.o222221', '.o222221', '.o111111', '.o222212', '.o222212', '.o111111', '.o111111', '.ooooooo', '........'],
    deco: [[3, 3, 'm'], [4, 3, 'm'], [3, 4, 'm'], [10, 10, 'g'], [11, 11, 'g'], [12, 12, 'g'], [11, 3, 'n'], [12, 4, 'h'], [6, 9, 'h']],
  },
  { // a barrel with iron hoops
    name: 'barrel',
    rows: ['........', '....oooo', '..ooqrtt', '.oqrrrtt', '.oxxxxxx', 'oqrrrrtt', 'oqrrrrtt', 'oqrrrrtt', 'oqrrrrtt', 'oxxxxxxx', '.oqrrrtt', '.oqrrrtt', '.oxxxxxx', '..ooqrtt', '....oooo', '........'],
    deco: [[4, 6, 'g'], [4, 7, 'g'], [10, 8, 'h'], [10, 9, 'h'], [6, 3, 'm'], [11, 11, 'n']],
  },
  { // a heap of rubble
    name: 'rubble', free: true,
    rows: ['........', '....oooo', '..oo4433', '.o444333', '.o433322', 'oo333222', 'o3333222', 'o3322221', 'o2222111', 'oo222111', '.o111111', '.oo11111', '..oooooo', '........', '........', '........'],
    deco: [[3, 4, 'm'], [4, 4, 'm'], [3, 5, 'm'], [4, 7, 'g'], [11, 6, 'g'], [10, 8, 'n'], [9, 9, 'n'], [12, 7, 'h']],
  },
  { // a bookshelf
    name: 'books',
    rows: ['........', '.ooooooo', '.oqqqqqq', '.oRRBGRR', '.oRRBGBR', '.oRRBGBR', '.oqqqqqq', '.oGGRBBG', '.oGRRBBG', '.oGRRBBG', '.oqqqqqq', '.oBBGRRB', '.oBGGRRB', '.oqqqqqq', '.ooooooo', '........'],
    deco: [[3, 3, 'm'], [4, 11, 'g'], [5, 12, 'g'], [12, 4, 'n'], [11, 8, 'h'], [10, 9, 'h']],
  },
  { // an altar with two candles
    name: 'altar',
    rows: ['........', '.....F..', '.....f..', '.....W..', '.ooooooo', '.o444444', '.o433333', '.o433333', '.oo22222', '.o222222', '.o211111', '.o211111', '.o111111', '.ooooooo', '........', '........'],
    deco: [[3, 6, 'm'], [4, 6, 'm'], [11, 7, 'g'], [12, 8, 'g'], [8, 6, 'h'], [9, 7, 'h'], [8, 7, 'h'], [4, 11, 'n']],
  },
  { // a stone tomb with a carved cross
    name: 'tomb',
    rows: ['........', '.ooooooo', '.o333334', '.o333334', '.o222224', '.o222444', '.o222224', '.o222224', '.o222224', '.o111114', '.o111114', '.o111111', '.ooooooo', '.o111111', '.ooooooo', '........'],
    deco: [[3, 3, 'm'], [4, 3, 'm'], [3, 4, 'm'], [11, 8, 'g'], [12, 9, 'g'], [4, 9, 'h'], [5, 10, 'h'], [10, 6, 'n']],
  },
  // ----- organic mess (`free: true` pieces may also stand in the middle of a room) -----
  {
    name: 'bones', free: true,
    rows: ['........', '........', '...ooooo', '..ovVVVV', '.ovVVVVV', '.ovVooVV', '.ovVooVV', '.ovVVVVV', '..oovVoV', '.ouvoovV', 'ouVVuoVV', 'ovVVVVoV', 'oVuovVVV', '.ooooooo', '........', '........'],
    deco: [[4, 11, 'h'], [5, 12, 'h'], [11, 3, 'g'], [2, 2, 'm']],
  },
  {
    name: 'mushrooms', free: true,
    rows: ['........', '..oooo..', '.okkKKko', 'okKWKKkk', 'okkKKKkk', '.oooooo.', '...ovVo.', '...ovVo.', '...ovVoo', '....oo..', '........', '........', '........', '........', '........', '........'],
    deco: [[3, 6, 'g'], [4, 10, 'm']],
  },
  {
    name: 'thorns', free: true,
    rows: ['........', '...o..o.', '..oLooLo', '.oLLLLLL', 'oLllLLeL', 'oLlLLLll', 'oLLllLLL', '.oLLLLll', '..oLLllL', '..ooLLLL', '....oooo', '........', '........', '........', '........', '........'],
    deco: [[3, 5, 'h'], [4, 6, 'h'], [6, 8, 'n']],
  },
  {
    name: 'ooze', free: true,
    rows: ['........', '........', '....oooo', '..ooyZZZ', '.oyZZZZZ', '.oZZZZyZ', 'oZZZzZZZ', 'oZZZZZZZ', 'oZzZZZZZ', 'oozzzzzz', '.ooooooo', '........', '........', '........', '........', '........'],
    deco: [[5, 7, 'n'], [10, 8, 'n']],
  },
  // ----- furniture -----
  {
    name: 'table',
    rows: ['........', '.ooooooo', '.otttttt', '.otrrrrr', '.otrrrWW', '.otrrrWW', '.oqqqqqq', '.oqo....', '.oqo....', '.ooo....', '........', '........', '........', '........', '........', '........'],
    deco: [[3, 3, 'g'], [4, 4, 'h'], [10, 3, 'n']],
  },
  {
    name: 'wardrobe',
    rows: ['........', '.ooooooo', '.oqqqqqq', '.oqrrrro', '.oqrttro', '.oqrttro', '.oqrrrro', '.oqrrxro', '.oqrrrro', '.oqrttro', '.oqrttro', '.oqrrrro', '.oqqqqqq', '.ooooooo', '........', '........'],
    deco: [[3, 5, 'g'], [4, 6, 'g'], [5, 10, 'h'], [4, 11, 'h'], [3, 3, 'm']],
  },
  {
    name: 'weaponrack',
    rows: ['........', '.ooooooo', '.oqqqqqq', '.oqjI.Ij', '.oqiI.Ii', '.oqiI.Ii', '.oqiI.Ii', '.oqiI.Ii', '.oqqqqqq', '.oqiI.Ii', '.oqiI.Ii', '.oqiI.Ii', '.oqqqqqq', '.ooooooo', '........', '........'],
    deco: [[4, 5, 'h'], [4, 6, 'h'], [4, 9, 'g'], [5, 3, 'm']],
  },
  // ----- items -----
  {
    name: 'cauldron',
    rows: ['........', '........', '...ooooo', '..oiiiII', '.oiZZZZZ', '.oiZZyZZ', '.oiiiiII', 'oiiiIIII', 'oiiIIIjI', 'oiiIIIII', 'oiiiiIII', '.oiiiiII', '..oi.ffF', '..oiooff', '...ooooo', '........'],
    deco: [[3, 8, 'g'], [4, 9, 'g'], [5, 4, 'n'], [6, 5, 'h']],
  },
  {
    name: 'urn', free: true,
    rows: ['........', '....oooo', '...oqrrt', '....oqrr', '..ooqrrr', '.oqrrrtt', '.oqrrttt', 'oqrrrttt', 'oqrrrrtt', 'oqxxxxxx', 'oqrrrrrt', '.oqrrrrr', '..ooqqrr', '....oooo', '........', '........'],
    deco: [[4, 6, 'g'], [5, 7, 'g'], [3, 11, 'm'], [5, 10, 'h']],
  },
  {
    name: 'statue',
    rows: ['........', '....oooo', '...o3333', '...o3o33', '...o3333', '.ooo4333', '.o433333', '.o432222', '..o32222', '..o32222', '.ooooooo', '.o444444', '.o222222', '.o111111', '.ooooooo', '........'],
    deco: [[3, 3, 'm'], [4, 6, 'm'], [3, 7, 'm'], [10, 11, 'g'], [11, 12, 'g'], [4, 8, 'h'], [10, 4, 'n']],
  },
  {
    name: 'brazier',
    rows: ['........', '......Ff', '.....fFF', '....fFFF', '...offfF', '..oiIIII', '..oiiiII', '...oiiiI', '....oiii', '....oiI.', '....oii.', '...oiiii', '..oiiiII', '..oooooo', '........', '........'],
    deco: [[4, 10, 'g'], [3, 12, 'h']],
  },
];
// Pieces that may also stand free in the middle of a room (small organic mess and rubble).
export const FREE_OBSTACLES = OBSTACLES.map((o, i) => (o.free ? i : -1)).filter((i) => i >= 0);
export const OBSTACLE_NAMES = OBSTACLES.map((o) => o.name);

// Tile entries: key -> { legend, layers: [rows, rows...] } (layers are composited in order).
export function tileEntries() {
  const out = {};
  const floorLayers = (seed, deco) => [speckle(floorBase(), seed, 9), decoRows(deco)];
  const floorDeco = [
    [[3, 4, 'm'], [4, 4, 'm'], [4, 3, 'm'], [11, 12, 'm'], [12, 12, 'm'], [5, 5, 'g'], [6, 6, 'g'], [7, 7, 'g'], [12, 3, 'g'], [13, 4, 'g']],
    [[10, 5, 'm'], [11, 5, 'm'], [11, 4, 'm'], [2, 11, 'g'], [3, 12, 'g'], [3, 13, 'g'], [12, 12, 'h'], [13, 12, 'h'], [12, 13, 'h']],
    [[2, 2, 'm'], [3, 3, 'm'], [2, 3, 'm'], [9, 11, 'n'], [10, 11, 'n'], [10, 12, 'n'], [8, 4, 'g'], [9, 5, 'g'], [10, 5, 'g'], [14, 12, 'm']],
    [[12, 4, 'm'], [13, 4, 'm'], [13, 3, 'm'], [4, 12, 'g'], [5, 12, 'g'], [5, 13, 'g'], [6, 10, 'h'], [7, 10, 'h'], [1, 5, 'g'], [2, 6, 'g']],
  ];
  floorDeco.forEach((d, i) => { out[`floor${i}`] = { legend: FLOOR_LEGEND, layers: floorLayers(11 + i * 7, d) }; });
  // floor in the shadow of a wall: the first rows darkened by the shadow token
  // the first rows are fully shaded, then a dithered fade
  const shade = Array.from({ length: 16 }, (_, y) => {
    if (y < 5) return 's'.repeat(16);
    if (y < 7) return Array.from({ length: 16 }, (_c, x) => ((x + y) % 2 === 0 ? 's' : '.')).join('');
    return '.'.repeat(16);
  });
  out.floorShade = { legend: FLOOR_LEGEND, layers: [speckle(floorBase(), 5, 9), decoRows([]), shade] };
  const faceDeco = [
    [[2, 2, 'm'], [2, 3, 'm'], [3, 3, 'm'], [3, 4, 'm'], [3, 5, 'm'], [2, 5, 'm'], [11, 1, 'g'], [11, 2, 'g'], [12, 3, 'g'], [12, 4, 'g'], [13, 5, 'g']],
    [[10, 2, 'm'], [11, 2, 'm'], [11, 3, 'm'], [12, 4, 'm'], [4, 6, 'h'], [4, 7, 'h'], [4, 8, 'h'], [4, 9, 'h'], [3, 10, 'h'], [5, 6, 'g'], [6, 7, 'g']],
  ];
  faceDeco.forEach((d, i) => {
    for (let mask = 0; mask < 4; mask++) out[`wallFace${i}_${mask}`] = { legend: WALL_LEGEND, layers: [wallFaceTile(40 + i * 9, mask), decoRows(d)] };
  });
  for (let mask = 0; mask < 8; mask++) out[`wallTop${mask}`] = { legend: WALL_LEGEND, layers: [wallTopTile(mask)] };
  // The crate (the old cover block) is kept here for other uses but no room obstacle draws it.
  out.crate0 = { legend: COVER_LEGEND, layers: [COVER, decoRows([[3, 7, 'g'], [4, 8, 'g'], [5, 9, 'g'], [11, 3, 'n'], [12, 3, 'n'], [12, 4, 'n']])] };
  out.crate1 = { legend: COVER_LEGEND, layers: [COVER.map((r, y) => (y >= 1 && y <= 4 ? r.replace(/3/g, '4') : r)), decoRows([[4, 3, 'h'], [5, 3, 'h'], [5, 4, 'h'], [10, 9, 'g'], [11, 10, 'g'], [8, 12, 'n']])] };
  // Room obstacles: each sits on a floor backdrop with a shadow along its foot.
  OBSTACLES.forEach((o, i) => {
    out[`cover_${o.name}`] = { legend: OBJ_LEGEND, layers: [speckle(floorBase(), 70 + i * 5, 7), o.rows.map(mirror), decoRows(o.deco)] };
  });
  out.stairsLocked = { legend: STAIR_LEGEND, layers: [STAIR_LOCK, decoRows([[2, 2, 'h'], [3, 3, 'h'], [13, 12, 'n']])] };
  for (let k = 0; k < ANIM.stairsOpen.frames; k++) out[`stairsOpen${k}`] = { legend: STAIR_LEGEND, layers: [stairOpen(k), decoRows([[2, 2, 'h'], [13, 12, 'n']])] };
  return out;
}

// ---------- frame composition for creatures ----------
// Returns [{ rows, dy }] for `name`, ANIM-sized (4 frames, or 2 for the swarmer).
export function creatureFrames(name) {
  const c = CREATURES[name];
  const sz = SPRITE_SIZE[name];
  const mirror = (r) => r + r.split('').reverse().join('');
  const build = (variant) => [...c.body, ...variant].map((r) => (c.half ? mirror(r) : r));
  const A = build(c.a);
  const B = build(c.b);
  const pad = (rows) => {
    const out = rows.slice(0, sz.h);
    while (out.length < sz.h) out.push('.'.repeat(sz.w));
    return out;
  };
  const mk = (rows, dy = 0) => ({ rows: pad(rows), dy });
  if (name === 'swarmer') return [mk(A), mk(B)];
  return [mk(A, 0), mk(A, -1), mk(B, 0), mk(B, -1)];
}

// Decals for creature `name` as full-size coordinates [x, y, char].
export function creatureDeco(name) {
  const c = CREATURES[name];
  const sz = SPRITE_SIZE[name];
  const out = [];
  for (const [x, y, ch] of c.deco) {
    out.push([x, y, ch]);
    if (c.half) out.push([sz.w - 1 - x, y, ch]);
  }
  return out;
}
