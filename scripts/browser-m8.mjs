// Drives the real game in headless Chromium (Playwright) for the M8 checks: console errors, screenshots of
// every screen, and the minimap cost on a real canvas. No server process: the files are served through
// request interception on a fake origin (the sandbox blocks listening sockets).
// Usage: node scripts/browser-m8.mjs <out-dir>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(new URL('..', import.meta.url).pathname);
const out = process.argv[2] ?? '/tmp/dungey-m8';
fs.mkdirSync(out, { recursive: true });
const ORIGIN = 'http://dungey.test';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/plain' };

const browser = await chromium.launch();
const errors = [];
async function open(query, { storage = true, width = 960, height = 540 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.route(`${ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    const f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'no' });
    return route.fulfill({ status: 200, contentType: types[path.extname(f)] ?? 'application/octet-stream', body: fs.readFileSync(f) });
  });
  if (!storage) await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  await page.goto(`${ORIGIN}/${query}`);
  await page.waitForFunction(() => window.__dungey);
  return { page, ctx };
}
const shot = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`), clip: { x: 0, y: 0, width: 960, height: 540 } });
const wait = (page, ms) => page.waitForTimeout(ms);
const key = async (page, k) => { await page.keyboard.press(k); await wait(page, 80); };

const report = {};

// ---------- title, menus ----------
{
  const { page, ctx } = await open('?seed=7');
  await wait(page, 400);
  await shot(page, '01-title');
  report.titleShowsNoRun = await page.evaluate(() => ({ screen: __dungey.ui.screen, time: __dungey.game.time }));
  await key(page, 'ArrowDown'); await key(page, 'Enter');
  await wait(page, 150);
  await shot(page, '02-howto');
  await key(page, 'Escape');
  await key(page, 'ArrowDown'); await key(page, 'Enter'); // settings (selection was reset to Play, then down = How to play... fix below)
  await ctx.close();
}
{
  const { page, ctx } = await open('?seed=7');
  await wait(page, 300);
  await page.mouse.move(480, 386); await wait(page, 100); // hover Settings
  await page.mouse.click(480, 386);
  await wait(page, 200);
  report.afterSettingsClick = await page.evaluate(() => __dungey.ui.screen);
  await page.mouse.click(400 + 300 * 0.3, 112 + 18); // master slider to 30%
  await wait(page, 150);
  await shot(page, '03-settings');
  report.settingsSaved = await page.evaluate(() => ({ master: __dungey.store.settings.master, ls: localStorage.getItem('dungey.v1')?.slice(0, 80) }));
  await key(page, 'Escape');
  await wait(page, 100);
  await page.reload();
  await page.waitForFunction(() => window.__dungey);
  report.afterReload = await page.evaluate(() => ({ master: __dungey.store.settings.master, audio: __dungey.audio.state.master }));
  await ctx.close();
}

// ---------- a run: minimap, overlay, pause, death ----------
{
  const { page, ctx } = await open('?play&unlock=all&seed=7&theme=fantasy');
  await wait(page, 300);
  await shot(page, '04-first-seconds-hint');
  await page.keyboard.down('d'); await page.mouse.move(700, 200); await wait(page, 1500); await page.keyboard.up('d');
  report.hintAfterMove = await page.evaluate(() => __dungey.ui.hint.active);
  // walk around to explore
  for (const k of ['s', 'd', 'w', 'a']) { await page.keyboard.down(k); await wait(page, 700); await page.keyboard.up(k); }
  await page.evaluate(() => { const g = __dungey.game; for (let i = 0; i < 25; i++) __dungey.spawnEnemy(__dungey.player.x + (Math.random() - 0.5) * 400, __dungey.player.y + (Math.random() - 0.5) * 300, 'chaser'); g.hp = 99; g.iframes = 1e6; });
  await wait(page, 300);
  await shot(page, '05-minimap');
  const t0 = await page.evaluate(() => __dungey.game.time);
  await key(page, 'Tab');
  await wait(page, 600);
  report.overlay = await page.evaluate((t) => ({ open: __dungey.ui.mapOpen, paused: __dungey.stats && false, advanced: __dungey.game.time - t }), t0);
  await shot(page, '06-map-overlay');
  await key(page, 'Escape');
  report.afterEscFromMap = await page.evaluate(() => ({ open: __dungey.ui.mapOpen, game: __dungey.game.state }));
  await wait(page, 100);
  await key(page, 'Escape');
  await wait(page, 150);
  await shot(page, '07-pause');
  await key(page, 'Escape');
  await page.evaluate(() => { __dungey.game.iframes = 0; __dungey.game.hp = 0; });
  await wait(page, 300);
  await shot(page, '08-death');
  report.runs = await page.evaluate(() => JSON.parse(localStorage.getItem('dungey.v1')).runs);
  await ctx.close();
}

// ---------- gothic mood ----------
{
  const { page, ctx } = await open('?play&unlock=all&seed=7&theme=gothic');
  await page.keyboard.down('d'); await wait(page, 1500); await page.keyboard.up('d');
  await key(page, 'Tab'); await wait(page, 200);
  await shot(page, '09-map-overlay-gothic');
  await ctx.close();
}

// ---------- blocked storage ----------
{
  const { page, ctx } = await open('?seed=3', { storage: false });
  await wait(page, 300);
  await shot(page, '10-title-storage-blocked');
  report.blocked = await page.evaluate(() => ({ status: __dungey.store.status(), notice: __dungey.store.notice() }));
  await page.mouse.click(480, 282); // Play
  await wait(page, 500);
  report.blockedPlays = await page.evaluate(() => ({ screen: __dungey.ui.screen, time: __dungey.game.time }));
  await ctx.close();
}

// ---------- minimap cost at 160 enemies, on a real canvas ----------
{
  const { page, ctx } = await open('?play&unlock=all&seed=11&theme=fantasy&debug');
  await page.evaluate(() => {
    const d = __dungey;
    d.game.iframes = 1e9; d.game.hp = 99;
    d.game.spawnCd = 1e9;
    const pts = d.game.layout.enemySpawns;
    for (let i = 0; i < 160; i++) { const p = pts[(i * 37) % pts.length]; d.spawnEnemy((p[0] + 0.5) * 32, (p[1] + 0.5) * 32, 'chaser'); }
  });
  await wait(page, 500);
  const res = await page.evaluate(async () => {
    const R = await import('/src/render.js');
    const mm = R.getMinimap();
    const g = document.getElementById('game').getContext('2d');
    const d = __dungey;
    // a window of enemies around the player, as in play
    d.game.enemies.length = 0;
    for (let i = 0; i < 160; i++) d.spawnEnemy(d.player.x + ((i % 40) - 20) * 24, d.player.y + (Math.floor(i / 40) - 2) * 40, 'chaser');
    // 1) the draw call alone, 2000 times (CPU side of the canvas calls)
    let t = performance.now();
    for (let i = 0; i < 2000; i++) mm.draw(g, d.player, d.game.enemies);
    const drawMs = (performance.now() - t) / 2000;
    // 2) track on a new tile every call (worst case) on the real cache
    const pts = d.game.layout.enemySpawns;
    t = performance.now();
    for (let i = 0; i < 2000; i++) { const p = pts[(i * 7) % pts.length]; mm.track(d.game.mapVersion, d.game.layout, p[0], p[1]); }
    const trackMs = (performance.now() - t) / 2000;
    // 3) whole frames, A/B in one session: rAF intervals with the minimap on, then off
    const frames = (ms) => new Promise((resolve) => {
      const dts = []; let last = performance.now(); const end = last + ms;
      const f = (now) => { dts.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else resolve(dts); };
      requestAnimationFrame(f);
    });
    const stat = (a) => { a = a.slice(5).sort((x, y) => x - y); return { median: a[Math.floor(a.length / 2)], p95: a[Math.floor(a.length * 0.95)], n: a.length }; };
    const on = [stat(await frames(3000)), stat(await frames(3000))];
    const real = mm.draw; mm.draw = () => {};
    const off = [stat(await frames(3000)), stat(await frames(3000))];
    mm.draw = real;
    const on2 = stat(await frames(3000));
    return { drawMs, trackMs, enemies: d.game.enemies.length, on, off, on2 };
  });
  report.perf = res;
  await ctx.close();
}

console.log(JSON.stringify(report, null, 1));
console.log('console errors/warnings:', errors.length ? errors : 'none');
await browser.close();
