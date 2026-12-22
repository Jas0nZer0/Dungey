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
    hag1: '#0a1f26', hag2: '#17454c', hag3: '#2a7274', hag4: '#5ab0a4', hag5: '#b8ecd8', // the Sea Hag (T7): teal robes and sea-green skin
    hagB1: '#2a1040', hagB2: '#5a2a82', hagB3: '#a860c8', // her hair and tentacles
    lich1: '#0e121a', lich2: '#1e2634', lich3: '#34425a', lich4: '#58687e', lich5: '#96a8bc', // the Crypt Lich (T7): black-blue robes
    lichB1: '#0a2c1c', lichB2: '#28be64', lichB3: '#78ffaa', // his soul-fire
    mcap1: '#2a0e1e', mcap2: '#5a1a34', mcap3: '#93304a', mcap4: '#cc5a5e', mcap5: '#f2a08a', mcapB1: '#4a3a2c', mcapB2: '#9a8462', mcapB3: '#e2cf9e', mcapG: '#aaf050', // the Mother Cap (T7): cap, stalk and her glow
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
    // T3 theme-only decals, alpha 00 in both base sets: Sunken Halls (puddles, algae, drips, barnacles)
    // and Fungal Caverns (glowing caps and stems, spores, roots). Only those themes set them.
    pud1: '#00000000', pud2: '#00000000', alg1: '#00000000', alg2: '#00000000', drp: '#00000000', brn1: '#00000000', brn2: '#00000000',
    gcap1: '#00000000', gcap2: '#00000000', gstem: '#00000000', spore: '#00000000', root1: '#00000000', root2: '#00000000',
    // T4 theme-only tokens, alpha 00 in both base sets: Ember Forge (lava in the joints and cracks, soot, slag)
    // and The Abyss (the void glowing through gaps and cracks). Only those themes set them.
    lava1: '#00000000', lava2: '#00000000', lava3: '#00000000', soot: '#00000000', slag1: '#00000000', slag2: '#00000000',
    void1: '#00000000', void2: '#00000000', void3: '#00000000',
    // T5 theme-only tokens, alpha 00 in both base sets: Hell (sulphur fire in the brimstone cracks, sulphur
    // crust, scorch). Only Hell sets them.
    sulf1: '#00000000', sulf2: '#00000000', sulf3: '#00000000', brim1: '#00000000', brim2: '#00000000', ash: '#00000000',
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
    hag1: '#0a1f26', hag2: '#17454c', hag3: '#2a7274', hag4: '#5ab0a4', hag5: '#b8ecd8',
    hagB1: '#2a1040', hagB2: '#5a2a82', hagB3: '#a860c8',
    lich1: '#0e121a', lich2: '#1e2634', lich3: '#34425a', lich4: '#58687e', lich5: '#96a8bc',
    lichB1: '#0a2c1c', lichB2: '#28be64', lichB3: '#78ffaa',
    mcap1: '#2a0e1e', mcap2: '#5a1a34', mcap3: '#93304a', mcap4: '#cc5a5e', mcap5: '#f2a08a', mcapB1: '#4a3a2c', mcapB2: '#9a8462', mcapB3: '#e2cf9e', mcapG: '#aaf050', // the Mother Cap (T7): cap, stalk and her glow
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
    pud1: '#00000000', pud2: '#00000000', alg1: '#00000000', alg2: '#00000000', drp: '#00000000', brn1: '#00000000', brn2: '#00000000',
    gcap1: '#00000000', gcap2: '#00000000', gstem: '#00000000', spore: '#00000000', root1: '#00000000', root2: '#00000000',
    lava1: '#00000000', lava2: '#00000000', lava3: '#00000000', soot: '#00000000', slag1: '#00000000', slag2: '#00000000',
    void1: '#00000000', void2: '#00000000', void3: '#00000000',
    sulf1: '#00000000', sulf2: '#00000000', sulf3: '#00000000', brim1: '#00000000', brim2: '#00000000', ash: '#00000000',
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
  boss: { w: 18, h: 22 }, // 36x44, hitbox 30 (the old walking boss; the arena bosses are `big`)
};

// T7: the arena bosses are rigs (src/art/bosses.js, src/bossrig.js): parts moved and turned at draw time. Each part has a fixed
// atlas slot (native pixels, x2 on the sheet; a design's part grid is padded into it), so every theme's boss shares one layout.
// The assembled boss is 44x48 native = 88x96 px (about three times a regular mob), hitbox 80 px.
export const BOSS_SLOTS = {
  body: { w: 80, h: 100 }, offhand: { w: 20, h: 54 }, weapon: { w: 20, h: 92 }, legs0: { w: 24, h: 12 }, legs1: { w: 24, h: 12 }, legs2: { w: 24, h: 12 },
  cap: { w: 108, h: 50 }, face0: { w: 40, h: 30 }, face1: { w: 40, h: 30 }, face2: { w: 40, h: 30 }, // the Mother Cap's cap, which moves on its own, and her faces (scowl, shut, roar)
  hand0: { w: 48, h: 60 }, hand1: { w: 48, h: 60 }, hand2: { w: 48, h: 60 }, hand3: { w: 48, h: 60 }, hand4: { w: 48, h: 60 }, // the lich's grave hand rising out of the floor (the rest of the designs leave them blank)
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
// variant in src/audio.js; `props` names the theme's clutter set in src/art/props.js (PROP_SETS); `tiles` names
// its floor, decal and wall-face set in src/art/data.js (TILE_SETS; 'classic' when unset, as Keep and Crypt). A
// theme marked `standIn` has no art or music of its own and borrows its base; since T5 no theme is one.
export const THEMES = {
  keep: { name: 'KEEP', base: 'fantasy', colors: {}, vignette: 0, vignetteColor: [8, 2, 14], music: 'keep', props: 'keep' },
  sunken: {
    name: 'SUNKEN HALLS', base: 'fantasy', tiles: 'sunken', props: 'sunken', music: 'sunken', vignette: 0.3, vignetteColor: [2, 12, 14],
    colors: {
      // T3 Sunken Halls: teal and green wet stone, worn square tiles, green-stained bricks, puddles,
      // algae, drips and barnacles; waterlogged wood, rusted iron, kelp, a green lantern flame.
      ink: '#08141a',
      fl1: '#10302c', fl2: '#17403a', fl3: '#1f5046', fl4: '#286052', fl5: '#347060',
      fSeam: '#0a2420', fDark: '#18443a', fLite: '#30685a', fHi: '#8ad0b8',
      pud1: '#0c2c3cd8', pud2: '#5a9cb0e0', alg1: '#2e6e36e0', alg2: '#5ea43ee0', drp: '#9adcd8c8', brn1: '#76887e', brn2: '#c4ccb8',
      moss: '#2e6e36e0', moss2: '#5ea43ed8', grass: '#4a9a46e0', pebble: '#4e6a66', web: '#9adcd850', crack: '#06121480',
      wl1: '#0c1a1a', wl2: '#24403a', wl3: '#3c6254', wl4: '#58846c', wl5: '#82aa8a',
      fw1: '#12261f', fw2: '#2e5044', fw3: '#5e8e74',
      top1: '#07110f', top2: '#0d1916', top3: '#152420',
      rim1: '#1e3a34', rim2: '#3e6c5a', rim3: '#70a68e',
      torch: '#5ae0a8', torch2: '#dcfff0', ivy: '#2e6e36e0', ivy2: '#5ea43ee0',
      wood1: '#161714', wood2: '#353225', wood3: '#575034', wood4: '#7c7350',
      stone1: '#16262a', stone2: '#304648', stone3: '#4e6c6a', stone4: '#82a29c',
      iron1: '#2a1c18', iron2: '#6a4230', iron3: '#a8744a',
      leaf1: '#0c2a22', leaf2: '#1c5c3a', leaf3: '#3ea05a',
      ooze1: '#0c3646', ooze2: '#1c6c7c', ooze3: '#82d4dc',
      cap1: '#6a2434', cap2: '#c25a58', cap3: '#f4a48a',
      flame1: '#1a8a66', flame2: '#5ae0a8', flame3: '#e0fff0',
      stair1: '#040c0c', stair2: '#0e1e1e', stair3: '#1a3230', stair4: '#2c4c48', stairLock: '#7a9a92',
      glow1: '#168a7a', glow2: '#64e0c6', glow3: '#e2fff6',
      mapBg: '#03100ec4', mapFloor: '#5a8a7a', mapWall: '#1c3834', mapProp: '#3e5c48',
      // creatures: the Keep ramps turned a little cooler (never the player: PLAYER_LOOK)
      chaser1: '#2f1940', chaser2: '#7d256e', chaser3: '#c03d8b', chaser4: '#dc6f97', chaser5: '#f79ea9',
      chaserB1: '#855d66', chaserB2: '#cfadab', chaserB3: '#fcf5f3', shooter1: '#3f1536', shooter2: '#891b39',
      shooter3: '#d2182e', shooter4: '#fe2e24', shooter5: '#ff9178', shooterB1: '#3f174b',
      shooterB2: '#91298b', shooterB3: '#da64b1', swarmer1: '#471e19', swarmer2: '#98431e',
      swarmer3: '#d87934', swarmer4: '#edae71', swarmer5: '#fceddc', swarmerB1: '#312335',
      swarmerB2: '#aedee1', swarmerB3: '#f1fefea8', tank1: '#341830', tank2: '#5f2549', tank3: '#903f5d',
      tank4: '#b95568', tank5: '#da888a', tankB1: '#35404a', tankB2: '#657783', tankB3: '#b6c4cb',
      summoner1: '#162c4b', summoner2: '#285093', summoner3: '#4772bd', summoner4: '#87a5e0',
      summoner5: '#d9e5fd', summonerB1: '#254c2f', summonerB2: '#55b33e', summonerB3: '#e4f6d2',
      boss1: '#212a40', boss2: '#415874', boss3: '#6c8ca6', boss4: '#aac6d5', boss5: '#f1fafe',
      bossB1: '#411443', bossB2: '#86276a', bossB3: '#c04e8b',
    },
  },
  crypt: { name: 'CRYPT', base: 'gothic', colors: {}, vignette: 0.55, vignetteColor: [8, 2, 14], music: 'crypt', props: 'crypt' },
  caverns: {
    name: 'FUNGAL CAVERNS', base: 'gothic', tiles: 'caverns', props: 'caverns', music: 'caverns', vignette: 0.6, vignetteColor: [4, 2, 10],
    colors: {
      // T3 Fungal Caverns: glowing cyan and magenta on near-black, rough cave floor, rock walls; glowing
      // caps and stems, spores, roots; crystal veins and cyan flame.
      ink: '#030207',
      fl1: '#040506', fl2: '#07080b', fl3: '#0a0c10', fl4: '#10141a', fl5: '#161c24',
      fSeam: '#020203', fDark: '#06070a', fLite: '#141a22', fHi: '#1e5058',
      gcap1: '#c42aa8', gcap2: '#ff86ee', gstem: '#46c8d8', spore: '#7af4ffd8', root1: '#2c2034', root2: '#4c3a56',
      pebble: '#3a3450', crack: '#020104f0', web: '#7af4ff40', moss: '#2aa09ac8', moss2: '#56e0c8c0',
      wl1: '#07060c', wl2: '#211c2e', wl3: '#3a3350', wl4: '#544a6e', wl5: '#766a94',
      gw1: '#09070e', gw2: '#27213a', gw3: '#6e6490',
      top1: '#2a2636', top2: '#2d2939', top3: '#3e3650', // the rock above catches the glow; the floor is the dark pit
      rim1: '#4a4064', rim2: '#6c5e92', rim3: '#a090cc',
      torch: '#30e0ff', torch2: '#dcffff',
      wood1: '#1a1216', wood2: '#3c2c2c', wood3: '#624a40', wood4: '#8c6c58',
      stone1: '#14121e', stone2: '#2c2840', stone3: '#4a4464', stone4: '#7a72a0',
      leaf1: '#0e2628', leaf2: '#1c5a54', leaf3: '#38a490',
      ooze1: '#0a4050', ooze2: '#18a0b4', ooze3: '#8cf8ff',
      cap1: '#6a1868', cap2: '#d040c0', cap3: '#ff9cf0',
      flame1: '#1a7a9c', flame2: '#3ad8f2', flame3: '#dcffff',
      magic1: '#6a1868', magic2: '#e050d0', magic3: '#ffe0fa',
      stair1: '#030206', stair2: '#0c0a14', stair3: '#1a1628', stair4: '#2a2440', stairLock: '#6a5a7e',
      glow1: '#a02a90', glow2: '#f070e0', glow3: '#ffe0fa',
      mapBg: '#04030ac4', mapFloor: '#4c4264', mapWall: '#14101e', mapProp: '#5a2a5a',
      // creatures: the Crypt ramps lit up and more saturated so they glow on the dark rock (never the player)
      chaser1: '#410447', chaser2: '#9f0285', chaser3: '#f004b4', chaser4: '#f35dc1', chaser5: '#ffd5f0',
      chaserB1: '#5f5659', chaserB2: '#bab1b1', chaserB3: '#faf6f5', shooter1: '#461a3a', shooter2: '#a21c2a',
      shooter3: '#e73a34', shooter4: '#f29281', shooter5: '#ffece7', shooterB1: '#48144b',
      shooterB2: '#8f288d', shooterB3: '#c46bbc', swarmer1: '#3f260d', swarmer2: '#7f5018',
      swarmer3: '#cf861f', swarmer4: '#e0ae6b', swarmer5: '#fceedb', swarmerB1: '#1e182c',
      swarmerB2: '#8c91b0', swarmerB3: '#ededf470', tank1: '#390636', tank2: '#770b55', tank3: '#b31879',
      tank4: '#dd4b8d', tank5: '#eda1b7', tankB1: '#283347', tankB2: '#627c9d', tankB3: '#ccd6e0',
      summoner1: '#0a1447', summoner2: '#10169d', summoner3: '#2528e0', summoner4: '#8988eb',
      summoner5: '#f0f0ff', summonerB1: '#11484a', summonerB2: '#31f48e', summonerB3: '#f0fff6',
      boss1: '#1d1932', boss2: '#3c3855', boss3: '#645f82', boss4: '#aca8b7', boss5: '#f7f6f9',
      bossB1: '#3d0535', bossB2: '#740556', bossB3: '#b50778',
    },
  },
  forge: {
    name: 'EMBER FORGE', base: 'fantasy', tiles: 'forge', props: 'forge', music: 'forge', vignette: 0.45, vignetteColor: [14, 4, 2],
    colors: {
      // T4 Ember Forge: black basalt columns with lava glowing in the joints, iron-banded walls, soot and
      // slag; blackened iron, charred wood, molten metal for liquid, a hot orange flame.
      ink: '#0a0606',
      fl1: '#26150a', fl2: '#361e10', fl3: '#4c2a18', fl4: '#563220', fl5: '#623c28',
      fSeam: '#1a0f0a', fDark: '#36241c', fLite: '#4e3428', fHi: '#5e4234',
      lava1: '#6a140aa0', lava2: '#d8400e', lava3: '#ffb050', soot: '#0402028c', slag1: '#3a2824', slag2: '#6a4c3e',
      moss: '#1a10108c', moss2: '#2a1a1880', pebble: '#4a3a36', crack: '#0a0405c0',
      wl1: '#100806', wl2: '#3c2620', wl3: '#5c4036', wl4: '#74524a', wl5: '#966c5e',
      fw1: '#221410', fw2: '#442c24', fw3: '#7a5646',
      top1: '#0a0707', top2: '#120c0c', top3: '#1e1412',
      rim1: '#4a2a1e', rim2: '#8a4a28', rim3: '#d07a3a',
      torch: '#ff7a20', torch2: '#ffe0a0',
      wood1: '#1c1210', wood2: '#3c2a22', wood3: '#5e4232', wood4: '#866048',
      stone1: '#141012', stone2: '#2c2426', stone3: '#4a3e3e', stone4: '#76625e',
      iron1: '#16141a', iron2: '#3a3640', iron3: '#76707a',
      flame1: '#c02a0a', flame2: '#ff7a1a', flame3: '#ffe27a',
      ooze1: '#7a1a08', ooze2: '#ff5a14', ooze3: '#ffd27a',
      leaf1: '#141a22', leaf2: '#2a3644', leaf3: '#5a6e80', // quench water
      cloth1: '#2a1610', cloth2: '#5a3020', cloth3: '#8a5034', // leather
      stair1: '#060404', stair2: '#160f0e', stair3: '#2a1e1c', stair4: '#44302c', stairLock: '#8a7068',
      glow1: '#b8400e', glow2: '#ff8a2a', glow3: '#fff0c0',
      mapBg: '#0a0404c4', mapFloor: '#7a5a4a', mapWall: '#2a1a18', mapProp: '#5a3a2a',
      // creatures: the Keep ramps scorched, a little warmer and hotter (never the player: PLAYER_LOOK)
      chaser1: '#46133f', chaser2: '#8a1835', chaser3: '#de565a', chaser4: '#f3ad9b', chaser5: '#fff0e3',
      chaserB1: '#7c674c', chaserB2: '#cdc593', chaserB3: '#fbfbe2', shooter1: '#311111', shooter2: '#6b4215',
      shooter3: '#e5a51c', shooter4: '#fee141', shooter5: '#fffd9e', shooterB1: '#3b1224', shooterB2: '#9f2d3e',
      shooterB3: '#e08c7e', swarmer1: '#30270a', swarmer2: '#737005', swarmer3: '#e1f40d', swarmer4: '#e4ff56',
      swarmer5: '#f6ffd2', swarmerB1: '#22131c', swarmerB2: '#9fb3e9', swarmerB3: '#f0f5ffa8', tank1: '#45173f',
      tank2: '#771e55', tank3: '#b73867', tank4: '#d36178', tank5: '#f0a3a4', tankB1: '#222032', tankB2: '#5e5b82',
      tankB3: '#adadcc', summoner1: '#20082e', summoner2: '#4a1066', summoner3: '#9330c0', summoner4: '#c469ea',
      summoner5: '#eec3ff', summonerB1: '#12272f', summonerB2: '#2ab29f', summonerB3: '#baf9dc', boss1: '#221d19',
      boss2: '#443a34', boss3: '#8c7b6f', boss4: '#bfb0a6', boss5: '#f9f5f1', bossB1: '#2d0715', bossB2: '#630f12',
      bossB3: '#d24731',
    },
  },
  abyss: {
    name: 'THE ABYSS', base: 'gothic', tiles: 'abyss', props: 'abyss', music: 'abyss', vignette: 0.5, vignetteColor: [24, 20, 34],
    colors: {
      // T4 The Abyss: washed-out grey and pale violet; broken black slabs over a void that glows through the
      // gaps, pale crumbling walls, bone; grey dead wood, void for liquid, a pale violet soul flame.
      ink: '#040306',
      fl1: '#423a46', fl2: '#4e4654', fl3: '#645a68', fl4: '#6e6472', fl5: '#7a707e',
      fSeam: '#2c2634', fDark: '#5a5060', fLite: '#706676', fHi: '#807688',
      void1: '#3a3050', void2: '#6a5a9a', void3: '#b4a8dc',
      crack: '#020104e0', skull: '#b8b2b0', blood: '#3a2a3ac0', blood2: '#5a4660c0', web: '#c8c4dc50', pebble: '#2e2c36',
      bone1: '#5a5660', bone2: '#a8a4aa', bone3: '#e4e0e6',
      wl1: '#0c0b14', wl2: '#221f30', wl3: '#302c44', wl4: '#423d58', wl5: '#5a5470',
      gw1: '#12101c', gw2: '#282438', gw3: '#544e6c',
      top1: '#0a090e', top2: '#100f16', top3: '#1a1822',
      rim1: '#4a4658', rim2: '#7a7690', rim3: '#b0aac4',
      torch: '#b8a0ff', torch2: '#f4eeff',
      wood1: '#201e22', wood2: '#4a4448', wood3: '#6e6870', wood4: '#948c94',
      stone1: '#1a1820', stone2: '#3a3644', stone3: '#625e6c', stone4: '#9a96a6',
      iron1: '#121118', iron2: '#34323e', iron3: '#6e6a7a',
      cloth1: '#1a1620', cloth2: '#3a3444', cloth3: '#5e566a',
      flame1: '#5a4a9a', flame2: '#a898e8', flame3: '#f0ecff',
      ooze1: '#120c22', ooze2: '#3a2a6a', ooze3: '#9a8ad8',
      stair1: '#020204', stair2: '#0c0b10', stair3: '#1a1820', stair4: '#2c2a34', stairLock: '#6a6676',
      glow1: '#5a4a9a', glow2: '#a898e8', glow3: '#f4f0ff',
      mapBg: '#060508c4', mapFloor: '#6a6478', mapWall: '#26242e', mapProp: '#4a4256',
      // the gazer's great eye takes the void's violet
      sclera1: '#a8a2b8', sclera2: '#e8e4f4', iris1: '#4a2a8a', iris2: '#a884ff',
      // creatures: the Crypt ramps washed out and drawn toward pale violet, lifted to read on the black slabs
      chaser1: '#1b0116', chaser2: '#520131', chaser3: '#d5036f', chaser4: '#f23b8c', chaser5: '#ffa8cc',
      chaserB1: '#37292c', chaserB2: '#b19a95', chaserB3: '#f7f1ee', shooter1: '#230c13', shooter2: '#652b0e',
      shooter3: '#ed862e', shooter4: '#f5c37d', shooter5: '#fff7e5', shooterB1: '#121f0a', shooterB2: '#264919',
      shooterB3: '#6eb45b', swarmer1: '#181804', swarmer2: '#3e420b', swarmer3: '#a8bb19', swarmer4: '#cddd4b',
      swarmer5: '#f0f9b0', swarmerB1: '#0f0810', swarmerB2: '#866fac', swarmerB3: '#d9cde570', tank1: '#13020e',
      tank2: '#3b051e', tank3: '#630c2f', tank4: '#dc2d59', tank5: '#e97d89', tankB1: '#121123', tankB2: '#4e4f95',
      tankB3: '#aeb0d4', summoner1: '#041024', summoner2: '#08226a', summoner3: '#3963e9', summoner4: '#a2b3f2',
      summoner5: '#ebefff', summonerB1: '#061220', summonerB2: '#12ebf4', summonerB3: '#e5ffff', boss1: '#241d10',
      boss2: '#45371f', boss3: '#b5945a', boss4: '#d9c7aa', boss5: '#f9f6f1', bossB1: '#15010e', bossB2: '#37021d',
      bossB3: '#62032c',
    },
  },
  hell: {
    name: 'HELL', base: 'gothic', tiles: 'hell', props: 'hell', music: 'hell', vignette: 0.5, vignetteColor: [18, 2, 4],
    colors: {
      // T5 Hell: crimson and black with sulphur-yellow fire. Cracked crimson brimstone plates with black
      // cracks (a few glow dim sulphur), blood-black rock walls with an iron spike band; chains, spikes and
      // bone. Blood red, bone and sulphur, never the Forge's lava orange: flame is crimson under a sulphur
      // core, liquid is blood, cap is the sulphur glow, leaf is ash.
      ink: '#060204',
      fl1: '#2e0608', fl2: '#480a10', fl3: '#781820', fl4: '#842028', fl5: '#922a2e',
      fSeam: '#360a0e', fDark: '#6c141c', fLite: '#842026', fHi: '#902a2c',
      sulf1: '#b0900c60', sulf2: '#9a7418', sulf3: '#e0c050', brim1: '#7a6a1ccc', brim2: '#a8962ecc', ash: '#0a0304a0',
      crack: '#050102f0', blood: '#3a0208d8', blood2: '#9a0c1cd0', skull: '#d8ccb0', web: '#d8ccb040', pebble: '#3a0e12',
      bone1: '#6a5a4c', bone2: '#b8a68a', bone3: '#f0e2c4',
      wl1: '#060203', wl2: '#140506', wl3: '#1e0708', wl4: '#2e0c0c', wl5: '#4a1816',
      gw1: '#080203', gw2: '#160506', gw3: '#3a1210',
      top1: '#080203', top2: '#0e0405', top3: '#180708',
      rim1: '#4a0c10', rim2: '#8a1a1c', rim3: '#d0402e',
      torch: '#f0c828', torch2: '#fff8c0',
      wood1: '#120808', wood2: '#2e1612', wood3: '#4a2a20', wood4: '#6a4030',
      stone1: '#100606', stone2: '#2a1212', stone3: '#482424', stone4: '#6e3e3a',
      iron1: '#0e0a0c', iron2: '#2e2628', iron3: '#605458',
      gold1: '#4a3010', gold2: '#9a7020', gold3: '#e8c860',
      cloth1: '#2a0408', cloth2: '#6a0a14', cloth3: '#a01a24',
      flame1: '#a8140e', flame2: '#f0c420', flame3: '#fffac0',
      ooze1: '#2e0206', ooze2: '#7a0a14', ooze3: '#d83a44', // blood
      cap1: '#6a5008', cap2: '#c8a418', cap3: '#fff07a', // the sulphur glow
      leaf1: '#1a1010', leaf2: '#3a2a24', leaf3: '#6a584a', // ash and cinder
      magic1: '#7a0a1a', magic2: '#e0283a', magic3: '#ffb0a0',
      // enemy shots, telegraphs and the stairs glow sulphur: red would sink into the crimson floor
      ebolt1: '#a87808', ebolt2: '#ffd030', ebolt3: '#fffbe0',
      hazard: '#ffcc30', hazard2: '#fff0a0', rune: '#ffd860',
      stair1: '#040102', stair2: '#140606', stair3: '#260c0c', stair4: '#3e1414', stairLock: '#8a6a5a',
      glow1: '#a88010', glow2: '#f0d040', glow3: '#fffbe0',
      mapBg: '#0a0204c4', mapFloor: '#8a3a3a', mapWall: '#2a0a0c', mapProp: '#6a4a20',
      sclera1: '#c8b890', sclera2: '#fff4d0', iris1: '#8a6a08', iris2: '#ffd83a',
      // creatures: own ramps chosen to stand off the crimson floor, none of them red (never the player)
      chaser1: '#3a2008', chaser2: '#7a5010', chaser3: '#c89a18', chaser4: '#f0d040', chaser5: '#fff8b0',
      chaserB1: '#1a1214', chaserB2: '#4a3a3c', chaserB3: '#8a7a7a',
      shooter1: '#1e0a2e', shooter2: '#4a1a6a', shooter3: '#8a3ab0', shooter4: '#c070e8', shooter5: '#f0c8ff',
      shooterB1: '#0a2a2a', shooterB2: '#1a6a62', shooterB3: '#5ac8b0',
      swarmer1: '#2a2628', swarmer2: '#5a5458', swarmer3: '#9a9298', swarmer4: '#d0c8cc', swarmer5: '#fffaf8',
      swarmerB1: '#140c0e', swarmerB2: '#c8a040', swarmerB3: '#fff0c0a8',
      tank1: '#2a1a10', tank2: '#5a3a24', tank3: '#9a7050', tank4: '#c8a07a', tank5: '#f0dcc0',
      tankB1: '#141018', tankB2: '#3e3640', tankB3: '#8a8090',
      summoner1: '#06202a', summoner2: '#0a4a5a', summoner3: '#1890a0', summoner4: '#50d0d8', summoner5: '#c8fcff',
      summonerB1: '#1a0a2a', summonerB2: '#e0c020', summonerB3: '#fff8c0',
      boss1: '#1a0e08', boss2: '#3e2614', boss3: '#7a5630', boss4: '#b88c56', boss5: '#f4dca0',
      bossB1: '#2a0408', bossB2: '#6a0a14', bossB3: '#b01a26',
    },
  },
};
// The player, the player's shots and the reticle look the same on every floor, so the one thing you
// steer never changes: they are always drawn in this theme's colours (src/art/sheet.js, PLAYER_KEYS).
export const PLAYER_LOOK = 'keep';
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
