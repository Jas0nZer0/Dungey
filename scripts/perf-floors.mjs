// Frame cost per floor theme on Chromium (floor 1 fantasy, floor 2 mix, floor 3 gothic) at the 160 enemy cap.
// Headless, software rendering: not real-hardware numbers.   node scripts/perf-floors.mjs [--seconds 8]
import { launch, serve, parseArgs, sleep, FRAMES_INIT, readFrames, GAME_ORIGIN } from './harness-lib.mjs';

const args = parseArgs();
const seconds = Number(args.seconds ?? 8);
const browser = await launch('chromium');
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
await serve(ctx);
const page = await ctx.newPage();
await page.addInitScript(FRAMES_INIT);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
const busy = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
for (const floor of [1, 2, 3]) {
  await page.goto(`${GAME_ORIGIN}/?play&unlock=all&seed=3`);
  await page.waitForFunction(() => window.__dungey);
  await page.evaluate((f) => {
    const d = window.__dungey;
    while (d.game.floor < f) d.descend();
    d.game.timeOffset = 930; d.game.iframes = 1e9; d.game.spawnCd = 0;
  }, floor);
  await sleep(4000); // fill to the cap
  await page.evaluate(() => window.__frames.reset());
  const b0 = await busy();
  await sleep(seconds * 1000);
  const b1 = await busy();
  const f = await readFrames(page);
  const enemies = await page.evaluate(() => window.__dungey.game.enemies.length);
  console.log(`floor ${floor}: enemies ${enemies}, ${JSON.stringify(f)}, main-thread busy ${(((b1 - b0) * 1000) / f.frames).toFixed(2)} ms/frame`);
}
await browser.close();
