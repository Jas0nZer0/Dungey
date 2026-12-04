// Fix 1 check (0.1.1): screenshots at the black hold, first fade-in frame, a middle frame and the first
// frame after the fade, on floors 1->2 and 2->3, with numeric camera, player and pixel comparisons.
//   node scripts/shots-transition.mjs [outdir]
import fs from 'node:fs';
import path from 'node:path';
const { launch, serve, GAME_ORIGIN } = await import('./harness-lib.mjs');
const out = path.resolve(process.argv[2] ?? '/tmp/claude-0/shots');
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
const info = (page) => page.evaluate(() => {
  const d = __dungey; const g = d.game;
  return { floor: g.floor, phase: g.transition?.phase ?? null, cam: { ...d.camera }, px: Math.round(d.player.x - d.camera.x), py: Math.round(d.player.y - d.camera.y), fade: g.transition ? (g.transition.phase === 'hold' ? 1 : g.transition.phase === 'in' ? 1 - g.transition.t / 0.4 : g.transition.t / 0.4) : 0 };
});
let bad = 0;
for (const [from, to] of [[1, 2], [2, 3]]) {
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.addInitScript(VIRTUAL);
  await page.goto(`${GAME_ORIGIN}/?play&unlock=all&seed=7&shake=0&debug`);
  await page.waitForFunction(() => window.__dungey, null, { polling: 50 });
  const tick = (n) => page.evaluate((k) => window.__tick(k), n);
  await tick(3);
  await page.evaluate((f) => { const d = __dungey; while (d.game.floor < f) d.descend(); d.game.hp = 99; }, from);
  await tick(3);
  await page.evaluate(() => { __dungey.beginDescend(); });
  const frames = {};
  const shot = async (name) => { frames[name] = { ...(await info(page)) }; frames[name].file = path.join(out, `f${from}-${to}-${name}.png`); await page.screenshot({ path: frames[name].file }); await page.evaluate((n) => { const c = document.querySelector('canvas'); (window.__px ??= {})[n] = c.getContext('2d').getImageData(0, 0, 960, 540).data; }, name); };
  // advance until the phase changes
  const until = async (cond, max = 400) => { for (let i = 0; i < max; i++) { if (await page.evaluate(cond)) return; await tick(1); } throw new Error('timeout'); };
  await until(() => __dungey.game.transition?.phase === 'hold');
  await tick(30); await shot('1-hold');
  await until(() => __dungey.game.transition?.phase === 'in');
  await tick(1); await shot('2-in-first');
  await tick(10); await shot('3-in-mid');
  await until(() => !__dungey.game.transition);
  await tick(1); await shot('4-after');
  const r = Object.entries(frames).map(([k, v]) => `${k.padEnd(11)} floor ${v.floor} phase ${String(v.phase).padEnd(4)} cam ${v.cam.x},${v.cam.y} player@screen ${v.px},${v.py} fade ${v.fade?.toFixed(2)}`);
  console.log(`\nFloors ${from} to ${to}\n${r.join('\n')}`);
  const a = frames['2-in-first']; const b = frames['4-after']; const h = frames['1-hold'];
  const same = a.cam.x === b.cam.x && a.cam.y === b.cam.y && a.px === b.px && a.py === b.py && h.cam.x === b.cam.x && h.cam.y === b.cam.y;
  console.log(same ? 'camera and player position identical in hold, first fade-in and after: OK' : 'MISMATCH'); if (!same) bad++;
  const m = frames['3-in-mid']; const k = 1 - m.fade;
  const res = await page.evaluate((k) => {
    const A = window.__px['3-in-mid']; const B = window.__px['4-after'];
    let sum = 0; let n = 0; let max = 0;
    for (let y = 330; y < 440; y++) for (let x = 0; x < 960; x++) for (let c = 0; c < 3; c++) { const i = (y * 960 + x) * 4 + c; const d = Math.abs(A[i] - B[i] * k); sum += d; n++; if (d > max) max = d; }
    return { mean: sum / n, max };
  }, k);
  console.log(`pixel check, mid fade-in frame vs after x (1 - fade = ${k.toFixed(2)}), world rows 330-440 (clear of the card text): mean abs diff ${res.mean.toFixed(2)}, max ${res.max.toFixed(0)} (scale 0 to 255)`);
  console.log('page errors:', problems.length);
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
