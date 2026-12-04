// Plain-data config for the M8 menus, minimap and onboarding. No logic.
import { VIEW_W, VIEW_H, VERSION } from './config.js';

// ---------- minimap and full-map overlay ----------
export const MINIMAP = {
  // Fog of war. A tile is explored when it lies within `revealRadius` tiles of the player and a straight
  // line from the player's tile to it crosses no wall (a wall tile itself is revealed when the line ends
  // on it). Walls block sight in the main view too, so the map shows what the player could have seen.
  // Props do not block (they are low). The 8 tiles around the player are always revealed.
  revealRadius: 11,
  // Enemies show only within this many tiles of the player AND on an explored tile. Reason: the map
  // is for threats just off screen (the screen is 30 x 17 tiles, so 16 tiles reaches past its edge),
  // not a radar for the whole floor, and the boss in its hiding room stays hidden until you have seen it.
  enemyRadius: 16,
  viewW: 56, // tiles shown around the player in the HUD minimap
  viewH: 36,
  px: 3, // screen pixels per tile in the HUD minimap (168 x 108)
  x: VIEW_W - 12 - 168, // top-left of the HUD minimap
  y: 56,
  overlay: { maxW: 840, maxH: 480, top: 28 }, // the full map is drawn at the largest whole scale that fits
};

// ---------- text tiers ----------
// Every text draw names one of these (TXT.size = TEXT.body). The numbers are CSS-like sizes that
// fontScale() (src/art/font.js) turns into a whole scale of the 7 px pixel font: 15 to 25 is 2x
// (14 px capitals), 26 to 35 is 4x, 36 and up is 5x. Small and body share 2x because the pixel font
// only scales in whole steps; they stay separate names so a later change can split them.
// TEXT_MIN_SCALE is the floor: txt() never draws below it, and tests/text.test.mjs fails on any size
// outside this list. The `?debug` lines use `small` like everything else (no 1x exception).
export const TEXT = { small: 16, body: 16, heading: 32, title: 40 };
export const TEXT_MIN_SCALE = 2;

// ---------- menus ----------
export const MENU = {
  button: { w: 280, h: 40, gap: 12 },
  slider: { w: 360, h: 12, labelW: 150 },
};

// ---------- first-run hint ----------
export const HINT = {
  timeout: 12, // seconds of play after which the hint goes away even if the player did nothing
  moveDist: 24, // px the player must travel before "moved" counts
};

// ---------- how to play ----------
// Every key named here must be in GAME_KEYS (src/input.js) or handled in src/main.js; a test checks it.
// `keys` lists the key names as event keys ('mouse' is the pointer, not a key).
export const HOWTO = [
  { keys: ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], label: 'WASD or arrow keys', does: 'Move' },
  { keys: ['mouse'], label: 'Mouse', does: 'Aim. Your weapons fire on their own' },
  { keys: ['1', '2', '3'], label: 'Click a card, or 1 2 3', does: 'Take a level-up card' },
  { keys: ['Tab'], label: 'Tab', does: 'Open or close the map' },
  { keys: ['Escape'], label: 'Esc', does: 'Pause, or go back' },
  { keys: ['m'], label: 'M', does: 'Mute' },
  { keys: ['f'], label: 'F', does: 'Fullscreen' },
  { keys: ['r', 'Enter'], label: 'R or Enter', does: 'After a run: the Sanctum, then a new run' },
  { keys: ['q', 'e'], label: 'Q and E', does: 'Sanctum: change tab' },
];
export const HOWTO_GOAL = [
  'Survive. Kill the boss, then take the stairs. Follow the arrow.',
  'Level up for new weapons and upgrades. After 10:00 the dark closes in.',
];
// ---------- title screen: version and credits (M10) ----------
// The AI disclosure line. The README, the itch.io page kit and a test use the same words.
export const CREDITS = 'Code, art and audio made with Claude';
export const VERSION_LABEL = `v${VERSION}`;
export { VIEW_W, VIEW_H };
