// M7 art, theme, shake and audio config. Plain data: the one file to edit when tuning how the game
// looks and sounds. Decided before any art was drawn (see assets/ORIGINS.md for the style notes).
//
// STYLE: 2x pixel art. Every native pixel is a 2x2 block on screen, the tile is 32 px (16 native),
// outlines are one ink colour, every sprite faces the camera (3/4 top-down) except the player,
// who faces left or right. Enemy sprites may draw larger than their hitbox; collision never reads
// these numbers.
import { TILE } from './config.js';

export const SCALE = 2; // screen pixels per native art pixel
export const TILE_PX = TILE; // 32; a tile is 16x16 native pixels at SCALE 2

// ---------- palette ----------
// Colours are '#rrggbb' or '#rrggbbaa'. BASE is shared by both themes and never shifts. FANTASY and
// GOTHIC define the same token names; the game draws with a blend of the two (see THEME), which
// lerps every token, alpha included. A decal that exists only in one theme has alpha 00 in the
// other, so it fades in and out instead of popping.
export const PALETTE = {
  base: {
    ink: '#16111f', // outline of every sprite
    white: '#f6f1e4',
    black: '#07060a',
    shadow: '#00000059', // tile shadow under walls
  },
  fantasy: {
    // sprite extras shared by every creature
    eye: '#fff4a8', accent: '#f4c542', skin: '#f0c9a0',
    // creature ramps: 1 dark, 2 body, 3 light, 4 highlight
    player1: '#2b5f47', player2: '#3f8f66', player3: '#6cc48c', player4: '#b5ecc0',
    chaser1: '#7a1f2b', chaser2: '#b83a3a', chaser3: '#e8604f', chaser4: '#ff9d7d',
    shooter1: '#8a4a12', shooter2: '#d9892b', shooter3: '#f2b24d', shooter4: '#ffdc8f',
    swarmer1: '#8a7a12', swarmer2: '#d8d34a', swarmer3: '#f2ee7a', swarmer4: '#fffbb8',
    tank1: '#4a1414', tank2: '#7b2323', tank3: '#a83a3a', tank4: '#d9d4c8',
    summoner1: '#4a2a7a', summoner2: '#7a4ac0', summoner3: '#9a5be0', summoner4: '#d6b4ff',
    boss1: '#5a5f96', boss2: '#8e94cc', boss3: '#cfd3ff', boss4: '#ffffff',
    // projectiles and pickups
    bolt1: '#c98a1c', bolt2: '#ffd24d', bolt3: '#fff6c0',
    pellet1: '#c9621c', pellet2: '#ffa24d', pellet3: '#ffe0b0',
    lance1: '#3f86c9', lance2: '#9fd8ff', lance3: '#f0fbff',
    blade1: '#7a3fc9', blade2: '#d7a8ff', blade3: '#f6ecff',
    ebolt1: '#b02a10', ebolt2: '#ff7a3a', ebolt3: '#ffe0a0',
    orb1: '#2f8f3a', orb2: '#7fd36b', orb3: '#d4ffb8',
    // tiles
    floorA: '#33414c', floorB: '#566876', floorC: '#6b7f8d', floorD: '#485965',
    moss: '#6aa850e6', crack: '#05040800', blood: '#6a102000', bone: '#e8e0d000',
    wallA: '#3e342c', wallB: '#b09878', wallC: '#cdb592', wallD: '#8a7658',
    topA: '#2e2b38', topB: '#5a5568', topC: '#211f29', ivy: '#4f9a46e6',
    crate1: '#4d2f1c', crate2: '#85552f', crate3: '#b47b45', crate4: '#dba66a', band: '#6b7078',
    // room obstacles: stone, books, candle flames
    stone1: '#4a5260', stone2: '#6b7584', stone3: '#8e99a8', stone4: '#b5bfcc',
    book1: '#b83a3a', book2: '#3a62b8', book3: '#3f9a4a', flame1: '#ff9a30', flame2: '#ffe070',
    // organic and metal clutter: bone, mushroom cap, slime, leaves, iron
    bone1: '#8a8070', bone2: '#c9c0a8', bone3: '#efe8d4', cap1: '#a82e2e', cap2: '#e0503e',
    ooze1: '#2f7a3a', ooze2: '#58b84a', ooze3: '#b4f0a0', leaf1: '#2a5e34', leaf2: '#4a9444', leaf3: '#8fd066',
    iron1: '#2e323c', iron2: '#5a6270', iron3: '#9aa4b4',
    stair1: '#2a2f38', stair2: '#4b5360', stair3: '#6c7686', stairLock: '#8a8f99', glow1: '#2f9ed0', glow2: '#7fe3ff', glow3: '#e6fbff',
    // ui
    uiRed: '#e04848', uiRed2: '#ff9a8a', uiBlue: '#4f9bf0', uiBlue2: '#a8d4ff', uiGold: '#f4c542', uiGold2: '#fff0a8',
    uiGreen: '#58b84a', uiGreen2: '#b4f0a0', uiPurple: '#9a5be0', uiPurple2: '#dcc0ff',
    uiGrey1: '#2a2a36', uiGrey2: '#5a5a70', uiGrey3: '#9a9ab0', uiGrey4: '#d8d8e8',
    panel: '#1a1a28', panelEdge: '#8fa0ff', cursor: '#ff5a5a', hazard: '#ff4646', hazard2: '#ff9a50', rune: '#c490ff',
    flashHurt: '#ff6a6a', hudText: '#ffffff',
  },
  gothic: {
    eye: '#ff3a3a', accent: '#c8d0dc', skin: '#b5a090',
    player1: '#1f3340', player2: '#31505f', player3: '#58808f', player4: '#9ec0cc',
    chaser1: '#4a0e16', chaser2: '#80182a', chaser3: '#b02a40', chaser4: '#e0566a',
    shooter1: '#43240e', shooter2: '#8a4a1e', shooter3: '#b86a2c', shooter4: '#e0924a',
    swarmer1: '#3e3a10', swarmer2: '#807c26', swarmer3: '#aaa640', swarmer4: '#d8d476',
    tank1: '#240a0e', tank2: '#44121a', tank3: '#6a2432', tank4: '#a89ea8',
    summoner1: '#241440', summoner2: '#472878', summoner3: '#7648a8', summoner4: '#b88ae8',
    boss1: '#3c3850', boss2: '#6c6682', boss3: '#aaa2ba', boss4: '#e8e0ec',
    bolt1: '#7a8a6a', bolt2: '#c8e0b0', bolt3: '#f4ffe8',
    pellet1: '#8a4a3a', pellet2: '#d8805a', pellet3: '#ffd8c0',
    lance1: '#4a6a9a', lance2: '#a8c8f0', lance3: '#eef6ff',
    blade1: '#5a2a9a', blade2: '#b888f0', blade3: '#f0e4ff',
    ebolt1: '#8a0a20', ebolt2: '#e02a40', ebolt3: '#ffb0a8',
    orb1: '#2a6a6a', orb2: '#58c8b8', orb3: '#c8fff0',
    floorA: '#120f1a', floorB: '#2c2740', floorC: '#3a3452', floorD: '#211d30',
    moss: '#6aa85000', crack: '#050408e6', blood: '#6a1020d0', bone: '#9a9080a0',
    wallA: '#0a0810', wallB: '#625b7e', wallC: '#7a7298', wallD: '#3c3752',
    topA: '#0a0810', topB: '#2e2840', topC: '#050408', ivy: '#4f9a4600',
    crate1: '#0c0a10', crate2: '#27232f', crate3: '#3a3546', crate4: '#585366', band: '#7a2030',
    stone1: '#1c1828', stone2: '#403a58', stone3: '#5a5378', stone4: '#7a7298',
    book1: '#7a1f2e', book2: '#2e3f78', book3: '#2e6a58', flame1: '#b060f0', flame2: '#f0d0ff',
    bone1: '#6a6458', bone2: '#a8a090', bone3: '#d0c8b8', cap1: '#5a2a8a', cap2: '#9a5ae0',
    ooze1: '#2a4a52', ooze2: '#4a8a82', ooze3: '#a0e0d0', leaf1: '#2a2630', leaf2: '#4a3e3a', leaf3: '#7a6a58',
    iron1: '#1c1e28', iron2: '#40465a', iron3: '#7a8298',
    stair1: '#100e16', stair2: '#262230', stair3: '#3c3848', stairLock: '#5a4048', glow1: '#6a2ab0', glow2: '#b07aff', glow3: '#f0e0ff',
    uiRed: '#c02840', uiRed2: '#f08090', uiBlue: '#5a78c0', uiBlue2: '#a8bce8', uiGold: '#c8b070', uiGold2: '#f0e4b0',
    uiGreen: '#4a9a7a', uiGreen2: '#a8e0c8', uiPurple: '#8a50c0', uiPurple2: '#d0b0f0',
    uiGrey1: '#16141e', uiGrey2: '#464256', uiGrey3: '#8a869a', uiGrey4: '#cac6da',
    panel: '#0e0c16', panelEdge: '#8a4a5a', cursor: '#e83a50', hazard: '#d02040', hazard2: '#ff6a50', rune: '#e05a8a',
    flashHurt: '#ff4a5a', hudText: '#ece4ea',
  },
};

// ---------- sprite sizes (native pixels; drawn size is size x SCALE) ----------
// Hitboxes are in config.js and enemies.config.js and are never changed by art. Enemy sprites are
// at most (hitbox + 8) px wide so a bullet never visibly passes through a body.
export const SPRITE_SIZE = {
  player: { w: 12, h: 14 }, // 24x28 px, hitbox 20
  chaser: { w: 12, h: 12 }, // 24x24, hitbox 20
  shooter: { w: 12, h: 12 }, // 24x24, hitbox 18
  swarmer: { w: 8, h: 8 }, // 16x16, hitbox 12
  tank: { w: 14, h: 14 }, // 28x28, hitbox 28
  summoner: { w: 12, h: 14 }, // 24x28, hitbox 22
  boss: { w: 18, h: 18 }, // 36x36, hitbox 30
};

// ---------- animation ----------
// frames: frames per loop; fps: frames per second. Time comes from game.time, so a pause freezes it.
export const ANIM = {
  playerWalk: { frames: 4, fps: 9 },
  playerIdle: { frames: 2, fps: 2 },
  enemyWalk: { frames: 4, fps: 6 },
  swarmerFlap: { frames: 2, fps: 12 },
  boss: { frames: 4, fps: 5 },
  orb: { frames: 4, fps: 8 },
  bolt: { frames: 2, fps: 10 },
  blade: { frames: 4, fps: 16 },
  stairsOpen: { frames: 4, fps: 6 },
  spark: { frames: 4, time: 0.16 }, // hit spark effect, seconds
  puff: { frames: 6, time: 0.36 }, // death puff effect, seconds
};

// ---------- theme shift ----------
// blend 0 = classic fantasy, 1 = gothic. The blend is a smoothstep of
//   progress = max(0, (clockTime - timeStart) / (timeFull - timeStart)) + (floor - 1) * perFloor
// clamped to 0..1. clockTime is the run clock (src/game.js), so the shift is smooth in time; each
// floor deeper adds `perFloor`, so a deep floor starts partly gothic and the shift finishes sooner.
// Floor 1 at 0:00 is pure fantasy; 6:00 gives about 0.5, 8:00 about 0.87 on floor 1. Colours are
// cached in `steps` discrete levels (a step is 1/steps of the way, far below what an eye resolves).
export const THEME = {
  timeStart: 120, // s of run clock where the shift begins
  timeFull: 600, // s where it completes on floor 1 (the 10:00 soft cap)
  perFloor: 0.12, // progress added by each floor below the first
  steps: 24, // cached palette levels
  vignette: 0.55, // gothic vignette strength at blend 1 (0 disables)
};

// ---------- screen shake and hit flashes ----------
// trauma (0..1) is added by events, decays linearly, and the offset is trauma^2 * maxOffset px in
// a random direction. `scale` multiplies everything: set it to 0 to switch shake off. Shake only
// translates the world drawing; the camera, mouse, aim and the stairs arrow never see it.
export const SHAKE = {
  scale: 1,
  maxOffset: 5, // px at full trauma and scale 1
  decay: 1.8, // trauma lost per second
  events: { hurt: 0.55, slam: 0.4, bossdeath: 0.9, bossroar: 0.5, kill: 0.04, bigkill: 0.12 },
};
export const FLASH = {
  playerHurt: 0.7, // peak alpha of the red edge flash at the instant of a hit (fades with iframes)
};

// ---------- audio ----------
// Everything is synthesised at runtime with WebAudio (src/audio.js). No sample files.
export const AUDIO = {
  master: 0.8,
  music: 0.5,
  sfx: 0.9,
  bpm: 132,
  musicLayerFloor: 0.02, // a music layer below this gain schedules no notes
  pauseDuck: 0, // music gain while paused (0 = silent; the sequencer also stops)
  maxVoices: 28, // sfx voices alive at once; extra sounds are dropped
  minGap: { shoot: 0.07, hit: 0.035, kill: 0.04, pickup: 0.04, orbdrop: 0.04, ebolt: 0.08 }, // seconds between repeats
};
