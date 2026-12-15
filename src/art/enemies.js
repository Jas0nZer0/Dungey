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

// Crypt: a ghoul, a floating skull, a plague bat, a death knight and a necromancer.
const crypt = {
  // Chaser: a ghoul. Pointed ears, a scowl over red pinpoint eyes in deep sockets, a jagged snarl, bare ribs and long arms that drag bone claws.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '.o........o...',
        'o5o......o4o..',
        'o55oooooo43o..',
        '.o455555544o..',
        '.o4o55554o3o..',
        '.o44oo54oo3o..',
        '.o4oeo4oeo2o..',
        '..o345oo432o..',
        '..o3oooooo2o..',
        '...owvwvwo....',
        '....o3331o....',
        '...o525242o...',
        '....o42422o...',
      ],
      armsA: ['.o4o.....o3o..', 'o4o.......o3o.', 'o3o.......o2o.', 'oyo.......ovo.', 'y.y.......v.v.'],
      armsB: ['..o4o...o3o...', '.o4o.....o3o..', '.o3o.....o2o..', '.oyo.....ovo..', '.y.y.....v.v..'],
      legs0: ['...o3o..o2o...', '..o3o....o2o..', '.ovvo....ouuo.'],
      legs1: ['....o3oo2o....', '....o3oo2o....', '...ovvouuo....'],
      legs2: ['....o3o.o2o...', '...o3o..o2o...', '..ovvo..ouuo..'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['top', 0, 1], ['armsA', 0, 9]],
        [['legs1', 0, 13], ['top', 0, 0], ['armsB', 0, 8]],
        [['legs2', 0, 13], ['top', 0, 1], ['armsA', 0, 9]],
        [['legs1', 0, 13], ['top', 0, 0], ['armsB', 0, 8]],
      ],
    },
  },
  // Shooter: a floating skull, old bone cracked across the crown, red sparks deep in its sockets and a purple wisp below; the sockets blaze while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '...oooooo...',
        '..o555544o..',
        '.o55555443o.',
        'o5552444432o',
        'o5554244432o',
        'o4ooo44ooo3o',
        'o4o1e44e1o3o',
        'o44oo44oo32o',
        '.o344o4432o.',
        '.o3wywywy2o.',
        '..o322221o..',
        '...oooooo...',
      ],
      flare: ['', '', '', '', '...p....p...', '..pep..pep..', '...we..ew...'],
      tent0: ['....cbc.....', '...b.c.b....', '....a..a....'],
      tent1: ['.....cbc....', '....b.c.b...', '.....a..a...'],
      tent2: ['....cbc.....', '....b.cb....', '...a....a...'],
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
  // Swarmer: a plague bat. Pricked ears, red eyes, fangs, wings stretched on finger bones.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: ['...o..o...', '..o4oo4o..', '..oe44eo..', '..o4ww3o..', '...o32o...', '....oo....'],
      wingUp: ['oo......oo', 'obo....obo', 'obbo..obbo', 'oabo..obao', '.oo....oo.'],
      wingMid: ['oooo..oooo', 'abbboobbba', 'oaoa..aoao', '.o.o..o.o.'],
      wingDown: ['.oo....oo.', 'obbo..obbo', 'obo....obo', 'oo......oo'],
    },
    anims: {
      walk: [
        [['wingUp', 0, 0], ['body', 0, 2]],
        [['wingMid', 0, 2], ['body', 0, 2]],
        [['wingDown', 0, 3], ['body', 0, 1]],
        [['wingMid', 0, 2], ['body', 0, 2]],
      ],
    },
  },
  // Tank: a death knight. A great helm with a burning eye slit, plated pauldrons, a skull sigil on a crimson tabard; it drops its helm to charge.
  tank: {
    ramp: 'tank',
    parts: {
      head: [
        '......oooooo......',
        '.....ocbbbbao.....',
        '....ocbbbbbbao....',
        '....ocboeeeoao....',
        '....obbbbbbbao....',
        '....oab1b1baao....',
        '.....oaaaaaao.....',
      ],
      body: [
        '.oooo........oooo.',
        'occcbo455y543obbao',
        'occbao45yyy43obbao',
        'obbaao445y433oabao',
        '.oooo.o44y32o.ooo.',
        '......o433221o....',
      ],
      arms: [
        '.oco.........obo..',
        '.oco.........obo..',
        'occbo.......obbao.',
        'obbao.......oba1o.',
        '.ooo.........ooo..',
      ],
      skirt: ['.....o43321o......', '.....o3o2o1o......'],
      legs0: ['....obao..obao....', '....obao..obao....', '...obbao.obbao....'],
      legs1: ['.....obaoobao.....', '.....obaoobao.....', '....obbaobbao.....'],
    },
    anims: {
      walk: [
        [['legs0', 0, 14], ['skirt', 0, 13], ['body', 0, 7], ['arms', 0, 11], ['head', 0, 1]],
        [['legs1', 0, 14], ['skirt', 0, 13], ['body', 0, 7], ['arms', 0, 12], ['head', 0, 1]],
        [['legs0', 0, 14], ['skirt', 0, 13], ['body', 0, 8], ['arms', 0, 12], ['head', 0, 2]],
        [['legs1', 0, 14], ['skirt', 0, 13], ['body', 0, 7], ['arms', 0, 11], ['head', 0, 1]],
      ],
      tell: [
        [['legs0', 0, 14], ['skirt', 0, 13], ['body', 0, 8], ['arms', 0, 11], ['head', 0, 4]],
        [['legs1', 0, 14], ['skirt', 0, 13], ['body', 0, 8], ['arms', 0, 11], ['head', 0, 5]],
      ],
    },
  },
  // Summoner: a necromancer. A skull with red eyes under a peaked hood, robes in rags, a skull staff in teal witchfire.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '.....oo.......',
        '....o54o......',
        '...o5544o.....',
        '..o554oo43o...',
        '..o54oyyyvo3o.',
        '..o54oeyevo3o.',
        '..o54oyvvuo3o.',
        '..o44owvwvo3o.',
        '.o544ooooo432o',
        '.o544y4y44321o',
        'o544444444321o',
        'o5444y4444321o',
        'o444444443321o',
        'o4o44o443o321o',
        'oo.o4o.o3o.o1o',
        '....o...o...o.',
      ],
      staff: ['.c.', 'oyo', 'yey', 'ovo', '.v.', '.u.', '.v.', '.u.', '.v.', '.u.', '.v.', '.u.', '.o.'],
      staffUp: ['.cb.', 'cbcc', 'oyyo', 'yeey', 'ovvo', '.v..', '.u..', '.v..', '.u..', '.v..', '.u..', '.v..'],
      staffUp2: ['b.c.', '.cbc', 'oyyo', 'yeey', 'ovvo', '.v..', '.u..', '.v..', '.u..', '.v..', '.u..', '.v..'],
      spark: ['c..b', '.b..', '...c', 'c...'],
    },
    anims: {
      walk: [
        [['top', 0, 2], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 2]],
        [['top', 0, 2], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 1]],
      ],
      tell: [
        [['top', 0, 2], ['staffUp', 10, 0], ['spark', 7, 1]],
        [['top', 0, 1], ['staffUp2', 10, 0]],
      ],
    },
  },
};

// Sunken Halls: a fish-man, a jellyfish, a piranha, a great crab and a drowned priest.
const sunken = {
  // Chaser: a fish-man. A finned crest, bulging fish eyes, a wide mouth of needle teeth, gill slits, webbed claws and frog legs.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '....oo........',
        '...o5co.......',
        '...o5bcooo....',
        '..oo5b5444oo..',
        '.o45oo44oo43o.',
        '.o44SR44RS32o.',
        '.o4oooooooo2o.',
        '.o4w1w11w1w2o.',
        '..o3oooooo2o..',
        '..o43333221o..',
        '...o4ccb2o....',
        '...o3cba1o....',
      ],
      armsA: ['.o4o......o3o.', '.o4o......o2o.', '.ocbo....obao.', '..oo......oo..'],
      armsB: ['..o4o....o3o..', '..o4o....o2o..', '..ocbo..obao..', '...oo....oo...'],
      legs0: ['...o43o.o32o..', '..o43o...o21o.', '.ocbbo...obaao', '.oooo....oooo.'],
      legs1: ['....o4oo3o....', '....o4oo2o....', '...ocbooabo...', '...ooo..ooo...'],
      legs2: ['....o43o32o...', '...o43o..o2o..', '..ocbbo..obao.', '..oooo...ooo..'],
    },
    anims: {
      walk: [
        [['legs0', 0, 12], ['top', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 12], ['top', 0, 0], ['armsB', 0, 9]],
        [['legs2', 0, 12], ['top', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 12], ['top', 0, 0], ['armsB', 0, 9]],
      ],
    },
  },
  // Shooter: a jellyfish. A glassy red bell with an eye inside, glowing spots round the rim, ribbon arms and stinging threads; the eye and rim flare white while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '....oooo....',
        '..oo5w5443o.',
        '.o5w5544433o',
        'o55544oo432o',
        'o5544oSSo32o',
        'o4544oRro32o',
        'o44443oo322o',
        'o3c3c3c3c32o',
        '.obobobobob.',
        '..o.o.o.o.o.',
      ],
      flare: ['', '', '', '......ww....', '.....wSSw...', '.....wwRw...', '......ww....', '..w.w.w.w...'],
      tent0: ['..a.cb.bc.a.', '.a..bc.cb.a.', '.a.cb...bc.a', '..a.b....b..'],
      tent1: ['..a.bc.cb.a.', '..a..cb.bc.a', '.a..bc..cb..', '.a...b...b..'],
      tent2: ['..a.cb.bc.a.', '..a.bc.cb..a', '...a.cb.bc.a', '..a...b..b..'],
    },
    anims: {
      walk: [
        [['tent0', 0, 11], ['body', 0, 1]],
        [['tent1', 0, 11], ['body', 0, 0]],
        [['tent2', 0, 11], ['body', 0, 1]],
        [['tent1', 0, 11], ['body', 0, 2]],
      ],
      tell: [
        [['tent0', 0, 11], ['body', 0, 1], ['flare', 0, 1]],
        [['tent2', 0, 11], ['body', 0, 0], ['flare', 0, 0]],
      ],
    },
  },
  // Swarmer: a piranha that swims through the air. An underbite of teeth, a pale dorsal fin, a flicking tail.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: ['...oo....', '..obco...', '.o44443o.', 'o434wSo3o', 'o4433332o', 'o455owowo', '.o54wowo.', '..ooooo..'],
      tailA: ['o.', 'bo', 'cb', 'o.', 'o.', 'cb', 'bo', 'o.'],
      tailB: ['..', 'o.', 'bo', 'cb', 'cb', 'bo', 'o.', '..'],
    },
    anims: {
      walk: [
        [['tailA', 0, 1], ['body', 1, 1]],
        [['tailB', 0, 1], ['body', 1, 1]],
        [['tailA', 0, 0], ['body', 1, 0]],
        [['tailB', 0, 2], ['body', 1, 2]],
      ],
    },
  },
  // Tank: a great crab. Eyes on stalks, a glossy domed shell, two heavy claws held high; it crouches and lowers its claws to charge.
  tank: {
    ramp: 'tank',
    parts: {
      shell: [
        '......oo..oo......',
        '.....owSoowSo.....',
        '......o2oo2o......',
        '....oooooooooo....',
        '...o5555544443o...',
        '..o5w5544443322o..',
        '..o455444443322o..',
        '..o344434443221o..',
        '..o233323332211o..',
        '....o2111112o.....',
      ],
      clawsUp: [
        '.o..o.......o..o..',
        'o5oo4o.....o4oo3o.',
        'o5554o.....o4443o.',
        'o5443o.....o4332o.',
        '.o432o.....o322o..',
        '..o32o.....o21o...',
        '..o21o.....o21o...',
      ],
      clawsDown: [
        '..................',
        '.ooo........ooo...',
        'o554o......o443o..',
        'o5443o....o4332o..',
        'o4oo3o....o3oo2o..',
        '.o..o......o..o...',
      ],
      legs0: ['..o3oo3o..o3oo3o..', '.o3o.o3o..o3o.o3o.', 'o3o..o2o..o2o..o3o', 'oo...oo....oo...oo'],
      legs1: ['..o3oo3o..o3oo3o..', '..o3oo3o..o3oo3o..', '.o3o.o2o..o2o.o3o.', '.oo..oo....oo..oo.'],
    },
    anims: {
      walk: [
        [['legs0', 0, 12], ['shell', 0, 4], ['clawsUp', 0, 1]],
        [['legs1', 0, 12], ['shell', 0, 4], ['clawsUp', 0, 2]],
        [['legs0', 0, 12], ['shell', 0, 5], ['clawsUp', 0, 2]],
        [['legs1', 0, 12], ['shell', 0, 4], ['clawsUp', 0, 1]],
      ],
      tell: [
        [['legs1', 0, 12], ['shell', 0, 6], ['clawsDown', 0, 7]],
        [['legs0', 0, 12], ['shell', 0, 6], ['clawsDown', 0, 8]],
      ],
    },
  },
  // Summoner: a drowned priest. A hood over a shadowed face with sea-green eyes and a weed beard, robes hung with weed, a gold trident whose pearl blazes when it calls.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '.....oooo.....',
        '....o5544o....',
        '...o554443o...',
        '..o55oooo43o..',
        '..o5o2222o3o..',
        '..o5o2c2co3o..',
        '..o4o2b2bo3o..',
        '.o54ob2b2o432o',
        '.o544obbo4432o',
        'o544b44b44321o',
        'o54b44444b321o',
        'o44b4444b4321o',
        'o44a44444a321o',
        'o344444443321o',
        '.o3a3333a221o.',
        '..ooaoooaooo..',
      ],
      staff: [
        'o.o.o',
        'YoYoY',
        'YoYoY',
        'oQQQo',
        '.oQo.',
        '.oqo.',
        '.oQo.',
        '.oqo.',
        '.oQo.',
        '.oqo.',
        '.oQo.',
        '.oqo.',
        '..o..',
      ],
      staffUp: ['..c..', '.cwc.', 'o.c.o', 'YoYoY', 'YoYoY', 'oQQQo', '.oQo.', '.oqo.', '.oQo.', '.oqo.', '.oQo.'],
      staffUp2: ['.c.c.', 'c.w.c', 'o.c.o', 'YoYoY', 'YoYoY', 'oQQQo', '.oQo.', '.oqo.', '.oQo.', '.oqo.', '.oQo.'],
    },
    anims: {
      walk: [
        [['top', 0, 2], ['staff', 9, 4]],
        [['top', 0, 1], ['staff', 9, 3]],
        [['top', 0, 2], ['staff', 9, 4]],
        [['top', 0, 1], ['staff', 9, 2]],
      ],
      tell: [
        [['top', 0, 2], ['staffUp', 9, 0]],
        [['top', 0, 1], ['staffUp2', 9, 0]],
      ],
    },
  },
};

// Fungal Caverns: a sporeling, a spore puffball, a glow moth, a horned beetle and a myconid shaman.
const caverns = {
  // Chaser: a sporeling. A spotted cap over a scowling stalk face with red eyes, stubby arms and legs.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '....oooooo....',
        '..oo5544c4oo..',
        '.o54c44444c3o.',
        'o544444c44332o',
        'o4c4444443c22o',
        'o333333322211o',
        '..o21212121o..',
        '...occccbbo...',
        '...ooccbboo...',
        '...oeocboeo...',
        '...ocooooao...',
        '....obbbao....',
        '...obbbbaao...',
      ],
      armsA: ['..obo....oao..', '..obo....oao..', '..oo......oo..'],
      armsB: ['.obo......oao.', '.obo......oao.', '.oo........oo.'],
      legs0: ['...obo..oao...', '..obo....oao..', '..oo......oo..'],
      legs1: ['....obooao....', '....obooao....', '....oo..oo....'],
      legs2: ['....obo.oao...', '...obo...oao..', '...oo.....oo..'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['top', 0, 1], ['armsA', 0, 12]],
        [['legs1', 0, 13], ['top', 0, 0], ['armsB', 0, 11]],
        [['legs2', 0, 13], ['top', 0, 1], ['armsA', 0, 12]],
        [['legs1', 0, 13], ['top', 0, 0], ['armsB', 0, 11]],
      ],
    },
  },
  // Shooter: a spore puffball. One scowling eye, purple spots, trailing root threads; the eye flares and spores burst while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '...oooooo...',
        '..o55b544o..',
        '.o55555443bo',
        'o5b55oooo43o',
        'o555ooowwo3o',
        'o455owRRwo3o',
        'o445owRRwo3o',
        'o344oowwoo2o',
        'o3b4444443bo',
        '.o334443322o',
        '..o222b211o.',
        '...oooooo...',
      ],
      flare: [
        '..c.....c...',
        '.c.......c..',
        '',
        '....wwww....',
        '...wwRRww...',
        '...wRwwRw...',
        '...wwRRww...',
        '....wwww....',
      ],
      tent0: ['...b.c.b....', '..a..b..a...', '.....a......'],
      tent1: ['....b.c.b...', '...a..b..a..', '......a.....'],
      tent2: ['...b.cb.....', '...a.b...a..', '....a....a..'],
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
  // Swarmer: a glow moth. Feathered feelers, red eyes, a furry amber body, glowing pink wings with magenta eye spots.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: [
        '.o......o.',
        '..o....o..',
        '...o54o...',
        '...e44e...',
        '...4433...',
        '....43....',
        '....32....',
        '....oo....',
      ],
      wingUp: ['o........o', 'oo......oo', 'oXo....oXo', 'oXXo..oXXo', 'oZXo..oXZo', '.oo....oo.'],
      wingMid: ['oo......oo', 'oXoo..ooXo', 'oXXXXXXXXo', 'oXZXXXXZXo', 'oZXXXXXXZo', '.oZZooZZo.', '..oo..oo..'],
      wingDown: ['.oo....oo.', 'oXXo..oXXo', 'oZXo..oXZo', '.oo....oo.'],
    },
    anims: {
      walk: [
        [['wingUp', 0, 0], ['body', 0, 1]],
        [['wingMid', 0, 1], ['body', 0, 1]],
        [['wingDown', 0, 4], ['body', 0, 0]],
        [['wingMid', 0, 1], ['body', 0, 1]],
      ],
    },
  },
  // Tank: a rhinoceros beetle. A tall domed shell split down the middle and spotted with glowing caps, a steel horn rising in front of it, red eyes, bone mandibles, spindly legs; it lowers its horn to charge.
  tank: {
    ramp: 'tank',
    parts: {
      shell: [
        '.....oooooooo.....',
        '...oo55544444oo...',
        '..o5c5544o444433o.',
        '.o5544c44o4444c33o',
        '.o5444444o4443332o',
        'o44c44444o44c3332o',
        'o4444444co4433322o',
        'o34444444o433c321o',
        'o33344444o3332221o',
        '.o3333333o2222211o',
        '..o222222o11111o..',
        '...oooooooooooo...',
      ],
      head: [
        '........oo........',
        '.......obco.......',
        '.......obco.......',
        '.......obco.......',
        '.......obbo.......',
        '......obbbbo......',
        '.....o3e33e3o.....',
        '.....o233332o.....',
        '....ovo2222ovo....',
        '.....o.oooo.o.....',
      ],
      legs0: ['.ob............bo.', 'oba.ob......bo.abo', 'oo..oba....abo..oo', '....oo......oo....'],
      legs1: ['..ob..........bo..', '.oba.ob....bo.abo.', '.oo..oba..abo..oo.', '.....oo....oo.....'],
    },
    anims: {
      walk: [
        [['legs0', 0, 12], ['shell', 0, 1], ['head', 0, 3]],
        [['legs1', 0, 12], ['shell', 0, 1], ['head', 0, 4]],
        [['legs0', 0, 12], ['shell', 0, 2], ['head', 0, 4]],
        [['legs1', 0, 12], ['shell', 0, 1], ['head', 0, 3]],
      ],
      tell: [
        [['legs1', 0, 12], ['shell', 0, 2], ['head', 0, 7]],
        [['legs0', 0, 12], ['shell', 0, 2], ['head', 0, 8]],
      ],
    },
  },
  // Summoner: a myconid shaman. A broad blue cap with glowing spots, a scowling stalk face with glowing eyes, root feet, a staff crowned with a glowing mushroom.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '....oooooo....',
        '..oo5544b4oo..',
        '.o54b44444b3o.',
        'o5444444b4332o',
        'o4b44444443b2o',
        'o333333332211o',
        '..o21212121o..',
        '...oyyyyvvo...',
        '...ooyyyvoo...',
        '...oboyvobo...',
        '...oyyovvvo...',
        '..oyyyyvvvuo..',
        '.oyyyvvvvuuuo.',
        '.oyyvvvvvuuuo.',
        '.ovvvvvuuuuuo.',
        '..ouvuoouvuo..',
        '...o.o..o.o...',
      ],
      staff: ['oco', 'cbc', 'obo', '.v.', '.u.', '.v.', '.u.', '.v.', '.u.', '.v.', '.u.', '.v.', '.o.'],
      staffUp: ['.cc.', 'cbbc', 'occo', '.v..', '.u..', '.v..', '.u..', '.v..', '.u..', '.v..', '.u..'],
      staffUp2: ['c..c', '.cc.', 'cbbc', 'occo', '.v..', '.u..', '.v..', '.u..', '.v..', '.u..', '.v..'],
      spark: ['b..c', '..b.', 'c...', '...b'],
    },
    anims: {
      walk: [
        [['top', 0, 1], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 2]],
        [['top', 0, 1], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 4]],
      ],
      tell: [
        [['top', 0, 1], ['staffUp', 10, 0], ['spark', 7, 1]],
        [['top', 0, 1], ['staffUp2', 10, 0]],
      ],
    },
  },
};

// Ember Forge: a salamander, a magma orb, a spark-fly, an iron golem and a forge cultist.
const forge = {
  // Chaser: a fire salamander in profile. A long snout, a glaring yellow eye under a heavy brow, fangs, a frill of flame along its head and back, a pale belly, a reaching claw and a fire-tipped tail.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '......Y..Y....',
        '.....QY.QY.Y..',
        '.....oooooo...',
        '...Yo3444445o.',
        '...Qo3oo44444o',
        '..YQo3Yo44443o',
        '..Qqo3344ooooo',
        '...qo334wvwvo.',
        '...o3332ooo...',
        '..o4433bb2o...',
        '.o44333bbc2o..',
        '.o333332bb1o..',
      ],
      tailA: ['o3o...........', 'o32o..........', '.oQYo.........'],
      tailB: ['o3o...........', 'o3o...........', '.oYo..........'],
      armsA: ['.........o4o..', '.........occo.'],
      armsB: ['........o4o...', '........occo..'],
      legs0: ['...o32o.o21o..', '..o32o...o21o.', '.occo....occo.', '.ooo.....ooo..'],
      legs1: ['....o3oo2o....', '....o3oo2o....', '...occoocco...', '...ooo..ooo...'],
      legs2: ['....o32o21o...', '...o32o..o2o..', '..occo...occo.', '..ooo....ooo..'],
    },
    anims: {
      walk: [
        [['legs0', 0, 12], ['tailA', 0, 11], ['top', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 12], ['tailB', 0, 10], ['top', 0, 0], ['armsB', 0, 9]],
        [['legs2', 0, 12], ['tailA', 0, 11], ['top', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 12], ['tailB', 0, 10], ['top', 0, 0], ['armsB', 0, 9]],
      ],
    },
  },
  // Shooter: a magma orb. A cracked dark crust with glowing seams round a molten slit-pupilled eye, dripping slag; the eye goes white-hot while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '...oooooo...',
        '..o22421o...',
        '.o222242211o',
        'o224oooo421o',
        'o22o3443o21o',
        'o14o45w4o41o',
        'o21o34o3o12o',
        'o241oooo142o',
        '.o22142211o.',
        '.o14211241o.',
        '..o112211o..',
        '...oooooo...',
      ],
      flare: ['', '', '', '....5555....', '...5wwww5...', '...ww55ww...', '...5wwww5...', '....5555....'],
      tent0: ['....c..c....', '....b..b....', '....a...a...'],
      tent1: ['...c..c.....', '...b....b...', '...a........'],
      tent2: ['.....c..c...', '.....b...b..', '.....a......'],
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
  // Swarmer: a spark-fly seen from the front. Feelers, a dark head with cream eyes, a white-hot glowing abdomen, quick glassy wings.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: [
        '..o....o..',
        '...o..o...',
        '...o22o...',
        '..oe22eo..',
        '...o12o...',
        '..o4554o..',
        '..o5ww5o..',
        '..o4554o..',
        '...o44o...',
        '....oo....',
      ],
      wingUp: ['oo......oo', 'obo....obo', 'ocbo..obco', '.ooo..ooo.'],
      wingMid: ['ooo....ooo', 'occo..occo', 'obbo..obbo', '.oo....oo.'],
      wingDown: ['.oo....oo.', 'obco..ocbo', 'oo......oo'],
    },
    anims: {
      walk: [
        [['wingUp', 0, 1], ['body', 0, 0]],
        [['wingMid', 0, 3], ['body', 0, 0]],
        [['wingDown', 0, 5], ['body', 0, 0]],
        [['wingMid', 0, 3], ['body', 0, 0]],
      ],
    },
  },
  // Tank: an iron golem. A blackened iron head with glowing eyes and a burning grate mouth, a hot-metal body with a white-hot heart, iron fists; it drops its head to charge.
  tank: {
    ramp: 'tank',
    parts: {
      head: [
        '......oooooo......',
        '.....ojjjjIIo.....',
        '....ojjIIIIIio....',
        '....oYYoIIoYYo....',
        '....oIiQoQoiIo....',
        '...ooiiQoQoiioo...',
      ],
      chest: [
        '..oooojjIIIiiooo..',
        '.o455oj555543o432o',
        'o4554o45ww43o4321o',
        'o4j44o445543o3j1o.',
        '.oooo.oooooo.ooo..',
      ],
      armsA: [
        'o54o.........o32o.',
        'o443o.......o321o.',
        'ojjIIo.....oIIiio.',
        'ojIIIo.....oIIiio.',
        '.oooo.......oooo..',
      ],
      armsB: [
        '.o54o.......o32o..',
        '.o443o.....o321o..',
        'ojjIIo......oIiio.',
        'ojIIIo......oIiio.',
        '.oooo........ooo..',
      ],
      belly: ['....oiIIjjIIio....', '....o34o55o32o....', '....oooo..oooo....'],
      legs0: ['...o443o..o321o...', '...ojIIo..oIiio...'],
      legs1: ['....o443oo321o....', '....ojIIooIiio....'],
    },
    anims: {
      walk: [
        [['legs0', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', 0, 1], ['armsA', 0, 10]],
        [['legs1', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', 0, 1], ['armsB', 0, 11]],
        [['legs0', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', 0, 2], ['armsA', 0, 10]],
        [['legs1', 0, 15], ['belly', 0, 12], ['chest', 0, 7], ['head', 0, 1], ['armsB', 0, 11]],
      ],
      tell: [
        [['legs0', 0, 15], ['belly', 0, 12], ['chest', 0, 8], ['head', 1, 4], ['armsB', 0, 11]],
        [['legs1', 0, 15], ['belly', 0, 12], ['chest', 0, 8], ['head', 1, 5], ['armsB', 0, 11]],
      ],
    },
  },
  // Summoner: a forge cultist. A violet hood over an iron mask with burning eye slits, a leather apron, an iron rod crowned with fire.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '.....oooo.....',
        '....o5544o....',
        '...o554443o...',
        '..o54oooo43o..',
        '..o5ojjjIo3o..',
        '..o4oYYoYYo3o.',
        '..o4oIiiIo3o..',
        '.o445ooooo432o',
        '.o4455555432o.',
        'o344555554321o',
        'o344gtttg4321o',
        'o344gtttg4321o',
        'o344ggggg4321o',
        'o344ggggg4321o',
        'o333fffff2221o',
        '.oooooooooooo.',
      ],
      staff: ['.Y.', 'YwY', 'QYQ', 'oio', '.I.', '.i.', '.I.', '.I.', '.i.', '.I.', '.I.', '.i.', '.o.'],
      staffUp: ['Y.Y.', 'YwYY', 'QwwQ', 'QYYQ', 'oio.', '.I..', '.i..', '.I..', '.I..', '.i..', '.I..'],
      staffUp2: ['.Y.Y', 'YYwY', 'QwwQ', 'QYYQ', 'oio.', '.I..', '.i..', '.I..', '.I..', '.i..', '.I..'],
      spark: ['Y..Y', '..Q.', 'Y...', '...Q'],
    },
    anims: {
      walk: [
        [['top', 0, 2], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 2]],
        [['top', 0, 2], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 1]],
      ],
      tell: [
        [['top', 0, 2], ['staffUp', 10, 0], ['spark', 7, 1]],
        [['top', 0, 1], ['staffUp2', 10, 0]],
      ],
    },
  },
};

// The Abyss: a void lurker, an eyestalk watcher, an eye-bat, a hollow colossus and a lantern wraith.
const abyss = {
  // Chaser: a void lurker. A domed head, a scowl over glowing eyes, a fringe of writhing tentacles where its mouth should be, a hunched dark body, clawed hands and stubby legs.
  chaser: {
    ramp: 'chaser',
    parts: {
      top: [
        '....oooooo....',
        '...o455544o...',
        '..o45544443o..',
        '.o4544444433o.',
        '.o4444444333o.',
        '.o4oo4443oo3o.',
        '.o3eeo33oee2o.',
        '..o33333322o..',
      ],
      chest: ['..o12222221o..', '..o11222211o..', '..o11111111o..', '...o111111o...', '....oooooo....'],
      tentA: ['...43.44.43...', '...43.43.43...', '..43..43..43..', '..3....3....3.'],
      tentB: ['...43.44.43...', '...34.34.34...', '....43.43.43..', '.....3..3...3.'],
      armsA: ['o3o........o2o', 'o2o........o1o', 'yoy........yoy'],
      armsB: ['.o3o......o2o.', '.o2o......o1o.', '.yoy......yoy.'],
      legs0: ['...o1o..o1o...', '..o1o....o1o..', '..ooo....ooo..'],
      legs1: ['....o1oo1o....', '....o1oo1o....', '...ooo..ooo...'],
    },
    anims: {
      walk: [
        [['legs0', 0, 13], ['chest', 0, 8], ['tentA', 0, 8], ['top', 0, 1], ['armsA', 0, 8]],
        [['legs1', 0, 13], ['chest', 0, 7], ['tentB', 0, 7], ['top', 0, 0], ['armsB', 0, 7]],
        [['legs0', 0, 13], ['chest', 0, 8], ['tentA', 0, 8], ['top', 0, 1], ['armsA', 0, 8]],
        [['legs1', 0, 13], ['chest', 0, 7], ['tentB', 0, 7], ['top', 0, 0], ['armsB', 0, 7]],
      ],
    },
  },
  // Shooter: a watcher. Three red-pupilled eyestalks over one great violet eye under an angry lid, fangs, green feelers; every eye flares while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '.oo..oo..oo.',
        'oSeooSeooSeo',
        '.oo4.oo.4oo.',
        '...o4o4o4o..',
        '..o4555554o.',
        '.o455554443o',
        '.o45ooooo43o',
        '.o4oSSRRSo3o',
        '.o4oSRoRSo3o',
        '.o4oSSRRSo3o',
        '.o34ooooo32o',
        '.o3wvwvwvw2o',
        '..oo2222oo..',
      ],
      flare: ['', '..w...w...w.', '', '', '', '', '', '....wwRww...', '....wRwRw...', '....wwRww...'],
      tent0: ['..ab.ba.ab..', '..a..b...a..'],
      tent1: ['.ab..ba..ba.', '.a...a....b.'],
      tent2: ['..ba.ab.ba..', '...a..b..a..'],
    },
    anims: {
      walk: [
        [['tent0', 0, 13], ['body', 0, 1]],
        [['tent1', 0, 13], ['body', 0, 0]],
        [['tent2', 0, 13], ['body', 0, 1]],
        [['tent1', 0, 13], ['body', 0, 0]],
      ],
      tell: [
        [['tent0', 0, 13], ['body', 0, 1], ['flare', 0, 1]],
        [['tent2', 0, 13], ['body', 0, 0], ['flare', 0, 0]],
      ],
    },
  },
  // Swarmer: an eye-bat. A yellow eyeball with a violet iris under an angry lid, on finger-boned bat wings.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      body: ['...oooo...', '..o5544o..', '.o5ooo44o.', '.o4RRoR3o.', '.o4RRRR3o.', '..o3443o..', '...oooo...'],
      wingUp: ['o........o', 'oo......oo', 'obo....obo', 'obbo..obbo', '.ooo..ooo.'],
      wingMid: ['oooo..oooo', 'obbboobbbo', 'oaoa..aoao', '.o.o..o.o.'],
      wingDown: ['.oo....oo.', 'obbo..obbo', 'obo....obo', 'oo......oo'],
    },
    anims: {
      walk: [
        [['wingUp', 0, 0], ['body', 0, 2]],
        [['wingMid', 0, 3], ['body', 0, 2]],
        [['wingDown', 0, 4], ['body', 0, 1]],
        [['wingMid', 0, 3], ['body', 0, 2]],
      ],
    },
  },
  // Tank: a hollow colossus. A horned skull helm with glowing red sockets, crimson pauldrons, pale plate round an empty chest where void light burns; it drops its head to charge.
  tank: {
    ramp: 'tank',
    parts: {
      head: [
        '...oo........oo...',
        '...oco......oco...',
        '....ocyyyyyyco....',
        '.....oyyyyyyo.....',
        '.....ooeyyeoo.....',
        '.....oyvoovyo.....',
        '......owvwvo......',
      ],
      chest: [
        '.oooo.occcco.oooo.',
        'o5544ocboobcoo443o',
        'o5443ocoXZocoo432o',
        'o4432ocoZZocoo321o',
        '.oooo.ocbbco.oooo.',
        '......obbbbo......',
      ],
      armsA: [
        'o4o..........o3o..',
        'o43o........o32o..',
        'ocbo........obbo..',
        'obbo........obao..',
        '.oo..........oo...',
      ],
      armsB: [
        '.o4o........o3o...',
        '.o43o......o32o...',
        '.ocbo......obbo...',
        '.obbo......obao...',
        '..oo........oo....',
      ],
      belly: ['.....o3333221o....', '.....o3o2o.o1o....'],
      legs0: ['....obbo..obbo....', '...occbo..obcco...'],
      legs1: ['.....obbooobbo....', '....occbo.obcco...'],
    },
    anims: {
      walk: [
        [['legs0', 0, 15], ['belly', 0, 13], ['chest', 0, 7], ['armsA', 0, 9], ['head', 0, 0]],
        [['legs1', 0, 15], ['belly', 0, 13], ['chest', 0, 7], ['armsB', 0, 10], ['head', 0, 1]],
        [['legs0', 0, 15], ['belly', 0, 13], ['chest', 0, 8], ['armsA', 0, 10], ['head', 0, 1]],
        [['legs1', 0, 15], ['belly', 0, 13], ['chest', 0, 7], ['armsB', 0, 10], ['head', 0, 0]],
      ],
      tell: [
        [['legs0', 0, 15], ['belly', 0, 13], ['chest', 0, 8], ['armsB', 0, 10], ['head', 1, 4]],
        [['legs1', 0, 15], ['belly', 0, 13], ['chest', 0, 8], ['armsB', 0, 10], ['head', 1, 5]],
      ],
    },
  },
  // Summoner: a lantern wraith. A hood over a void face with cyan eyes, tattered robes that trail off into nothing, a lantern on a staff that blazes when it calls.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '.....oooo.....',
        '....o5554o....',
        '...o455544o...',
        '..o455oooo4o..',
        '..o45o1111o4o.',
        '..o45o1c1co4o.',
        '..o44o1111o3o.',
        '.o4445oooo43o.',
        '.o4455555433o.',
        'o44455555433o.',
        'o344555544322o',
        '.o3445544322o.',
        '.o344444332o..',
        '..o34o43o32o..',
        '..o3o.o3o.o2o.',
        '...o...o...o..',
      ],
      staff: ['.o.', 'obo', 'oco', 'oco', 'obo', '.o.', '.v.', '.u.', '.v.', '.u.', '.v.', '.u.', '.o.'],
      staffUp: ['.oo.', 'obco', 'oXXo', 'ocXo', 'obbo', '.vo.', '.u..', '.v..', '.u..', '.v..', '.u..'],
      staffUp2: ['.oo.', 'occo', 'oXco', 'oXXo', 'obbo', '.vo.', '.u..', '.v..', '.u..', '.v..', '.u..'],
      spark: ['c..c', '....', '.c..', 'c..c'],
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

// Hell: a horned devil, a damned soul, a hell-fly, a demon brute and a demon priest.
const hell = {
  // Chaser: a horned devil. Curling bone horns, a scowl over red eyes, a wide fanged grin, small bat wings, gold hide and cloven hooves.
  chaser: {
    ramp: 'chaser',
    parts: {
      wings: ['oo..........oo', 'obo........obo', 'oabo......obao', '.oao......oao.', '..o........o..'],
      top: [
        '.oo........oo.',
        'oyvo......ovuo',
        'oyvoooooooovuo',
        '.ouo455543ouo.',
        '..o45554443o..',
        '..o3oo44oo3o..',
        '..o3eo33oe2o..',
        '..o3oooooo2o..',
        '..o2owwwwo1o..',
        '...o2oooo1o...',
        '..o23444432o..',
        '...o233332o...',
      ],
      armsA: ['.o4o......o3o.', 'o3o........o2o', 'oyo........oyo'],
      armsB: ['..o4o....o3o..', '.o3o......o2o.', '.oyo......oyo.'],
      legs0: ['...o2o..o2o...', '..o2o....o1o..', '..oao....oao..'],
      legs1: ['....o2oo1o....', '....o2oo1o....', '...oao..oao...'],
    },
    anims: {
      walk: [
        [['wings', 0, 6], ['legs0', 0, 13], ['top', 0, 1], ['armsA', 0, 10]],
        [['wings', 0, 5], ['legs1', 0, 13], ['top', 0, 0], ['armsB', 0, 9]],
        [['wings', 0, 6], ['legs0', 0, 13], ['top', 0, 1], ['armsA', 0, 10]],
        [['wings', 0, 5], ['legs1', 0, 13], ['top', 0, 0], ['armsB', 0, 9]],
      ],
    },
  },
  // Shooter: a damned soul. A purple soul-flame with hollow eye sockets and a screaming mouth, trailing teal wisps; its eyes and mouth blaze white while it aims.
  shooter: {
    ramp: 'shooter',
    parts: {
      body: [
        '.....o......',
        '....o5o.....',
        '.o..o45o.o..',
        'o5oo4554o4o.',
        'o45o45544o3o',
        'o4555554443o',
        'o45oo54oo43o',
        'o4oeo44oeo3o',
        'o44oo44oo33o',
        'o4454oo4433o',
        '.o44o11o33o.',
        '.o44o11o33o.',
        '..o34oo432o.',
      ],
      wispA: ['..ob3o.o3bo.', '...b..b..b..'],
      wispB: ['..o3bo.ob3o.', '..b..b..b...'],
      blaze: [
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '...w....w...',
        '............',
        '............',
        '.....ww.....',
      ],
    },
    anims: {
      walk: [
        [['body', 0, 0], ['wispA', 0, 13]],
        [['body', 0, 1], ['wispB', 0, 13]],
        [['body', 0, 0], ['wispA', 0, 13]],
        [['body', 0, 1], ['wispB', 0, 13]],
      ],
      tell: [
        [['body', 0, 0], ['wispA', 0, 13], ['blaze', 0, 0]],
        [['body', 0, 1], ['wispB', 0, 13], ['blaze', 0, 1]],
      ],
    },
  },
  // Swarmer: a hell-fly. Huge red compound eyes, a pale bristled body and gold veined wings that blur as it darts.
  swarmer: {
    ramp: 'swarmer',
    parts: {
      up: ['.oo....oo.', 'obbo..obbo', 'obcboobcbo', '.obooooobo'],
      down: ['..........', '..........', 'oo......oo', 'obboooobbo'],
      body: ['oeeo54oeeo', 'oeeo44oeeo', '.oo3443oo.', '..o3333o..', '..o2oo2o..', '..o.oo.o..'],
    },
    anims: {
      walk: [
        [['up', 0, 0], ['body', 0, 4]],
        [['down', 0, 0], ['body', 0, 4]],
        [['up', 0, 0], ['body', 0, 3]],
        [['down', 0, 0], ['body', 0, 3]],
      ],
    },
  },
  // Tank: a demon brute. Huge bone horns, a scowl over red eyes, tusks, an iron collar and shackles, a loincloth and cloven hooves; it drops its head to charge.
  tank: {
    ramp: 'tank',
    parts: {
      head: [
        '.oo............oo.',
        'oyvo..oooooo..ovuo',
        'ovo..o455543o..ouo',
        '.ouooo455443ooouo.',
        '....o4oo44oo3o....',
        '....o3eo33oe2o....',
        '....o33333332o....',
        '....owoooooowo....',
        '.....ow1111wo.....',
      ],
      chest: [
        '.oooo.occcco.oooo.',
        'o5544obccccboo443o',
        'o5443o455544oo432o',
        'o4432o4o44o3oo321o',
        '.oooo.o4443o.oooo.',
        '......o3332o......',
      ],
      armsA: [
        'o4o..........o3o..',
        'o43o........o32o..',
        'obbo........obbo..',
        'o54o........o43o..',
        '.oo..........oo...',
      ],
      armsB: [
        '.o4o........o3o...',
        '.o43o......o32o...',
        '.obbo......obbo...',
        '.o54o......o43o...',
        '..oo........oo....',
      ],
      belly: ['.....oaaaaaaao....', '.....o3oaao2o.....'],
      legs0: ['....o32o..o21o....', '...oaaao..oaaao...'],
      legs1: ['.....o32oo21o.....', '....oaaaooaaao....'],
    },
    anims: {
      walk: [
        [['legs0', 0, 15], ['belly', 0, 13], ['chest', 0, 8], ['armsA', 0, 10], ['head', 0, 0]],
        [['legs1', 0, 15], ['belly', 0, 13], ['chest', 0, 8], ['armsB', 0, 11], ['head', 0, 1]],
        [['legs0', 0, 15], ['belly', 0, 13], ['chest', 0, 9], ['armsA', 0, 11], ['head', 0, 1]],
        [['legs1', 0, 15], ['belly', 0, 13], ['chest', 0, 8], ['armsB', 0, 11], ['head', 0, 0]],
      ],
      tell: [
        [['legs0', 0, 15], ['belly', 0, 13], ['chest', 0, 9], ['armsB', 0, 11], ['head', 0, 3]],
        [['legs1', 0, 15], ['belly', 0, 13], ['chest', 0, 9], ['armsB', 0, 11], ['head', 0, 4]],
      ],
    },
  },
  // Summoner: a demon priest. Horns through a teal hood, gold eyes in a shadowed face, gold collar, sigil and hem, a gold trident that bursts into hellfire when it calls.
  summoner: {
    ramp: 'summoner',
    parts: {
      top: [
        '..o.......o...',
        '.oyo.....ovo..',
        '.ovoooooooouo.',
        '..o3444433o...',
        '.o344oooo32o..',
        '.o34oaaaao2o..',
        '.o33ocaaco2o..',
        '.o33oaaaao2o..',
        '.o3334obbo32o.',
        '.o3344bcb322o.',
        'o333444b4322o.',
        'o233444b33222o',
        'o233344b33222o',
        'o223333b22221o',
        'o22233b322211o',
        'obbbbbbbbbbbbo',
        '.oooooooooooo.',
      ],
      staff: ['c.c', 'c.c', 'bcb', '.b.', '.v.', '.u.', '.v.', '.u.', '.v.', '.u.', '.v.', '.o.'],
      staffUp: ['.ew.', 'ewwe', 'c.c.', 'c.c.', 'bcb.', '.b..', '.v..', '.u..', '.v..', '.u..', '.v..'],
      staffUp2: ['ew..', 'weew', 'c.c.', 'c.c.', 'bcb.', '.b..', '.v..', '.u..', '.v..', '.u..', '.v..'],
    },
    anims: {
      walk: [
        [['top', 0, 1], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 2]],
        [['top', 0, 1], ['staff', 11, 3]],
        [['top', 0, 1], ['staff', 11, 1]],
      ],
      tell: [
        [['top', 0, 1], ['staffUp', 10, 0]],
        [['top', 0, 1], ['staffUp2', 10, 0]],
      ],
    },
  },
};

export const ENEMY_DESIGNS = { sunken, crypt, caverns, forge, abyss, hell };
