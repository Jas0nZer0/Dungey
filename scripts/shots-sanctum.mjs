// P2 look check: screenshots of the Sanctum web (each branch) and the screens that lead to it, at 960x540.
//   node scripts/shots-sanctum.mjs [outdir] [--dist]
import fs from 'node:fs';
import path from 'node:path';
const { launch, serve, GAME_ORIGIN } = await import('./harness-lib.mjs');
const out = path.resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) ?? '/tmp/claude-0/shots-sanctum');
fs.mkdirSync(out, { recursive: true });
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
await serve(ctx);
const VIRTUAL = () => {
  let vt = 1000; let q = [];
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  performance.now = () => vt;
  window.__tick = (n = 1) => { for (let i = 0; i < n; i++) { vt += 1000 / 60; const cbs = q; q = []; for (const cb of cbs) cb(vt); } };
};
const SAVE = {
  v: 2, best: { score: 4321, time: 95, kills: 140 }, runs: [], settings: {}, hintSeen: true,
  embers: 260, lifetimeEmbers: 400, ranks: { skilltree: 1, hourglass: 3, kindling: 1 },
};
const problems = [];
const page = await ctx.newPage();
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
await page.addInitScript(VIRTUAL);
await page.addInitScript((d) => { try { localStorage.setItem('dungey.v1', JSON.stringify(d)); } catch {} }, SAVE);
await page.goto(`${GAME_ORIGIN}/?seed=7`);
await page.waitForFunction(() => window.__dungey, null, { polling: 50 });
const t = (n) => page.evaluate((k) => window.__tick(k), n);
const key = async (k, n = 2) => { await page.keyboard.press(k); await t(n); };
const shot = async (name) => { await t(2); await page.screenshot({ path: path.join(out, `${name}.png`) }); };
await t(4);
await shot('01-title');
await key('ArrowUp'); await key('Enter'); // Sanctum is the last title button
await shot('02-sanctum-root');
for (let i = 0; i < 7; i++) { // E: the first node of each branch in turn, the web scrolls to it
  await key('e');
  const id = await page.evaluate(() => __dungey.ui.focus);
  await shot(`${String(i + 3).padStart(2, '0')}-${id}`);
}
for (let i = 0; i < 4; i++) await key('ArrowRight'); // along a chain
await shot('10-chain');
await key('Escape');
await key('Enter'); // Play: a returning player lands in the Sanctum, New run selected
await key('Enter'); // New run
await t(60);
await page.evaluate(() => { const d = __dungey; d.game.embers = 17; d.game.iframes = 0; d.game.hp = 0; d.spawnEnemy(d.player.x, d.player.y); });
await t(30);
await shot('11-end-screen');
await key('Enter');
await shot('12-sanctum-after-run');
await key('Enter');
await t(10);
const s = await page.evaluate(() => ({ screen: __dungey.ui.screen, state: __dungey.game.state, limit: __dungey.game.timeLimit }));
console.log('after New run', JSON.stringify(s));
// a fresh save: only the root, and one ring of ????
await page.evaluate(() => { const d = __dungey.store.data; d.ranks = {}; d.embers = 5; __dungey.ui.cam = { x: 0, y: 0 }; __dungey.ui.focus = null; });
await key('Escape'); await key('Escape'); // pause, then nothing: use the pause menu's Quit
await page.evaluate(() => { __dungey.game.iframes = 0; __dungey.game.hp = 0; __dungey.spawnEnemy(__dungey.player.x, __dungey.player.y); });
await t(30);
await key('Enter');
await shot('13-fresh-save');
// purchase feedback: buy the root, catch the flash, the running gold and the fade-in
const selectNode = (id) => page.evaluate((n) => { const u = __dungey.ui; u.focus = n; u.sel = __dungey.sanctumRects(u.cam, __dungey.store.data.ranks).findIndex((r) => r.id === n); }, id);
await selectNode('skilltree');
await page.keyboard.press('Enter');
await t(4); await page.screenshot({ path: path.join(out, '14-buy-flash.png') });
await t(10); await page.screenshot({ path: path.join(out, '15-buy-gold.png') });
await t(22); await page.screenshot({ path: path.join(out, '16-buy-reveal.png') });
await t(40); await page.screenshot({ path: path.join(out, '17-buy-done.png') });
await selectNode('hourglass'); // 0 embers left: refused
await page.keyboard.press('Enter');
await t(3); await page.screenshot({ path: path.join(out, '18-refused-shake.png') });
await browser.close();
console.log(problems.length ? `problems:\n${problems.join('\n')}` : 'no page errors');
console.log(`shots in ${out}`);
