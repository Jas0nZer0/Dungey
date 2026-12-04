// T2 room clutter: every theme's prop set, each kind in 4 variants of up to 4 animation frames.
// Like src/art/data.js, every pixel here is a palette-indexed text grid or a short deterministic rule
// applied to one. The atlas (src/art/sheet.js) holds PROP_SLOTS x PROP_VARIANTS x PROP_FRAMES prop
// rectangles in every theme's sheet, filled from that theme's set (THEMES[id].props in
// src/art.config.js), so every sheet shares one layout. src/tiles.js picks a kind (slot) and a
// variant for each clutter cell by hash; src/render.js picks the frame from game time.
//
// Props are sprites on a transparent ground, drawn over the floor tile under them. They are up to
// PROP_H = 20 rows tall: rows above the bottom 16 hang over the tile to the north (a 3/4 view), but
// collision is still the one tile. Shorter grids are padded at the top. Variants never mirror a grid:
// the key light stays at the top left.

export const PROP_SLOTS = 12; // most kinds a theme's set may have
export const PROP_VARIANTS = 4;
export const PROP_FRAMES = 4;
export const PROP_H = 20;
// Frames per second of each animation type (a static kind always draws frame 0).
export const PROP_ANIM_FPS = { fire: 7, liquid: 3, plant: 2.5, hanging: 2 };

export const PROP_LEGEND = {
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

const OLD = [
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
const OLD_BY_NAME = Object.fromEntries(OLD.map((o) => [o.name, o]));

// ---------- new grids (T2) ----------
const FERN = [
  '................',
  '.......o........',
  '..o...oeo...o...',
  '.oeo..oLo..oeo..',
  '..oLo.oLo.oLLo..',
  '.o.oLoeLooLlo.o.',
  'oeo.oLLLLLlo.oeo',
  '.oLLoLeLLLloLLlo',
  '..ooLLLLLlllloo.',
  '...ooLLlLlllo...',
  '....o444443o....',
  '...o44333332o...',
  '...o43333322o...',
  '....o322221o....',
  '....o211111o....',
  '.....oooooo.....',
];
// A banner on a pole under a crossbar (hangs over the tile behind).
const BANNER = [
  '.oo.........oo..',
  'oYGoooooooooYGo.',
  'ogGTTTTTTTTTggo.',
  '.ooqqqqqqqqqoo..',
  '..oEEEEEEDDCo...',
  '..oEEEEEEDDCo...',
  '..oEEoGYGoDCo...',
  '..oEEoYGYoDCo...',
  '..oEEEoGoDDCo...',
  '..oEEEEoDDDCo...',
  '..oEEEEEDDDCo...',
  '..oDEEEDDDDCo...',
  '..oDDDDDDDCCo...',
  '...oDDDDDCCo....',
  '....ooDDCoo.....',
  '......oto.......',
  '......oto.......',
  '....oootooo.....',
  '...oTTTtrrqo....',
  '...ooooooooo....',
];
// A coffin seen from above, a gold cross on the lid.
const COFFIN = [
  '................',
  '.....oooooo.....',
  '....oTTTTTto....',
  '...oTTtttttqo...',
  '..oTttttGttrqo..',
  '..oTtttGYGtrqo..',
  '..oTttttYttrqo..',
  '...oTtttYtrqo...',
  '...oTtttGtrqo...',
  '...oTtttttrqo...',
  '...otttttrrqo...',
  '....otttrrqo....',
  '....otrrrrqo....',
  '....oqqqqqqo....',
  '.....oooooo.....',
  '................',
];
// An iron cage hanging from a gibbet (hangs over the tile behind).
const CAGE = [
  'ooooooooooooooo.',
  'oTTTTTTTTTTTTto.',
  'otqqqqqqqqqqqqo.',
  'otqo......oIo...',
  'otqo.......j....',
  'otqo......oIo...',
  'otqo....oooIooo.',
  'otqo...oIjjjjjio',
  'otqo...oI.I.j.io',
  'otqo...oI.I.j.io',
  'otqo...oIvIvjvio',
  'otqo...oIVVVjVio',
  'otqo...oiiiiiiio',
  'otqo....ooooooo.',
  'otqo............',
  'otqo............',
  'otqo............',
  'ottqo...........',
  'oTtqqo..........',
  'oooooo..........',
];

// ---------- grid rules ----------
const G = (rows) => rows.map((r) => r.split(''));
// Write `s` into row y from column x; a space leaves the cell as it was.
function put(g, x, y, s) {
  const row = g[y];
  if (!row) return;
  for (let i = 0; i < s.length; i++) if (s[i] !== ' ' && x + i >= 0 && x + i < row.length) row[x + i] = s[i];
}
const block = (g, x, y, lines) => lines.forEach((s, i) => put(g, x, y + i, s));
function swap(g, map, y0 = 0, y1 = g.length - 1, x0 = 0, x1 = 15) {
  for (let y = Math.max(0, y0); y <= Math.min(g.length - 1, y1); y++) for (let x = x0; x <= x1; x++) if (map[g[y][x]] !== undefined) g[y][x] = map[g[y][x]];
}
// Move rows y0..y1 sideways by dx (cells pushed in are transparent).
function shiftRows(g, y0, y1, dx) {
  if (!dx) return;
  for (let y = y0; y <= y1; y++) {
    const r = g[y];
    const old = r.slice();
    for (let x = 0; x < r.length; x++) r[x] = old[x - dx] ?? '.';
  }
}
const FLAME = new Set(['F', 'y', 'f']);
const WAVE = [0, -1, 0, 1];
// A fire between rows y0 and y1: each flame column grows or sinks by a pixel on a wave that runs
// across the fire, and a spark rises above it.
function fire(g, f, y0, y1) {
  let peak = -1;
  let peakY = 99;
  for (let x = 0; x < g[0].length; x++) {
    let top = -1;
    let bot = -1;
    for (let y = y0; y <= y1; y++) if (FLAME.has(g[y][x])) { if (top < 0) top = y; bot = y; }
    if (top < 0) continue;
    const d = WAVE[(f + x * 3) % 4];
    if (d < 0 && top > 0 && g[top - 1][x] === '.') {
      g[top - 1][x] = 'F';
      if (top < bot && g[top][x] === 'F') g[top][x] = 'y';
      top--;
    } else if (d > 0 && top < bot) {
      g[top][x] = '.';
      if (g[top + 1][x] === 'y') g[top + 1][x] = 'F';
      top++;
    }
    if (top < peakY) { peakY = top; peak = x; }
  }
  const sx = peak + [1, -2, 2, -1][f];
  const sy = peakY - 2 - (f & 1);
  if (peak >= 0 && sy >= 0 && g[sy]?.[sx] === '.') g[sy][sx] = 'y';
}
// A candle flame in a 3x3 box with its top left at (x, y).
const CANDLE = [['.F.', 'FyF', '.f.'], ['..F', '.yF', '.f.'], ['...', 'FyF', '.f.'], ['F..', 'Fy.', '.f.']];
const candle = (g, x, y, f) => block(g, x, y, CANDLE[f % 4]);
// Bubbles at the given spots of a liquid: each swells, rises a pixel and pops, one frame apart.
function bubbles(g, f, spots, light, dark, on) {
  spots.forEach(([x, y], i) => {
    if (!on.includes(g[y][x])) return;
    const p = (f + i) % 4;
    if (p === 1) g[y][x] = light;
    else if (p === 2) {
      g[y][x] = light;
      if (on.includes(g[y][x + 1])) g[y][x + 1] = light;
      if (on.includes(g[y - 1]?.[x])) g[y - 1][x] = light;
    } else if (p === 3) g[y][x] = dark;
  });
}
// Single pixels drifting up from (x, y) over the four frames (spores, drops), drawn only on the clear.
function motes(g, f, list, ch) {
  list.forEach(([x, y], i) => {
    const yy = y - ((f + i) % 4);
    if (g[yy]?.[x] === '.') g[yy][x] = ch;
  });
}
const sway = (g, y0, y1, f) => shiftRows(g, y0, y1, [0, 1, 0, -1][f]);
// Books: each book (a run of one colour on a shelf, three rows tall) gets a new colour, or is gone.
function shuffleBooks(g, rnd) {
  for (const y0 of [3, 7, 11]) {
    let x = 3;
    while (x <= 12) {
      const c = g[y0][x];
      if (!'RBN'.includes(c)) { x++; continue; }
      let e = x;
      while (e < 12 && g[y0][e + 1] === c) e++;
      const n = rnd() < 0.15 ? 'q' : 'RBN'[Math.floor(rnd() * 3)];
      for (let yy = y0; yy < y0 + 3; yy++) for (let xx = x; xx <= e; xx++) if ('RBN'.includes(g[yy][xx])) g[yy][xx] = n;
      x = e + 1;
    }
  }
}
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

// ---------- kinds ----------
// A kind: { name, rows, decals, wood?, free?, row?, anim?, variant(g, v), frame(g, f, v), recolor?: [map per variant] }.
// `wood`: breakable by hand in P5. `free`: may stand alone in the middle of a room (otherwise it
// stands against a wall). `row`: a block of it reads as one long piece, so every variant keeps the
// same outer columns. `anim`: fire, liquid, plant or hanging (PROP_ANIM_FPS). Decals move by a small
// offset per variant (not on row kinds) and show only on the prop's own pixels.
const base = (name, extra) => ({ name, rows: OLD_BY_NAME[name].rows, decals: OLD_BY_NAME[name].decals, ...extra });
const DECAL_SHIFT = [[0, 0], [-3, 1], [4, -1], [2, 2]];

const K_BARREL = base('barrel', {
  wood: true,
  variant(g, v) {
    if (v === 1) block(g, 4, 3, ['oDEEDo', 'oCDDCo']); // a rag over the lid
    if (v === 2) block(g, 6, 9, ['oGYo', ' oo ']); // a brass tap
    if (v === 3) swap(g, { T: 'r', r: 'T' }, 6, 13); // other staves
  },
});
const K_BOOKS = base('books', {
  wood: true, row: true,
  variant(g, v) { if (v) shuffleBooks(g, lcg(v * 977 + 13)); },
});
const K_TABLE = base('table', {
  wood: true, row: true, anim: 'fire',
  variant(g, v) {
    if (v === 1) block(g, 3, 8, ['owwowwo', 'oRRRRRo', 'ooooooo']); // an open book
    if (v === 2) block(g, 3, 8, ['TTGYTTT', 'tYGtGYt', 'ttttttt']); // spilled coins
    if (v === 3) block(g, 3, 8, ['TokKkoT', 'okhKKko', 'tooooot']); // a bowl of fruit
  },
  frame(g, f) { candle(g, 4, 2, f); },
});
const K_WARDROBE = base('wardrobe', {
  wood: true,
  variant(g, v) {
    if (v === 1) { put(g, 6, 9, 'jI'); put(g, 9, 9, 'jI'); for (const [x, y] of [[3, 5], [3, 12], [12, 5], [12, 12]]) put(g, x, y, 'j'); }
    if (v === 2) { put(g, 9, 4, 'oooo'); for (let y = 5; y <= 13; y++) put(g, 9, y, y % 3 ? 'oDCo' : 'oCDo'); } // a door ajar, a cloak inside
    if (v === 3) { put(g, 5, 14, 'G'); put(g, 11, 14, 'G'); swap(g, { r: 't' }, 5, 13, 4, 7); }
  },
});
const SHIELD = [' ooo ', 'oIGjo', 'oGYGo', 'ojGio', ' ooo '];
const K_RACK = base('weaponrack', {
  wood: true,
  variant(g, v) {
    if (v === 1 || v === 3) { // a round shield instead of the axe
      for (let y = 3; y <= 7; y++) put(g, 10, y, '......');
      for (const y of [11, 12]) put(g, 11, y, '...');
      block(g, 10, 3, SHIELD);
    }
    if (v === 2 || v === 3) { // a second sword instead of the spear
      for (let y = 0; y <= 7; y++) put(g, 5, y, '.....');
      for (const y of [11, 12]) put(g, 5, y, '.....');
      for (const y of [3, 4, 5, 6, 7, 11, 12]) for (let x = 0; x < 5; x++) if (g[y][x] !== '.') g[y][x + 5] = g[y][x];
    }
  },
});
const K_BRAZIER = base('brazier', {
  anim: 'fire',
  variant(g, v) {
    if (v === 1) swap(g, { I: 'G', j: 'Y', i: 'g' }, 7, 10); // a brass bowl
    if (v === 2) block(g, 0, 11, ['.....o43o.......', '.....o32o.......', '....o4332o......', '...o433221o.....', '..o43322211o....', '..oooooooooo....']); // a stone foot
    if (v === 3) { block(g, 1, 4, ['o']); put(g, 1, 5, 'j'); put(g, 14, 4, 'o'); put(g, 14, 5, 'j'); swap(g, { i: 'j' }, 8, 8); }
  },
  frame(g, f) { fire(g, f, 0, 6); },
});
const K_CAULDRON = base('cauldron', {
  anim: 'liquid',
  variant(g, v) {
    g[2][5] = '.'; g[2][10] = '.'; // the rising drops are drawn per frame
    if (v === 1) block(g, 10, 0, ['..oo', '.oto', 'oto.']); // a ladle
  },
  frame(g, f) {
    bubbles(g, f, [[6, 5], [9, 4], [11, 5]], 'x', 'z', ['Z']);
    motes(g, f, [[5, 3], [10, 3]], 'x');
    fire(g, f, 13, 14);
  },
  recolor: [null, null, { Z: 'K', x: 'h', z: 'k' }, { Z: 'F', x: 'y', z: 'f' }], // red brew; molten brew
});
const K_MUSHROOMS = base('mushrooms', {
  free: true, anim: 'plant',
  variant(g, v) { if (v === 3) { put(g, 5, 4, 'K'); put(g, 9, 6, 'ww'); put(g, 2, 10, 'K'); } },
  frame(g, f) {
    motes(g, f, [[5, 2], [9, 3], [14, 7], [3, 8]], 'h');
    if (f & 1) swap(g, { w: 'h' }, 4, 5);
  },
  recolor: [null, { k: 'z', K: 'Z', h: 'x' }, { k: 'g', K: 'G', h: 'Y' }, null], // green caps; gold caps
});
const K_FERN = {
  name: 'fern', rows: FERN, decals: [], free: true, anim: 'plant',
  variant(g, v) {
    if (v === 1) swap(g, { 4: 'T', 3: 't', 2: 'r', 1: 'q' }, 10, 14); // a clay pot
    if (v === 2) for (const [x, y] of [[2, 3], [12, 3], [7, 2], [14, 6], [5, 7]]) g[y][x] = 'K'; // berries
    if (v === 3) { for (const [x, y] of [[2, 3], [12, 3], [7, 2], [1, 6]]) g[y][x] = 'Y'; swap(g, { 4: '3' }, 10, 11); }
  },
  frame(g, f) { sway(g, 0, 4, f); },
};
const K_BANNER = {
  name: 'banner', rows: BANNER, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) { block(g, 5, 6, ['EEEED', 'EEEED', ' EEE']); swap(g, { E: 'G', D: 'G', C: 'g' }, 5, 5, 3, 11); swap(g, { E: 'G', D: 'G', C: 'g' }, 10, 10, 3, 11); } // gold bands
    if (v === 2) block(g, 2, 12, ['oDoDDoDCo', ' oo.Do.o ', '  .....  ']); // tattered
    if (v === 3) swap(g, { G: 'j', Y: 'I', g: 'i' }); // iron fittings and crest
  },
  frame(g, f) {
    swap(g, { E: 'D' }, 4, 11, 3 + f * 2, 3 + f * 2); // a fold running across the cloth
    shiftRows(g, 11, 14, [0, 1, 1, 0][f]);
  },
};
const K_RUBBLE = base('rubble', {
  free: true,
  variant(g, v) {
    if (v === 1) { swap(g, { 4: '3', 3: '2' }, 0, 15, 8, 15); block(g, 1, 4, ['oo..', 'ovVo']); }
    if (v === 2) block(g, 4, 1, [' ooo ', 'oVVvo', 'oVoVo', 'ovVvo', ' ooo ']); // a skull on the heap
    if (v === 3) block(g, 9, 2, ['oo....', 'oTo...', 'otTo..', '.otTo.', '..oto.']); // a broken plank
  },
});
const K_COFFIN = {
  name: 'coffin', rows: COFFIN, wood: true,
  decals: ['................', '................', '....W...........', '...WW...........', '................', '................', '................', '.........c......', '..........c.....', '................', '...b............', '..bdb...........', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) { swap(g, { G: 'j', Y: 'I' }); for (const [x, y] of [[4, 4], [11, 4], [5, 11], [10, 11]]) g[y][x] = 'i'; }
    if (v === 2) put(g, 4, 2, 'ovVvoo'); // the lid pushed aside, a hand
    if (v === 3) { swap(g, { G: 't', Y: 't' }); swap(g, { T: 'I', t: 'j', r: 'i', q: 'i' }, 4, 4); swap(g, { T: 'I', t: 'j', r: 'i', q: 'i' }, 11, 11); }
  },
};
const K_TOMB = base('tomb', {
  variant(g, v) {
    if (v === 1) put(g, 2, 3, 'oooooooooooo'); // the lid ajar
    if (v === 2) swap(g, { 4: 'G' }, 3, 7, 3, 12); // a gold cross
    if (v === 3) { swap(g, { 4: '3' }, 3, 7, 3, 12); for (const [x, y] of [[5, 3], [6, 4], [7, 5], [8, 5], [9, 6], [10, 7]]) g[y][x] = 'o'; } // cracked, no cross
  },
});
const K_STATUE = base('statue', {
  variant(g, v) {
    if (v === 1) { block(g, 5, 0, ['......', '......', '......', '.oooo.']); } // headless
    if (v === 2) block(g, 11, 0, ['.o.', 'oIo', 'oIo', 'oIo', 'GYG']); // a raised sword
    if (v === 3) { put(g, 5, 14, 'GYYG'); put(g, 5, 15, 'gGGg'); } // a brass plaque
  },
});
const K_ALTAR = base('altar', {
  anim: 'fire',
  variant(g, v) {
    if (v === 1) { put(g, 6, 3, '.oo.'); put(g, 6, 4, 'oVvo'); put(g, 7, 5, 'Vv'); } // a skull for the chalice
    if (v === 2) { put(g, 7, 10, 'Y'); put(g, 6, 11, 'GYG'); put(g, 6, 12, 'EYE'); put(g, 7, 13, 'G'); } // a cross on the cloth
    if (v === 3) { put(g, 7, 4, '..'); put(g, 7, 5, 'oo'); put(g, 8, 6, '44'); put(g, 5, 6, 'wwoww'); put(g, 5, 7, 'RRRRR'); } // an open book
  },
  frame(g, f) { candle(g, 2, 0, f); candle(g, 11, 0, (f + 2) % 4); },
});
const K_CAGE = {
  name: 'cage', rows: CAGE, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) swap(g, { v: '.', V: '.' }, 10, 11, 8, 14); // empty
    if (v === 2) { put(g, 9, 9, 'vVv'); put(g, 9, 10, '.V.'); } // a skull at the bars
    if (v === 3) { put(g, 10, 8, '...'); put(g, 10, 9, '...'); put(g, 10, 13, 'v'); } // bars broken, a bone fallen
  },
  frame(g, f) {
    const d = [0, 1, 0, -1][f];
    shiftRows(g, 6, 13, d);
    for (let y = 6; y <= 13; y++) for (let x = 0; x < 4; x++) g[y][x] = CAGE[y][x]; // the post stays
    for (let y = 6; y <= 13; y++) if (d > 0 && g[y][4] !== '.') g[y][4] = '.';
  },
};
const K_OOZE = base('ooze', {
  free: true, anim: 'liquid',
  variant(g, v) {
    if (v === 1) put(g, 3, 10, 'ovVvo'); // a bone in it
    if (v === 3) block(g, 8, 8, ['oVVo', 'oVoV', 'ovVo']); // a skull
  },
  frame(g, f) { bubbles(g, f, [[5, 9], [9, 7], [11, 11], [7, 12], [4, 11]], 'x', 'z', ['Z']); },
  recolor: [null, null, { Z: 'z', x: 'Z' }, null], // a darker pool
});
const K_THORNS = base('thorns', {
  free: true, anim: 'plant',
  variant(g, v) {
    if (v === 1) swap(g, { K: 'L' });
    if (v === 2) for (const [x, y] of [[5, 6], [9, 7], [12, 10], [4, 10], [10, 12]]) g[y][x] = 'K';
    if (v === 3) { swap(g, { K: 'l' }); for (const [x, y] of [[6, 7], [10, 9], [4, 9], [12, 11]]) g[y][x] = 'w'; }
  },
  frame(g, f) { sway(g, 0, 6, f); },
});
const K_BONES = base('bones', {
  free: true,
  variant(g, v) {
    if (v === 1) block(g, 10, 5, ['oo..oo', 'vVVVVv', 'oo..oo']);
    if (v === 2) swap(g, { V: 'v', v: 'u' }, 5, 10, 0, 11); // an old, dark skull
    if (v === 3) block(g, 0, 4, ['.ooo.', 'oVVvo', 'oVoVo', '.ovo.']);
  },
});

// Each set in the order of its slots (a tile's kind is its slot). Themes name a set in THEMES.
export const PROP_SETS = {
  keep: [K_BARREL, K_BOOKS, K_TABLE, K_WARDROBE, K_RACK, K_BRAZIER, K_CAULDRON, K_MUSHROOMS, K_FERN, K_BANNER, K_RUBBLE],
  crypt: [K_COFFIN, K_BOOKS, K_TOMB, K_STATUE, K_ALTAR, K_BRAZIER, K_CAGE, K_OOZE, K_THORNS, K_BONES],
};
export const PROP_SET_IDS = Object.keys(PROP_SETS);

// What src/tiles.js and P5 need to know of a set, slot by slot.
const infoCache = {};
export function propSetInfo(setId) {
  const set = PROP_SETS[setId];
  if (!set) throw new Error(`unknown prop set ${setId}`);
  infoCache[setId] ??= set.map((k) => ({
    name: k.name, wood: !!k.wood, free: !!k.free, row: !!k.row, anim: k.anim ?? null, fps: k.anim ? PROP_ANIM_FPS[k.anim] : 0,
  }));
  return infoCache[setId];
}

// The sprite of one slot, variant and frame of a set: { rows, decals }, both PROP_H rows of 16.
const spriteCache = new Map();
export function propSprite(setId, slot, v, f) {
  const key = `${setId}:${slot}:${v}:${f}`;
  let out = spriteCache.get(key);
  if (out) return out;
  const k = PROP_SETS[setId][slot];
  const h = k.rows.length;
  const g = G(k.rows);
  k.variant?.(g, v);
  if (k.anim) k.frame(g, f, v);
  if (k.recolor?.[v]) swap(g, k.recolor[v]);
  // decals: the kind's own, moved per variant, kept on the prop's pixels
  const d = G(Array.from({ length: h }, () => '.'.repeat(16)));
  const [dx, dy] = k.row ? [0, 0] : DECAL_SHIFT[v];
  (k.decals ?? []).slice(0, h).forEach((r, y) => {
    for (let x = 0; x < 16; x++) {
      const ty = y + dy;
      const tx = x + dx;
      if (r[x] !== '.' && ty >= 0 && ty < h && tx >= 0 && tx < 16 && g[ty][tx] !== '.') d[ty][tx] = r[x];
    }
  });
  const pad = Array.from({ length: PROP_H - h }, () => '.'.repeat(16));
  out = { rows: [...pad, ...g.map((r) => r.join(''))], decals: [...pad, ...d.map((r) => r.join(''))] };
  spriteCache.set(key, out);
  return out;
}
