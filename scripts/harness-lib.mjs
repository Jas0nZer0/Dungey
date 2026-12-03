// Shared by the M9 browser scripts (soak, memory, perf, browser-m9). No server process: the sandbox
// blocks listening sockets, so files are served through Playwright request interception on fake
// origins (the same trick as scripts/browser-m8.mjs). A request to the game origin maps to the repo.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
export const root = path.resolve(new URL('..', import.meta.url).pathname);
// `--dist` (or DUNGEY_DIST=1) serves the built bundle in dist/ instead of the unbundled repo (M10).
export const useDist = process.argv.includes('--dist') || process.env.DUNGEY_DIST === '1';
export const siteRoot = useDist ? path.join(root, 'dist') : root;
export const GAME_ORIGIN = 'http://dungey.test';
export const HOST_ORIGIN = 'http://itch-host.test'; // the page that holds the iframe: a different origin
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/plain' };

export function playwright() {
  return require('playwright');
}

export async function launch(name = 'chromium', opts = {}) {
  const pw = playwright();
  if (!pw[name]) throw new Error(`unknown browser "${name}" (use chromium, firefox or webkit)`);
  try {
    return await pw[name].launch(opts);
  } catch (err) {
    const first = String(err.message).split('\n')[0];
    throw new Error(`${name} did not launch: ${first}\nInstall it on your own machine with: npx playwright install ${name}`);
  }
}

// Serve the repo on GAME_ORIGIN and `extra` ({ '/path': { type, body } } on HOST_ORIGIN) for a context.
export async function serve(ctx, extra = {}) {
  await ctx.route(`${GAME_ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    const f = path.join(siteRoot, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
    if (!f.startsWith(siteRoot) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'no' });
    return route.fulfill({ status: 200, contentType: types[path.extname(f)] ?? 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await ctx.route(`${HOST_ORIGIN}/**`, (route) => {
    const u = new URL(route.request().url());
    const hit = extra[u.pathname];
    if (!hit) return route.fulfill({ status: 404, body: 'no' });
    return route.fulfill({ status: 200, contentType: hit.type ?? 'text/html', body: hit.body });
  });
}

// ---------- recording ----------
// Every console message, page error, unhandled rejection, failed request and HTTP error is kept.
// An init script forwards window 'error' and 'unhandledrejection' events into window.__m9 so they are
// captured even when the game's own handler runs first.
export const RECORDER_INIT = () => {
  window.__m9 = [];
  window.addEventListener('unhandledrejection', (e) => window.__m9.push({ kind: 'unhandledrejection', text: String(e.reason?.stack ?? e.reason) }));
  window.addEventListener('error', (e) => window.__m9.push({ kind: 'windowerror', text: `${e.message} @ ${e.filename}:${e.lineno}` }));
};

export function createRecorder() {
  const events = [];
  const counts = {};
  const add = (kind, text, frame = '') => {
    events.push({ kind, text: String(text).slice(0, 400), frame, at: Date.now() });
    counts[kind] = (counts[kind] ?? 0) + 1;
  };
  return {
    events,
    counts,
    add,
    attach(page, label = 'page') {
      page.on('console', (m) => add(`console.${m.type()}`, m.text(), label));
      page.on('pageerror', (e) => add('pageerror', e.stack ?? e.message, label));
      page.on('requestfailed', (r) => add('requestfailed', `${r.url()} ${r.failure()?.errorText ?? ''}`, label));
      page.on('response', (r) => { if (r.status() >= 400) add('http', `${r.status()} ${r.url()}`, label); });
      page.on('crash', () => add('pagecrash', 'the page crashed', label));
    },
    // Pull events the init script saw in the page (and every frame) since the last drain.
    async drain(page) {
      let list = [];
      for (const f of page.frames()) {
        try { list = list.concat(await f.evaluate(() => { const a = window.__m9 ?? []; window.__m9 = []; return a; })); } catch (e) { /* frame gone or not ready */ }
      }
      for (const e of list) add(e.kind, e.text);
    },
  };
}

// Messages we accept. Each entry says why. Anything of kind console.error, console.warning, pageerror,
// unhandledrejection, windowerror, requestfailed, http or pagecrash that does not match fails the run.
// console.log, console.info and console.debug never fail a run (the game logs its run seed with console.log).
export const WHITELIST = [
  // { kind: /^console\.warning$/, text: /.../, why: '...' } -- filled in from real runs; see the M9 Handoff.
];
export const FAIL_KINDS = /^(console\.(error|warning)|pageerror|unhandledrejection|windowerror|requestfailed|http|pagecrash)$/;

export function judge(events, whitelist = WHITELIST) {
  const bad = events.filter((e) => FAIL_KINDS.test(e.kind) && !whitelist.some((w) => w.kind.test(e.kind) && w.text.test(e.text)));
  return { bad, ok: bad.length === 0 };
}

export function parseArgs(argv = process.argv.slice(2)) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const k = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[k] = true;
    else { out[k] = next; i++; }
  }
  return out;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Frame sampler: records every rAF interval in a ring (ms), counts long tasks. Read with readFrames().
export const FRAMES_INIT = () => {
  const N = 1 << 17;
  const buf = new Float32Array(N);
  let n = 0;
  let last = 0;
  window.__frames = { reset() { n = 0; last = 0; window.__long = 0; window.__longMax = 0; }, get n() { return n; }, buf };
  window.__long = 0;
  window.__longMax = 0;
  const f = (t) => { if (last) { buf[n % N] = t - last; n++; } last = t; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__long++; window.__longMax = Math.max(window.__longMax, e.duration); } }).observe({ entryTypes: ['longtask'] });
  } catch (e) { /* longtask is not in Firefox or Safari */ }
};

export async function readFrames(page) {
  return page.evaluate(() => {
    const { n, buf } = window.__frames;
    const N = buf.length;
    const a = Array.from(buf.slice(0, Math.min(n, N))).sort((x, y) => x - y);
    const at = (p) => (a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null);
    const over = (ms) => a.filter((v) => v > ms).length;
    return { frames: n, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: a[a.length - 1] ?? null, over20: over(20), over33: over(33), over50: over(50), over100: over(100), longTasks: window.__long, longTaskMax: window.__longMax };
  });
}
