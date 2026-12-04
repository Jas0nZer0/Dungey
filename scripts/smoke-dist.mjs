// Bundle smoke test (M10). Runs ONCE against dist/ in Chromium, serving through request interception
// (no server). Exits non-zero on any failed check or console problem.
//   boots with no console errors, loads only index.html, game.js and style.css, title appears,
//   Play starts a run, a short bot session reaches a floor change and the fade, pause and resume work,
//   the crash screen still works, the storage-unavailable fallback still works.
// The iframe harness (browser-m9.mjs --dist) and the soak (soak.mjs --dist) run separately (npm run release).
process.env.DUNGEY_DIST = '1';
import fs from 'node:fs';
import path from 'node:path';
const { launch, serve, createRecorder, judge, sleep, RECORDER_INIT, GAME_ORIGIN, root } = await import('./harness-lib.mjs');
const { createBot } = await import('./bot-lib.mjs');

if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) { console.error('dist/ is missing: run npm run build first'); process.exit(1); }
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const browser = await launch();
const rec = createRecorder();

async function open(query, { storageBlocked = false, label = 'page', record = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await serve(ctx);
  const page = await ctx.newPage();
  const requests = [];
  page.on('request', (r) => { if (r.url().startsWith(GAME_ORIGIN)) requests.push(new URL(r.url()).pathname); });
  if (record) rec.attach(page, label);
  await page.addInitScript(RECORDER_INIT);
  if (storageBlocked) await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  await page.goto(`${GAME_ORIGIN}/${query}`);
  await page.waitForFunction(() => window.__dungey, null, { timeout: 15000 });
  await sleep(400);
  return { page, ctx, requests };
}
const state = (page) => page.evaluate(() => ({ screen: __dungey.ui.screen, time: __dungey.game.time, floor: __dungey.game.floor, paused: __dungey.isPaused(), crashed: __dungey.crashed(), notice: __dungey.store.notice(), status: __dungey.store.status(), phase: __dungey.game.transition?.phase ?? null, state: __dungey.game.state }));
// Pixels are read from a scratch copy made with willReadFrequently (reading the game canvas itself makes Chrome warn).
const READ = `(() => { const c = document.getElementById('game'); const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); return x.getImageData(0, 0, s.width, s.height).data; })()`;
const goldPixels = (page) => page.evaluate((read) => {
  const d = eval(read);
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] > 200 && d[i + 2] < 130) n++; return n;
}, READ);

// ---- 1. boot, files, title, Play, pause ----
{
  const { page, ctx, requests } = await open('', { label: 'main' });
  const odd = requests.filter((p) => !['/', '/game.js', '/style.css'].includes(p));
  check('boots from index.html, game.js and style.css only (no src/ request, no favicon miss)', odd.every((p) => p === '/favicon.ico') && requests.includes('/game.js'), `requests: ${[...new Set(requests)].join(' ')}`);
  let s = await state(page);
  check('title screen appears', s.screen === 'title' && (await goldPixels(page)) > 100, `screen ${s.screen}`);
  await page.keyboard.press('Enter'); // Play is the first button
  await sleep(1500);
  s = await state(page);
  check('Play starts a run (screen cleared, run clock moves)', s.screen === null && s.time > 0.5 && s.state === 'playing', `time ${s.time.toFixed(2)}`);

  await page.keyboard.press('Escape'); await sleep(250);
  const p1 = await state(page); await sleep(600); const p2 = await state(page);
  check('Esc pauses and the run clock stops', p1.paused && p2.paused && Math.abs(p2.time - p1.time) < 0.001, `paused ${p1.paused}, clock ${p1.time.toFixed(3)} to ${p2.time.toFixed(3)}`);
  await page.keyboard.press('Escape'); await sleep(700);
  const p3 = await state(page);
  check('Esc resumes and the clock moves again', !p3.paused && p3.time > p2.time + 0.3, `clock ${p3.time.toFixed(2)}`);

  // ---- 2. bot session to a floor change and the fade ----
  const bot = createBot(page, { seed: 5, invuln: true, descendMin: 2, descendSpan: 1 });
  const phases = new Set(); let sawFade = false; let floor = 1; let nonBlackAfter = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 60000 && floor < 2) {
    const r = await bot.step();
    if (r.crashed) break;
    const st = await state(page);
    if (st.phase) phases.add(st.phase);
    if (st.phase === 'hold') sawFade = sawFade || (await page.evaluate((read) => { const d = eval(read); let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 12) dark++; return dark > 0.8 * (d.length / 4); }, READ));
    floor = st.floor;
    await sleep(40);
  }
  await bot.releaseKeys();
  // the fade lasts 2 s in all; poll it explicitly in case the bot step skipped it
  const t1 = Date.now();
  while (Date.now() - t1 < 4000) { const st = await state(page); if (st.phase) phases.add(st.phase); if (!st.phase && floor >= 2) break; await sleep(40); }
  s = await state(page);
  check('a bot session reaches floor 2', s.floor === 2, `floor ${s.floor}, bot ${JSON.stringify(bot.stats)}`);
  check('the fade runs through out, hold and in, and the hold frame is black', ['out', 'hold', 'in'].every((p) => phases.has(p)) && sawFade, `phases ${[...phases].join(',')}, black hold ${sawFade}`);
  await sleep(500);
  s = await state(page);
  check('the transition ends and play resumes on floor 2', s.phase === null && s.floor === 2 && !s.crashed, `phase ${s.phase}`);
  await ctx.close();
}

// ---- 3. storage unavailable ----
{
  const { page, ctx } = await open('?seed=3', { storageBlocked: true, label: 'nostorage' });
  let s = await state(page);
  check('storage blocked: the title shows the notice and the game runs', s.screen === 'title' && !!s.notice && s.status !== 'ok', `status ${JSON.stringify(s.status)}, notice "${s.notice}"`);
  await page.keyboard.press('Enter'); await sleep(1500);
  s = await state(page);
  check('storage blocked: Play works from memory', s.screen === null && s.time > 0.5 && !s.crashed, `time ${s.time.toFixed(2)}`);
  await ctx.close();
}

// ---- 4. crash screen (a deliberate error; kept out of the console verdict) ----
{
  const { page, ctx } = await open('?play&unlock=all&seed=3', { record: false });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.evaluate(() => { __dungey.game.enemies = null; });
  await sleep(700);
  const s = await state(page);
  const shot = await goldPixels(page); // the crash text is white on black; just make sure the frame is not the game
  check('crash screen: a throwing update halts the loop and shows the crash state', s.crashed === true && errors.some((m) => /TypeError|null|iterable|enemies/.test(m)), `crashed ${s.crashed}, errors ${errors.length}`);
  const t = (await state(page)).time; await sleep(400);
  check('crash screen: nothing keeps running behind it', (await state(page)).time === t);
  await ctx.close();
}

await rec.drain({ frames: () => [] });
const verdict = judge(rec.events);
console.log(`\nconsole and page problems (boot, run, fade, no-storage pages): ${verdict.bad.length}`);
verdict.bad.slice(0, 20).forEach((e) => console.log(`  [${e.frame}] ${e.kind}: ${e.text.split('\n')[0]}`));
check('no console errors, warnings, page errors or failed requests', verdict.ok);
const failed = checks.filter((c) => !c.ok);
console.log(`\nSMOKE ${failed.length ? 'FAIL' : 'PASS'}: ${checks.length - failed.length} of ${checks.length} checks`);
await browser.close();
process.exit(failed.length ? 1 : 0);
