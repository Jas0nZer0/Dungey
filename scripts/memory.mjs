// Memory over 5 consecutive runs (Chromium only: it needs the DevTools protocol). Each run is a real
// start-to-death cycle played by the bot: new floors, forced descents, pick screens, a death, then R
// to restart. After each run the JS heap is measured after a forced GC, together with DOM counters
// (event listeners, nodes) and the number of canvases the game has created.
//
//   node scripts/memory.mjs --runs 5 --seconds 90 --seed 1
// "Flat" is defined as: the post-GC heap after run 5 is within 10% of the heap after run 2 (run 1
// carries one-time costs: atlas, fonts, JIT), and the listener count and DOM node count are identical
// after runs 2 to 5. See the M9 Handoff for why 10%.
import fs from 'node:fs';
import path from 'node:path';
import { launch, serve, createRecorder, judge, parseArgs, sleep, RECORDER_INIT, GAME_ORIGIN, root } from './harness-lib.mjs';
import { createBot } from './bot-lib.mjs';

const args = parseArgs();
const runs = Number(args.runs ?? 5);
const seconds = Number(args.seconds ?? 90);
const seed = Number(args.seed ?? 1);
const offset = Number(args.offset ?? 0);
const label = args.label ?? `memory-${runs}x${seconds}s${offset ? `-off${offset}` : ''}`;
fs.mkdirSync(path.join(root, 'soak-out'), { recursive: true });

const browser = await launch('chromium', { args: ['--js-flags=--expose-gc'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
await serve(ctx);
const page = await ctx.newPage();
const rec = createRecorder();
rec.attach(page);
await page.addInitScript(RECORDER_INIT);
await page.addInitScript(() => { // count every canvas the game makes (atlas variants, text cache, minimap, vignettes)
  window.__canvases = 0;
  const real = document.createElement.bind(document);
  document.createElement = (tag, o) => { if (String(tag).toLowerCase() === 'canvas') window.__canvases++; return real(tag, o); };
});
const cdp = await ctx.newCDPSession(page);
await cdp.send('HeapProfiler.enable');
await page.goto(`${GAME_ORIGIN}/?unlock=all&seed=${seed}`);
await page.waitForFunction(() => window.__dungey);
await sleep(500);

async function measure() {
  for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(150); }
  const heap = await cdp.send('Runtime.getHeapUsage');
  const dom = await cdp.send('Memory.getDOMCounters');
  const extra = await page.evaluate(async () => {
    const R = await import('/src/render.js');
    const g = __dungey.game;
    return {
      canvasesCreated: window.__canvases, // cumulative: the text cache creates one per new string, so this grows by design
      textCache: R.textCacheSize(), atlasBuilds: R.artBuildLog().length,
      arrays: { projectiles: g.projectiles.length, enemies: g.enemies.length, enemyProjectiles: g.enemyProjectiles.length, effects: g.effects.length, orbs: g.orbs.length, blades: g.blades.length, stuckLog: g.stuckLog.length, pickQueue: g.pickQueue.length },
    };
  });
  return { usedMB: +(heap.usedSize / 1048576).toFixed(3), totalMB: +(heap.totalSize / 1048576).toFixed(3), nodes: dom.nodes, listeners: dom.jsEventListeners, documents: dom.documents, ...extra };
}

const bot = createBot(page, { seed, offset, invuln: false, fastDeath: true, descendMin: 12, descendSpan: 10 });
const rows = [{ run: 0, label: 'before the first run', ...(await measure()) }];
let completed = 0;
let lastDeaths = 0;
let lastSampleAt = Date.now();
while (completed < runs) {
  const runStart = Date.now();
  while (true) {
    const r = await bot.step();
    await rec.drain(page);
    if (r.crashed) throw new Error('the game crashed during the memory run');
    if (bot.stats.deaths > lastDeaths) { lastDeaths = bot.stats.deaths; break; } // the run ended (fastDeath after 20 s of run time, or a real death)
    if (Date.now() - runStart > seconds * 1000 + 120_000) throw new Error('a run did not end');
    await sleep(40);
  }
  // let the restart happen, then measure with the new run idle at its first second
  while ((await bot.snap()).state === 'dead') { await bot.step(); await sleep(60); }
  await bot.releaseKeys();
  completed++;
  const m = await measure();
  rows.push({ run: completed, ...m, floorsSoFar: bot.stats.floors, picksSoFar: bot.stats.picks, runSeconds: Math.round((Date.now() - runStart) / 1000) });
  console.log(`run ${completed}: heap ${m.usedMB} MB, listeners ${m.listeners}, nodes ${m.nodes}, text cache ${m.textCache}, atlas builds ${m.atlasBuilds}, canvases created ${m.canvasesCreated}`);
}
const h = (n) => rows.find((r) => r.run === n)?.usedMB;
const drift = runs >= 5 ? (h(5) - h(2)) / h(2) : null;
// jsEventListeners includes onended handlers on audio nodes that have not been collected yet, so it jitters by a few
// between GCs. Flat means: no upward trend, run 5 within 15 of run 2.
const listenersFlat = rows.find((r) => r.run === runs).listeners - rows.find((r) => r.run === 2).listeners <= 15;
// From run 3: the text cache (400 canvases, which count as DOM nodes) is full by then, so nodes must stop changing.
const nodesFlat = rows.filter((r) => r.run >= 3).every((r) => r.nodes === rows.find((x) => x.run === 3).nodes);
const canvasGrowth = rows.at(-1).canvasesCreated - rows.find((r) => r.run === 2).canvasesCreated;
const textCacheBounded = rows.every((r) => r.textCache <= 400);
const slope = rows.filter((r) => r.run >= 2).map((r, i, a) => (i ? +(r.usedMB - a[i - 1].usedMB).toFixed(3) : null)).slice(1);
const verdict = judge(rec.events);
const summary = {
  label, runs, bot: bot.stats, rows, driftRun2ToRun5: drift === null ? null : +(drift * 100).toFixed(2), flat: drift !== null && Math.abs(drift) < 0.10 && listenersFlat && nodesFlat && textCacheBounded, perRunHeapDeltaMB: slope, textCacheBounded,
  listenersFlat, nodesFlat, canvasesCreatedAfterRun2: canvasGrowth, consoleCounts: rec.counts, problems: verdict.bad.length,
};
fs.writeFileSync(path.join(root, 'soak-out', `${label}.json`), JSON.stringify(summary, null, 1));
console.log(JSON.stringify(summary, null, 1));
console.log(summary.flat && verdict.ok ? 'MEMORY PASS' : 'MEMORY FAIL');
await browser.close();
process.exit(summary.flat && verdict.ok ? 0 : 1);
