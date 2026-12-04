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
// Colours are '#rrggbb' or '#rrggbbaa'. BASE is shared by every theme. FANTASY and GOTHIC define the
// same token names and are the two complete sets a theme starts from (see THEMES). A decal or
// pattern that belongs to one set only has alpha 00 in the other, so it does not draw there.
//
// Ramps run 1 (darkest) to 5 (highlight) and shift hue as they go: shadows lean toward blue and
// purple, lights toward yellow (fantasy, warm torchlight) or toward pale lavender (gothic, cold
// moonlight). Token families:
//   creature ramps `<name>1..5` plus a second material `<name>B1..3`
//   shared materials: skin, bone, iron, gold, leather, wood, stone, cloth, magic, flame
//   tiles: fl* floor fill, f* fantasy-only floor pattern, g* gothic-only floor pattern,
//          wl* wall face fill, fw* / gw* theme-only brickwork, top* and rim* wall tops
//   decals that live in one theme only: moss, grass, pebble (fantasy); crack, blood, web, skull (gothic)
export const PALETTE = {
  base: {
    white: '#f6f1e4',
    black: '#07060a',
    shadow: '#05030a66', // soft shadow: under creatures and in the lee of walls
    shadow2: '#05030a38', // the fading edge of a shadow
  },
  fantasy: {
    ink: '#140f1c', // outline of every sprite (blacker in gothic, so outlines hold on the dark floor)
    // ----- creature extras -----
    eyeW: '#f6f1e4', eyeP: '#1e1630', // eye white and pupil (gothic: a red glow with a hot core)
    sclera1: '#c8bca8', sclera2: '#fff6e4', iris1: '#1a6a74', iris2: '#46c4b4', // the gazer's great eye
    accent: '#f4c542',
    skin1: '#9a5848', skin2: '#d89474', skin3: '#ffd0a4',
    hair1: '#3a1c18', hair2: '#6e3622', hair3: '#a85a30', // the player's hair
    // ----- creatures: ramps 1..5 and a second material B1..3 -----
    player1: '#15303a', player2: '#1d5444', player3: '#2c824c', player4: '#5cb456', player5: '#b0e07a',
    playerB1: '#3a2224', playerB2: '#6c4032', playerB3: '#a26a44', // leather: boots, belt, staff
    chaser1: '#2c0e2a', chaser2: '#661630', chaser3: '#a62834', chaser4: '#de4e38', chaser5: '#ff985a',
    chaserB1: '#6e5248', chaserB2: '#bea482', chaserB3: '#f2e4c0', // horns and claws
    shooter1: '#3c1822', shooter2: '#823822', shooter3: '#c66224', shooter4: '#f09a32', shooter5: '#ffd478',
    shooterB1: '#481a3c', shooterB2: '#8a3058', shooterB3: '#d26c7c', // tentacles and mouth
    swarmer1: '#3a2410', swarmer2: '#8a6210', swarmer3: '#d2aa18', swarmer4: '#f6dc40', swarmer5: '#fff7a8',
    swarmerB1: '#2a1a28', swarmerB2: '#88b8dc', swarmerB3: '#d8f0ffa8', // stripes, wing edge, wing
    tank1: '#28101c', tank2: '#521a28', tank3: '#823030', tank4: '#b0503c', tank5: '#da8a60',
    tankB1: '#2a2d3e', tankB2: '#555c74', tankB3: '#9aa4bc', // armour plates
    summoner1: '#1c0e38', summoner2: '#401c7c', summoner3: '#6034a6', summoner4: '#8e58dc', summoner5: '#c49aff',
    summonerB1: '#1a3a3a', summonerB2: '#2e9a6a', summonerB3: '#9cf0b0', // the hood's shade and the green witchfire
    boss1: '#1a1834', boss2: '#333866', boss3: '#55629a', boss4: '#889ccc', boss5: '#d4e2ff',
    bossB1: '#360c28', bossB2: '#781a3a', bossB3: '#b8344a', // cape
    // ----- shared materials -----
    bone1: '#7e6a58', bone2: '#c4ae8c', bone3: '#f2e6c4',
    iron1: '#2a2d3e', iron2: '#555c74', iron3: '#9aa4bc',
    gold1: '#7a4418', gold2: '#d29028', gold3: '#ffe27a',
    wood1: '#2e1a1c', wood2: '#5a3424', wood3: '#8a5634', wood4: '#b8804a',
    stone1: '#2c2f40', stone2: '#4c5266', stone3: '#717a90', stone4: '#a2acc0',
    cloth1: '#3a0e2a', cloth2: '#7e1c34', cloth3: '#c03a44',
    magic1: '#1e5a8a', magic2: '#4ab4e8', magic3: '#d2f6ff',
    flame1: '#c8401c', flame2: '#ff9a30', flame3: '#ffe878',
    book1: '#a83434', book2: '#345aa8', book3: '#3a8a46',
    cap1: '#6a1426', cap2: '#b82e30', cap3: '#ec6a4a', // mushroom caps
    ooze1: '#1e5a3a', ooze2: '#3e9a48', ooze3: '#9ce880',
    leaf1: '#1a3a30', leaf2: '#2e6a3a', leaf3: '#5aa44a',
    // ----- projectiles and pickups -----
    bolt1: '#c06818', bolt2: '#ffc23d', bolt3: '#fff6c8',
    pellet1: '#b8501a', pellet2: '#ff9a40', pellet3: '#ffe2b4',
    lance1: '#2e70b8', lance2: '#8ad0ff', lance3: '#f0fbff',
    blade1: '#6a32b8', blade2: '#c49af8', blade3: '#f6ecff',
    ebolt1: '#a0200e', ebolt2: '#ff6a2e', ebolt3: '#ffe09a',
    orb1: '#1e7a46', orb2: '#5ed06a', orb3: '#d4ffb8',
    // ----- floor -----
    fl1: '#262b3c', fl2: '#323a4e', fl3: '#3c4559', fl4: '#465168', fl5: '#58657e',
    fSeam: '#272d3e', fDark: '#363e52', fLite: '#465068', fHi: '#5a6682', // fantasy flagstones
    gSeam: '#0a080e00', gDark: '#16131e00', gLite: '#2a253a00', gHi: '#3c354e00', // gothic slabs
    moss: '#4e8a3ae0', moss2: '#7ab84ad8', grass: '#5aa244e8', pebble: '#6c7890', // fantasy decals
    crack: '#05040800', blood: '#5a0e1e00', blood2: '#8a1a2a00', web: '#d8d4e800', skull: '#cfc6b400', // gothic decals
    // ----- walls -----
    wl1: '#2e1e26', wl2: '#6e4a3e', wl3: '#9c704c', wl4: '#c49464', wl5: '#e6c08a', // face fill
    fw1: '#3a2628', fw2: '#7e563e', fw3: '#c8996a', // fantasy bricks: mortar, shade, light
    gw1: '#0c0a1200', gw2: '#24203400', gw3: '#7a74a000', // gothic ashlar: joint, shade, light
    top1: '#16121a', top2: '#1e1a24', top3: '#2a2430', // the dark cap of a wall
    rim1: '#5e4232', rim2: '#a8784e', rim3: '#dcac72', // the lit edge where the cap meets the floor
    ivy: '#3e8a3ae8', ivy2: '#6ab450e0', torch: '#ffb040', torch2: '#fff0a0',
    // ----- stairs -----
    stair1: '#0a0910', stair2: '#1c1f2c', stair3: '#30364a', stair4: '#4a5470', stairLock: '#8a90a4',
    glow1: '#2a8ed0', glow2: '#78e0ff', glow3: '#e6fbff',
    // ----- ui -----
    uiRed0: '#7a1a2e', uiBlue0: '#1e3a8a', uiGold0: '#8a4a14', uiGreen0: '#1e5a32', uiPurple0: '#3e1e7a',
    uiRed: '#d83c44', uiRed2: '#ff8a7a', uiBlue: '#3e8ae8', uiBlue2: '#a0d0ff', uiGold: '#e8a830', uiGold2: '#fff0a0',
    uiGreen: '#4aae46', uiGreen2: '#b0f09a', uiPurple: '#8a4ad8', uiPurple2: '#dcc0ff',
    uiGrey1: '#262634', uiGrey2: '#545468', uiGrey3: '#9494ac', uiGrey4: '#dcdcec',
    panel: '#1a1828', panel2: '#24223a', panelEdge: '#8a6a4a', panelEdge2: '#d8b078',
    cursor: '#ff5a5a', hazard: '#ff4646', hazard2: '#ffa050', rune: '#c490ff',
    flashHurt: '#ff6a6a', hudText: '#ffffff',
    // ----- minimap and full map (src/minimap.js): fog tiles, markers -----
    mapBg: '#0a0812c4', mapFloor: '#8c7f66', mapWall: '#3c3452', mapProp: '#5e5040',
    mapPlayer: '#fff3b0', mapEnemy: '#ff4a3a', mapBoss: '#ffb020',
  },
  gothic: {
    ink: '#040208',
    eyeW: '#ff2e3a', eyeP: '#ffe0b0',
    sclera1: '#9a9068', sclera2: '#d8cc98', iris1: '#9a0c1c', iris2: '#ff3a44',
    accent: '#c8d0dc',
    skin1: '#5e4a52', skin2: '#a8908e', skin3: '#dacac2',
    hair1: '#2a1e28', hair2: '#4c3a42', hair3: '#7e6468',
    player1: '#0e1c26', player2: '#1e4048', player3: '#306c70', player4: '#56a29e', player5: '#a8e0d2',
    playerB1: '#1a1418', playerB2: '#3a2c2c', playerB3: '#62504a',
    chaser1: '#1c0716', chaser2: '#561232', chaser3: '#8c1e48', chaser4: '#c0345e', chaser5: '#ee7092',
    chaserB1: '#3e3a3a', chaserB2: '#8a8480', chaserB3: '#d4ccc0',
    shooter1: '#221218', shooter2: '#5e3222', shooter3: '#9a5a30', shooter4: '#c88a48', shooter5: '#eec27e',
    shooterB1: '#24101e', shooterB2: '#542642', shooterB3: '#8c4e70',
    swarmer1: '#1a180a', swarmer2: '#46421a', swarmer3: '#7c782a', swarmer4: '#aca644', swarmer5: '#dcd884',
    swarmerB1: '#100c12', swarmerB2: '#6a6480', swarmerB3: '#b0a8c070',
    tank1: '#14060e', tank2: '#3e1220', tank3: '#682234', tank4: '#9a3a42', tank5: '#c46a62',
    tankB1: '#1a1a26', tankB2: '#4c4e68', tankB3: '#9094ae',
    summoner1: '#0e0a1e', summoner2: '#2e1a58', summoner3: '#4e2e8a', summoner4: '#7a50c0', summoner5: '#b290f0',
    summonerB1: '#0e1a22', summonerB2: '#2aa894', summonerB3: '#b0fff0',
    boss1: '#120e16', boss2: '#2c2632', boss3: '#4e4656', boss4: '#827888', boss5: '#d0c8d4',
    bossB1: '#16060e', bossB2: '#3a0e1e', bossB3: '#66182e',
    bone1: '#504a48', bone2: '#9a9288', bone3: '#d8d0c0',
    iron1: '#141420', iron2: '#383a4c', iron3: '#767a90',
    gold1: '#3a2c20', gold2: '#7e6a48', gold3: '#c4b080',
    wood1: '#160e12', wood2: '#36262a', wood3: '#564038', wood4: '#806456',
    stone1: '#1a1626', stone2: '#3a344e', stone3: '#5c5476', stone4: '#8e86ac',
    cloth1: '#16060e', cloth2: '#3e0c1c', cloth3: '#6a1428',
    magic1: '#3a1a7a', magic2: '#9a5ae8', magic3: '#f0dcff',
    flame1: '#5a2aa8', flame2: '#a86af0', flame3: '#f0d8ff',
    book1: '#5e1626', book2: '#222e5e', book3: '#1e4a40',
    cap1: '#2a1446', cap2: '#5a2a8a', cap3: '#9a62d8',
    ooze1: '#1a3238', ooze2: '#2e6262', ooze3: '#8ad0bc',
    leaf1: '#16121a', leaf2: '#30262a', leaf3: '#584a40',
    bolt1: '#4e7a52', bolt2: '#b4ecaa', bolt3: '#f2fff0',
    pellet1: '#7a3a34', pellet2: '#d87c5a', pellet3: '#ffdcc4',
    lance1: '#3a5a92', lance2: '#a0c4f0', lance3: '#eef6ff',
    blade1: '#4e2490', blade2: '#b084f0', blade3: '#f0e4ff',
    ebolt1: '#7a0a1e', ebolt2: '#e02a40', ebolt3: '#ffb0a8',
    orb1: '#1e5a5e', orb2: '#4ec4b4', orb3: '#c8fff0',
    fl1: '#14111e', fl2: '#1e1a2a', fl3: '#28223a', fl4: '#322b46', fl5: '#423a5a',
    fSeam: '#272d3e00', fDark: '#363e5200', fLite: '#46506800', fHi: '#5a668200',
    gSeam: '#0c0a12ff', gDark: '#1f1b2cff', gLite: '#2f2a42ff', gHi: '#3b3452ff',
    moss: '#4e8a3a00', moss2: '#7ab84a00', grass: '#5aa24400', pebble: '#2e2a3c',
    crack: '#050408f0', blood: '#4a0a18d0', blood2: '#7a1424c8', web: '#c8c4dc60', skull: '#aaa290',
    wl1: '#0a0810', wl2: '#2a2642', wl3: '#443e60', wl4: '#5e5882', wl5: '#857ea6',
    fw1: '#3a262800', fw2: '#7e563e00', fw3: '#c8996a00',
    gw1: '#0c0a14ff', gw2: '#2c2844ff', gw3: '#7a74a2ff',
    top1: '#07060b', top2: '#0e0c14', top3: '#16131e',
    rim1: '#2a2640', rim2: '#4e486a', rim3: '#787198',
    ivy: '#3e8a3a00', ivy2: '#6ab45000', torch: '#a060ff', torch2: '#f0d8ff',
    stair1: '#040307', stair2: '#100e18', stair3: '#1e1a2c', stair4: '#2e2942', stairLock: '#5e4a56',
    glow1: '#6a2ab0', glow2: '#b07aff', glow3: '#f0e0ff',
    uiRed0: '#5a0e20', uiBlue0: '#1e2a5a', uiGold0: '#5a4628', uiGreen0: '#1a4a3a', uiPurple0: '#2e1650',
    uiRed: '#b8243c', uiRed2: '#f0808e', uiBlue: '#5272b8', uiBlue2: '#a8bce8', uiGold: '#b89a5c', uiGold2: '#f0e4b0',
    uiGreen: '#4a9a7a', uiGreen2: '#a8e0c8', uiPurple: '#7e48b8', uiPurple2: '#d0b0f0',
    uiGrey1: '#14121c', uiGrey2: '#423e52', uiGrey3: '#86829a', uiGrey4: '#cac6da',
    panel: '#0e0c16', panel2: '#171422', panelEdge: '#4e3a4a', panelEdge2: '#9a7088',
    cursor: '#e83a50', hazard: '#d02040', hazard2: '#ff6a50', rune: '#e05a8a',
    flashHurt: '#ff4a5a', hudText: '#ece4ea',
    mapBg: '#05040ac4', mapFloor: '#5a546e', mapWall: '#1e1a2c', mapProp: '#3e3446',
    mapPlayer: '#e4ecff', mapEnemy: '#ff2a4a', mapBoss: '#ff6a8a',
  },
};

// ---------- sprite sizes (native pixels; drawn size is size x SCALE) ----------
// Hitboxes are in config.js and enemies.config.js and are never changed by art. A sprite is at most
// (hitbox + 8) px wide so a bullet never visibly passes through a body; it may be up to (hitbox + 16)
// px tall, because in the 3/4 view heads, horns and crowns rise above the body. Every creature rect
// in the atlas has one extra native row at the bottom for its soft ground shadow.
export const SPRITE_SIZE = {
  player: { w: 14, h: 16 }, // 28x32 px, hitbox 20
  mage: { w: 14, h: 16 }, // the hooded mage: kept for a future character select, not drawn yet
  chaser: { w: 14, h: 16 }, // 28x32, hitbox 20
  shooter: { w: 12, h: 15 }, // 24x30, hitbox 18
  swarmer: { w: 10, h: 10 }, // 20x20, hitbox 12
  tank: { w: 18, h: 17 }, // 36x34, hitbox 28
  summoner: { w: 14, h: 18 }, // 28x36, hitbox 22
  boss: { w: 18, h: 22 }, // 36x44, hitbox 30
};

// A soft ground shadow under every creature (baked into the atlas, no draw cost). Set false to drop it.
export const CREATURE_SHADOW = true;

// ---------- animation ----------
// frames: frames per loop; fps: frames per second. Time comes from game.time, so a pause freezes it.
// CREATURE_ANIM lists each creature's loops: `walk` while moving, `idle` while standing (player),
// `tell` while an attack winds up (the telegraph pose). The frame counts match the grids in
// src/art/data.js (a test checks it).
export const CREATURE_ANIM = {
  player: { walk: { frames: 4, fps: 9 }, idle: { frames: 2, fps: 2 } },
  mage: { walk: { frames: 4, fps: 9 }, idle: { frames: 2, fps: 2 } },
  chaser: { walk: { frames: 4, fps: 10 } },
  shooter: { walk: { frames: 4, fps: 5 }, tell: { frames: 2, fps: 10 } },
  swarmer: { walk: { frames: 4, fps: 18 } },
  tank: { walk: { frames: 4, fps: 5 }, tell: { frames: 2, fps: 12 } },
  summoner: { walk: { frames: 4, fps: 4 }, tell: { frames: 2, fps: 8 } },
  boss: { walk: { frames: 4, fps: 5 }, tell: { frames: 2, fps: 6 } },
};
export const ANIM = {
  orb: { frames: 4, fps: 8 },
  bolt: { frames: 2, fps: 10 },
  blade: { frames: 4, fps: 16 },
  stairsOpen: { frames: 4, fps: 6 },
  spark: { frames: 4, time: 0.16 }, // hit spark effect, seconds
  puff: { frames: 6, time: 0.36 }, // death puff effect, seconds
};

// ---------- themes ----------
// Every floor has one theme (src/theme.js). A theme names the token set it starts from (`base`:
// PALETTE.fantasy or PALETTE.gothic, which hold every token) and overrides any token in `colors`.
// The atlas is built once per theme (src/art/sheet.js); the look never blends between themes and
// changes only at full black during a floor change. The run clock and overtime never change it.
// `vignette` is the dark edge strength (0 to 1, 0 off) in `vignetteColor` (r, g, b); `music` names a
// variant in src/audio.js; `props` names the theme's clutter set in src/art/props.js (PROP_SETS). A theme marked `standIn` has no art or music of its own yet and borrows
// its base (T3 to T5 in MILESTONES.md draw them).
export const THEMES = {
  keep: { name: 'KEEP', base: 'fantasy', colors: {}, vignette: 0, vignetteColor: [8, 2, 14], music: 'keep', props: 'keep' },
  sunken: { name: 'SUNKEN HALLS', base: 'fantasy', colors: {}, vignette: 0, vignetteColor: [8, 2, 14], music: 'keep', props: 'keep', standIn: true },
  crypt: { name: 'CRYPT', base: 'gothic', colors: {}, vignette: 0.55, vignetteColor: [8, 2, 14], music: 'crypt', props: 'crypt' },
  caverns: { name: 'FUNGAL CAVERNS', base: 'gothic', colors: {}, vignette: 0.55, vignetteColor: [8, 2, 14], music: 'crypt', props: 'crypt', standIn: true },
  forge: { name: 'EMBER FORGE', base: 'fantasy', colors: {}, vignette: 0, vignetteColor: [8, 2, 14], music: 'keep', props: 'keep', standIn: true },
  abyss: { name: 'THE ABYSS', base: 'gothic', colors: {}, vignette: 0.55, vignetteColor: [8, 2, 14], music: 'crypt', props: 'crypt', standIn: true },
  hell: { name: 'HELL', base: 'gothic', colors: {}, vignette: 0.55, vignetteColor: [8, 2, 14], music: 'crypt', props: 'crypt', standIn: true },
};
// Floor n wears FLOOR_THEMES[n - 1]; every floor past the end wears the last one (Endless Depths).
export const FLOOR_THEMES = ['keep', 'sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell'];
// Old `?theme=` names, kept so existing links and scripts still work.
export const THEME_ALIASES = { fantasy: 'keep', gothic: 'crypt' };

// ---------- overtime cue ----------
// At the 10:00 soft cap a faint red pulse breathes along the screen edge and the music gains a step
// of intensity. It never changes the floor's look (the base theme stays), is draw-only (aim and
// collision never read it) and starts once. Each strength is 0 to 1; 0 switches that part off.
export const OVERTIME_CUE = {
  vignette: 0.22, // peak alpha of the red edge image (the hit-flash image); the centre of the screen stays clear
  pulseHz: 0.7, // pulses per second
  music: 0.6, // strength of the extra music layer (off-beat kick, hats, low drone)
  rampSeconds: 2, // fade-in after overtime begins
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
