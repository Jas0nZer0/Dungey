// A scripted player for the soak and memory runs. It reads state through window.__dungey and plays
// with real key and mouse events: it walks and kites, aims at the nearest enemy, takes pick-screen
// cards (keys, clicks, and sometimes lets the 8 s timer pick), pauses and resumes, opens the map,
// toggles mute, visits the how-to-play and settings screens, restarts after a death, and
// descends stairs. A bot cannot find the stairs on a 120x80 floor, so on a seeded schedule it
// unlocks them and walks the player onto them (the only use of a cheat; everything else is input).
import { mulberry32, sleep } from './harness-lib.mjs';
import { pickCardRects } from '../src/pickLayout.js'; // pure layout, read in Node so the bot also works against dist/ (no src/ there)

const SNAP = () => {
  const d = window.__dungey;
  const g = d.game;
  let near = null;
  let nd = 1e12;
  for (const e of g.enemies) { const dd = (e.x - d.player.x) ** 2 + (e.y - d.player.y) ** 2; if (dd < nd) { nd = dd; near = e; } }
  const ex = g.layout?.exit;
  return {
    screen: d.ui.screen, mapOpen: d.ui.mapOpen, paused: d.isPaused(), crashed: d.crashed(),
    state: g.state, pick: g.pick ? { n: g.pick.options.length, t: g.pick.timeLeft } : null,
    time: g.time, floor: g.floor, floorTime: g.floorTime, enemies: g.enemies.filter((e) => e.type !== 'boss').length, kills: g.kills, hp: g.hp, offset: g.timeOffset,
    px: d.player.x, py: d.player.y, cx: d.camera.x, cy: d.camera.y,
    near: near ? { x: near.x, y: near.y, d: Math.sqrt(nd) } : null,
    exit: ex ? { x: (ex.tx + 0.5) * 32, y: (ex.ty + 0.5) * 32, tx: ex.tx, ty: ex.ty } : null, unlocked: !!g.exitUnlocked,
    boss: !!g.boss, seed: g.seed, muted: d.store.settings.muted,
  };
};

export function createBot(page, { seed = 1, invuln = false, offset = 0, quiet = false, fastDeath = false, descendMin = 60, descendSpan = 110 } = {}) {
  const rnd = mulberry32(seed);
  const stats = { runs: 0, deaths: 0, picks: 0, pickClicks: 0, pickAuto: 0, floors: 0, pauses: 0, maps: 0, mutes: 0, menus: 0, restarts: 0 };
  let keys = new Set();
  let nextTurn = 0;
  let heading = [0, 0];
  let lastFloor = 1;
  let descendAt = descendMin + rnd() * descendSpan; // floor seconds at which the bot forces the stairs
  let nextPause = 40 + rnd() * 60;
  let nextMap = 15 + rnd() * 30;
  let nextMute = 90 + rnd() * 90;
  let deadSince = 0;
  let pickSince = 0;
  let pickWait = 0;
  let lastTime = -1;
  let offsetApplied = false;
  let tourDone = false;
  const t0 = () => Date.now() / 1000;

  const setKeys = async (want) => {
    for (const k of keys) if (!want.has(k)) await page.keyboard.up(k);
    for (const k of want) if (!keys.has(k)) await page.keyboard.down(k);
    keys = want;
  };
  const tap = async (k) => { await setKeys(new Set()); await page.keyboard.press(k); };

  async function menuTour() {
    // title -> how to play -> back -> settings (nudge a slider) -> back -> play
    tourDone = true;
    stats.menus++;
    let s = await page.evaluate(SNAP);
    if (s.screen !== 'title') return;
    await tap('ArrowDown'); await tap('Enter'); await sleep(250);
    await tap('Escape'); await sleep(150);
    for (let i = 0; i < 4; i++) {
      s = await page.evaluate(SNAP);
      if (s.screen === 'settings') break;
      if (s.screen === 'title') { await tap('ArrowDown'); await tap('Enter'); await sleep(200); }
    }
    await tap('ArrowDown'); await tap('ArrowRight'); await tap('ArrowLeft'); await sleep(150);
    await tap('Escape'); await sleep(150);
    for (let i = 0; i < 4; i++) {
      s = await page.evaluate(SNAP);
      if (s.screen !== 'title') break;
      await tap('ArrowUp'); await tap('ArrowUp'); await tap('ArrowUp'); await tap('Enter'); await sleep(200);
    }
  }

  async function step() {
    const s = await page.evaluate(SNAP);
    if (s.crashed) return { crashed: true, s };
    const now = t0();

    if (s.screen === 'title') { if (!tourDone) await menuTour(); else { await tap('Enter'); } return { s }; }
    if (s.screen) { await tap('Escape'); return { s }; }

    if (s.state === 'dead') {
      await setKeys(new Set());
      if (!deadSince) { deadSince = now; stats.deaths++; }
      if (now - deadSince > 1 + rnd() * 2) {
        deadSince = 0; stats.restarts++; offsetApplied = false;
        const r = rnd();
        if (r < 0.4) await tap('r');
        else if (r < 0.75) await tap('Enter');
        else { await tap('Escape'); await sleep(150); await tap('Enter'); stats.menus++; }
      }
      return { s };
    }
    deadSince = 0;

    if (s.time < lastTime - 0.5) { stats.runs++; descendAt = descendMin + rnd() * descendSpan; lastFloor = 1; }
    lastTime = s.time;
    if (stats.runs === 0 && s.time > 0) stats.runs = 1;

    if (s.paused) {
      await setKeys(new Set());
      if (!s.pausedSince) s.pausedSince = now;
      await sleep(400 + rnd() * 800);
      await tap('Escape'); // resume
      return { s };
    }
    if (offset && !offsetApplied && s.time < 5) {
      offsetApplied = true;
      await page.evaluate((o) => { __dungey.game.timeOffset = o; __dungey.game.spawnCd = 0; }, offset);
    }
    if (invuln) await page.evaluate(() => { __dungey.game.iframes = 1e9; __dungey.game.hp = 99; });
    if (fastDeath && s.time > 20) await page.evaluate(() => { __dungey.game.iframes = 0; __dungey.game.hp = 0; });

    if (s.pick) {
      await setKeys(new Set());
      if (!pickSince) { pickSince = now; pickWait = rnd() < 0.15 ? 9 : 0.2 + rnd() * 1.5; }
      if (now - pickSince > pickWait) {
        pickSince = 0;
        const r = rnd();
        if (pickWait >= 9) stats.pickAuto++;
        else if (r < 0.5) { await tap(String(1 + Math.floor(rnd() * s.pick.n))); stats.picks++; }
        else {
          const cards = pickCardRects(s.pick.n);
          const c = cards[Math.floor(rnd() * cards.length)];
          await page.mouse.move(c.x + c.w / 2, c.y + c.h / 2); await sleep(60);
          await page.mouse.down(); await page.mouse.up(); stats.pickClicks++; stats.picks++;
        }
      }
      return { s };
    }
    pickSince = 0;

    if (s.floor !== lastFloor) { stats.floors++; lastFloor = s.floor; descendAt = s.floorTime + descendMin + rnd() * descendSpan; }
    const fnow = s.floorTime;
    if (fnow > descendAt && s.exit) {
      await page.evaluate(() => { const d = __dungey; const e = d.game.layout.exit; d.game.exitUnlocked = 'boss'; d.player.x = (e.tx + 0.5) * 32; d.player.y = (e.ty + 0.5) * 32; });
      descendAt = fnow + 1e9; // wait for the floor change to reset floorTime
      return { s };
    }
    if (s.time > nextPause) { nextPause = s.time + 60 + rnd() * 90; stats.pauses++; await tap('Escape'); return { s }; }
    if (s.time > nextMap) { nextMap = s.time + 25 + rnd() * 40; stats.maps++; await tap('Tab'); await sleep(500 + rnd() * 1500); await tap('Tab'); return { s }; }
    if (s.time > nextMute) { nextMute = s.time + 120 + rnd() * 120; stats.mutes++; await tap('m'); await sleep(100); await tap('m'); return { s }; }

    // move: kite away when something is close, otherwise wander (or head for the stairs once open)
    const nowMs = Date.now();
    if (nowMs > nextTurn) {
      nextTurn = nowMs + 350 + rnd() * 900;
      let dx; let dy;
      if (s.near && s.near.d < 150) { dx = s.px - s.near.x; dy = s.py - s.near.y; if (rnd() < 0.3) { const t = dx; dx = -dy; dy = t; } }
      else if (s.unlocked && s.exit && rnd() < 0.7) { dx = s.exit.x - s.px; dy = s.exit.y - s.py; }
      else { const a = rnd() * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); }
      heading = [Math.abs(dx) > 0.35 * Math.abs(dy) ? Math.sign(dx) : 0, Math.abs(dy) > 0.35 * Math.abs(dx) ? Math.sign(dy) : 0];
    }
    const want = new Set();
    if (heading[0] < 0) want.add('a'); else if (heading[0] > 0) want.add('d');
    if (heading[1] < 0) want.add('w'); else if (heading[1] > 0) want.add('s');
    await setKeys(want);
    // aim at the nearest enemy, else sweep
    const ax = s.near ? s.near.x - s.cx : 480 + Math.cos(nowMs / 700) * 300;
    const ay = s.near ? s.near.y - s.cy : 270 + Math.sin(nowMs / 900) * 160;
    await page.mouse.move(Math.max(1, Math.min(959, ax)), Math.max(1, Math.min(539, ay)));
    return { s };
  }

  return { stats, step, snap: () => page.evaluate(SNAP), releaseKeys: () => setKeys(new Set()) };
}
