// Dungey entry point: wires input, loop, entities and render together.
import {
  initInput, drainPresses, drainClicks, drainWheel, clearInput,
} from './input.js';
import { cardAt } from './pickLayout.js';
import { startLoop, isPaused, setPaused, stats, halt, resync } from './loop.js';
import { installCrashHandler, drawCrash, crashed } from './crash.js';
import { updateEntities, player } from './entities.js';
import { camera } from './camera.js';
import {
  game, updateGame, resetGame, spawnEnemy, spawnBoss, choosePick, clockTime, descend, beginDescend,
} from './game.js';
import { canvas, clientToGame, initRender, render, checkViewport } from './render.js';
import { VIEW_W, VIEW_H } from './config.js';
import { parseSeed } from './rng.js';
import { audio } from './audio.js';
import { on } from './fx.js';
import { addShake, updateShake, setShakeScale } from './shake.js';
import { SHAKE } from './art.config.js';
import { setThemeMode, currentTheme } from './theme.js';
import { setHires } from './art/sheet.js';
import { overtimeCue } from './overtime.js';
import { store } from './storage.js';
import { sanctumRects } from './sanctumLayout.js';
import { isFullscreen } from './fullscreen.js';
import {
  ui, initUi, resetRun, isModal, context, onKeyDown, sync, handleMenuInput, onDeath, tickHint, applySavedSettings, openSanctum,
} from './ui.js';

const mark = (name) => { try { performance.mark(`dungey:${name}`); } catch (err) { /* marks are for profiling only */ } };
mark('main-start'); // every import above has run: module load is done
installCrashHandler((message) => {
  halt();
  clearInput();
  audio.setHidden(true); // silence the game while the message is up
  drawCrash(canvas.getContext('2d'), VIEW_W, VIEW_H, message);
});
initRender();
initInput(canvas, clientToGame);

// Start a run. The seed is shown in the HUD and logged, so a layout can be reproduced:
// open the page with ?seed=12345 (a number or any text) to replay the same floors.
function startRun(seed) {
  resetRun(seed);
  console.log(`Dungey run seed ${game.seed} (add ?seed=${game.seed} to the URL to replay these floors)`);
}
const params = new URLSearchParams(location.search);
// ?theme=<id> (keep, sunken, crypt, caverns, forge, abyss, hell; or fantasy and gothic) forces the look; ?shake=0 turns screen shake off
// (a number scales it). Both are for checking the look quickly; the default is the automatic shift.
// ?play skips the title screen (for developers and tests). ?seed=N fixes the first run's floors.
setThemeMode(params.get('theme'));
setHires(params.has('hires')); // ?hires: the trial 1x Keep art (src/art/hires.js); off by default
applySavedSettings({ shakeFromUrl: params.has('shake') }); // saved volumes, mute and shake; the URL wins for shake
if (params.has('shake')) setShakeScale(Number(params.get('shake')) || 0);
const urlSeed = params.get('seed');
game.debug = params.has('debug'); // ?debug shows the stuck-enemy rescue count
ui.unlockAll = params.get('unlock') === 'all'; // ?unlock=all: every run uses the FULL rules (dev, soak, harness)
startRun(urlSeed === null || urlSeed === '' ? undefined : parseSeed(urlSeed));
initUi({ skipTitle: params.has('play') }); // the title screen, unless ?play

function update(dt) {
  if (isModal()) return; // the title, how-to-play and settings screens own the input; nothing runs behind them
  const presses = drainPresses();
  const clicks = drainClicks(); // always drained, so a click made before a pick opens is not kept
  drainWheel(); // the wheel only zooms the Sanctum; in a run it does nothing
  onDeath(); // saves the run once, the tick the player dies
  if (game.state === 'dead') {
    // Every finished run goes to the Sanctum; its New run button (or R) starts the next one.
    // Movement keys do not count, so a key tapped as the player dies cannot skip the summary.
    if (clicks.length || presses.some((k) => k === 'r' || k === 'Enter' || k === ' ')) openSanctum('run');
    return;
  }
  if (game.pick) {
    // Pick screen: keys 1 to 3 or a click on a card takes it; the player stands still, the world is frozen.
    for (const k of presses) if (k === '1' || k === '2' || k === '3') choosePick(Number(k) - 1);
    for (const c of clicks) if (game.pick) { const i = cardAt(c.x, c.y, game.pick.options.length); if (i >= 0) choosePick(i); }
    updateGame(dt);
    return;
  }
  if (!game.transition) updateEntities(dt); // the player stands still during a floor change
  updateGame(dt);
  tickHint(dt);
}

// ---------- audio and feel ----------
// Browsers start audio only after a gesture: the first key press or click creates and resumes it.
// The listeners stay for the whole session: unlock() is a cheap no-op once the context runs, and it
// brings the sound back after Safari reports 'interrupted' (a call, Siri) or a tab returns from the background.
// Safari counts keydown, click and touchend as gestures (not touchstart or pointerdown), so all are listed.
const unlockAudio = () => audio.unlock();
for (const type of ['keydown', 'mousedown', 'pointerdown', 'pointerup', 'click', 'touchend']) window.addEventListener(type, unlockAudio, { passive: true });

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

// Esc, Tab, M and F work in every state, including paused, so they are handled here and not in
// update(). The rules for each (what Esc does on which screen) are in src/ui.js.
window.addEventListener('keydown', onKeyDown);
// Leaving fullscreen with the browser's own key changes the saved preference too.
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(type, () => store.updateSettings({ fullscreen: isFullscreen() }));
}

function pauseForBlur() {
  clearInput(); // a key released while the window was away never sends keyup: do not keep walking on return
  if (isModal() || game.state === 'dead') return; // nothing runs behind a menu, and the death screen needs no pause
  setPaused(true);
}
window.addEventListener('blur', pauseForBlur);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForBlur();
  else resync(); // the first frame back starts a fresh clock; there is no catch-up
  audio.setHidden(document.hidden);
});
mark('wired');

let lastFrame = performance.now();
let firstFrameMarked = false;
startLoop({
  update,
  render: () => {
    if (context()) handleMenuInput(drainPresses(), drainClicks()); // menus run every frame, paused or not
    sync();
    checkViewport();
    const now = performance.now();
    updateShake((now - lastFrame) / 1000);
    lastFrame = now;
    audio.setPaused(isPaused()); // pause silences the music; it resumes where the sequencer left off
    audio.setTheme(currentTheme(game.floor)); // music follows the floor's theme
    audio.setIntensity(overtimeCue(clockTime()).music); // overtime adds a layer, the base theme stays
    render(isPaused());
    if (!firstFrameMarked) { firstFrameMarked = true; mark('first-frame'); }
  },
  onPause: clearInput,
});

window.__dungey = {
  stats, player, camera, game, resetGame, sanctumRects, spawnEnemy, spawnBoss, descend, beginDescend, audio, setTheme: setThemeMode, setShakeScale, store, ui, isPaused, crashed, clientToGame,
}; // test hook
