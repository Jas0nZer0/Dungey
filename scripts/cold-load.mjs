// Cold load: time from navigation start to the first rendered frame (the `dungey:first-frame` mark in
// src/main.js, which is also when the title is on screen and the game takes input), for the unbundled
// dev build (repo root) and the bundle (dist/).
//
// Network shaping: files are served by Playwright request interception (the sandbox cannot open a
// server), and CDP Network.emulateNetworkConditions does not apply to intercepted requests (checked:
// 600 ms of emulated latency changed nothing). So the shaping is done here, in the route handler: every
// response waits one round trip (the first request pays 3: TCP, TLS 1.3 and the request), then its gzip
// size is paid at the profile's bandwidth over one shared link. HTTP/2 is assumed (no 6-connection cap),
// which is kind to the unbundled build. CPU slowdown uses CDP Emulation.setCPUThrottlingRate.
//
//   node scripts/cold-load.mjs [--runs 5]       (run npm run build first; needs dist/)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { launch, parseArgs, sleep, GAME_ORIGIN, root } from './harness-lib.mjs';

const args = parseArgs();
const RUNS = Number(args.runs ?? 5);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const PROFILES = [
  { name: 'no throttle', rtt: 0, mbps: Infinity, cpu: 1 },
  { name: 'CPU 4x slower', rtt: 0, mbps: Infinity, cpu: 4 },
  { name: 'cable (30 ms RTT, 25 Mbps), CPU 1x', rtt: 30, mbps: 25, cpu: 1 },
  { name: 'fast 4G (60 ms RTT, 9 Mbps), CPU 4x', rtt: 60, mbps: 9, cpu: 4 },
  { name: 'slow 4G (150 ms RTT, 1.6 Mbps), CPU 4x', rtt: 150, mbps: 1.6, cpu: 4 },
];
const BUILDS = [{ name: 'unbundled (dev)', dir: root }, { name: 'bundle (dist)', dir: path.join(root, 'dist') }];
if (!fs.existsSync(BUILDS[1].dir)) { console.error('dist/ is missing: run npm run build'); process.exit(1); }

const gz = new Map();
const gzSize = (f, body) => { if (!gz.has(f)) gz.set(f, zlib.gzipSync(body, { level: 6 }).length); return gz.get(f); };

async function load(browser, dir, prof) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  let linkFree = 0; let first = true; let requests = 0; let bytes = 0;
  await ctx.route(`${GAME_ORIGIN}/**`, async (route) => {
    const u = new URL(route.request().url());
    const f = path.join(dir, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'no' });
    const body = fs.readFileSync(f);
    requests++;
    const size = gzSize(f, body); bytes += size;
    if (prof.rtt) {
      await sleep(prof.rtt * (first ? 3 : 1)); first = false;
      const dur = Number.isFinite(prof.mbps) ? (size * 8) / (prof.mbps * 1000) : 0; // ms
      linkFree = Math.max(linkFree, Date.now()) + dur;
      await sleep(Math.max(0, linkFree - Date.now()));
    }
    return route.fulfill({ status: 200, contentType: types[path.extname(f)] ?? 'application/octet-stream', body });
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (prof.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: prof.cpu });
  await page.goto(`${GAME_ORIGIN}/?seed=3`, { waitUntil: 'commit' });
  await page.waitForFunction(() => performance.getEntriesByName('dungey:first-frame').length > 0, null, { timeout: 120000, polling: 50 });
  const ff = await page.evaluate(() => performance.getEntriesByName('dungey:first-frame')[0].startTime);
  await ctx.close();
  return { ff, requests, bytes };
}

const browser = await launch();
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const rows = [];
for (const prof of PROFILES) {
  const row = { profile: prof.name };
  for (const b of BUILDS) {
    const rs = [];
    for (let i = 0; i < RUNS; i++) rs.push(await load(browser, b.dir, prof));
    row[b.name] = { ms: Math.round(med(rs.map((r) => r.ff))), min: Math.round(Math.min(...rs.map((r) => r.ff))), max: Math.round(Math.max(...rs.map((r) => r.ff))), requests: rs[0].requests, gzipKB: +(rs[0].bytes / 1024).toFixed(1) };
  }
  rows.push(row);
  console.log(`${prof.name.padEnd(42)}  unbundled ${String(row['unbundled (dev)'].ms).padStart(5)} ms (${row['unbundled (dev)'].requests} requests, ${row['unbundled (dev)'].gzipKB} KB gzip)   bundle ${String(row['bundle (dist)'].ms).padStart(5)} ms (${row['bundle (dist)'].requests} requests, ${row['bundle (dist)'].gzipKB} KB gzip)   [bundle range ${row['bundle (dist)'].min} to ${row['bundle (dist)'].max}]`);
}
await browser.close();
const zip = fs.readdirSync(path.join(root, 'release')).filter((f) => f.endsWith('.zip')).map((f) => `${f} ${fs.statSync(path.join(root, 'release', f)).size} bytes`);
console.log(`median of ${RUNS} fresh loads each. ${zip.join(', ')}`);
fs.mkdirSync(path.join(root, 'soak-out'), { recursive: true });
fs.writeFileSync(path.join(root, 'soak-out', 'cold-load.json'), JSON.stringify({ runs: RUNS, rows }, null, 1));
