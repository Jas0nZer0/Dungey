// Dungey entry point: wires input, loop, entities and render together.
import {
  initInput, drainPresses, drainClicks, clearInput,
} from './input.js';
import { cardAt } from './pickLayout.js';
import { startLoop, isPaused, setPaused, togglePause, stats } from './loop.js';
import { updateEntities, player } from './entities.js';
import { camera } from './camera.js';
import {
  game, updateGame, resetGame, spawnEnemy, spawnBoss, choosePick,
} from './game.js';
import { canvas, clientToGame, initRender, render } from './render.js';
import { parseSeed } from './rng.js';

initRender();
initInput(canvas, clientToGame);

// Start a run. The seed is shown in the HUD and logged, so a layout can be reproduced:
// open the page with ?seed=12345 (a number or any text) to replay the same floors.
function startRun(seed) {
  resetGame(seed === undefined ? {} : { seed });
  console.log(`Dungey run seed ${game.seed} (add ?seed=${game.seed} to the URL to replay these floors)`);
}
const urlSeed = new URLSearchParams(location.search).get('seed');
game.debug = new URLSearchParams(location.search).has('debug'); // ?debug shows the stuck-enemy rescue count
startRun(urlSeed === null || urlSeed === '' ? undefined : parseSeed(urlSeed));

function update(dt) {
  const presses = drainPresses();
  const clicks = drainClicks(); // always drained, so a click made before a pick opens is not kept
  if (game.state === 'dead') {
    if (presses.includes('r') || presses.includes('Enter')) startRun(); // a restart rolls a new seed
    return;
  }
  if (game.pick) {
    // Pick screen: keys 1 to 3 or a click on a card takes it; the player stands still, the world is frozen.
    for (const k of presses) if (k === '1' || k === '2' || k === '3') choosePick(Number(k) - 1);
    for (const c of clicks) if (game.pick) { const i = cardAt(c.x, c.y, game.pick.options.length); if (i >= 0) choosePick(i); }
    updateGame(dt);
    return;
  }
  updateEntities(dt);
  updateGame(dt);
}

// Esc toggles pause. Handled here, not in update, so it works while paused.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !e.repeat) {
    e.preventDefault();
    togglePause();
  }
});

function pauseForBlur() {
  setPaused(true);
}
window.addEventListener('blur', pauseForBlur);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForBlur();
});

startLoop({
  update,
  render: () => render(isPaused()),
  onPause: clearInput,
});

window.__dungey = { stats, player, camera, game, resetGame, spawnEnemy, spawnBoss }; // test hook
