// Performance on Chromium (DevTools protocol): cold start breakdown, frame times at the 160-enemy cap,
// GC pauses and per-frame allocation. Headless Chromium has no GPU, so these are NOT real-hardware numbers.
//
//   node scripts/perf.mjs --what cold            (cold start, 5 loads, plus a 4x CPU throttle)
//   node scripts/perf.mjs --what frames --minutes 5 --seed 1
// Output goes to soak-out/ (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import { launch, serve, parseArgs, sleep, RECORDER_INIT, FRAMES_INIT, readFrames, GAME_ORIGIN, root } from './harness-lib.mjs';
import { createBot } from './bot-lib.mjs';
import { listFiles } from './audit-lib.mjs';

const args = parseArgs();
const what = args.what ?? 'cold';
const seed = Number(args.seed ?? 1);
fs.mkdirSync(path.join(root, 'soak-out'), { recursive: true });
const browser = await launch('chromium');
const report = {};

// Longest chain of static imports from main.js: each level is one more round trip on a real network,
// because the browser only learns about a module's imports after it has fetched and parsed it.
function importDepth() {
  const src = path.join(root, 'src');
  const graph = new Map();
  for (const f of listFiles(src, ['.js'])) {
    const text = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const deps = [...text.matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|import\s*['"](\.[^'"]+)['"]/g)].map((m) => path.resolve(path.dirname(f), m[1] ?? m[2]));
    graph.set(f, deps);
  }
  const memo = new Map();
  const depth = (f) => { if (memo.has(f)) return memo.get(f); memo.set(f, 1); const d = 1 + Math.max(0, ...(graph.get(f) ?? []).map(depth)); memo.set(f, d); return d; };
  const main = path.join(src, 'main.js');
  const bytes = [...graph.keys()].reduce((a, f) => a + fs.statSync(f).size, 0);
  return { modules: graph.size, depth: depth(main), bytes, bytesKB: Math.round(bytes / 1024) };
}

if (what === 'cold') {
  report.imports = importDepth();
  const css = fs.statSync(path.join(root, 'style.css')).size + fs.statSync(path.join(root, 'index.html')).size;
  report.imports.htmlCssBytes = css;
  for (const throttle of [1, 4]) {
    const runs = [];
    for (let i = 0; i < 5; i++) {
      const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
      await serve(ctx);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
      await page.goto(`${GAME_ORIGIN}/?seed=3`, { waitUntil: 'commit' });
      await page.waitForFunction(() => window.__dungey && performance.getEntriesByName('dungey:first-frame').length, null, { timeout: 60000 });
      await sleep(300);
      const t = await page.evaluate(async () => {
        const nav = performance.getEntriesByType('navigation')[0];
        const mark = (n) => performance.getEntriesByName(`dungey:${n}`)[0]?.startTime ?? null;
        const res = performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.js'));
        const R = await import('/src/render.js');
        return {
          responseEnd: nav.responseEnd, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd,
          mainStart: mark('main-start'), wired: mark('wired'), firstFrame: mark('first-frame'),
          modulesFetched: res.length, lastModuleEnd: Math.max(...res.map((r) => r.responseEnd)),
          atlasBuilds: R.artBuildLog().map((b) => +b.ms.toFixed(1)),
          fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        };
      });
      runs.push(t);
      await ctx.close();
    }
    const med = (k) => { const a = runs.map((r) => r[k]).filter((v) => v != null).sort((x, y) => x - y); return a.length ? +a[Math.floor(a.length / 2)].toFixed(1) : null; };
    report[`cold_cpu${throttle}x`] = {
      note: 'median of 5 fresh loads; files served from memory by request interception, so network time is ~0 (see imports.depth for the real-network cost)',
      responseEnd: med('responseEnd'), modulesFetched: med('modulesFetched'), lastModuleEnd: med('lastModuleEnd'),
      mainStart_ms: med('mainStart'), wired_ms: med('wired'), firstFrame_ms: med('firstFrame'), domContentLoaded: med('domContentLoaded'), load: med('load'), fcp: med('fcp'),
      atlasBuildsFirstLoad: runs[0].atlasBuilds, all: runs.map((r) => +r.firstFrame.toFixed(0)),
    };
  }
}

if (what === 'frames') {
  const minutes = Number(args.minutes ?? 5);
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await serve(ctx);
  const page = await ctx.newPage();
  await page.addInitScript(RECORDER_INIT);
  await page.addInitScript(FRAMES_INIT);
  const cdp = await ctx.newCDPSession(page);
  await page.goto(`${GAME_ORIGIN}/?play&unlock=all&seed=${seed}`);
  await page.waitForFunction(() => window.__dungey);
  await sleep(500);
  // the 160 cap: director clock past 15:00, player invulnerable so the cap is held for the whole run
  const bot = createBot(page, { seed, invuln: true, offset: 930, descendMin: 90, descendSpan: 60 });
  const play = async (ms) => { const end = Date.now() + ms; while (Date.now() < end) { await bot.step(); await sleep(50); } };

  // phase 1: frame times, nothing else attached
  await page.evaluate(() => window.__frames.reset());
  const t0 = Date.now();
  let peak = 0;
  const end = t0 + minutes * 60_000;
  while (Date.now() < end) { const r = await bot.step(); peak = Math.max(peak, r.s.enemies); await sleep(50); }
  report.frames = { minutes, peakEnemies: peak, ...(await readFrames(page)) };
  report.frames.note = 'headless Chromium, software rendering, no GPU: not real-hardware numbers';
  console.log('frames', JSON.stringify(report.frames));

  // phase 2: GC pauses from a trace
  const events = [];
  cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['v8', 'devtools.timeline', 'v8.gc', 'disabled-by-default-v8.gc'] }, transferMode: 'ReportEvents' });
  await page.evaluate(() => window.__frames.reset());
  await play(60_000);
  await cdp.send('Tracing.end');
  await done;
  const gc = events.filter((e) => e.ph === 'X' && /^(MinorGC|MajorGC|V8\.GC_SCAVENGER|V8\.GCScavenger|V8\.GC_MARK_COMPACTOR|V8\.GCCompactor)$/.test(e.name) && e.dur);
  const by = (re) => gc.filter((e) => re.test(e.name)).map((e) => e.dur / 1000).sort((a, b) => a - b);
  const stat = (a) => (a.length ? { count: a.length, totalMs: +a.reduce((x, y) => x + y, 0).toFixed(1), p50: +a[Math.floor(a.length / 2)].toFixed(2), max: +a[a.length - 1].toFixed(2) } : { count: 0 });
  const names = [...new Set(events.filter((e) => /GC/i.test(e.name)).map((e) => e.name))].slice(0, 12);
  report.gc60s = { minor: stat(by(/^(MinorGC|V8\.GC_SCAVENGER|V8\.GCScavenger)$/)), major: stat(by(/^(MajorGC|V8\.GC_MARK_COMPACTOR|V8\.GCCompactor)$/)), eventNamesSeen: names, frames: await readFrames(page) };
  console.log('gc', JSON.stringify(report.gc60s));

  // phase 3: who allocates (sampling heap profiler, includes objects already collected)
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await page.evaluate(() => { window.__frames.reset(); });
  const f0 = await page.evaluate(() => window.__frames.n);
  await play(60_000);
  const f1 = await page.evaluate(() => window.__frames.n);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  const flat = new Map();
  const walk = (n) => {
    const cf = n.callFrame;
    const key = `${cf.functionName || '(anonymous)'} ${cf.url.replace(GAME_ORIGIN, '')}:${cf.lineNumber + 1}`;
    flat.set(key, (flat.get(key) ?? 0) + n.selfSize);
    n.children.forEach(walk);
  };
  walk(profile.head);
  const total = [...flat.values()].reduce((a, b) => a + b, 0);
  const frames3 = f1 - f0;
  report.allocation60s = {
    frames: frames3, totalMB: +(total / 1048576).toFixed(1), bytesPerFrame: Math.round(total / frames3), MBPerSecond: +(total / 1048576 / 60).toFixed(2),
    top: [...flat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => ({ where: k, MB: +(v / 1048576).toFixed(2), pct: +((100 * v) / total).toFixed(1) })),
  };
  console.log('allocation', JSON.stringify(report.allocation60s, null, 1));
}

fs.writeFileSync(path.join(root, 'soak-out', `perf-${what}.json`), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close();
