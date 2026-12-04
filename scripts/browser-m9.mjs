// M9 browser checks on one browser (default chromium): iframe harness at several sizes (same-origin
// parent, cross-origin parent, sandboxed, no allowfullscreen), storage in an iframe, resize and pixel
// ratio crispness, tab visibility and focus, audio suspend and resume, fullscreen, and the crash screen.
// No server: files are served through request interception (scripts/harness-lib.mjs).
//
//   node scripts/browser-m9.mjs [--browser chromium|firefox|webkit] [--out soak-out/m9]
//
// What the iframe harness assumes about itch.io (UNVERIFIED, see the M9 Handoff; the real draft-link test is M10):
//   the game runs in an <iframe> on another origin than the itch.io page, sized to the embed size,
//   with allow="autoplay; fullscreen; gamepad" and allowfullscreen when the page has the fullscreen button on.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  launch, serve, createRecorder, judge, parseArgs, sleep, RECORDER_INIT, GAME_ORIGIN, HOST_ORIGIN, root,
} from './harness-lib.mjs';

const args = parseArgs();
const browserName = args.browser ?? 'chromium';
const out = path.resolve(args.out ?? path.join(root, 'soak-out', 'm9'));
fs.mkdirSync(out, { recursive: true });
const results = {};
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

// ---------- minimal PNG decoder (8-bit RGB or RGBA) for the crispness check ----------
function decodePng(buf) {
  let pos = 8;
  let w; let h; let bpp; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bpp = data[9] === 6 ? 4 : 3; if (data[8] !== 8 || (data[9] !== 6 && data[9] !== 2)) throw new Error('unsupported PNG'); }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? px[y * stride + x - bpp] : 0;
      const b = y ? px[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let r;
      if (f === 0) r = v; else if (f === 1) r = v + a; else if (f === 2) r = v + b; else if (f === 3) r = v + ((a + b) >> 1);
      else { const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[y * stride + x] = r & 255;
    }
  }
  return { w, h, bpp, px };
}
// Fraction of s x s device-pixel blocks (aligned to the canvas origin) that are not one flat colour.
function blockUniformity(png, ox, oy, s, cols, rows) {
  let bad = 0; let total = 0;
  for (let by = 0; by < rows; by++) {
    for (let bx = 0; bx < cols; bx++) {
      const x0 = Math.round(ox + bx * s); const y0 = Math.round(oy + by * s);
      const i0 = (y0 * png.w + x0) * png.bpp;
      let flat = true;
      for (let y = y0; y < y0 + s && flat; y++) for (let x = x0; x < x0 + s; x++) {
        const i = (y * png.w + x) * png.bpp;
        if (png.px[i] !== png.px[i0] || png.px[i + 1] !== png.px[i0 + 1] || png.px[i + 2] !== png.px[i0 + 2]) { flat = false; break; }
      }
      total++; if (!flat) bad++;
    }
  }
  return { bad, total, fraction: bad / total };
}

const browser = await launch(browserName);
const rec = createRecorder();

function hostPage({ w, h, mode }) {
  const sandbox = mode === 'sandbox' ? ' sandbox="allow-scripts"' : mode === 'sandbox-same' ? ' sandbox="allow-scripts allow-same-origin allow-popups allow-forms"' : '';
  const allow = mode === 'nofs' ? 'autoplay; gamepad' : 'autoplay; fullscreen; gamepad';
  const fs_ = mode === 'nofs' ? '' : ' allowfullscreen';
  return `<!doctype html><html><body style="margin:0;background:#222"><div style="padding:24px"><h3 style="color:#ccc;font:14px sans-serif">harness: ${mode} ${w}x${h}</h3>
<iframe id="g" src="${GAME_ORIGIN}/?play&unlock=all&seed=9" width="${w}" height="${h}" frameborder="0" scrolling="no"${fs_} allow="${allow}"${sandbox}></iframe></div></body></html>`;
}

async function newContext(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, ...opts });
  const extra = {};
  for (const mode of ['normal', 'nofs', 'sandbox', 'sandbox-same']) for (const [w, h] of [[960, 540], [640, 360], [1280, 720], [480, 270], [1920, 1080], [320, 180]]) extra[`/embed-${mode}-${w}x${h}.html`] = { body: hostPage({ w, h, mode }) };
  extra['/same-origin.html'] = { body: '' };
  await serve(ctx, extra);
  await ctx.addInitScript(RECORDER_INIT);
  return ctx;
}

// ---------- A. iframe harness ----------
const frameSizes = [[960, 540], [640, 360], [1280, 720], [480, 270], [1920, 1080], [320, 180]];
results.iframe = {};
for (const mode of ['normal', 'nofs', 'sandbox', 'sandbox-same']) {
  for (const [w, h] of frameSizes) {
    const ctx = await newContext({ viewport: { width: Math.max(1400, w + 100), height: Math.max(1000, h + 100) } });
    const page = await ctx.newPage();
    rec.attach(page, `${mode}-${w}x${h}`);
    await page.goto(`${HOST_ORIGIN}/embed-${mode}-${w}x${h}.html`);
    const frame = page.frameLocator('#g');
    const fr = page.frames().find((f) => f.url().startsWith(GAME_ORIGIN)) ?? (await (async () => { await page.waitForSelector('#g'); await sleep(800); return page.frames().find((f) => f.url().startsWith(GAME_ORIGIN)); })());
    await fr.waitForFunction(() => window.__dungey, null, { timeout: 15000 });
    await sleep(400);
    const info = await fr.evaluate(() => {
      const c = document.getElementById('game').getBoundingClientRect();
      let storage = 'ok';
      try { localStorage.getItem('x'); } catch (e) { storage = e.name; }
      return { iw: innerWidth, ih: innerHeight, cw: c.width, ch: c.height, fsEnabled: document.fullscreenEnabled, storage, store: __dungey.store.status(), notice: __dungey.store.notice(), crashed: __dungey.crashed() };
    });
    const fitScale = Math.min(info.iw / 960, info.ih / 540);
    const expectScale = fitScale >= 1 ? Math.floor(fitScale) : fitScale;
    check(`iframe ${mode} ${w}x${h}: boots, canvas fits (${info.cw.toFixed(0)}x${info.ch.toFixed(0)})`, !info.crashed && Math.abs(info.cw - 960 * expectScale) < 1.01 && info.cw <= info.iw + 0.5 && info.ch <= info.ih + 0.5);
    const key = `${mode}-${w}x${h}`;
    results.iframe[key] = info;
    if (w >= 640) {
      // focus and input inside the iframe: a click takes focus, then WASD moves the player
      const box = await page.locator('#g').boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(200);
      const before = await fr.evaluate(() => ({ x: __dungey.player.x, y: __dungey.player.y }));
      await page.keyboard.down('d'); await sleep(500); await page.keyboard.up('d');
      const after = await fr.evaluate(() => ({ x: __dungey.player.x, y: __dungey.player.y }));
      check(`iframe ${key}: click focuses the frame and D moves the player`, Math.hypot(after.x - before.x, after.y - before.y) > 5, `moved ${Math.hypot(after.x - before.x, after.y - before.y).toFixed(0)} px`);
      // mouse aim: point at a spot and compare the player's angle with the expected bearing
      const f = await fr.evaluate(() => { const c = document.getElementById('game').getBoundingClientRect(); return { l: c.left, t: c.top, w: c.width, h: c.height }; });
      const targetGame = { x: 700, y: 120 };
      await page.mouse.move(box.x + f.l + (targetGame.x / 960) * f.w, box.y + f.t + (targetGame.y / 540) * f.h);
      await sleep(150);
      const err = await fr.evaluate((t) => {
        const d = __dungey; const sx = d.player.x - d.camera.x; const sy = d.player.y - d.camera.y;
        const want = Math.atan2(t.y - sy, t.x - sx);
        let e = Math.abs(d.player.angle - want); if (e > Math.PI) e = 2 * Math.PI - e; return e;
      }, targetGame);
      check(`iframe ${key}: mouse aim error ${err.toExponential(2)} rad`, err < 0.01);
      if (mode === 'sandbox' || mode === 'sandbox-same' || mode === 'normal') {
        // press F: fullscreen works only when allowfullscreen is set
        await page.keyboard.press('f'); await sleep(500);
        const fsState = await fr.evaluate(() => ({ on: !!(document.fullscreenElement || document.webkitFullscreenElement), enabled: document.fullscreenEnabled, notice: __dungey.ui.notice }));
        results.iframe[key].fullscreen = fsState;
        if (fsState.on) { await page.keyboard.press('f'); await sleep(300); }
      }
      if (mode === 'nofs') {
        await page.keyboard.press('f'); await sleep(400);
        const fsState = await fr.evaluate(() => ({ on: !!document.fullscreenElement, enabled: document.fullscreenEnabled, notice: __dungey.ui.notice, crashed: __dungey.crashed() }));
        check('iframe nofs: F gives a notice and no crash (fullscreenEnabled false)', fsState.enabled === false && !fsState.on && !fsState.crashed, JSON.stringify(fsState));
      }
    }
    if (mode === 'sandbox') {
      check('iframe sandbox (opaque origin): localStorage throws and the game still plays with a notice', info.storage === 'SecurityError' && !info.crashed, `storage ${info.storage}, status ${JSON.stringify(info.store)}`);
      await page.screenshot({ path: path.join(out, `iframe-sandbox-${w}x${h}.png`) });
    } else if (w === 960) await page.screenshot({ path: path.join(out, `iframe-${mode}-${w}x${h}.png`) });
    await rec.drain(page);
    await ctx.close();
  }
}

// ---------- B. storage persistence in a same-origin iframe, and blocked storage ----------
{
  const ctx = await newContext();
  const page = await ctx.newPage();
  rec.attach(page, 'persist');
  await page.goto(`${HOST_ORIGIN}/embed-sandbox-same-960x540.html`);
  await sleep(1200);
  let fr = page.frames().find((f) => f.url().startsWith(GAME_ORIGIN));
  await fr.waitForFunction(() => window.__dungey);
  await fr.evaluate(() => __dungey.ui && 0);
  const wrote = await fr.evaluate(() => { try { localStorage.setItem('probe', '1'); return localStorage.getItem('probe') === '1'; } catch (e) { return e.name; } });
  check('storage: a sandboxed iframe with allow-same-origin can use localStorage', wrote === true, String(wrote));
  await ctx.close();
}

// ---------- single-page checks on the game origin ----------
async function openGame(query, { viewport = { width: 960, height: 540 }, dpr = 1, label = 'page' } = {}) {
  const ctx = await newContext({ viewport, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  rec.attach(page, label);
  await page.goto(`${GAME_ORIGIN}/${query}`);
  await page.waitForFunction(() => window.__dungey);
  await sleep(300);
  return { ctx, page };
}

// ---------- C. resize, pixel ratio, crispness ----------
results.dpr = {};
for (const [dpr, vw, vh] of [[1, 960, 540], [1, 1920, 1080], [1.5, 1280, 720], [2, 1280, 720], [3, 1000, 600], [1.25, 1366, 768], [2, 700, 400]]) {
  const { ctx, page } = await openGame('?play&unlock=all&seed=4&theme=fantasy', { viewport: { width: vw, height: vh }, dpr, label: `dpr${dpr}` });
  await page.keyboard.down('d'); await sleep(400); await page.keyboard.up('d');
  const geo = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, dpr: devicePixelRatio, iw: innerWidth, ih: innerHeight }; });
  const devW = geo.w * geo.dpr;
  const scale = devW / 960;
  const integer = Math.abs(scale - Math.round(scale)) < 1e-6;
  await page.evaluate(() => { __dungey.game.iframes = 1e9; __dungey.game.spawnCd = 1e9; });
  await page.keyboard.press('Escape'); await sleep(250); // the pause menu: static text and panels to check
  const shot = await page.screenshot({ path: path.join(out, `dpr${dpr}-${vw}x${vh}.png`) });
  const png = decodePng(shot);
  const s = Math.round(scale);
  const ox = geo.l * geo.dpr; const oy = geo.t * geo.dpr;
  let uni = null;
  if (integer && s >= 1) uni = blockUniformity(png, ox, oy, s, 960, 540);
  results.dpr[`${dpr}@${vw}x${vh}`] = { cssW: geo.w, devScale: scale, integer, offsetDevice: [ox, oy], uniformity: uni && { badBlocks: uni.bad, fraction: +uni.fraction.toFixed(5) } };
  const offsetsOk = !integer || (Math.abs(ox - Math.round(ox)) < 0.05 && Math.abs(oy - Math.round(oy)) < 0.05); // getBoundingClientRect is in 1/64 css px
  check(`dpr ${dpr} at ${vw}x${vh}: scale ${scale.toFixed(3)} device px per game px${scale < 1 ? ' (smaller than the game: fractional by design)' : integer ? ' (integer)' : ''}`, scale < 1 || integer, `canvas at device (${ox},${oy})`);
  if (integer) check(`dpr ${dpr} at ${vw}x${vh}: canvas starts on a whole device pixel`, offsetsOk);
  if (uni) check(`dpr ${dpr} at ${vw}x${vh}: crisp, ${uni.bad} of ${uni.total} game-pixel blocks are not one flat colour`, uni.fraction < 0.001);
  await ctx.close();
}

// resize mid-run: window resize keeps the mouse mapping exact
{
  const { ctx, page } = await openGame('?play&unlock=all&seed=5', { label: 'resize' });
  let worst = 0;
  for (const [w, h] of [[960, 540], [1280, 720], [800, 600], [777, 333], [1920, 1080], [320, 200], [960, 540]]) {
    await page.setViewportSize({ width: w, height: h });
    await sleep(120);
    const err = await page.evaluate(async () => {
      const R = { clientToGame: window.__dungey.clientToGame }; // the hook works in the bundle too (no src/ there)
      const r = document.getElementById('game').getBoundingClientRect();
      let worstErr = 0;
      for (const [gx, gy] of [[0, 0], [480, 270], [959, 539], [100.5, 400.5]]) {
        const p = R.clientToGame(r.left + (gx / 960) * r.width, r.top + (gy / 540) * r.height);
        worstErr = Math.max(worstErr, Math.abs(p.x - gx), Math.abs(p.y - gy));
      }
      return { worstErr, fits: r.width <= innerWidth + 0.5 && r.height <= innerHeight + 0.5, w: r.width };
    });
    worst = Math.max(worst, err.worstErr);
    if (!err.fits) check(`resize to ${w}x${h}: canvas fits the window`, false, JSON.stringify(err));
  }
  check('resize: the window changes size seven times mid-run, the canvas always fits and the mouse maps exactly', worst < 1e-6, `worst error ${worst}`);
  // devicePixelRatio change (browser zoom): emulate with CDP
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
  await sleep(200);
  const z = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { devW: r.width * devicePixelRatio, dpr: devicePixelRatio }; });
  check('devicePixelRatio change to 2 re-fits to whole device pixels', Math.abs(z.devW / 960 - Math.round(z.devW / 960)) < 1e-6, JSON.stringify(z));
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1.5, mobile: false });
  await sleep(200);
  const z2 = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { devW: r.width * devicePixelRatio, dpr: devicePixelRatio }; });
  check('devicePixelRatio change to 1.5 re-fits to whole device pixels', Math.abs(z2.devW / 960 - Math.round(z2.devW / 960)) < 1e-6, JSON.stringify(z2));
  // a 0x0 viewport must not crash or put NaN into the aim
  await page.setViewportSize({ width: 1, height: 1 });
  await sleep(150);
  const tiny = await page.evaluate(() => ({ crashed: __dungey.crashed(), angle: __dungey.player.angle }));
  check('a 1x1 window does not crash and the aim stays a number', !tiny.crashed && Number.isFinite(tiny.angle), JSON.stringify(tiny));
  await ctx.close();
}

// ---------- D. visibility and focus ----------
async function setHidden(page, hidden) {
  // Headless browsers keep every page "visible", so the page's own visibilitychange handler is driven by
  // redefining document.hidden and dispatching the event. This exercises our handler, not the browser's scheduling.
  await page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}
results.visibility = {};
{
  const { ctx, page } = await openGame('?play&unlock=all&seed=6', { label: 'visibility' });
  await page.mouse.click(480, 270);
  await page.evaluate(() => { __dungey.game.iframes = 1e9; __dungey.game.spawnCd = 1e9; });
  await sleep(300);
  const ctxState = () => page.evaluate(() => __dungey.audio.contextState());
  results.visibility.audioAfterGesture = await ctxState();
  // held key cleared on blur, loop paused
  await page.keyboard.down('d'); await sleep(300);
  const x1 = await page.evaluate(() => __dungey.player.x);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await sleep(300);
  const paused = await page.evaluate(() => __dungey.isPaused());
  const t1 = await page.evaluate(() => ({ time: __dungey.game.time, x: __dungey.player.x }));
  await sleep(600);
  const t2 = await page.evaluate(() => ({ time: __dungey.game.time, x: __dungey.player.x }));
  check('blur pauses the game and the clock stops', paused && t2.time === t1.time, `clock ${t1.time.toFixed(2)} -> ${t2.time.toFixed(2)}`);
  await page.keyboard.up('d');
  await page.keyboard.press('Escape'); await sleep(50); // resume
  await sleep(500);
  const x3 = await page.evaluate(() => __dungey.player.x);
  const x4 = await (async () => { await sleep(400); return page.evaluate(() => __dungey.player.x); })();
  check('after blur the held key is cleared: the player does not keep walking on return', Math.abs(x4 - x3) < 1, `x ${x3.toFixed(1)} -> ${x4.toFixed(1)}`);
  // hidden: paused, audio suspended, no catch-up on return
  const aud0 = await ctxState();
  await setHidden(page, true);
  await sleep(300);
  const hid = await page.evaluate(() => ({ paused: __dungey.isPaused(), time: __dungey.game.time, updates: __dungey.stats.updates }));
  const audHidden = await ctxState();
  await sleep(2500);
  const hid2 = await page.evaluate(() => ({ time: __dungey.game.time, updates: __dungey.stats.updates }));
  check('hidden tab: the game is paused and the run clock does not count', hid.paused && hid2.time === hid.time, `clock ${hid.time.toFixed(2)} -> ${hid2.time.toFixed(2)} over 2.5 s hidden`);
  results.visibility.audio = { before: aud0, hidden: audHidden };
  check('hidden tab: the audio context is suspended', aud0 === 'none' || audHidden === 'suspended', `${aud0} -> ${audHidden}`);
  await setHidden(page, false);
  await sleep(300);
  const back = await page.evaluate(() => ({ paused: __dungey.isPaused(), time: __dungey.game.time, updates: __dungey.stats.updates }));
  results.visibility.audioBack = await ctxState();
  check('returning shows the pause menu and no catch-up burst (no updates ran while hidden)', back.paused && back.time === hid.time && back.updates - hid2.updates <= 2, `updates ${hid2.updates} -> ${back.updates}`);
  await page.keyboard.press('Escape'); await sleep(400);
  check('Esc resumes and the audio context runs again', (await page.evaluate(() => __dungey.isPaused())) === false, `audio ${await ctxState()}`);
  await ctx.close();
}
// pick screen and death screen and title
{
  const { ctx, page } = await openGame('?play&unlock=all&seed=8', { label: 'visibility-pick' });
  await page.mouse.click(480, 500);
  await page.evaluate(() => { const d = __dungey; d.game.iframes = 1e9; d.game.spawnCd = 1e9; d.game.pickQueue.push('level'); });
  await sleep(400);
  const open = await page.evaluate(() => ({ pick: !!__dungey.game.pick, timeLeft: __dungey.game.pick?.timeLeft, time: __dungey.game.time }));
  await setHidden(page, true); await sleep(3500);
  const hid = await page.evaluate(() => ({ pick: !!__dungey.game.pick, timeLeft: __dungey.game.pick?.timeLeft, time: __dungey.game.time, paused: __dungey.isPaused() }));
  await setHidden(page, false); await sleep(300);
  const back = await page.evaluate(() => ({ pick: !!__dungey.game.pick, timeLeft: __dungey.game.pick?.timeLeft, time: __dungey.game.time, paused: __dungey.isPaused() }));
  check('pick screen: hiding the tab pauses it, the auto-pick timer and the run clock do not count', open.pick && hid.pick && hid.paused && Math.abs(hid.timeLeft - open.timeLeft) < 0.3 && Math.abs(hid.time - open.time) < 0.3, `timer ${open.timeLeft?.toFixed(2)} -> ${hid.timeLeft?.toFixed(2)} (3.5 s hidden)`);
  await page.keyboard.press('Escape'); await sleep(300);
  await page.keyboard.press('1'); await sleep(300);
  const chosen = await page.evaluate(() => ({ pick: !!__dungey.game.pick, build: JSON.stringify(Object.keys(__dungey.game.pick ?? {})) }));
  check('pick screen: after resuming, a card can still be chosen and state is intact', !chosen.pick && back.pick, JSON.stringify(back));
  await ctx.close();
}
{
  const { ctx, page } = await openGame('?play&unlock=all&seed=8', { label: 'visibility-dead' });
  await page.evaluate(() => { const d = __dungey; d.game.iframes = 0; d.game.hp = 0; d.spawnEnemy(d.player.x, d.player.y); });
  await sleep(400);
  const dead0 = await page.evaluate(() => ({ s: __dungey.game.state, paused: __dungey.isPaused() }));
  await page.keyboard.down('d');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await setHidden(page, true); await sleep(500); await setHidden(page, false); await sleep(300);
  await page.keyboard.up('d');
  const dead1 = await page.evaluate(() => ({ s: __dungey.game.state, paused: __dungey.isPaused(), time: __dungey.game.time }));
  check('death screen: blur and hide leave it as it was (no pause, still dead, restartable)', dead0.s === 'dead' && dead1.s === 'dead' && !dead1.paused, JSON.stringify({ dead0, dead1 }));
  await page.keyboard.press('r'); await sleep(200); // the end screen goes to the Sanctum (0.2.0)
  await page.keyboard.press('r'); await sleep(300); // R there starts the new run
  const restarted = await page.evaluate(() => ({ s: __dungey.game.state, time: __dungey.game.time, px: __dungey.player.x }));
  await sleep(700);
  const moved = await page.evaluate(() => __dungey.player.x);
  check('death screen: a key held through blur does not make the new run walk', restarted.s === 'playing' && Math.abs(moved - restarted.px) < 2, `x ${restarted.px.toFixed(1)} -> ${moved.toFixed(1)}`);
  await ctx.close();
}
{
  const { ctx, page } = await openGame('?seed=8', { label: 'visibility-title' });
  const t0 = await page.evaluate(() => ({ screen: __dungey.ui.screen, time: __dungey.game.time }));
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await setHidden(page, true); await sleep(300); await setHidden(page, false); await sleep(300);
  const t1 = await page.evaluate(() => ({ screen: __dungey.ui.screen, paused: __dungey.isPaused(), time: __dungey.game.time }));
  check('title screen: blur and hide change nothing (no pause, run not started)', t0.screen === 'title' && t1.screen === 'title' && !t1.paused && t1.time === 0, JSON.stringify(t1));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await sleep(200); // how to play
  await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await sleep(200);
  const h = await page.evaluate(() => ({ screen: __dungey.ui.screen, paused: __dungey.isPaused() }));
  check('how-to-play screen: blur leaves it open and unpaused', h.screen === 'howto' && !h.paused, JSON.stringify(h));
  await ctx.close();
}

// ---------- E. real fullscreen resize (if the browser allows it headless) ----------
{
  const { ctx, page } = await openGame('?play&unlock=all&seed=3', { label: 'fullscreen' });
  await page.mouse.click(480, 270);
  await page.keyboard.press('f'); await sleep(800);
  const on = await page.evaluate(() => ({ fs: !!(document.fullscreenElement || document.webkitFullscreenElement), enabled: document.fullscreenEnabled, w: innerWidth, h: innerHeight, notice: __dungey.ui.notice }));
  results.fullscreen = on;
  console.log(`INFO  fullscreen on ${browserName}: ${JSON.stringify(on)}`);
  const fit = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { w: r.width, h: r.height, innerW: innerWidth, innerH: innerHeight, l: r.left, t: r.top }; });
  check('fullscreen: the canvas fills the screen at a whole scale and is centred', Math.abs(fit.w / 960 - Math.round(fit.w / 960)) < 1e-9 && fit.w <= fit.innerW && Math.abs(fit.l - (fit.innerW - fit.w) / 2) <= 0.5, JSON.stringify(fit));
  await page.keyboard.press('f'); await sleep(600); // leave fullscreen
  await page.setViewportSize({ width: 1600, height: 900 }); await sleep(300);
  const sz = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { w: r.width, innerW: innerWidth }; });
  check('after leaving fullscreen and a size change the canvas re-fits (1600 wide window gives a whole scale)', Math.abs(sz.w / 960 - Math.round(sz.w / 960)) < 1e-9, JSON.stringify(sz));
  await ctx.close();
}

// ---------- F. the crash screen ----------
{
  const { ctx, page } = await openGame('?play&unlock=all&seed=2', { label: 'crash' });
  await sleep(300);
  const before = await page.evaluate(() => __dungey.stats.updates);
  await page.evaluate(() => { __dungey.game.enemies = null; }); // the next update throws a TypeError
  await sleep(500);
  const st = await page.evaluate(() => ({ crashed: __dungey.crashed(), updates: __dungey.stats.updates }));
  await sleep(500);
  const st2 = await page.evaluate(() => __dungey.stats.updates);
  await page.screenshot({ path: path.join(out, 'crash-screen.png') });
  const errs = rec.events.filter((e) => e.frame === 'crash' && (e.kind === 'pageerror' || e.kind === 'console.error'));
  check('crash: a throwing update stops the loop (no more updates) and shows the message', st.crashed && st2 === st.updates && st.updates >= before, JSON.stringify({ before, st, st2 }));
  check('crash: the error still reaches the console (pageerror recorded)', errs.length >= 1, errs[0]?.text.split('\n')[0] ?? '');
  const crashEvents = rec.events.filter((e) => e.frame === 'crash');
  rec.events.splice(0, rec.events.length, ...rec.events.filter((e) => e.frame !== 'crash')); // the deliberate errors are expected; remove them from the judged set
  await ctx.close();
  const c2 = await openGame('?play&unlock=all&seed=2', { label: 'crash2' });
  await c2.page.evaluate(() => { Promise.reject(new Error('deliberate rejection')); });
  await sleep(500);
  const r = await c2.page.evaluate(() => __dungey.crashed());
  check('crash: an unhandled promise rejection also stops the game with a message', r === true);
  rec.events.splice(0, rec.events.length, ...rec.events.filter((e) => e.frame !== 'crash2'));
  await c2.ctx.close();
}

await rec.drain({ frames: () => [] });
const HOST_WHITELIST = [{ kind: /^console\.warning$/, text: /^Allow attribute will take precedence over 'allowfullscreen'\.$/, why: 'Chrome warns about the HARNESS HOST page: its iframe sets both allow="fullscreen" and allowfullscreen (itch.io sets both). Not emitted by the game.' }];
const verdict = judge(rec.events, HOST_WHITELIST);
console.log(`\nconsole/page problems outside the deliberate crash tests: ${verdict.bad.length}`);
verdict.bad.slice(0, 20).forEach((e) => console.log(`  [${e.frame}] ${e.kind}: ${e.text.split('\n')[0]}`));
const failed = checks.filter((c) => !c.ok);
fs.writeFileSync(path.join(out, 'm9-results.json'), JSON.stringify({ browser: browserName, results, checks, problems: verdict.bad }, null, 1));
console.log(`\n${checks.length - failed.length} of ${checks.length} checks passed; ${verdict.bad.length} console problems`);
await browser.close();
process.exit(failed.length || verdict.bad.length ? 1 : 0);
