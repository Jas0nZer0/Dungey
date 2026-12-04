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

// ---------- T3: Sunken Halls and Fungal Caverns ----------
// Their own grids. Colours come from each theme's palette: in Sunken Halls the leaf tokens are kelp, ooze
// is sea water, cap is coral, flame is a green lantern; in Fungal Caverns cap is glowing magenta, ooze and
// flame glow cyan, leaf is teal moss.
const S_CRATE = [
  '................',
  '................',
  '..oooooooooooo..',
  '.oTTTTTTTTTTTto.',
  '.otrrrrrrrrrrqo.',
  '.oTttTttTttTtqo.',
  '.otrrtrrtrrtrqo.',
  '.oTttTttTttTtqo.',
  '.oiIIIIIIIIIiio.',
  '.otrrtrrtrrtrqo.',
  '.oTttTttTttTtqo.',
  '.otrrtrrtrrtrqo.',
  '.oTttTttTttTtqo.',
  '.oqqqqqqqqqqqqo.',
  '..oooooooooooo..',
  '................',
];
const S_PIER = [
  '................',
  '................',
  '..oooo...oooo...',
  '..oTto...oTto...',
  'oooTtoooooTtoooo',
  'TTTTtTTTTTTtTTTT',
  'rrrrtrrrrrrtrrrr',
  'qqqqtqqqqqqtqqqq',
  'oooTtoooooTtoooo',
  '..oTto...oTto...',
  '..oTto...oTto...',
  'oooTtoooooTtoooo',
  'TTTTtTTTTTTtTTTT',
  'rrrrtrrrrrrtrrrr',
  'qqqqtqqqqqqtqqqq',
  'oooTtoooooTtoooo',
  '..oTto...oTto...',
  '..oqqo...oqqo...',
  '..oooo...oooo...',
];
const S_WELL = [
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..oo44444443oo..',
  '.o443333333332o.',
  '.o3oooooooooo2o.',
  '.o3ozZZZZZZzo2o.',
  '.o3oZZZZZZZZo2o.',
  '.o3oZZZZZZZZo1o.',
  '.o3ozZZZZZZzo1o.',
  '.o4oooooooooo1o.',
  '.o432232322321o.',
  '.o321121211211o.',
  '..oooooooooooo..',
  '................',
];
const S_KELP = [
  '................',
  '.....e....e.....',
  '....eL...eL.....',
  '....Le...Le..e..',
  '.....Le.Le..eL..',
  '..e..Le.Le..Le..',
  '..Le.lL.Ll.Le...',
  '...Le.Ll.lLe....',
  '...lL.lL.Ll.e...',
  '....lLlL.LlLe...',
  '.....lLlLLlL....',
  '.....olllllo....',
  '....o2llll12o...',
  '...o33221122o...',
  '....oooooooo....',
  '................',
];
const S_STATUE = [
  '......oooo......',
  '.....o4443o.....',
  '....o433332o....',
  '....o3o33o2o....',
  '....o333332o....',
  '.....o3oo2o.....',
  '.....o3332o.....',
  '...oo433332oo...',
  '..o4333333322o..',
  '..o3333333222o..',
  '...o32222221o...',
  '..oooooooooooo..',
  '..o4444444443o..',
  '..o3333333332o..',
  '..o2222222221o..',
  '..oooooooooooo..',
];
const S_PILLAR = [
  '................',
  '................',
  '......oo..o.....',
  '.....o44oo4o....',
  '....o4433343o...',
  '....o4o3o3o2o...',
  '....o4o3o3o2o...',
  '....o4o3o3o2o...',
  '....o4o3o3o2o...',
  '....o4o3o3o2o...',
  '....o4o3o3o2o...',
  '...oo4333332oo..',
  '..o44433333221o.',
  '..o33322222111o.',
  '...oooooooooooo.',
  '................',
];
const S_CHAINS = [
  '................',
  '.oooooooooooooo.',
  '.oTTTTTTTTTTTTo.',
  '.orrrrrrrrrrrqo.',
  '.oooooooooooooo.',
  '.oto..oj.oj.oto.',
  '.oto..oI.oI.oto.',
  '.oto..oj.oj.oto.',
  '.oto..oI.oI.oto.',
  '.oto..oj.oj.oto.',
  '.oto..oI.oI.oto.',
  '.oto.oIo.oj.oto.',
  '.oto.jo.oIIooto.',
  '.oto.oo.oiiooto.',
  '.oto....oooooto.',
  '.oqo........oqo.',
  '.ooo........ooo.',
];
const S_CLAMS = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....oooooo.....',
  '...oo3zzzz3oo...',
  '..o3zzZZZZzz3o..',
  '.o3zZZZZZZZZz3o.',
  '.o2zZZZZZZZZz2o.',
  '.o2zZZZZZZZZz2o.',
  '..o2zzZZZZzz2o..',
  '..ovVo2zz2ovVo..',
  '..ouvo.oo.ouvo..',
  '...oo......oo...',
  '................',
];
const S_CORAL = [
  '................',
  '................',
  '..h....h...h....',
  '..K..h.K..hK....',
  '..Kh.K.Kh.K.....',
  '...K.KhK..K.h...',
  '...KhK.K.KK.K...',
  '....KKkKKK.KK...',
  '.....kKKkKKK....',
  '......kKKk......',
  '.....ookkoo.....',
  '....o3322221o...',
  '...o433222211o..',
  '....oooooooooo..',
  '................',
  '................',
];
const S_LANTERN = [
  '.....oooooo.....',
  '....oIjjjjIo....',
  '....oo....oo....',
  '....oj....jo....',
  '....oj.F..jo....',
  '....ojFyF.jo....',
  '....ojfyyfjo....',
  '....oIjjjjIo....',
  '.....oooooo.....',
  '.......oto......',
  '.......oto......',
  '.......oto......',
  '.......oto......',
  '.......oto......',
  '.....oootooo....',
  '....o3332221o...',
  '....oooooooo....',
];

const K_S_CRATE = {
  name: 'crate', rows: S_CRATE, wood: true,
  decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '...........c....', '..m.......c.....', '.mMm............', '.mMMm...........', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 10, 2, ['....', '...o', '..oo', 'oo.q']); // a rotted corner
    if (v === 2) { put(g, 2, 5, 'vVvVvVvVvVvV'); put(g, 7, 3, 'V'); put(g, 7, 4, 'v'); } // a rope round it
    if (v === 3) { block(g, 3, 10, ['.oo.', 'oVuo', 'ouuo']); put(g, 11, 4, 'uVu'); } // barnacles
  },
};
const K_S_PIER = {
  name: 'pier', rows: S_PIER, wood: true, row: true,
  decals: ['................', '................', '................', '................', '................', '................', '................', '......m.........', '.....mMm........', '................', '................', '................', '................', '................', '.........c......', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) { put(g, 6, 12, '...'); put(g, 6, 13, 'o.o'); put(g, 6, 14, '...'); put(g, 6, 11, 'ooo'); put(g, 6, 15, 'ooo'); } // a broken plank
    if (v === 2) block(g, 6, 9, ['ovVo', 'oVvo', '.ov.']); // a coil of rope on the rail
    if (v === 3) { put(g, 3, 9, 'u'); put(g, 4, 10, 'V'); put(g, 10, 16, 'uV'); } // barnacles up the posts
  },
};
const K_S_WELL = {
  name: 'well', rows: S_WELL, anim: 'liquid',
  decals: ['................', '................', '................', '................', '................', '..m.............', '.mM.............', '..m.............', '................', '................', '................', '..............m.', '.............mMm', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 10, 1, ['.oooo', 'oIjjIo', 'otTTto', '.oooo.']); // a bucket on the rim
    if (v === 2) block(g, 1, 0, ['oooooooooooooo', 'oTTTTTTTTTTTTo', 'oo.........ooo']); // a winch beam
    if (v === 3) { put(g, 4, 4, 'VuV'); put(g, 2, 12, 'uV'); put(g, 12, 13, 'Vu'); } // barnacles on the stone
  },
  frame(g, f) { bubbles(g, f, [[6, 8], [9, 9], [5, 10], [10, 7]], 'x', 'z', ['Z']); },
  recolor: [null, null, { Z: 'z', x: 'Z' }, null], // dark water under the beam
};
const K_S_KELP = {
  name: 'kelp', rows: S_KELP, decals: [], free: true, anim: 'plant',
  variant(g, v) {
    if (v === 1) for (let y = 1; y < 9; y++) put(g, 2, y, '..'); // fewer fronds
    if (v === 2) for (const [x, y] of [[7, 2], [12, 1], [3, 3]]) g[y][x] = 'x'; // gas bubbles caught in it
  },
  frame(g, f) { sway(g, 0, 7, f); },
  recolor: [null, null, null, { L: 'T', e: 'G', l: 'r' }], // brown wrack
};
const K_S_STATUE = {
  name: 'statue', rows: S_STATUE,
  decals: ['................', '................', '.....m..........', '.....M..........', '.....m......c...', '.............c..', '................', '...m............', '..mMm...........', '...m.......c....', '...........c....', '................', '..........m.....', '.........mMm....', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 4, 0, ['........', '........', '........', '........', '........', '........', '..oooo..']); // headless
    if (v === 2) { put(g, 3, 8, 'uVu'); put(g, 10, 8, 'Vu'); put(g, 4, 13, 'VuVu'); } // barnacled
    if (v === 3) { put(g, 3, 9, 'LeLeLeLeLe'); put(g, 4, 10, 'lLlLlLlL'); } // wrapped in kelp
  },
};
const K_S_PILLAR = {
  name: 'pillar', rows: S_PILLAR, free: true,
  decals: ['................', '................', '................', '................', '.....m..........', '.....M..........', '.....m..........', '................', '..........c.....', '...........c....', '................', '................', '...mm...........', '..mMMm..........', '................', '................'],
  variant(g, v) {
    if (v === 1) { put(g, 5, 7, 'Vu'); put(g, 9, 9, 'uV'); put(g, 4, 12, 'VuV'); } // barnacles
    if (v === 2) block(g, 4, 2, ['........', '........', '........', '.oooooo.', 'o4433343']); // snapped low
    if (v === 3) swap(g, { 4: 'M', 3: 'm' }, 2, 10, 4, 6); // a green-stained flank
  },
};
const K_S_CHAINS = {
  name: 'chains', rows: S_CHAINS, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) block(g, 5, 9, ['..oo', '..oj', '..o.', '....', '....']); // a chain snapped short
    if (v === 2) block(g, 8, 11, ['oGGo', 'oYGo', 'oGgo', 'oooo']); // a brass lamp, unlit, for the weight
    if (v === 3) for (let y = 5; y < 15; y += 2) { put(g, 1, y, 'oLo'); put(g, 12, y + 1, 'oeo'); } // weed round the posts
  },
  frame(g, f) {
    const still = g.map((r) => r.slice());
    shiftRows(g, 5, 14, [0, 1, 0, -1][f]);
    for (let y = 5; y <= 14; y++) for (const x of [0, 1, 2, 3, 12, 13, 14, 15]) g[y][x] = still[y][x];
  },
};
const K_S_CLAMS = {
  name: 'clams', rows: S_CLAMS, decals: [], free: true, anim: 'liquid',
  variant(g, v) {
    if (v === 1) put(g, 4, 12, 'w'); // a pearl
    if (v === 2) block(g, 8, 8, ['.h.', 'hKh', '.h.']); // a starfish in the pool
    if (v === 3) { put(g, 2, 12, '.oo..'); put(g, 2, 13, '.....'); block(g, 10, 11, ['koKk', 'oKKo', 'k..k']); } // a crab for a clam
  },
  frame(g, f) { bubbles(g, f, [[5, 8], [9, 9], [11, 10], [7, 10]], 'x', 'z', ['Z']); },
};
const K_S_CORAL = {
  name: 'coral', rows: S_CORAL, decals: [], free: true, anim: 'plant',
  variant() {},
  frame(g, f) { sway(g, 2, 6, f); },
  recolor: [null, { K: 'L', h: 'e', k: 'l' }, { K: 'Z', h: 'x', k: 'z' }, { K: 'v', h: 'V', k: 'u' }], // green, blue, bleached
};
const K_S_LANTERN = {
  name: 'lantern', rows: S_LANTERN, decals: [], anim: 'fire',
  variant(g, v) {
    if (v === 1) { put(g, 7, 10, 'oVo'); put(g, 7, 12, 'ouo'); } // barnacles on the post
    if (v === 2) { put(g, 6, 11, 'vVvVv'); put(g, 6, 12, '.v.v.'); } // a rope tied round it
    if (v === 3) { put(g, 10, 3, '.'); put(g, 10, 4, '.'); put(g, 4, 15, 'oLeL'); } // a broken pane, weed at the foot
  },
  frame(g, f) { fire(g, f, 3, 6); },
};

const C_CAPS = [
  '................',
  '................',
  '...oooooo.......',
  '.ookKKhhKoo.....',
  'okKKKhhhhKko....',
  'okkKKKKKKKkko...',
  '.ooookkkoooo....',
  '....ovVo..oooo..',
  '....ovVo.okhKko.',
  '....ovVooKKKKKko',
  '....ovVo.oovVoo.',
  '...oovVVo.ovVo..',
  '..ouvvVVVoovVo..',
  '..ooooooooovVVo.',
  '..........ooooo.',
  '................',
];
const C_PUFF = [
  '................',
  '................',
  '................',
  '................',
  '.....oooooo.....',
  '....oLeeeLLo....',
  '...oLeehLLLlo...',
  '...oLeLLLLllo...',
  '...oLLLLhLllo...',
  '...olLLLLlllo...',
  '....ollllllo....',
  '.....oooooo.ooo.',
  '..ooo......oLeLo',
  '.oLeLo.....olLlo',
  '.ollLo......ooo.',
  '..ooo...........',
];
const C_GEODE = [
  '................',
  '................',
  '........o.......',
  '.......oyo......',
  '....o..oFyo.....',
  '...oyo.oFFo..o..',
  '...oFyooFfo.oyo.',
  '...oFFoFFfo.oFo.',
  '..ooFfoFffooFfo.',
  '.o44Ff3Fff3oFfo.',
  'o4433f3fff3322o.',
  'o43322222222211o',
  '.o3222211121111o',
  '..ooooooooooooo.',
  '................',
  '................',
];
const C_CART = [
  '................',
  '................',
  '................',
  '...o.oo..o.oo...',
  '..ooFoyoo4oFyoo.',
  '.oTTTTTTTTTTTTo.',
  '.otrrrrrrrrrrqo.',
  '.otTtttTtttTtqo.',
  '.otrrrrrrrrrrqo.',
  '.oiIIIIIIIIIIio.',
  '.otTtttTtttTtqo.',
  '.oqqqqqqqqqqqqo.',
  '..ooiooooooioo..',
  '..oiIio..oiIio..',
  '..oiiio..oiiio..',
  '...ooo....ooo...',
];
const C_ROOTS = [
  '................',
  '................',
  '..q.......t.....',
  '..rq.....tr.....',
  '...rq...rt..q...',
  '....rt.tr..rq...',
  '..t..rttr.rq....',
  '..rt..rrtrq...q.',
  '...rttrrtrr..rq.',
  '.....rttrrtrrq..',
  '....qrrtttrrq...',
  '...oqrrrtrrrqo..',
  '..o2qq2rrr2qq1o.',
  '..o2211qq22111o.',
  '...ooooooooooo..',
  '................',
];
const C_POOL = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..oo2zzzzzz2oo..',
  '.o2zzZZZZZZzz2o.',
  'o2zZZZZZZZZZZz2o',
  'o1zZZZZZZZZZZz1o',
  'o1zzZZZZZZZZzz1o',
  '.o1zzzZZZZzzz1o.',
  '..oo11zzzz11oo..',
  '....oooooooo....',
  '................',
];
const C_STALAG = [
  '.......o........',
  '......o4o.......',
  '......o43o......',
  '.....o433o......',
  '.....o4332o.....',
  '....o43322o..o..',
  '....o433221oo4o.',
  '...o4332221o43o.',
  '...o4332221o432o',
  '..o433322211o32o',
  '..o4333222111o2o',
  '.o433332222111oo',
  '.o3332222211111o',
  '..ooooooooooooo.',
  '................',
  '................',
];
const C_LOG = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  'oooooooooooooooo',
  'TTTTTTTTTTTTTTTT',
  'tTttttTtttttTttt',
  'tttrtttttrtttttr',
  'rtttrrttttrrtttr',
  'rrrrrrrrrrrrrrrr',
  'qqrqqqqrqqqqrqqq',
  'oooooooooooooooo',
  '................',
  '................',
];
const C_MOSS = [
  '................',
  '.oooooooooooooo.',
  'o44333333333221o',
  'o32222222211111o',
  'oo2oooooooooo1oo',
  '.o2o.e.L.e.Lo1o.',
  '.o2o.L.e.L.eo1o.',
  '.o2o.e.L.e.xo1o.',
  '.o2o.L.x.L...1o.',
  '.o2o.x...e..o1o.',
  '.o2o.....x..o1o.',
  '.o2o........o1o.',
  '.o2o........o1o.',
  'o32o........o11o',
  'oooo........oooo',
  '................',
];
const C_HEAP = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....ooo........',
  '....oVVvo..oo...',
  '....oVoVo.ovVo..',
  '..oo.ovo.oovuo..',
  '.ovVoooooVVvo...',
  '.ouvVvVvvvVvuoo.',
  '..ooww.wVvw.wwo.',
  '.owwVwwvwwwwVwo.',
  '..oooooooooooo..',
  '................',
  '................',
];

const K_C_CAPS = {
  name: 'caps', rows: C_CAPS, decals: [], free: true, anim: 'plant',
  variant(g, v) { if (v === 2) block(g, 0, 9, ['.oo.', 'okKo', 'ovVo', 'oooo']); }, // a small cap at the foot
  frame(g, f) {
    motes(g, f, [[3, 1], [8, 1], [12, 7], [15, 5], [1, 2]], 'h');
    if (f & 1) swap(g, { h: 'K', K: 'h' }, 3, 5, 3, 9); // the cap glow breathes
  },
  recolor: [null, { k: 'z', K: 'Z', h: 'x' }, null, { k: 'f', K: 'F', h: 'y' }], // cyan caps; bright cyan
};
const K_C_PUFF = {
  name: 'puffball', rows: C_PUFF, decals: [], free: true, anim: 'plant',
  variant(g, v) {
    if (v === 1) block(g, 0, 11, ['................', '................', '................', '................', '................']); // a single puffball
    if (v === 2) for (const [x, y] of [[5, 6], [9, 8], [7, 9], [10, 6]]) g[y][x] = 'x'; // cyan spots
    if (v === 3) { put(g, 5, 4, 'oo..oo'); put(g, 6, 5, 'o..o'); } // split open
  },
  frame(g, f) {
    motes(g, f, [[6, 3], [9, 2], [3, 10], [13, 9]], 'h');
    if (f === 1 || f === 2) swap(g, { L: 'e' }, 6, 8, 4, 11); // swelling
  },
};
const K_C_GEODE = {
  name: 'geode', rows: C_GEODE, decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '.......c........', '........c.......', '..c.............', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) swap(g, { F: 'K', y: 'h', f: 'k' }); // magenta crystals
    if (v === 2) block(g, 3, 4, ['.o..', 'o4o.', 'o3o.', 'o32o', 'oo32']); // the left crystal snapped
    if (v === 3) { swap(g, { F: '3', y: '4', f: '2' }); put(g, 5, 10, 'GY'); put(g, 9, 11, 'YG'); } // dull stone, gold ore
  },
};
const K_C_CART = {
  name: 'minecart', rows: C_CART, wood: true,
  decals: ['................', '................', '................', '................', '................', '................', '................', '..c.............', '...c............', '................', '...........c....', '..........c.....', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 2, 3, ['............', '............']); // empty
    if (v === 2) swap(g, { F: 'G', y: 'Y', 4: 'g' }, 3, 4); // gold ore
    if (v === 3) { block(g, 9, 12, ['.....', '.oo..', '.oio.', '.....']); block(g, 13, 2, ['.oo', 'oKh']); } // a broken wheel, a cap growing on the rim
  },
};
const K_C_ROOTS = {
  name: 'roots', rows: C_ROOTS, decals: [], free: true, anim: 'plant',
  variant(g, v) {
    if (v === 1) for (const [x, y] of [[2, 1], [10, 1], [14, 6], [12, 3]]) g[y][x] = 'h'; // glowing buds
    if (v === 3) block(g, 6, 11, ['.ooo.', 'oVvVo', 'ovovo']); // a skull caught in the roots
  },
  frame(g, f) { sway(g, 0, 7, f); },
  recolor: [null, null, { q: 'u', r: 'v', t: 'V' }, null], // pale, bleached roots
};
const K_C_POOL = {
  name: 'pool', rows: C_POOL, decals: [], free: true, anim: 'liquid',
  variant(g, v) {
    if (v === 2) { block(g, 1, 5, ['.oo', 'okK', '.v.']); block(g, 12, 4, ['.oo.', 'oKho', '.vv.']); } // caps on the rim
    if (v === 3) block(g, 6, 9, ['ovVvo', '.oVo.']); // a bone in the pool
  },
  frame(g, f) { bubbles(g, f, [[5, 9], [9, 10], [11, 9], [7, 11], [4, 11]], 'x', 'z', ['Z']); },
  recolor: [null, { z: 'k', Z: 'K', x: 'h' }, null, null], // a magenta pool
};
const K_C_STALAG = {
  name: 'stalagmite', rows: C_STALAG, free: true,
  decals: ['................', '................', '................', '................', '.......c........', '........c.......', '................', '................', '................', '.....c..........', '......c.........', '................', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 0, 0, ['.......', '.......', '.......', '.......', '.......', '.......', '.......', '...o...', '..o4o..', '..o43o.', '.o4332o']); // a second spire for the left side
    if (v === 2) { put(g, 7, 5, 'F'); put(g, 6, 7, 'fF'); put(g, 7, 9, 'Ff'); put(g, 8, 11, 'y'); } // a glowing vein
    if (v === 3) block(g, 4, 0, ['.....', '.....', '.....', '.oooo', 'o4433']); // broken off
  },
};
const K_C_LOG = {
  name: 'log', rows: C_LOG, wood: true, row: true,
  decals: ['................', '................', '................', '................', '................', '................', '................', '................', '......c.........', '.......c........', '................', '................', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 0) block(g, 4, 4, ['.oooo.', 'oKhhKo', 'okKKko', '.oooo.']); // a shelf fungus
    if (v === 1) { block(g, 3, 4, ['.o.o.', 'oxoxo', '.Z.Z.']); block(g, 9, 4, ['.o..', 'oxo.', '.Z..']); put(g, 3, 7, 'LeL'); } // little cyan caps
    if (v === 2) { put(g, 3, 7, 'LeLeL'); put(g, 9, 7, 'eLe'); put(g, 4, 6, 'L.L'); } // moss on the bark
    if (v === 3) { block(g, 5, 4, ['.ooo..', 'oKhKo.', 'okkko.', '.oooo.']); block(g, 10, 5, ['.oo.', 'oKho']); } // two shelves
  },
};
const K_C_MOSS = {
  name: 'hangmoss', rows: C_MOSS, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) swap(g, { x: 'h' }); // magenta tips
    if (v === 2) for (let y = 8; y <= 10; y++) put(g, 4, y, '........'); // short strands
    if (v === 3) block(g, 6, 7, ['.oo.', 'oxZo', 'oZzo', '.oo.']); // a glowing cocoon
  },
  frame(g, f) {
    const still = g.map((r) => r.slice());
    shiftRows(g, 5, 12, [0, 1, 0, -1][f]);
    for (let y = 5; y <= 12; y++) for (const x of [0, 1, 2, 3, 12, 13, 14, 15]) g[y][x] = still[y][x];
  },
};
const K_C_HEAP = {
  name: 'boneheap', rows: C_HEAP, decals: [], free: true,
  variant(g, v) {
    if (v === 1) block(g, 11, 4, ['.oo.', 'oKho', '.vo.']); // a cap sprouting
    if (v === 2) block(g, 4, 5, ['.....', '.....', '.....', '..o..']); // no skull
    if (v === 3) for (const [x, y] of [[3, 11], [7, 12], [12, 11], [10, 8]]) g[y][x] = 'x'; // glowing spores in the threads
  },
};

// ---------- T4: Ember Forge and The Abyss ----------
// Forge colours: stone is basalt, iron is blackened, cap is red-hot metal, ooze is molten metal, flame is
// orange, leaf is dark quench water, cloth is leather, moss is soot. Abyss colours: stone and bone are pale
// and washed out, wood is grey dead wood, flame is a pale violet soul fire, ooze is the void, cap glows
// violet where the void shows through.
const F_ANVIL = [
  '................',
  '................',
  '................',
  '................',
  '....okKhhKko....',
  '.ooooooooooooo..',
  'oIjjjjjjjjjjjIo.',
  '.oojIIIIIIIIIio.',
  '...ooIIIIIIiio..',
  '.....oIIIIio....',
  '.....oiIIiio....',
  '....ooIIIIioo...',
  '...oTtttttrrqo..',
  '...otttttrrrqo..',
  '...otrrtrrrqqo..',
  '....ooooooooo...',
];
const F_BELLOWS = [
  '................',
  '................',
  '................',
  '.......oooooooo.',
  '.....ooTTTTTTto.',
  '...ooTTtttttrqo.',
  '.ooIjooooooooo..',
  'oIjIoEEDEEDEEDo.',
  '.ooIoDDCDDCDDCo.',
  '...ooEEDEEDEEDo.',
  '....oDDCDDCDDCo.',
  '.....oooooooooo.',
  '.....oTtttttrrqo',
  '......oTtttrrqo.',
  '.......oooooooo.',
  '................',
];
const F_QUENCH = [
  '................',
  '................',
  '....oooooooo....',
  '..ooLLLLLLLLoo..',
  '.oLLeLLLLLLLLLo.',
  '.olLLLLLLeLLLlo.',
  '.oiIjjjjjjjIIio.',
  'oqtTTtttrtrrrrqo',
  'oiIjjIIIIIIiiiio',
  'oqtTTtttrtrrrqqo',
  'oqtTTtttrtrrrqqo',
  'oqtTTtttrtrrrqqo',
  '.oiIjjIIIIIiiio.',
  '.oqtTtttrtrrrqo.',
  '..ooqqqqqqqqoo..',
  '....oooooooo....',
];
const F_INGOTS = [
  '................',
  '................',
  '................',
  '................',
  '......oooooo....',
  '.....ojjjjIio...',
  '.....oIIIIiio...',
  '...oooooooooooo.',
  '..ojjjjIiojjjjIo',
  '..oIIIIiiooIIIio',
  '.oooooooooooooo.',
  '.ojjjjIiojjjjIio',
  '.oIIIIiiooIIIiio',
  '.oooooooooooooo.',
  '................',
  '................',
];
const F_SLAG = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '......ooooo.....',
  '....oo3221Fo....',
  '...o32211fF1o...',
  '..o3221F1121oo..',
  '.o32111fF1112o..',
  '.o2211111F1121o.',
  'o3221F11111f121o',
  'o2111fF111111o1o',
  '.o11111111F11oo.',
  '..oooooooooooo..',
  '................',
];
const F_GRIND = [
  '................',
  '................',
  '.....oooooo.....',
  '....o444433o....',
  '...o43333322o...',
  '...o43oooo22o...',
  '..oo43ojjo21oo..',
  '.oTo43oIio21oto.',
  '.oto33oooo21oqo.',
  '.oto33222221oqo.',
  '.oTTo222211otqo.',
  '.ottTooooooTTqo.',
  '.ottttttttttrqo.',
  '.oqo........oqo.',
  '.ooo........ooo.',
  '................',
];
const F_ORE = [
  '................',
  '................',
  '................',
  '....oo..oo......',
  '..oo43oo43oooo..',
  '.o432o3421o32o..',
  '.oTTTTTTTTTTTTo.',
  '.otrrrrrrrrrrqo.',
  '.oTttTttTttTtqo.',
  '.oiIIIIIIIIIiio.',
  '.otrrtrrtrrtrqo.',
  '.oTttTttTttTtqo.',
  '.otrrtrrtrrtrqo.',
  '.oqqqqqqqqqqqqo.',
  '..oooooooooooo..',
  '................',
];

const glowPulse = (g, f) => { // every flame pixel steps f, F, y, F at its own phase
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (FLAME.has(g[y][x])) g[y][x] = 'fFyF'[(x * 3 + y + f) % 4];
};
const hangSwing = (g, f, y0, y1) => { // the load swings, the posts at the sides stay
  const still = g.map((r) => r.slice());
  shiftRows(g, y0, y1, [0, 1, 0, -1][f]);
  for (let y = y0; y <= y1; y++) for (const x of [0, 1, 2, 3, 12, 13, 14, 15]) g[y][x] = still[y][x];
};

const K_F_ANVIL = {
  name: 'anvil', rows: F_ANVIL, free: true, anim: 'fire',
  decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '....m...........', '...mMm......c...', '...........c....', '................'],
  variant(g, v) {
    if (v === 1) block(g, 9, 2, ['..oo.', '.oTTo', 'ojjto', 'oooo.']); // a hammer laid on the face
    if (v === 2) { put(g, 0, 3, 'ojjj'); put(g, 0, 4, '.ooo'); } // tongs holding the bar
    if (v === 3) { put(g, 4, 3, '.okKKko.'); put(g, 4, 4, '.oh..ho.'); } // a horseshoe instead of the bar
  },
  frame(g, f) { motes(g, f, [[5, 3], [8, 2], [11, 3], [6, 1]], 'y'); },
};
const K_F_BELLOWS = {
  name: 'bellows', rows: F_BELLOWS, wood: true,
  decals: ['................', '................', '................', '................', '................', '........c.......', '................', '................', '................', '................', '................', '................', '.......m........', '......mMm.......', '................', '................'],
  variant(g, v) {
    if (v === 1) { put(g, 7, 8, 'TT'); put(g, 7, 9, 'tT'); } // a patch on the leather
    if (v === 2) block(g, 13, 0, ['.o.', 'oto', 'oto']); // the handle raised
    if (v === 3) { put(g, 0, 6, 'F'); put(g, 0, 8, 'f'); } // a glow at the nozzle
  },
};
const K_F_BRAZIER = base('brazier', {
  name: 'brazier', anim: 'fire',
  variant(g, v) {
    if (v === 1) block(g, 11, 2, ['...o', '..oj', '.oj.', 'oj..', 'j...']); // tongs left in the coals
    if (v === 2) block(g, 0, 11, ['.....o43o.......', '.....o32o.......', '....o4332o......', '...o433221o.....', '..o43322211o....', '..oooooooooo....']); // a basalt foot
    if (v === 3) swap(g, { I: 'K', j: 'h', i: 'k' }, 7, 9); // the bowl glowing red
  },
  frame(g, f) { fire(g, f, 0, 6); },
});
const K_F_RACK = base('weaponrack', {
  name: 'weaponrack', wood: true,
  variant(g, v) {
    if (v === 1) swap(g, { j: 'h', I: 'K' }, 0, 2, 6, 9); // a fresh blade, still red-hot
    if (v === 2) { for (let y = 3; y <= 7; y++) put(g, 10, y, '......'); block(g, 10, 3, ['oooooo', 'ojjjIo', 'oIIIio', '..ot..', '..ot..']); } // a hammer for the axe
    if (v === 3) { swap(g, { j: 'K', I: 'k' }, 3, 7, 1, 3); put(g, 12, 11, 'y'); } // a glowing spear head
  },
});
const K_F_QUENCH = {
  name: 'quench', rows: F_QUENCH, wood: true, anim: 'liquid',
  decals: ['................', '................', '................', '................', '................', '................', '................', '..m.............', '.mM.............', '................', '...........c....', '............c...', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 11, 0, ['.oo', 'ojo', 'ojo', 'ojo']); // a blade cooling in it
    if (v === 2) block(g, 1, 0, ['o...', 'jo..', '.jo.', '..j.']); // tongs on the rim
    if (v === 3) { put(g, 1, 9, 'jj'); put(g, 1, 10, 'IJ'); } // a dipper hung on the side
  },
  frame(g, f) {
    bubbles(g, f, [[5, 4], [9, 5], [11, 4]], 'e', 'l', ['L']);
    motes(g, f, [[6, 1], [10, 1]], 'w');
  },
};
const K_F_CRUCIBLE = base('cauldron', {
  name: 'crucible', anim: 'liquid',
  variant(g, v) {
    g[2][5] = '.'; g[2][10] = '.';
    if (v === 1) block(g, 10, 0, ['..oo', '.ojo', 'ojo.']); // a long ladle
    if (v === 2) block(g, 3, 0, ['oooooooooo', 'j........j', 'j........j']); // a chain bail over it
    if (v === 3) put(g, 4, 5, '1221'); // a crust of slag
  },
  frame(g, f) {
    bubbles(g, f, [[6, 5], [9, 4], [11, 5]], 'x', 'z', ['Z']);
    motes(g, f, [[5, 3], [10, 3]], 'y');
    fire(g, f, 13, 14);
  },
});
const K_F_INGOTS = {
  name: 'ingots', rows: F_INGOTS, free: true, decals: [],
  variant() {},
  recolor: [null, { j: 'Y', I: 'G', i: 'g' }, { j: 'h', I: 'K', i: 'k' }, { j: '4', I: '3', i: '2' }], // gold, copper, pig iron
};
const K_F_SLAG = {
  name: 'slag', rows: F_SLAG, free: true, anim: 'fire',
  decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) { put(g, 13, 13, 'y'); put(g, 0, 14, '.F'); } // embers rolled off
    if (v === 2) block(g, 5, 3, ['..o..', '.oFo.', 'oFyFo']); // a fresh pour on top
    if (v === 3) swap(g, { 3: '2', 2: '1' }); // a darker, older heap
  },
  frame(g, f) { glowPulse(g, f); },
};
const K_F_CHAINS = {
  name: 'chains', rows: S_CHAINS, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) block(g, 8, 11, ['oj.o', 'ojjo', '.oo.', '....']); // a hook
    if (v === 2) block(g, 5, 11, ['oooooo', 'oIjjIo', 'oFyyFo', '.oooo.']); // a pot of coals
    if (v === 3) block(g, 5, 9, ['..oo', '..oj', '..o.', '....', '....']); // one chain snapped
  },
  frame(g, f) { hangSwing(g, f, 5, 14); },
};
const K_F_GRIND = {
  name: 'grindstone', rows: F_GRIND, free: true,
  decals: ['................', '................', '................', '................', '.....c..........', '......c.........', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 12, 5, ['ooo', 'jjo', 'oIo']); // a crank
    if (v === 2) put(g, 2, 13, 'oLLLLLLLLLLo'); // a trough of water under it
    if (v === 3) block(g, 1, 2, ['oo', 'jo', '.jo', '..j']); // a blade at the wheel
  },
};
const K_F_ORE = {
  name: 'orecrate', rows: F_ORE, wood: true,
  decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '..m.............', '.mMm.......c....', '..........c.....', '................', '................', '................'],
  variant() {},
  recolor: [null, { 3: 'G', 4: 'Y', 2: 'g' }, { 3: 'i', 4: 'I', 2: 'o' }, { 3: 'K', 4: 'h', 2: 'k' }], // gold ore, coal, copper
};

const A_STATUE = [
  '.....oooo.......',
  '....o4433o......',
  '....o4oo3o......',
  '....o4332o......',
  '...oo4322oo.....',
  '..o44333322o....',
  '..o43o3332o.o...',
  '..o43o33322o....',
  '..oo4o3332o.....',
  '....o43321o.....',
  '....o43321oo....',
  '...o4433221o3o..',
  '.oooooooooooooo.',
  '.o444444444443o.',
  '.o33333o333332o.',
  '.o3222o2222221o.',
  '.o2111111o1111o.',
  '.oooooooooooooo.',
];
const A_BONES = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '......ooooo.....',
  '.....oVVVvvo....',
  '....oVoVvovuo...',
  '....oVVVVvvuo.oo',
  '..ooooVvvuoo.oVo',
  '.oVVvvooooovvVvo',
  'oVvvuuoVVvoouuo.',
  'ouuoVVvvvuuoVVvo',
  '.oVvvuoouuVVvvuo',
  '..oooo..oooooo..',
  '................',
];
const A_URN = ['................', '................', '................', ...OLD_BY_NAME.urn.rows];
const A_PILLAR = [
  '................',
  '.....oo.........',
  '....o4ooo.......',
  '....o433o.......',
  '....o4332oo.....',
  '....o43322o.....',
  '....o43o22o.....',
  '....o433o2o.....',
  '....o4332oo.....',
  '....o43322o.ooo.',
  '....o43322oo432o',
  '...oo43322oo321o',
  '..o4443332221oo.',
  '..o3333222221o..',
  '..o2211111111o..',
  '...ooooooooooo..',
];
const A_POOL = [
  '................',
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..oo1zzzzzz1oo..',
  '.o1zzZZZZZZzz1o.',
  '.o1zZZxZZZZZz1o.',
  'o1zZZZZZZxZZZz1o',
  'o1zZZZZZZZZZZz1o',
  '.o1zZZZxZZZZz1o.',
  '.o1zzZZZZZZzz1o.',
  '..oo1zzzzzz1oo..',
  '....oooooooo....',
  '................',
  '................',
];
const A_CANDLES = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '..oVo.......oVo.',
  '..oVo..oVo..ovo.',
  '..ovo..oVo..ovo.',
  '..ovo..ovo..ovo.',
  '..ovo..ovo..ouo.',
  '..ouo..ovo..ouo.',
  '.oVvvo.ouo.oVvo.',
  'oVvvvuooVvoVvvuo',
  '.ouuuuuuuuuuuuo.',
  '..oooooooooooo..',
  '................',
];
const A_TREE = [
  '...o.......o....',
  '..oto.....oto.o.',
  '...oto...oto.oto',
  'o...otooot...to.',
  'to...ottto..oto.',
  '.too.otttooott..',
  '...ttotttottoo..',
  '.....ottttto....',
  '......otttto....',
  '......ottTto....',
  '......otTtto....',
  '......otTtro....',
  '.....ottTtrro...',
  '....ottooottro..',
  '...oto.....oto..',
  '...oo.......oo..',
];

const K_A_STATUE = {
  name: 'statue', rows: A_STATUE,
  decals: ['................', '................', '................', '................', '................', '..........c.....', '................', '...W............', '..WW............', '..........c.....', '...........c....', '................', '................', '..........W.....', '.........WW.....', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 4, 0, ['......', '......', '......', '......', '.oooo.']); // headless
    if (v === 2) { put(g, 2, 11, 'ovVo'); put(g, 9, 11, 'oVvVo'); } // bones at its feet
    if (v === 3) { put(g, 6, 6, 'k'); put(g, 7, 7, 'K'); put(g, 7, 8, 'h'); put(g, 6, 9, 'K'); put(g, 7, 14, 'hK'); } // the void glowing through a crack
  },
};
const K_A_BONES = {
  name: 'bones', rows: A_BONES, free: true, decals: [],
  variant(g, v) {
    if (v === 1) block(g, 1, 6, ['.ooo.', 'oVoVo', 'oVVvo', '.ouo.']); // a second skull
    if (v === 2) block(g, 12, 2, ['..o', '.oj', '.oI', 'oIo', 'Io.']); // a rusted blade in the pile
    if (v === 3) block(g, 5, 4, ['.......', '.......', 'oVoVoVo', 'ovovovo']); // a ribcage on top
  },
};
const K_A_URN = {
  name: 'urn', rows: A_URN, free: true, anim: 'fire',
  decals: ['................', '................', '................', ...OLD_BY_NAME.urn.decals],
  variant(g, v) {
    if (v === 1) { put(g, 9, 9, 'o'); put(g, 10, 10, 'o'); put(g, 10, 11, 'o'); put(g, 11, 12, 'o'); } // a crack down the side
    if (v === 2) { put(g, 3, 11, 'oDEEEEEEEDCo'); } // a pale rag tied round it
    if (v === 3) { put(g, 0, 17, '.oo'); put(g, 0, 16, '...'); put(g, 12, 17, 'o3o'); put(g, 11, 16, '....'); } // ash spilled at the foot
  },
  frame(g, f) { candle(g, 7, 1, f); motes(g, f, [[6, 1], [9, 2]], 'y'); },
};
const K_A_TOMB = base('tomb', {
  name: 'tomb',
  variant(g, v) {
    if (v === 1) { put(g, 2, 3, 'oooooooooooo'); put(g, 4, 4, 'oVvVo'); } // the lid slid aside, a skull
    if (v === 2) block(g, 10, 1, ['....', '...o', '..o3', '.o32']); // a corner broken off
    if (v === 3) { swap(g, { 4: '3' }, 3, 7, 3, 12); for (const [x, y] of [[5, 3], [6, 4], [7, 5], [8, 5], [9, 6], [10, 7]]) g[y][x] = 'K'; } // a rift glowing in the lid
  },
});
const K_A_PILLAR = {
  name: 'pillar', rows: A_PILLAR, free: true,
  decals: ['................', '................', '................', '................', '.....W..........', '....WW..........', '................', '................', '................', '................', '................', '................', '..........c.....', '...........c....', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 4, 1, ['.......', '.......', '.......', '.oo.o..', 'o4o43o.']); // snapped lower
    if (v === 2) { put(g, 2, 11, 'oVo'); put(g, 1, 12, 'ovuo'); } // a skull at the foot
    if (v === 3) { put(g, 6, 5, 'K'); put(g, 7, 6, 'h'); put(g, 7, 7, 'K'); put(g, 6, 8, 'k'); } // the void through the crack
  },
};
const K_A_POOL = {
  name: 'voidpool', rows: A_POOL, free: true, anim: 'liquid', decals: [],
  variant(g, v) {
    if (v === 1) block(g, 9, 9, ['oVo', 'ovo']); // a skull afloat
    if (v === 2) { put(g, 0, 5, 'ovVo'); put(g, 12, 12, 'oVvo'); } // bones on the rim
    if (v === 3) put(g, 4, 4, 'oVVVVvvo'); // a bone bridge over it
  },
  frame(g, f) { bubbles(g, f, [[5, 9], [9, 10], [11, 8], [7, 7], [4, 10]], 'x', 'z', ['Z']); },
  recolor: [null, null, { z: 'k', Z: 'K', x: 'h' }, null], // a brighter rift
};
const K_A_CANDLES = {
  name: 'candles', rows: A_CANDLES, free: true, anim: 'fire', decals: [],
  variant(g, v) {
    if (v === 1) { put(g, 12, 5, '...'); put(g, 12, 6, '...'); put(g, 12, 7, 'oVo'); } // one burnt short
    if (v === 2) { put(g, 6, 11, 'oVvVo'); put(g, 6, 12, 'oVoVo'); } // a skull holds the middle one
    if (v === 3) { put(g, 4, 8, 'V'); put(g, 4, 9, 'v'); put(g, 10, 9, 'V'); put(g, 10, 10, 'u'); } // wax runs
  },
  frame(g, f, v) {
    candle(g, 2, 2, f);
    candle(g, 7, 3, (f + 1) % 4);
    candle(g, 12, v === 1 ? 4 : 2, (f + 2) % 4);
  },
};
const K_A_CAGE = {
  name: 'cage', rows: CAGE, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) swap(g, { v: 'K', V: 'h' }, 8, 13, 6, 14); // a soul trapped in it
    if (v === 2) { put(g, 9, 9, 'vVv'); put(g, 9, 10, '.V.'); put(g, 10, 12, 'vvv'); } // a skeleton
    if (v === 3) { put(g, 10, 8, '...'); put(g, 10, 9, '...'); put(g, 10, 13, 'v'); put(g, 6, 13, 'V'); } // bars broken
  },
  frame(g, f) {
    const d = [0, 1, 0, -1][f];
    shiftRows(g, 6, 13, d);
    for (let y = 6; y <= 13; y++) for (let x = 0; x < 4; x++) g[y][x] = CAGE[y][x];
    for (let y = 6; y <= 13; y++) if (d > 0 && g[y][4] !== '.') g[y][4] = '.';
  },
};
const K_A_TREE = {
  name: 'deadtree', rows: A_TREE, wood: true, free: true, anim: 'plant', decals: [],
  variant(g, v) {
    if (v === 1) { put(g, 2, 14, 'ovVo'); put(g, 11, 14, 'oVo'); } // bones in the roots
    if (v === 2) for (const [x, y] of [[3, 0], [11, 0], [14, 2], [0, 3]]) g[y][x] = 'K'; // violet buds of the void
    if (v === 3) block(g, 0, 0, ['.....', '.....', '.....', '.....', '.....', '.....']); // a branch broken off
  },
  frame(g, f) { sway(g, 0, 6, f); },
};
const K_A_COFFIN = {
  name: 'coffin', rows: COFFIN, wood: true,
  decals: ['................', '................', '................', '.....W..........', '....WW..........', '................', '................', '........c.......', '.........c......', '................', '................', '................', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) { put(g, 4, 6, 'oKhKo'); put(g, 5, 7, 'oKo'); } // the lid split, the void beneath
    if (v === 2) { put(g, 3, 12, 'ovVo'); put(g, 10, 13, 'oVvo'); } // bones spilling out
    if (v === 3) { swap(g, { G: 't', Y: 't' }); put(g, 5, 9, 'oo'); put(g, 8, 4, 'oo'); } // rotten through, no cross
  },
};

// ---------- T5: Hell ----------
// Hell colours: stone is blood-black rock, iron is blackened, wood is charred, bone is warm, flame is
// crimson round a sulphur-yellow core, ooze is blood, cap is the sulphur glow, cloth is blood red, leaf is ash.
const H_PIT = [
  '................',
  '................',
  '................',
  '................',
  '.....oooooo.....',
  '...oo433332oo...',
  '..o43zzzzzz21o..',
  '.o43zZZZZZZz21o.',
  '.o3zZZxZZZZZz1o.',
  'o43zZZZZZZxZz21o',
  'o32zZZZZZZZZz21o',
  '.o2zzZZZZZZzz1o.',
  '.o21zzzzzzzz11o.',
  '..o2211111111o..',
  '...oo111111oo...',
  '.....oooooo.....',
];
const H_VENT = [
  '................',
  '................',
  '.......F........',
  '......FyF.......',
  '......fyFf......',
  '.....ofFyfo.....',
  '.....oKhhKo.....',
  '....o4kKKk3o....',
  '....o43kk32o....',
  '...o433kK321o...',
  '...o4332k221o...',
  '..o43322k2211o..',
  '..o4332222211o..',
  '.o43322222111o..',
  '.o322221111111o.',
  '..oooooooooooo..',
];
const H_SPIKES = [
  '................',
  '................',
  '................',
  '....o.......o...',
  '...oJo..o..oJo..',
  '...oJo.oJo.oJo..',
  '..ojJIooJo.oJIo.',
  '..oJJIoJJIooJIo.',
  '..oJIIoJJIoJJIo.',
  '.ojJIIoJIIoJIIo.',
  '.oJIIioJIIoJIiio',
  '.oIIiioIIiiIiiio',
  'o43221111111112o',
  'o32221111111111o',
  '.oooooooooooooo.',
  '................',
];
const H_BONES = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '......ooo.......',
  '.....oVVVo......',
  '....oVoVoVo.....',
  '...ooVVVVVoo.o..',
  '..oVvoouoooVVvo.',
  '.oVvvVVvvo.ovo..',
  'oVvoovvVVvVVvoo.',
  'ovo.oVVvvvvuuVvo',
  '.oovVvuuuvVVvuo.',
  '..oooooooooooo..',
  '................',
];
const H_TOTEM = [
  '................',
  '................',
  '................',
  '................',
  '....ooo.ooo.....',
  '...oVVVoVVVo....',
  '...oVoVoVoVo....',
  '...oVVvoVVvo....',
  '....ouo.ouo.....',
  '.....oVVVo......',
  '....oVoVoVo.....',
  '....oVVVVvo.....',
  '.....ovuvo......',
  '......otq.......',
  '......otq.......',
  '......otq.......',
  '......otq.......',
  '.....oTtqo......',
  '....oo1111o.....',
  '....oooooo......',
];
const H_RACK = [
  '................',
  '................',
  '................',
  '................',
  'oooooooooooooooo',
  'TTTTTTToTTTTTTTT',
  'tttttttottttttTt',
  'TtttrttoTttrtttt',
  'tttttttotttttrtt',
  'rrrrrrrorrrrrrrr',
  'oooooooooooooooo',
  'qrrrqrrrqrrrqrrr',
  'oooooooooooooooo',
  '..otqo....otqo..',
  '..otqo....otqo..',
  '..oqqo....oqqo..',
  '..oooo....oooo..',
];
const H_STAKES = [
  '................',
  '.o...o...o...o..',
  'oTo.oTo.oTo.oTo.',
  'oTo.oTo.oTo.oTo.',
  'oTovoTovoTovoTov',
  'oTtooTtooTtooTto',
  'oTtooTtooTtooTto',
  'oTtooTtooTtooTto',
  'oTovoTovoTovoTov',
  'otroortoootrooto',
  'otroortoootrooto',
  'otroortoootrooto',
  'oqroorqooqroorqo',
  'oqqooqqooqqooqqo',
  'oooooooooooooooo',
  '................',
];
const H_PYRE = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '........F.......',
  '.....F.FyF......',
  '....FyFyyF.F....',
  '....fyyyyyFyF...',
  '...ofFyyyyyFfo..',
  '..oTTofFFFfoTTo.',
  '.oTttTToooTTtrro',
  'oTtrrqTTTTTtrqo.',
  '.otrrqoTtttooo..',
  'oTTTTTTTTTTTTTTo',
  'ottttrrrtrrrrrqo',
  '.oooooooooooooo.',
];

const K_H_BRAZIER = base('brazier', {
  name: 'brazier', anim: 'fire',
  variant(g, v) {
    if (v === 1) block(g, 9, 15, ['ooo', 'oVo']); // a skull at its foot
    if (v === 2) swap(g, { I: 'K', j: 'h', i: 'k' }, 7, 9); // the bowl glowing sulphur
    if (v === 3) for (let y = 11; y <= 15; y++) if (g[y][7] === 'j' || g[y][7] === 'I') g[y][7] = 'd'; // blood down the stem
  },
  frame(g, f) { fire(g, f, 0, 6); },
});
const K_H_CHAINS = {
  name: 'chains', rows: S_CHAINS, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) block(g, 8, 11, ['oj.o', 'ojjo', '.oo.', '....']); // a meat hook
    if (v === 2) block(g, 5, 11, ['oVVVo.', 'oVoVo.', '.ovo..', '......']); // a skull hung by the jaw
    if (v === 3) block(g, 4, 11, ['.ojjo.', 'oj..jo', '.ojjo.', '......']); // a shackle
    swap(g, { T: 't', r: 'q' }, 2, 3); // the beam is charred
  },
  frame(g, f) { hangSwing(g, f, 5, 14); },
};
const K_H_PIT = {
  name: 'bloodpit', rows: H_PIT, free: true, anim: 'liquid', decals: [],
  variant(g, v) {
    if (v === 1) block(g, 9, 9, ['oVo', 'ovo']); // a skull afloat
    if (v === 2) { put(g, 1, 5, 'oVvo'); put(g, 12, 13, 'oVo'); } // bones on the rim
    if (v === 3) { put(g, 5, 7, 'ooo'); put(g, 6, 8, 'ojo'); put(g, 7, 9, 'o'); } // a chain sinking into it
  },
  frame(g, f) { bubbles(g, f, [[5, 8], [9, 10], [11, 8], [7, 11], [4, 10]], 'x', 'z', ['Z']); },
};
const K_H_VENT = {
  name: 'vent', rows: H_VENT, free: true, anim: 'fire',
  decals: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '.....c..........', '......c.........', '................', '..........c.....', '................', '................'],
  variant(g, v) {
    if (v === 1) { put(g, 2, 14, 'oVo'); put(g, 11, 14, 'ovo'); } // bones at its foot
    if (v === 2) { put(g, 4, 11, 'h'); put(g, 11, 12, 'K'); put(g, 3, 13, 'K'); } // crust spilled down the sides
    if (v === 3) swap(g, { 4: '3', 3: '2' }, 7, 14); // an older, darker cone
  },
  frame(g, f) { fire(g, f, 0, 5); motes(g, f, [[5, 2], [9, 1]], 'e'); },
};
const K_H_SPIKES = {
  name: 'spikes', rows: H_SPIKES, free: true,
  decals: ['................', '................', '................', '................', '................', '................', '................', '........b.......', '........d.......', '................', '................', '................', '................', '................', '................', '................'],
  variant(g, v) {
    if (v === 1) block(g, 6, 1, ['.ooo.', 'oVVVo', 'oVoVo', '.ovo.']); // a skull spitted on the middle spike
    if (v === 2) for (const [x, y] of [[4, 4], [4, 5], [12, 4], [12, 5], [12, 6]]) g[y][x] = 'd'; // bloodied tips
    if (v === 3) swap(g, { J: 'V', j: 'v', I: 'v', i: 'u' }, 0, 11); // spikes of bone
  },
};
const K_H_BONES = {
  name: 'bones', rows: H_BONES, free: true, decals: [],
  variant(g, v) {
    if (v === 1) block(g, 10, 5, ['.ooo.', 'oVVVo', 'oVoVo', '.ovo.']); // a second skull
    if (v === 2) block(g, 1, 6, ['.o..', 'oj..', 'oIo.', '.oj.']); // a broken blade in the pile
    if (v === 3) { put(g, 3, 13, 'dd'); put(g, 9, 12, 'bdd'); } // fresh blood on them
  },
};
const K_H_TOTEM = {
  name: 'totem', rows: H_TOTEM, free: true, anim: 'fire', decals: [],
  variant(g, v) {
    if (v === 1) { put(g, 11, 15, 'oVo'); put(g, 11, 16, 'ovo'); } // a skull dropped at its foot
    if (v === 2) swap(g, { V: 'v', v: 'u' }, 9, 12); // the lower skull older and darker
    if (v === 3) { put(g, 6, 9, '.ooo.'); put(g, 9, 6, 'Kh'); } // the lower skull gone; sulphur in an eye
  },
  frame(g, f) { candle(g, 3, 1, f); candle(g, 8, 1, (f + 2) % 4); },
};
const K_H_CAGE = {
  name: 'gibbet', rows: CAGE, decals: [], anim: 'hanging',
  variant(g, v) {
    if (v === 1) swap(g, { v: 'h', V: 'K' }, 8, 13, 6, 14); // sulphur glowing in it
    if (v === 2) { put(g, 9, 9, 'vVv'); put(g, 9, 10, '.V.'); put(g, 10, 12, 'vvv'); } // a skeleton
    if (v === 3) { put(g, 10, 13, 'd'); put(g, 12, 13, 'b'); put(g, 9, 11, 'dd'); } // blood in the floor of it
  },
  frame(g, f) {
    const d = [0, 1, 0, -1][f];
    shiftRows(g, 6, 13, d);
    for (let y = 6; y <= 13; y++) for (let x = 0; x < 4; x++) g[y][x] = CAGE[y][x];
    for (let y = 6; y <= 13; y++) if (d > 0 && g[y][4] !== '.') g[y][4] = '.';
  },
};
const K_H_RACK = {
  name: 'rack', rows: H_RACK, wood: true, row: true, decals: [],
  variant(g, v) {
    if (v === 1) { put(g, 3, 6, 'ojjo'); put(g, 10, 6, 'ojjo'); put(g, 4, 7, 'jIIIIIj'); } // shackles and a chain
    if (v === 2) { put(g, 4, 6, 'dd'); put(g, 5, 7, 'bdd'); put(g, 9, 8, 'd'); put(g, 6, 11, 'd'); } // blood soaked in
    if (v === 3) { put(g, 3, 5, 'oVVo'); put(g, 4, 6, 'ovvvvvvvo'); put(g, 5, 7, 'V.V.V'); } // a skeleton laid on it
  },
};
const K_H_STAKES = {
  name: 'stakes', rows: H_STAKES, wood: true, row: true, decals: [],
  variant(g, v) {
    if (v === 1) block(g, 4, 0, ['.ooo', 'oVVV', 'oVoV', '.ovo']); // a skull on a stake
    if (v === 2) for (const [x, y] of [[5, 2], [5, 3], [9, 2], [9, 3], [9, 4]]) g[y][x] = 'd'; // bloodied points
    if (v === 3) { put(g, 8, 1, '...'); put(g, 8, 2, '...'); put(g, 8, 3, '.o.'); put(g, 8, 4, 'oTo'); } // one stake broken short
  },
};
const K_H_PYRE = {
  name: 'pyre', rows: H_PYRE, wood: true, free: true, anim: 'fire', decals: [],
  variant(g, v) {
    if (v === 1) block(g, 11, 6, ['.oo', 'oVo', 'ovo']); // a skull in the flames
    if (v === 2) { put(g, 0, 13, 'oVo'); put(g, 13, 13, 'ovo'); } // bones in the ash
    if (v === 3) swap(g, { T: 't', t: 'r', r: 'q' }, 10, 15); // burnt down to char
  },
  frame(g, f) { fire(g, f, 0, 9); },
};

// Each set in the order of its slots (a tile's kind is its slot). Themes name a set in THEMES.
export const PROP_SETS = {
  keep: [K_BARREL, K_BOOKS, K_TABLE, K_WARDROBE, K_RACK, K_BRAZIER, K_CAULDRON, K_MUSHROOMS, K_FERN, K_BANNER, K_RUBBLE],
  crypt: [K_COFFIN, K_BOOKS, K_TOMB, K_STATUE, K_ALTAR, K_BRAZIER, K_CAGE, K_OOZE, K_THORNS, K_BONES],
  sunken: [K_S_CRATE, K_S_PIER, K_S_WELL, K_S_KELP, K_S_STATUE, K_S_PILLAR, K_S_CHAINS, K_S_CLAMS, K_S_CORAL, K_S_LANTERN],
  caverns: [K_C_CAPS, K_C_PUFF, K_C_GEODE, K_C_CART, K_C_ROOTS, K_C_POOL, K_C_STALAG, K_C_LOG, K_C_MOSS, K_C_HEAP],
  forge: [K_F_ANVIL, K_F_BELLOWS, K_F_BRAZIER, K_F_RACK, K_F_QUENCH, K_F_CRUCIBLE, K_F_INGOTS, K_F_SLAG, K_F_CHAINS, K_F_GRIND, K_F_ORE],
  abyss: [K_A_STATUE, K_A_BONES, K_A_URN, K_A_TOMB, K_A_PILLAR, K_A_POOL, K_A_CANDLES, K_A_CAGE, K_A_TREE, K_A_COFFIN],
  hell: [K_H_BRAZIER, K_H_CHAINS, K_H_PIT, K_H_VENT, K_H_SPIKES, K_H_BONES, K_H_TOTEM, K_H_CAGE, K_H_RACK, K_H_STAKES, K_H_PYRE],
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
