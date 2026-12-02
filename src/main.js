// Dungey entry point: wires input, loop, entities and render together.
import {
  initInput, drainPresses, drainClicks, clearInput,
} from './input.js';
import { cardAt } from './pickLayout.js';
import { startLoop, isPaused, setPaused, togglePause, stats } from './loop.js';
import { updateEntities, player } from './entities.js';
import { camera } from './camera.js';
import {
  game, updateGame, resetGame, spawnEnemy, spawnBoss, choosePick, clockTime,
} from './game.js';
import { canvas, clientToGame, initRender, render } from './render.js';
import { parseSeed } from './rng.js';
import { audio } from './audio.js';
import { on } from './fx.js';
import { addShake, updateShake, setShakeScale } from './shake.js';
import { SHAKE } from './art.config.js';
import { setThemeMode, currentBlend } from './theme.js';

initRender();
initInput(canvas, clientToGame);

// Start a run. The seed is shown in the HUD and logged, so a layout can be reproduced:
// open the page with ?seed=12345 (a number or any text) to replay the same floors.
function startRun(seed) {
  resetGame(seed === undefined ? {} : { seed });
  console.log(`Dungey run seed ${game.seed} (add ?seed=${game.seed} to the URL to replay these floors)`);
}
const params = new URLSearchParams(location.search);
// ?theme=fantasy|gothic|auto|split (or a number 0 to 1) forces the look; ?shake=0 turns screen shake off
// (a number scales it). Both are for checking the look quickly; the default is the automatic shift.
setThemeMode(params.get('theme'));
if (params.has('shake')) setShakeScale(Number(params.get('shake')) || 0);
const urlSeed = params.get('seed');
game.debug = params.has('debug'); // ?debug shows the stuck-enemy rescue count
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

// ---------- audio and feel ----------
// Browsers start audio only after a gesture: the first key press or click creates and resumes it.
function unlockAudio() {
  audio.unlock();
  if (audio.state.unlocked) {
    window.removeEventListener('keydown', unlockAudio);
    window.removeEventListener('mousedown', unlockAudio);
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
  }
}
for (const type of ['keydown', 'mousedown', 'pointerdown', 'touchstart']) window.addEventListener(type, unlockAudio);

let lastPickup = -1;
let pickupChain = 0;
const sfx = (name) => () => audio.sfx(name);
on('shoot', sfx('shoot'));
on('hit', sfx('hit'));
on('kill', (d) => { audio.sfx('kill'); addShake(d.big ? SHAKE.events.bigkill : SHAKE.events.kill); });
on('hurt', () => { audio.sfx('hurt'); addShake(SHAKE.events.hurt); });
on('shield', sfx('shield'));
on('death', () => { audio.sfx('death'); addShake(SHAKE.events.hurt); });
on('pickup', () => {
  const now = performance.now();
  pickupChain = now - lastPickup < 600 ? pickupChain + 1 : 0;
  lastPickup = now;
  audio.sfx('pickup', { chain: pickupChain });
});
on('levelup', sfx('levelup'));
on('orbdrop', sfx('orbdrop'));
on('pickopen', sfx('pickopen'));
on('pickchoose', sfx('pickchoose'));
on('ebolt', sfx('ebolt'));
on('slam', () => { audio.sfx('slam'); addShake(SHAKE.events.slam); });
on('bossroar', () => { audio.sfx('bossroar'); addShake(SHAKE.events.bossroar); });
on('bossdeath', () => { audio.sfx('bossdeath'); addShake(SHAKE.events.bossdeath); });
on('descend', sfx('descend'));

// Esc toggles pause; M toggles mute. Handled here, not in update, so it works while paused.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !e.repeat) {
    e.preventDefault();
    togglePause();
  }
  if ((e.key === 'm' || e.key === 'M') && !e.repeat) audio.toggleMute();
});

function pauseForBlur() {
  setPaused(true);
}
window.addEventListener('blur', pauseForBlur);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForBlur();
});

let lastFrame = performance.now();
startLoop({
  update,
  render: () => {
    const now = performance.now();
    updateShake((now - lastFrame) / 1000);
    lastFrame = now;
    audio.setPaused(isPaused()); // pause silences the music; it resumes where the sequencer left off
    audio.setThemeBlend(currentBlend(clockTime(), game.floor)); // music follows the visual shift
    render(isPaused());
  },
  onPause: clearInput,
});

window.__dungey = {
  stats, player, camera, game, resetGame, spawnEnemy, spawnBoss, audio, setTheme: setThemeMode, setShakeScale,
}; // test hook
