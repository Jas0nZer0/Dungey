// Keyboard and mouse state. Call init(canvas, toGame) once.
// held: keys currently down. Presses are queued so update ticks never miss a tap.
const held = new Set();
let presses = [];
let clicks = []; // mouse presses as { x, y } in game space, since the last drainClicks()
export const mouse = { x: 0, y: 0, down: false };
let wheel = []; // wheel steps as { dir: 1 in, -1 out, x, y } in game space, since the last drainWheel()
let toGame = (cx, cy) => ({ x: cx, y: cy });

// Keys the game queues (and stops the browser acting on). Menu navigation reuses the movement keys,
// Enter and Space; Tab and F are handled by ui.js onKeyDown but listed here so the browser does not
// move focus or scroll. The how-to-play screen is checked against this set by a test.
export const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd',
  'r', 'Enter', // restart after death
  '1', '2', '3', // pick a card on the level-up screen
  'q', 'e', // Sanctum: previous and next tab
  'm', // mute toggle (handled by ui.js onKeyDown so it also works while paused)
  'Tab', // full-map overlay (ui.js onKeyDown); listed so the browser does not move focus
  'f', // fullscreen (ui.js onKeyDown)
  ' ', // Space selects in menus, like Enter
  '-', '=', '+', // Sanctum: zoom out and in
]);

// Letters compare lowercase so Shift or Caps Lock does not stick a key.
const norm = (k) => (k.length === 1 ? k.toLowerCase() : k);

export function isHeld(key) {
  return held.has(key);
}

// Returns keys pressed since the last call (no auto-repeat) and clears the queue.
export function drainPresses() {
  const out = presses;
  presses = [];
  return out;
}

// Returns the wheel steps since the last call and clears the queue.
export function drainWheel() {
  const out = wheel;
  wheel = [];
  return out;
}

// Returns the mouse presses since the last call and clears the queue.
export function drainClicks() {
  const out = clicks;
  clicks = [];
  return out;
}

export function clearInput() {
  held.clear();
  presses = [];
  clicks = [];
  wheel = [];
  mouse.down = false;
}

export function initInput(canvas, mapToGame) {
  toGame = mapToGame;
  window.addEventListener('keydown', (e) => {
    const key = norm(e.key);
    if (!GAME_KEYS.has(key)) return;
    e.preventDefault();
    if (e.repeat || held.has(key)) return;
    held.add(key);
    presses.push(key);
  });
  window.addEventListener('keyup', (e) => held.delete(norm(e.key)));
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  // Inside an iframe the page only gets key events once it has focus; a click takes it.
  canvas.addEventListener('pointerdown', () => { try { window.focus(); } catch (err) { /* cross-origin focus can throw in old browsers */ } });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    if (e.button === 0) clicks.push({ x: p.x, y: p.y });
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // The wheel zooms the Sanctum; the page never scrolls under the game.
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!e.deltaY) return;
    const p = toGame(e.clientX, e.clientY);
    wheel.push({ dir: e.deltaY < 0 ? 1 : -1, x: p.x, y: p.y });
  }, { passive: false });
}
