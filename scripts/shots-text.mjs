// 0.1.1 text check: screenshots of every screen at 960x540 for a manual look.
//   node scripts/shots-text.mjs [outdir] [--dist]
import fs from 'node:fs';
import path from 'node:path';
const { launch, serve, GAME_ORIGIN } = await import('./harness-lib.mjs');
const out = path.resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) ?? '/tmp/claude-0/shots-text');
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
const runs = Array.from({ length: 20 }, (_, i) => ({ time: 600 + i * 37, kills: 1000 + i * 91, score: 99000 + i * 1234, floor: 1 + (i % 4), overtime: i % 3 === 0, seed: 4000000000 + i * 12345 }));
const SAVE = { v: 1, best: { score: 123456, time: 1234, kills: 4567 }, runs, settings: {}, hintSeen: false };
const problems = [];
async function open(query, { saved = true } = {}) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  await page.addInitScript(VIRTUAL);
  if (saved) await page.addInitScript((d) => { try { localStorage.setItem('dungey.v1', JSON.stringify(d)); } catch {} }, SAVE);
  await page.goto(`${GAME_ORIGIN}/${query}`);
  await page.waitForFunction(() => window.__dungey, null, { polling: 50 });
  const t = (n) => page.evaluate((k) => window.__tick(k), n);
  await t(4);
  return { page, t, key: async (k, n = 2) => { await page.keyboard.press(k); await t(n); }, shot: async (name) => { await t(2); await page.screenshot({ path: path.join(out, `${name}.png`) }); } };
}
let s = await open('?seed=7');
await s.shot('01-title');
await s.key('ArrowDown'); await s.key('Enter'); await s.shot('02-howto'); await s.key('Escape');
await s.key('ArrowDown'); await s.key('ArrowDown'); await s.key('Enter'); await s.shot('03-history');
await s.key('Escape');
for (let i = 0; i < 3; i++) await s.key('ArrowDown'); await s.key('Enter'); await s.shot('04-settings');
await s.page.close();
s = await open('?seed=7', { saved: false }); await s.shot('01b-title-fresh'); await s.page.close();
s = await open('?play&unlock=all&seed=7&shake=0', { saved: false });
await s.shot('05-hud-first-run');
await s.key('Escape'); await s.shot('06-pause'); await s.key('Escape');
await s.page.evaluate(async () => {
  const d = __dungey; const B = await import('/src/build.js'); const G = d.game;
  B.build.weapons.push('orbit'); B.build.weapons.push('lance');
  for (const [id, n] of Object.entries({ multishot: 2, haste: 2, crit: 2, power: 9, ward: 1, barrier: 1 })) B.build.upgrades[id] = n;
  B.build.active.push('splinter', 'razorwind', 'bastion', 'deadeye');
  G.hp = 99; G.enemies.length = 0; d.spawnBoss(d.player.x + 150, d.player.y - 30);
  const P = await import('/src/config.js'); G.time = 754; G.kills = 1234; G.score = 123456;
});
await s.t(10); await s.shot('07-hud-boss-bar-full-build');
await s.page.evaluate(async () => {
  const B = await import('/src/build.js'); const G = __dungey.game;
  B.build.upgrades = { multishot: 2 }; B.build.weapons.length = 1; B.build.active.length = 0;
  G.boss = null; G.enemies.length = 0;
  G.pick = { reason: 'level', timeLeft: 12, options: [{ kind: 'upgrade', id: 'pierce' }, { kind: 'weapon', id: 'orbit' }, { kind: 'upgrade', id: 'scholar' }] };
});
await s.shot('08-pick-synergy');
await s.page.evaluate(() => { __dungey.game.pick.reason = 'boss'; __dungey.game.pick.options = [{ kind: 'weapon', id: 'lance' }, { kind: 'upgrade', id: 'haste' }, { kind: 'upgrade', id: 'ward' }]; });
await s.shot('08b-pick-boss');
await s.page.evaluate(() => { __dungey.game.pick = null; });
await s.t(2); await s.key('Tab'); await s.shot('09-tab-map'); await s.key('Tab');
await s.page.evaluate(() => { __dungey.beginDescend(); });
await s.t(24 + 30); await s.shot('10-floor-card');
await s.t(80);
await s.page.evaluate(() => { const g = __dungey.game; g.hp = 0; g.state = 'dead'; });
await s.t(10); await s.shot('11-death');
await s.page.evaluate(() => { __dungey.game.debug = true; }); await s.t(2);
await s.page.close();
s = await open('?play&unlock=all&seed=7&debug', { saved: false }); await s.t(5); await s.shot('12-debug-hud'); await s.page.close();
console.log('screens in', out, '| console problems:', problems.length, problems.slice(0, 5));
await browser.close();
