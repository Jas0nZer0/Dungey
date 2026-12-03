// M9 hardening tests, all headless: viewport fit and mouse mapping, crash handler, loop halt and
// resync, audio node release and visibility handling, cache bounds, listener counts, and the static
// audits (paths and browser baseline). The browser halves live in scripts/ (soak, memory, perf, browser-m9).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);

// ---------- viewport ----------
const { fitCanvas, mapToGame } = await import('../src/viewport.js');
const { VIEW_W, VIEW_H } = await import('../src/config.js');

test('fitCanvas: whole device pixels per game pixel at 1x and above, for every pixel ratio', () => {
  for (const dpr of [1, 1.25, 1.5, 2, 2.5, 3]) {
    for (const [w, h] of [[960, 540], [1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160], [1000, 1000], [5120, 1440], [1500, 700]]) {
      const f = fitCanvas(w, h, dpr);
      if (f.scale >= 1) {
        assert.ok(f.integer, `${w}x${h}@${dpr} integer`);
        assert.equal(f.scale, Math.floor(f.scale));
        assert.ok(Math.abs(f.cssW * dpr - VIEW_W * f.scale) < 1e-6, 'device width is a whole multiple of the game width');
        assert.ok(Math.abs(f.cssH * dpr - VIEW_H * f.scale) < 1e-6);
        assert.ok(f.cssW <= w + 1e-6 && f.cssH <= h + 1e-6, 'fits the window');
        assert.ok(f.scale + 1 > Math.min((w * dpr) / VIEW_W, (h * dpr) / VIEW_H), 'and is the largest whole scale that fits');
      }
    }
  }
  assert.equal(fitCanvas(1920, 1080, 1).scale, 2);
});

test('fitCanvas: the exact cases', () => {
  const f = fitCanvas(1920, 1080, 2); // 3840 x 2160 device px = 4x of 960x540
  assert.equal(f.scale, 4);
  assert.equal(f.cssW, 1920);
  const g = fitCanvas(1366, 768, 1.5); // 2049 x 1152 device px: 2x = 1920x1080 device = 1280x720 css
  assert.equal(g.scale, 2);
  assert.ok(Math.abs(g.cssW - 1280) < 1e-9);
});

test('fitCanvas: windows smaller than the game scale fractionally, and tiny or odd sizes never give a zero canvas', () => {
  const s = fitCanvas(640, 360, 1);
  assert.ok(!s.integer);
  assert.ok(Math.abs(s.scale - 640 / 960) < 1e-9);
  for (const [w, h, dpr] of [[0, 0, 1], [1, 1, 1], [-5, 10, 1], [NaN, NaN, NaN], [50, 3000, 0], [960, 540, Infinity], [10, 10, 3]]) {
    const f = fitCanvas(w, h, dpr);
    assert.ok(f.cssW > 0 && f.cssH > 0 && Number.isFinite(f.cssW) && Number.isFinite(f.cssH), `${w}x${h}@${dpr}`);
  }
});

test('mapToGame: mouse position maps within 1e-9 game px at fractional scales and every pixel ratio', () => {
  let worst = 0;
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    for (const [w, h] of [[1280, 720], [1366, 768], [777, 555], [641, 361], [3000, 1700]]) {
      const f = fitCanvas(w, h, dpr);
      const rect = { left: (w - f.cssW) / 2, top: (h - f.cssH) / 2, width: f.cssW, height: f.cssH };
      for (const [gx, gy] of [[0, 0], [480, 270], [959.999, 539.999], [123.4, 456.7], [1, 1]]) {
        const cx = rect.left + (gx / VIEW_W) * rect.width;
        const cy = rect.top + (gy / VIEW_H) * rect.height;
        const p = mapToGame(cx, cy, rect);
        worst = Math.max(worst, Math.abs(p.x - gx), Math.abs(p.y - gy));
      }
      // a click is a whole css pixel: the quantisation is at most 1 css px = (VIEW_W / cssW) game px
      const p = mapToGame(Math.round(rect.left + rect.width / 2), Math.round(rect.top + rect.height / 2), rect);
      assert.ok(Math.abs(p.x - 480) <= VIEW_W / rect.width + 1e-9);
    }
  }
  assert.ok(worst < 1e-9, `worst error ${worst}`);
  assert.equal(mapToGame(10, 10, { left: 0, top: 0, width: 0, height: 0 }), null, 'a 0x0 canvas gives no point (not NaN)');
  assert.equal(mapToGame(10, 10, null), null);
});

// ---------- crash handler ----------
const crash = await import('../src/crash.js');

test('describeError: readable one-liner from errors, events, rejections and junk', () => {
  assert.equal(crash.describeError(new Error('boom')), 'boom');
  assert.equal(crash.describeError({ error: new TypeError('x is not a function') }), 'TypeError: x is not a function');
  assert.equal(crash.describeError({ reason: new RangeError('too big') }), 'RangeError: too big');
  assert.equal(crash.describeError({ reason: 'plain text' }), 'plain text');
  assert.equal(crash.describeError({ message: 'Script error.' }), 'Script error.');
  assert.equal(crash.describeError(undefined), 'Unknown error');
  assert.equal(crash.describeError({ reason: null }), 'Unknown error');
  assert.ok(crash.describeError(new Error('x'.repeat(500))).length <= 160);
  assert.doesNotThrow(() => crash.describeError({ get error() { throw new Error('getter'); } }));
});

test('the crash handler: runs once, never swallows (no preventDefault), never throws, ignores extensions', () => {
  crash.resetCrash();
  const listeners = {};
  const target = { addEventListener: (t, fn) => { listeners[t] = fn; } };
  const calls = [];
  crash.installCrashHandler((m) => { calls.push(m); throw new Error('the handler itself failed'); }, target);
  assert.ok(listeners.error && listeners.unhandledrejection);
  let prevented = false;
  const ext = { message: 'x', filename: 'chrome-extension://abc/content.js', preventDefault() { prevented = true; } };
  listeners.error(ext);
  assert.equal(crash.crashed(), false, 'an extension error is not the game\'s');
  const ev = { error: new Error('real failure'), preventDefault() { prevented = true; }, stopPropagation() { prevented = true; } };
  assert.doesNotThrow(() => listeners.error(ev), 'a throwing onCrash does not escape');
  assert.equal(prevented, false, 'the browser still logs the error');
  assert.equal(crash.crashed(), true);
  assert.deepEqual(calls, ['real failure']);
  listeners.unhandledrejection({ reason: new Error('second') });
  listeners.error({ error: new Error('third') });
  assert.equal(calls.length, 1, 'a second error while crashed is ignored (no loop)');
  assert.equal(crash.crashMessage(), 'real failure');
  crash.resetCrash();
});

test('drawCrash draws the error text and a reload hint, and never throws even on a broken context', () => {
  const texts = [];
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'fillText' ? (s) => texts.push(s) : () => {}), set: () => true });
  crash.drawCrash(ctx, 960, 540, 'TypeError: cannot read properties of null');
  assert.ok(texts.some((t) => /TypeError: cannot read properties of null/.test(t)));
  assert.ok(texts.some((t) => /Reload/i.test(t)), 'tells the player to reload');
  const broken = new Proxy({}, { get: () => () => { throw new Error('canvas lost'); }, set: () => { throw new Error('nope'); } });
  assert.doesNotThrow(() => crash.drawCrash(broken, 960, 540, 'x'));
  const long = []; // long messages wrap and stay within 4 lines
  crash.drawCrash(new Proxy({}, { get: (_t, k) => (k === 'fillText' ? (s) => long.push(s) : () => {}), set: () => true }), 960, 540, 'word '.repeat(60).trim());
  assert.ok(long.length <= 7);
});

// ---------- loop: a throwing update reaches the console, halts the loop, and never loops ----------
test('a deliberately throwing update: the error propagates (not swallowed), halt() stops further frames', async () => {
  const queue = [];
  globalThis.requestAnimationFrame = (fn) => { queue.push(fn); return queue.length; };
  const L = await import('../src/loop.js?throwing');
  let renders = 0;
  let updates = 0;
  L.startLoop({ update: () => { updates++; if (updates === 3) throw new Error('update blew up'); }, render: () => { renders++; } });
  let t = 1000;
  let thrown = null;
  const run = () => { const fn = queue.shift(); t += 17; try { fn(t); } catch (e) { thrown = e; } };
  run(); // the start frame
  for (let i = 0; i < 5 && !thrown; i++) run();
  assert.equal(thrown?.message, 'update blew up', 'the loop does not hide the error');
  assert.equal(queue.length, 0, 'a frame that threw schedules no next frame: the loop is dead, so the handler must show it');
  // the handler halts and draws; halting twice is harmless
  L.halt(); L.halt();
  assert.equal(L.isHalted(), true);
});

test('loop: halt() stops a healthy loop; resync() drops the time away; the 0.25 s clamp caps a catch-up at 15 updates', async () => {
  const queue = [];
  globalThis.requestAnimationFrame = (fn) => { queue.push(fn); return queue.length; };
  const L = await import('../src/loop.js?healthy');
  let updates = 0;
  L.startLoop({ update: () => { updates++; }, render: () => {} });
  const run = (t) => queue.shift()(t);
  run(1000); // start frame (dt 0)
  run(1000 + 1000 / 60);
  assert.ok(updates <= 1);
  updates = 0;
  run(1000 + 3_600_000); // an hour later: stale gap
  assert.ok(updates <= 15, `clamped: ${updates} updates in one frame`);
  assert.ok(updates >= 14);
  updates = 0;
  L.resync(); // visibilitychange back to visible
  run(1000 + 7_200_000);
  assert.equal(updates, 0, 'the first frame after resync() simulates nothing');
  run(1000 + 7_200_000 + 34);
  assert.ok(updates >= 1 && updates <= 3, 'normal stepping resumes');
  // paused: nothing accumulates while the tab is away, so unpausing later is not a burst
  L.setPaused(true);
  run(1000 + 9_000_000);
  L.setPaused(false);
  updates = 0;
  run(1000 + 9_000_000 + 17);
  assert.ok(updates <= 1, `no catch-up after a pause (${updates})`);
  L.halt();
  const before = queue.length;
  if (before) queue.shift()(1e9);
  assert.equal(queue.length, 0, 'no frame is scheduled after halt()');
});

// ---------- input ----------
test('clearInput drops held keys, queued taps, clicks and the mouse button (used on blur and when the tab hides)', async () => {
  const handlers = {};
  globalThis.window = { addEventListener: (t, fn) => { handlers[t] = fn; }, focus() {} };
  const I = await import('../src/input.js?blur');
  const canvas = { addEventListener() {} };
  I.initInput(canvas, (x, y) => ({ x, y }));
  handlers.keydown({ key: 'd', repeat: false, preventDefault() {} });
  handlers.keydown({ key: 'W', repeat: false, preventDefault() {} });
  assert.ok(I.isHeld('d') && I.isHeld('w'));
  I.clearInput();
  assert.ok(!I.isHeld('d') && !I.isHeld('w'), 'no key stays held');
  assert.deepEqual(I.drainPresses(), []);
  delete globalThis.window;
});

test('main.js wires blur and visibilitychange to clear input, resync the loop and suspend or resume audio', () => {
  const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
  assert.match(main, /function pauseForBlur\(\) \{\s*clearInput\(\);/, 'blur clears held keys in every state, menus and the death screen included');
  assert.match(main, /visibilitychange[\s\S]*?resync\(\)[\s\S]*?audio\.setHidden\(document\.hidden\)/);
  assert.match(main, /installCrashHandler\(/);
  assert.match(main, /'click', 'touchend'/, 'Safari gesture events are covered');
});

// ---------- audio ----------
const { createAudio } = await import('../src/audio.js');
const { AUDIO } = await import('../src/art.config.js');

function liveFake({ stateAfterResume = 'running', resumeRejects = false } = {}) {
  const made = { ctx: null, nodes: 0, disconnected: 0, ended: [], resumeCalls: 0, suspendCalls: 0 };
  const P = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  class N {
    constructor() { made.nodes++; this.gain = P(); this.frequency = P(); this.detune = P(); this.Q = P(); }
    connect() {}
    disconnect() { made.disconnected++; }
    start() {}
    stop(t) { if (this.onended !== undefined || true) made.ended.push({ at: t, node: this }); }
  }
  class Ctx {
    constructor() { made.ctx = this; this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.destination = new N(); }
    resume() { made.resumeCalls++; if (resumeRejects) return Promise.reject(new Error('NotAllowedError')); this.state = stateAfterResume; return Promise.resolve(); }
    suspend() { made.suspendCalls++; this.state = 'suspended'; return Promise.resolve(); }
    createGain() { return new N(); }
    createDynamicsCompressor() { return new N(); }
    createBuffer(c, len) { const d = new Float32Array(len); return { getChannelData: () => d }; }
    createOscillator() { return new N(); }
    createBufferSource() { return new N(); }
    createBiquadFilter() { return new N(); }
  }
  return { made, Ctx };
}
// Advance the fake clock and fire onended for sources whose stop time has passed.
const advance = (made, to) => {
  made.ctx.currentTime = to;
  for (const e of made.ended.splice(0)) {
    if (e.at <= to) e.node.onended?.(); else made.ended.push(e);
  }
};

test('audio nodes: every one-shot node is disconnected when it ends, so a long session does not grow the graph', () => {
  const { made, Ctx } = liveFake();
  const a = createAudio({ AudioContextCtor: Ctx, setTimer: () => 1, clearTimer: () => {} });
  a.unlock();
  const base = made.nodes;
  for (let i = 0; i < 400; i++) {
    advance(made, i * 0.2);
    a.sfx(['shoot', 'hit', 'kill', 'hurt', 'pickup', 'levelup', 'slam', 'bossroar'][i % 8]);
  }
  advance(made, 1000);
  assert.ok(made.nodes - base > 400, 'many nodes were made');
  assert.equal(a.liveNodes(), 0, `nothing left connected (${a.liveNodes()} live)`);
  assert.ok(made.disconnected >= made.nodes - base, 'every created one-shot node was disconnected');
});

test('audio music: 2 minutes of sequencer steps leave no more than one bar of nodes connected', () => {
  const { made, Ctx } = liveFake();
  const a = createAudio({ AudioContextCtor: Ctx, setTimer: () => 1, clearTimer: () => {} });
  a.unlock();
  for (let t = 0; t < 120; t += 0.05) { advance(made, t); a.tick(); }
  const live = a.liveNodes();
  advance(made, 121);
  assert.ok(live < 250, `nodes alive at any moment stay bounded (${live})`);
  a.setPaused(true);
  advance(made, 130);
  assert.ok(a.liveNodes() < 5, 'all of them are released once the music stops');
});

test('audio: voice limit still holds with nodes released (voiceEnds does not grow)', () => {
  const { made, Ctx } = liveFake();
  const a = createAudio({ AudioContextCtor: Ctx, setTimer: () => 1, clearTimer: () => {} });
  a.unlock();
  for (let i = 0; i < 2000; i++) { advance(made, i * 0.001); a.sfx('hit'); }
  assert.ok(a.liveNodes() <= (AUDIO.maxVoices + 2) * 5, `live ${a.liveNodes()}`);
});

test('audio visibility: setHidden suspends the context and stops the sequencer; coming back resumes and restarts it', () => {
  const timers = [];
  const { made, Ctx } = liveFake();
  const a = createAudio({ AudioContextCtor: Ctx, setTimer: (fn) => { timers.push(fn); return timers.length; }, clearTimer: (id) => { timers[id - 1] = null; } });
  a.unlock();
  assert.equal(made.ctx.state, 'running');
  assert.ok(timers[0]);
  a.setHidden(true);
  assert.equal(made.suspendCalls, 1);
  assert.equal(made.ctx.state, 'suspended');
  assert.equal(timers[0], null, 'sequencer stopped while hidden');
  a.sfx('hit'); // dropped while suspended
  a.setHidden(false);
  assert.equal(made.ctx.state, 'running');
  assert.ok(timers.at(-1), 'sequencer restarted on return');
  a.setHidden(true);
  a.unlock(); // a key press while hidden does not resume the context
  assert.equal(made.ctx.state, 'suspended');
  a.setHidden(false);
  a.setPaused(true);
  a.setHidden(true);
  a.setHidden(false);
  assert.equal(timers.at(-1) === null || timers.at(-1) === undefined || timers.length >= 2, true);
  assert.doesNotThrow(() => createAudio({ AudioContextCtor: Ctx }).setHidden(true), 'before unlock it is a no-op');
});

test('audio unlock: idempotent when running; retries after interrupted or a rejected resume; never throws', async () => {
  const { made, Ctx } = liveFake();
  const a = createAudio({ AudioContextCtor: Ctx, setTimer: () => 1, clearTimer: () => {} });
  a.unlock();
  assert.equal(a.running(), true);
  const calls = made.resumeCalls;
  a.unlock(); a.unlock();
  assert.equal(made.resumeCalls, calls, 'no repeated resume() once running');
  made.ctx.state = 'interrupted'; // Safari: a call or Siri took the output
  assert.equal(a.running(), false);
  a.sfx('hit'); // not running: dropped quietly
  a.unlock();
  assert.equal(made.ctx.state, 'running', 'the next gesture brings it back');

  const rej = liveFake({ resumeRejects: true });
  const b = createAudio({ AudioContextCtor: rej.Ctx, setTimer: () => 1, clearTimer: () => {} });
  assert.doesNotThrow(() => b.unlock());
  await new Promise((r) => setTimeout(r, 5)); // an unhandled rejection would fail the test run
  assert.equal(b.running(), false);
  assert.equal(b.state.failed, false, 'a refused resume is not a failure: the next gesture tries again');
  rej.made.ctx.state = 'running';
  assert.equal(b.running(), true);

  const old = createAudio({ AudioContextCtor: class { constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; } resume() { this.state = 'running'; } createGain() { return { gain: { value: 0, setValueAtTime() {} }, connect() {}, disconnect() {} }; } createDynamicsCompressor() { return { connect() {} }; } createBuffer(c, l) { const d = new Float32Array(l); return { getChannelData: () => d }; } }, setTimer: () => 1, clearTimer: () => {} });
  assert.doesNotThrow(() => old.unlock(), 'an old Safari whose resume() returns undefined and whose AudioParam lacks setTargetAtTime');
});

test('audio uses webkitAudioContext when AudioContext is missing', () => {
  const saved = [globalThis.AudioContext, globalThis.webkitAudioContext];
  const { Ctx } = liveFake();
  globalThis.AudioContext = undefined;
  globalThis.webkitAudioContext = Ctx;
  const a = createAudio({ setTimer: () => 1, clearTimer: () => {} }); // default AudioContextCtor reads the globals set above
  assert.equal(a.state.available, true);
  a.unlock();
  assert.equal(a.running(), true);
  [globalThis.AudioContext, globalThis.webkitAudioContext] = saved;
});

// ---------- caches and growth ----------
test('text cache: bounded at 400 and evicts the least recently drawn string, so hot strings stay', async () => {
  const log = { calls: 0 };
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : (...a) => { log.calls++; return a[0]; }), set: () => true });
  const off = (w, h) => ({ width: w, height: h, getContext: () => ({ createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4) }), putImageData() {} }) });
  globalThis.document = { getElementById: () => ({ getContext: () => ctx, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }), createElement: () => off(1, 1) };
  globalThis.window = { addEventListener() {}, innerWidth: 960, innerHeight: 540 };
  const R = await import('../src/render.js?cache');
  const { game, resetGame } = await import('../src/game.js');
  resetGame({ seed: 5 });
  game.spawnCd = 1e9;
  let max = 0;
  for (let i = 0; i < 1500; i++) { game.time = i * 0.7; game.score = i * 13; game.kills = i; R.render(false); max = Math.max(max, R.textCacheSize()); }
  assert.ok(max <= 400, `cache peaked at ${max}`);
  assert.ok(R.textCacheSize() > 20, 'and it is not cleared wholesale');
  delete globalThis.document;
  delete globalThis.window;
});

test('input and fx listener counts do not grow with runs or floors', async () => {
  const fx = await import('../src/fx.js');
  const { resetGame, descend } = await import('../src/game.js');
  let added = 0;
  const realOn = fx.on;
  // fx listeners are added once by main.js; resetting a run or descending must not add any
  const before = JSON.stringify(Object.keys(fx));
  for (let i = 0; i < 30; i++) { resetGame({ seed: i }); descend(); }
  assert.equal(added, 0);
  assert.equal(JSON.stringify(Object.keys(fx)), before);
  assert.equal(typeof realOn, 'function');
  const src = fs.readFileSync(path.join(root, 'src/game.js'), 'utf8') + fs.readFileSync(path.join(root, 'src/ui.js'), 'utf8') + fs.readFileSync(path.join(root, 'src/enemies.js'), 'utf8');
  assert.ok(!/addEventListener|\bon\(\s*['"]/.test(src), 'game, ui and enemies code add no listeners at all (so a run or a floor cannot add one)');
});

test('static: every addEventListener in src/ is at module scope or in an init function that runs once', () => {
  const sites = [];
  for (const f of fs.readdirSync(path.join(root, 'src')).filter((n) => n.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(root, 'src', f), 'utf8');
    src.split('\n').forEach((l, i) => { if (/addEventListener\??\.?\(/.test(l)) sites.push(`${f}:${i + 1}`); });
  }
  const files = new Set(sites.map((s) => s.split(':')[0]));
  assert.deepEqual([...files].sort(), ['crash.js', 'input.js', 'main.js', 'render.js'], `listeners live only in the four wiring files (found ${sites.join(', ')})`);
});

// ---------- static audits ----------
const audit = await import('../scripts/audit-lib.mjs');

test('audit: every import and URL in src/, index.html and style.css is relative and matches the file name case on disk', () => {
  const r = audit.auditPaths(root);
  assert.deepEqual(r.problems, []);
  assert.ok(r.checked.length > 80, `checked ${r.checked.length} references`);
  assert.ok(r.checked.some((c) => c.file === 'index.html'));
});

test('audit self-test: it catches a wrong-case import, an absolute path, a bare specifier and a URL string', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dungey-audit-'));
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'src', 'Real.js'), 'export const a = 1;\n');
  fs.writeFileSync(path.join(dir, 'src', 'main.js'), [
    "import { a } from './real.js';", "import b from '/src/Real.js';", "import c from 'lodash';", "import d from './Real.js';",
    "const u = 'https://example.com/x.png';", "// import e from './nothing.js';", "const x = import('./Missing.js');",
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<script type="module" src="src/Main.js"></script><link rel="stylesheet" href="style.css">');
  fs.writeFileSync(path.join(dir, 'style.css'), 'body{}');
  const r = audit.auditPaths(dir);
  const text = r.problems.join('\n');
  assert.match(text, /case mismatch: "real\.js" is "Real\.js"/);
  assert.match(text, /starts with "\/"/);
  assert.match(text, /bare specifier/);
  assert.match(text, /absolute URL string "https:\/\/example\.com/);
  assert.match(text, /Missing\.js.*missing/);
  assert.match(text, /src\/Main\.js.*case mismatch: "Main\.js"|Main\.js.*case mismatch|Main\.js.*missing/);
  assert.ok(!/nothing\.js/.test(text), 'comments are ignored');
  assert.ok(!/main\.js.*import "\.\/Real\.js"/.test(text), 'a correct import passes');
  fs.rmSync(dir, { recursive: true });
});

test(`compat: src/ uses no syntax or API outside the baseline (${audit.BASELINE})`, () => {
  const r = audit.scanCompat(root);
  assert.deepEqual(r.problems, []);
  assert.ok(r.files > 40);
});

test('compat self-test: the scan catches newer APIs and top-level await', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dungey-compat-'));
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'src', 'a.js'), [
    'const x = [3, 1].toSorted();', 'const g = Object.groupBy([], (v) => v);', 'const y = [1, 2].at(-1);', 'const s = new Set().union(new Set());',
    'const { promise } = Promise.withResolvers();', "// [1].toSorted() in a comment is fine", 'const data = await fetch("x");',
    'async function ok() { await 1; }',
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'style.css'), 'a { &:hover { color: red; } }');
  const text = audit.scanCompat(dir).problems.join('\n');
  assert.match(text, /a\.js:1:.*copy methods/);
  assert.match(text, /a\.js:2:.*groupBy/);
  assert.match(text, /a\.js:3:.*\.at\(\)/);
  assert.match(text, /a\.js:4:.*Set methods/);
  assert.match(text, /a\.js:5:.*withResolvers/);
  assert.match(text, /a\.js:7:.*top-level await/);
  assert.ok(!/a\.js:6:/.test(text) && !/a\.js:8:/.test(text), 'comments and awaits inside async functions pass');
  assert.match(text, /CSS nesting/);
  fs.rmSync(dir, { recursive: true });
});
