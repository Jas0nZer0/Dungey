// Soak run: a scripted bot plays for N minutes of real time while every console message, page error,
// unhandled rejection and failed request is recorded. Fails (exit 1) on any error or warning that is
// not whitelisted in scripts/harness-lib.mjs. Output goes to soak-out/ (gitignored); only the summary
// numbers belong in MILESTONES.md.
//
//   node scripts/soak.mjs --browser chromium --minutes 20 --seed 1
//   node scripts/soak.mjs --browser chromium --minutes 5 --offset 930 --invuln   (overtime and the 160 entity cap)
//   node scripts/soak.mjs --browser firefox            (after: npx playwright install firefox)
//   node scripts/soak.mjs --browser webkit             (after: npx playwright install webkit)
// Options: --width 960 --height 540 --label name --iframe (play inside the iframe harness)
import fs from 'node:fs';
import path from 'node:path';
import {
  launch, serve, createRecorder, judge, parseArgs, sleep, RECORDER_INIT, FRAMES_INIT, readFrames, GAME_ORIGIN, root,
} from './harness-lib.mjs';
import { createBot } from './bot-lib.mjs';

const args = parseArgs();
const browserName = args.browser ?? 'chromium';
const minutes = Number(args.minutes ?? 20);
const seed = Number(args.seed ?? 1);
const offset = Number(args.offset ?? 0);
const width = Number(args.width ?? 960);
const height = Number(args.height ?? 540);
const label = args.label ?? `${browserName}-${minutes}m${offset ? `-off${offset}` : ''}-s${seed}`;
const outDir = path.join(root, 'soak-out');
fs.mkdirSync(outDir, { recursive: true });

const browser = await launch(browserName);
const ctx = await browser.newContext({ viewport: { width, height } });
await serve(ctx);
const page = await ctx.newPage();
const rec = createRecorder();
rec.attach(page);
await page.addInitScript(RECORDER_INIT);
await page.addInitScript(FRAMES_INIT);
await page.goto(`${GAME_ORIGIN}/?unlock=all&seed=${seed}`);
await page.waitForFunction(() => window.__dungey);
await sleep(500);

const bot = createBot(page, { seed, invuln: !!args.invuln, offset, fastDeath: !!args.fastDeath });
const t0 = Date.now();
const end = t0 + minutes * 60_000;
let nextReport = t0 + 60_000;
const heapSamples = [];
let crashed = false;
let maxEnemies = 0;
let maxTime = 0;
let maxFloor = 1;
await page.evaluate(() => window.__frames.reset());

while (Date.now() < end) {
  let r;
  try { r = await bot.step(); } catch (err) { rec.add('harness', `bot step failed: ${err.message}`); await sleep(500); continue; }
  if (r.crashed) { crashed = true; rec.add('pageerror', 'the game showed its crash screen'); break; }
  maxEnemies = Math.max(maxEnemies, r.s.enemies);
  maxTime = Math.max(maxTime, r.s.time + r.s.offset);
  maxFloor = Math.max(maxFloor, r.s.floor);
  await rec.drain(page);
  if (Date.now() > nextReport) {
    nextReport += 60_000;
    const heap = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null).catch(() => null);
    heapSamples.push(heap);
    fs.writeFileSync(path.join(outDir, `${label}.partial.json`), JSON.stringify({ minute: +((Date.now() - t0) / 60000).toFixed(1), bot: bot.stats, counts: rec.counts, problems: rec.events.filter((e) => judge([e]).bad.length).map((e) => `${e.kind}: ${e.text}`).slice(0, 20), maxEnemies, maxFloor }, null, 1));
    console.log(`${((Date.now() - t0) / 60000).toFixed(1)} min  run time ${r.s.time.toFixed(0)}s  floor ${r.s.floor}  enemies ${r.s.enemies}  deaths ${bot.stats.deaths}  heap ${heap ? (heap / 1048576).toFixed(1) : 'n/a'} MB  problems ${rec.events.filter((e) => judge([e]).bad.length).length}`);
  }
  await sleep(60);
}
await bot.releaseKeys();
await rec.drain(page);
const frames = await readFrames(page);
const verdict = judge(rec.events);
const summary = {
  label, browser: browserName, minutes, seed, offset, wallSeconds: Math.round((Date.now() - t0) / 1000),
  bot: bot.stats, maxEnemies, maxRunClock: Math.round(maxTime), maxFloor, crashed,
  consoleCounts: rec.counts, problems: verdict.bad.length, frames, heapMBByMinute: heapSamples.map((h) => (h ? +(h / 1048576).toFixed(1) : null)),
  ok: verdict.ok && !crashed,
};
fs.writeFileSync(path.join(outDir, `${label}.json`), JSON.stringify({ summary, problems: verdict.bad, all: rec.events.filter((e) => !/^console\.(log|info|debug)$/.test(e.kind)) }, null, 1));
console.log(JSON.stringify(summary, null, 1));
if (verdict.bad.length) console.log('PROBLEMS:\n' + verdict.bad.slice(0, 20).map((e) => `  ${e.kind}: ${e.text}`).join('\n'));
console.log(summary.ok ? 'SOAK PASS' : 'SOAK FAIL');
await browser.close();
process.exit(summary.ok ? 0 : 1);
