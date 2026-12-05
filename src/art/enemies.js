// T6: each theme's own drawings of the five regular enemies (chaser, shooter, swarmer, tank,
// summoner). Same shape of data as CREATURES in data.js: `parts` (row sets) and `anims` (frames of
// [part, dx, dy] layers), drawn facing right in a 3/4 view, in the creature legend (ramp chars 1-5,
// a/b/c the second ramp, o ink, w white, e/p eyes and the shared tokens). Every design fills the same
// atlas keys as the Keep's (same sprite size, same loops and frame counts; tested), so a type keeps
// its size class, tell pose and colour family on every floor. The Keep has no entry here: it draws
// the grids in data.js. The boss is not here (T7).

// A tank's tell is the same on every floor: the head drops 3 rows and leans 1 px forward into the
// shoulders, as the Keep brute lowers its helm to charge.
const tankAnims = (headX = 0) => ({
  walk: [
    [['legs0', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', headX, 1], ['armsA', 0, 10]],
    [['legs1', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', headX, 1], ['armsB', 0, 11]],
    [['legs0', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', headX, 2], ['armsA', 0, 10]],
    [['legs1', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', headX, 1], ['armsB', 0, 11]],
  ],
  tell: [
    [['legs0', 0, 15], ['belly', 0, 12], ['chest', 0, 8], ['head', headX + 1, 4], ['armsB', 0, 11]],
    [['legs1', 0, 15], ['belly', 0, 12], ['chest', 0, 8], ['head', headX + 1, 5], ['armsB', 0, 11]],
  ],
});

// Crypt: a ghoul, a floating skull, a bat, a bone knight and a necromancer.
const crypt = {
  // Chaser: a gaunt ghoul with pointed ears, red eyes, a grin and long arms that drag claws.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '..............',
        '..oo......oo..',
        '.o3o.oooo.o4o.',
        '.o34o4554o44o.',
        '..o345555543o.',
        '..o4oeo5oeo3o.',
        '..o455555543o.',
        '..o4owuwuwo3o.',
        '...o3ooooo2o..',
        '..o44433321o..',
        '.o444433221o..',
      ],
      body: ['..o3532521o...', '..o3333221o...'],
      armsA: ['o4o.......o3o.', 'o4o.......o3o.', 'o5o.......o4o.', 'bcb.......bcb.'],
      armsB: ['.o4o.....o3o..', '.o4o.....o3o..', '.o5o....o4o...', '.bcb....bcb...'],
      legs0: ['...o32o.o21o..', '..o32o...o21o.', '..obbo...obbo.'],
      legs1: ['....o3oo2o....', '....o3oo2o....', '...obbobbo....'],
      legs2: ['....o32o21o...', '...o32o.o21o..', '...obo...obo..'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['body', 0, 11], ['top', 0, 1], ['armsA', 0, 9]],
        [['legs1', 0, 13], ['body', 0, 10], ['top', 0, 0], ['armsB', 0, 8]],
        [['legs2', 0, 13], ['body', 0, 11], ['top', 0, 1], ['armsA', 0, 9]],
        [['legs1', 0, 13], ['body', 0, 10], ['top', 0, 0], ['armsB', 0, 8]],
      ],
    },
  },
  // Shooter: a floating skull with witch-lit sockets and a ragged wisp under the jaw; the sockets
  // blaze while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '...oooooo...',
        '..o455554o..',
        '.o45555554o.',
        'o4555555543o',
        'o4oooo5ooo3o',
        'o4oSRo5oRo3o',
        'o4orro5oro3o',
        'o44oo545oo3o',
        '.o344ooo432o',
        '.o3wuwuwuw2o',
        '..o3wuwuw2o.',
        '...oo222oo..',
      ],
      flare: ['', '', '', '', '..SSS..SSS..', '..SwR..RwS..', '..SRR..RRS..'],
      tent0: ['...ab..ba...', '..a..ba..a..', '......a.....'],
      tent1: ['....ba.ab...', '...a..ab..a.', '.....a......'],
      tent2: ['...ab.ab....', '..b..a..ba..', '....a....a..'],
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
  // Swarmer: a plague bat, ears up, leathery wings.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: ['....o..o..', '...o4oo4o.', '...o4554o.', '...oe55eo.', '...o4554o.', '....o33o..', '.....oo...'],
      wingUp: ['oo......oo', 'obo....obo', '.obo..obo.', '..oa..ao..'],
      wingMid: ['oooo..oooo', 'obbbaabbbo', '.o.o..o.o.'],
      wingDown: ['..........', 'ob......bo', 'obo....obo', '.oo....oo.'],
    },
    anims: {
      walk: [
        [['wingUp', 0, 1], ['body', 0, 3]],
        [['wingMid', 0, 4], ['body', 0, 3]],
        [['wingDown', 0, 4], ['body', 0, 2]],
        [['wingMid', 0, 4], ['body', 0, 3]],
      ],
    },
  },
  // Tank: a bone knight. A crested iron helm over a skull, bone pauldrons, a crimson tabard.
  tank: {
    ramp: 'tank',
    parts: {
      head: [
        '.......oooo.......',
        '......ojjIIo......',
        '.....ojjjIIio.....',
        '....ojyyyvvuio....',
        '....ojyeyvveio....',
        '....ojvywywvio....',
      ],
      chest: [
        '..ooojjoooooiooo..',
        '.oyyvo4555543ovvuo',
        'oyyvvo4544443ovuuo',
        'ovvuuo344y432ouuuo',
        '.oooo.3yyy32.oooo.',
      ],
      armsA: ['ovyo.........ovuo.', 'oyvo........ouvuo.', 'oivo.........ouio.', 'ojIo........oIiio.', '.ooo.........ooo..'],
      armsB: ['.ovyo.......ovuo..', 'oyvvo.......ouvuo.', 'oivo........ouio..', 'ojIIo......oIiio..', '.ooo........ooo...'],
      belly: ['....o34yy4321o....', '....oiijjIIiio....', '....o3334322o.....'],
      legs0: ['...ovvuo.ovvuo....', '...ojIio..ojIio...'],
      legs1: ['....ovvuoovuo.....', '....ojIiooIio.....'],
    },
    anims: tankAnims(),
  },
  // Summoner: a necromancer, a skull under a peaked hood, ragged robes, a skull staff in witchfire.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '...oo.........',
        '...o4oo.......',
        '....o445o.....',
        '...o445554o...',
        '..o34ooooo4o..',
        '..o3ouyyyuo4o.',
        '..o3oyeyeyo4o.',
        '..o3ouywyuo3o.',
        '.o344ouuuo432o',
        '.o3445ooo5432o',
        'o3445yvy54321o',
        'o34445v54432o.',
        'o344445443321o',
        'o3o34o443o321o',
        'oo.o3o.o3o.o1o',
        '...o.o..o...o.',
      ],
      staff: ['.b.', 'oco', 'oyo', 'ovo', '.u.', '.u.', '.v.', '.u.', '.u.', '.v.', '.u.', '.u.', '.o.'],
      staffUp: ['.cb.', 'bccb', 'oyyo', 'oeeo', '.vo.', '.u..', '.u..', '.v..', '.u..', '.u..', '.v..'],
      staffUp2: ['b.c.', '.cbc', 'oyyo', 'oeeo', '.vo.', '.u..', '.u..', '.v..', '.u..', '.u..', '.v..'],
      spark: ['c..c', '....', '..c.', 'c...'],
    },
    anims: {
      walk: [
        [['top', 0, 2], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 2]],
        [['top', 0, 2], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 1]],
      ],
      tell: [
        [['top', 0, 2], ['staffUp', 10, 0], ['spark', 8, 0]],
        [['top', 0, 1], ['staffUp2', 10, 0]],
      ],
    },
  },
};

export const ENEMY_DESIGNS = { crypt };
