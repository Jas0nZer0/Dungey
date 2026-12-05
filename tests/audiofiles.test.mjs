// A1: music and sound effects from files. A fake AudioContext that can "decode" (it looks the file up by its
// path), so loading, playback, loop points, pause, the voice cap and every fail-safe path run without a browser.
// How the files sound is a human check. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { createAudio, MUSIC_IDS } = await import('../src/audio.js');
const { AUDIO } = await import('../src/art.config.js');
const { MUSIC_NAMES, SFX_NAMES, MUSIC_TRACKS, AUDIO_BUDGET, AUDIO_FILES, trackOfMusic } = await import('../src/audio.files.js');
const { AUDIO_MANIFEST } = await import('../assets/audio/manifest.js');
const { scanAudio, manifestSource } = await import('../scripts/audio-manifest.mjs');

const root = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const flush = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };

// A decoded buffer: `secs` long at 1000 Hz, silent for `lead` seconds at the start and `tail` at the end.
function fakeBuffer(secs, { lead = 0, tail = 0, channels = 2 } = {}) {
  const sr = 1000;
  const len = Math.round(secs * sr);
  const data = [];
  for (let c = 0; c < channels; c++) {
    const d = new Float32Array(len);
    for (let i = Math.round(lead * sr); i < len - Math.round(tail * sr); i++) d[i] = c === channels - 1 ? 0.5 : 0; // sound on the last channel only
    data.push(d);
  }
  return { length: len, duration: len / sr, sampleRate: sr, numberOfChannels: channels, getChannelData: (c) => data[c] };
}

function makeFake({ decodes = {}, noDecode = false } = {}) {
  const made = { ctx: null, oscillators: [], gains: [], sources: [] };
  class Param {
    constructor(v = 0) { this.value = v; }
    setValueAtTime(v) { this.value = v; }
    linearRampToValueAtTime(v) { this.value = v; }
    exponentialRampToValueAtTime() {}
    setTargetAtTime(v) { this.value = v; }
  }
  class Node { connect(n) { (this.out ??= []).push(n); } disconnect() { this.out = []; } }
  class FakeContext {
    constructor() {
      made.ctx = this;
      this.state = 'suspended';
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = new Node();
      if (noDecode) this.decodeAudioData = undefined;
    }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() { const g = new Node(); g.gain = new Param(1); made.gains.push(g); return g; }
    createDynamicsCompressor() { return new Node(); }
    createBuffer(c, len) { const d = new Float32Array(len); return { getChannelData: () => d }; }
    createOscillator() {
      const o = new Node();
      o.frequency = new Param(440); o.detune = new Param(0);
      o.start = () => {}; o.stop = () => {};
      made.oscillators.push(o);
      return o;
    }
    createBufferSource() {
      const s = new Node();
      s.playbackRate = new Param(1);
      s.start = (t, off) => { s.startT = t; s.offset = off; };
      s.stop = (t) => { s.stopT = t; };
      made.sources.push(s);
      return s;
    }
    createBiquadFilter() { const f = new Node(); f.frequency = new Param(); f.Q = new Param(); return f; }
    decodeAudioData(bytes) {
      const p = new TextDecoder().decode(bytes);
      const d = decodes[p];
      if (d instanceof Error) return Promise.reject(d);
      if (d === undefined) return Promise.reject(new Error(`cannot decode ${p}`));
      return Promise.resolve(d);
    }
  }
  return { made, FakeContext };
}

// An audio engine with `files` = { 'music/floor1-keep': buffer | Error, ... }. A path missing from `files` 404s.
function make({ files = {}, manifest, fetchFails = {}, noDecode = false, ctor, extra = {} } = {}) {
  const decodes = {};
  const man = { music: {}, sfx: {} };
  for (const [key, buf] of Object.entries(files)) {
    const [kind, name] = key.split('/');
    const p = `assets/audio/${kind}/${name}.mp3`;
    man[kind][name] = { path: p, bytes: 1000, ...extra[key] };
    decodes[p] = buf;
  }
  const { made, FakeContext } = makeFake({ decodes, noDecode });
  const fetched = [];
  const timers = [];
  const audio = createAudio({
    AudioContextCtor: ctor === undefined ? FakeContext : ctor,
    setTimer: (fn) => { timers.push(fn); return timers.length; },
    clearTimer: (id) => { timers[id - 1] = null; },
    manifest: manifest === undefined ? man : manifest,
    fetchFile: (url) => {
      fetched.push(url);
      if (fetchFails[url]) return Promise.reject(new Error('HTTP 404'));
      return Promise.resolve(new TextEncoder().encode(url).buffer);
    },
  });
  return { audio, made, fetched };
}
const silenceWarn = (fn) => async () => {
  const warn = console.warn;
  const warnings = [];
  console.warn = (...a) => warnings.push(a.join(' '));
  try { await fn(warnings); } finally { console.warn = warn; }
};

// ---------- names, folder, manifest ----------

test('A1: names match the code: every SFX table entry and every synth music variant has a file name', () => {
  const block = read('src/audio.js').match(/const SFX = \{([\s\S]*?)\n {2}\};/)[1];
  const keys = [...block.matchAll(/^ {4}(\w+):/gm)].map((m) => m[1]);
  assert.deepEqual([...keys].sort(), [...SFX_NAMES].sort());
  for (const id of MUSIC_IDS) assert.ok(trackOfMusic(id), `${id} has a floor track`);
  assert.deepEqual(MUSIC_NAMES.filter((n) => MUSIC_TRACKS[n].theme).map((n) => MUSIC_TRACKS[n].theme).sort(), [...MUSIC_IDS].sort());
  for (const n of ['title', 'sanctum', 'boss', 'boss-hell', 'overtime', 'death-screen']) assert.equal(MUSIC_TRACKS[n].loop, true, n);
  for (const n of MUSIC_NAMES.filter((x) => x.startsWith('sting-'))) assert.equal(MUSIC_TRACKS[n].loop, false, n);
});

test('A1: assets/audio/README.md lists every expected file name', () => {
  const readme = read('assets/audio/README.md');
  for (const n of MUSIC_NAMES) assert.ok(readme.includes(`\`${n}.mp3\``), `music ${n}`);
  for (const n of SFX_NAMES) assert.ok(readme.includes(`\`${n}.mp3\``), `sfx ${n}`);
});

test('A1: assets/audio/manifest.js is up to date with the folder, and the folder is within budget', () => {
  const { manifest, problems } = scanAudio(root);
  assert.deepEqual(problems, [], 'no unknown names, wrong extensions or files over their cap');
  assert.deepEqual(AUDIO_MANIFEST, manifest, 'run node scripts/audio-manifest.mjs');
  assert.equal(read('assets/audio/manifest.js'), manifestSource(manifest));
});

test('A1: the manifest script flags unknown names, wrong extensions, empty and oversized files, and keeps settings', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dungey-audio-'));
  try {
    const dir = path.join(tmp, 'assets/audio');
    fs.mkdirSync(path.join(dir, 'music'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'sfx'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'music/floor1-keep.mp3'), Buffer.alloc(2000));
    fs.writeFileSync(path.join(dir, 'music/floor9-moon.mp3'), Buffer.alloc(10));
    fs.writeFileSync(path.join(dir, 'music/boss.ogg'), Buffer.alloc(10));
    fs.writeFileSync(path.join(dir, 'sfx/shoot.mp3'), Buffer.alloc(AUDIO_BUDGET.sfxBytes + 1));
    fs.writeFileSync(path.join(dir, 'sfx/hit.mp3'), Buffer.alloc(0));
    fs.writeFileSync(path.join(dir, 'sfx/.gitkeep'), '');
    fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ music: { 'floor1-keep': { gain: 0.7, loopEnd: 90, junk: 1 } } }));
    const { manifest, problems } = scanAudio(tmp);
    assert.deepEqual(manifest.music, { 'floor1-keep': { path: 'assets/audio/music/floor1-keep.mp3', bytes: 2000, gain: 0.7, loopEnd: 90 } });
    assert.deepEqual(Object.keys(manifest.sfx), ['shoot']);
    assert.equal(problems.length, 4, problems.join('\n'));
    for (const re of [/floor9-moon.*unknown name/, /boss\.ogg.*\.mp3/, /shoot\.mp3.*over/, /hit\.mp3.*empty/]) assert.ok(problems.some((p) => re.test(p)), String(re));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

// ---------- no files: exactly as before ----------

test('A1: with no files nothing is fetched and the synth plays', async () => {
  const { audio, made, fetched } = make();
  audio.unlock();
  await flush();
  assert.deepEqual(fetched, []);
  audio.tick();
  assert.ok(made.oscillators.length > 0, 'the synth music schedules notes');
  audio.sfx('levelup');
  assert.equal(audio.fileMusic(), null);
});

test('A1: nothing is fetched before the first gesture', async () => {
  const { audio, fetched } = make({ files: { 'sfx/shoot': fakeBuffer(0.2), 'music/floor1-keep': fakeBuffer(4) } });
  audio.setTheme('keep');
  audio.sfx('shoot');
  await flush();
  assert.deepEqual(fetched, []);
  audio.unlock();
  await flush();
  assert.ok(fetched.length > 0);
});

// ---------- effects ----------

test('A1: an effect with a file plays the file; one without plays the synth', async () => {
  const shot = fakeBuffer(0.2);
  const { audio, made } = make({ files: { 'sfx/shoot': shot } });
  audio.unlock();
  await flush();
  assert.equal(audio.files.sfx.shoot, 'ready');
  const osc = made.oscillators.length;
  const src = made.sources.length;
  audio.sfx('shoot');
  assert.equal(made.oscillators.length, osc, 'no synth for shoot');
  const s = made.sources.at(-1);
  assert.equal(made.sources.length, src + 1);
  assert.equal(s.buffer, shot);
  audio.sfx('kill'); // no file: synth
  assert.ok(made.oscillators.length > osc);
});

test('A1: file effects keep the throttle, the voice cap, mute and the pickup chain pitch', async () => {
  const { audio, made } = make({ files: { 'sfx/shoot': fakeBuffer(0.2), 'sfx/hurt': fakeBuffer(1), 'sfx/pickup': fakeBuffer(0.2) } });
  audio.unlock();
  await flush();
  const count = () => made.sources.filter((s) => s.buffer?.duration).length;
  audio.sfx('shoot');
  audio.sfx('shoot'); // inside AUDIO.minGap.shoot
  assert.equal(count(), 1, 'throttled');
  for (let i = 0; i < 60; i++) audio.sfx('hurt');
  assert.equal(count(), AUDIO.maxVoices, 'voice cap');
  made.ctx.currentTime = 5; // every voice has ended
  audio.setMuted(true);
  audio.sfx('pickup');
  assert.equal(count(), AUDIO.maxVoices, 'muted plays nothing');
  audio.setMuted(false);
  audio.sfx('pickup', { chain: 3 });
  assert.ok(Math.abs(made.sources.at(-1).playbackRate.value - 1.05 ** 3) < 1e-9);
  made.ctx.currentTime = 6;
  audio.sfx('pickup', { chain: 40 });
  assert.ok(Math.abs(made.sources.at(-1).playbackRate.value - 1.05 ** 10) < 1e-9, 'capped at 10 steps');
});

test('A1: a file effect goes through the SFX gain (the SFX slider applies)', async () => {
  const { audio, made } = make({ files: { 'sfx/slam': fakeBuffer(0.5) } });
  audio.unlock();
  await flush();
  audio.sfx('slam');
  const s = made.sources.at(-1);
  const sfxGain = made.gains[2]; // master, music, sfx
  assert.equal(s.out[0].out[0], sfxGain);
  audio.setSfxVolume(0.25);
  assert.equal(sfxGain.gain.value, 0.25);
});

// ---------- floor music ----------

test('A1: a floor track replaces its synth variant, loops, and skips the padded silence', async () => {
  const buf = fakeBuffer(10, { lead: 0.05, tail: 0.2 });
  const { audio, made, fetched } = make({ files: { 'music/floor1-keep': buf, 'music/floor2-sunken': fakeBuffer(8) } });
  audio.setTheme('keep');
  audio.unlock();
  await flush();
  assert.equal(audio.fileMusic(), 'floor1-keep');
  assert.ok(fetched.includes('assets/audio/music/floor2-sunken.mp3'), 'the next floor is prefetched');
  const s = made.sources.find((x) => x.buffer === buf);
  assert.equal(s.loop, true);
  assert.ok(Math.abs(s.loopStart - 0.05) < 1e-9 && Math.abs(s.loopEnd - 9.8) < 1e-9, `${s.loopStart} ${s.loopEnd}`);
  assert.ok(Math.abs(s.offset - 0.05) < 1e-9, 'starts at the loop start');
  assert.equal(s.out[0].out[0], made.gains[1], 'into the music gain (the music slider applies)');
  const osc = made.oscillators.length;
  audio.setIntensity(1);
  audio.tick();
  assert.equal(made.oscillators.length, osc, 'the synth (and its overtime layer) schedules nothing under a file');
});

test('A1: manifest loop points override the silence trim; a bad pair falls back to the whole buffer', async () => {
  const buf = fakeBuffer(10, { lead: 0.5 });
  const a = make({ files: { 'music/floor1-keep': buf }, extra: { 'music/floor1-keep': { loopStart: 1, loopEnd: 9 } } });
  a.audio.unlock();
  await flush();
  const s = a.made.sources.find((x) => x.buffer === buf);
  assert.deepEqual([s.loopStart, s.loopEnd, s.offset], [1, 9, 1]);
  const b = make({ files: { 'music/floor1-keep': buf }, extra: { 'music/floor1-keep': { loopStart: 9, loopEnd: 2 } } });
  b.audio.unlock();
  await flush();
  const t = b.made.sources.find((x) => x.buffer === buf);
  assert.deepEqual([t.loopStart, t.loopEnd], [0, 10]);
});

test('A1: pause holds the loop position and resume continues from it; mute and master apply', async () => {
  const buf = fakeBuffer(10);
  const { audio, made } = make({ files: { 'music/floor1-keep': buf } });
  audio.unlock();
  await flush();
  const first = made.sources.find((x) => x.buffer === buf);
  made.ctx.currentTime = 13.5; // 13.5 s in: wrapped once round the 0..10 loop
  audio.setPaused(true);
  assert.equal(audio.fileMusic(), null);
  assert.ok(first.stopT >= 13.5);
  made.ctx.currentTime = 40;
  audio.setPaused(false);
  const again = made.sources.filter((x) => x.buffer === buf).at(-1);
  assert.notEqual(again, first);
  assert.ok(Math.abs(again.offset - 3.5) < 1e-6, `resumed at ${again.offset}`);
  audio.setMuted(true);
  assert.equal(made.gains[0].gain.value, 0, 'mute silences the master gain');
  audio.setMuted(false);
  audio.setMasterVolume(0.3);
  assert.equal(made.gains[0].gain.value, 0.3);
  audio.setMusicVolume(0.2);
  assert.equal(made.gains[1].gain.value, 0.2);
});

test('A1: a floor with no file goes back to its synth variant; a floor change crossfades between files', async () => {
  const k = fakeBuffer(10);
  const h = fakeBuffer(10);
  const { audio, made } = make({ files: { 'music/floor1-keep': k, 'music/floor7-hell': h } });
  audio.unlock();
  await flush();
  assert.equal(audio.fileMusic(), 'floor1-keep');
  audio.setTheme('sunken'); // no file
  assert.equal(audio.fileMusic(), null);
  const ks = made.sources.find((x) => x.buffer === k);
  assert.ok(Math.abs(ks.stopT - AUDIO_FILES.crossfade) < 1e-9, 'faded out over the crossfade');
  const osc = made.oscillators.length;
  audio.tick();
  assert.ok(made.oscillators.length > osc, 'Sunken Halls synth plays');
  audio.setTheme('hell');
  await flush();
  assert.equal(audio.fileMusic(), 'floor7-hell');
});

test('A1: at most AUDIO_FILES.maxDecodedMusic tracks stay decoded, never evicting the one playing', async () => {
  const files = {};
  for (const n of MUSIC_NAMES.filter((x) => MUSIC_TRACKS[x].theme)) files[`music/${n}`] = fakeBuffer(4);
  const { audio } = make({ files });
  audio.unlock();
  await flush();
  for (const id of ['sunken', 'crypt', 'caverns', 'forge', 'abyss', 'hell']) {
    audio.setTheme(id);
    await flush();
    assert.ok(audio.decodedMusic().length <= AUDIO_FILES.maxDecodedMusic, audio.decodedMusic().join());
    assert.ok(audio.decodedMusic().includes(audio.fileMusic()));
  }
  assert.equal(audio.fileMusic(), 'floor7-hell');
});

// ---------- fail-safe ----------

test('A1: a 404, a failed decode or an empty decode falls back to synth for that name only, warning once', silenceWarn(async (warnings) => {
  const { audio, made } = make({
    files: { 'sfx/shoot': fakeBuffer(0.2), 'sfx/hit': new Error('bad mp3'), 'sfx/kill': fakeBuffer(0), 'music/floor1-keep': fakeBuffer(5) },
    fetchFails: { 'assets/audio/music/floor1-keep.mp3': true },
  });
  audio.unlock();
  await flush();
  assert.deepEqual({ ...audio.files.sfx }, { shoot: 'ready', hit: 'failed', kill: 'failed' });
  assert.equal(audio.files.music['floor1-keep'], 'failed');
  assert.equal(audio.fileMusic(), null);
  const osc = made.oscillators.length;
  audio.tick();
  audio.sfx('hit');
  audio.sfx('kill');
  assert.ok(made.oscillators.length > osc, 'synth music and effects still play');
  assert.equal(warnings.length, 3);
  audio.setTheme('sunken');
  audio.setTheme('keep'); // no retry, no second warning
  await flush();
  assert.equal(warnings.length, 3);
  assert.equal(audio.state.failed, false, 'the rest of the sound stays on');
}));

test('A1: a broken manifest, no decodeAudioData, or no WebAudio means synth only and no error', silenceWarn(async () => {
  for (const manifest of [null, 42, { music: { 'floor1-keep': { bytes: 3 } }, sfx: { shoot: null } }, { music: 'x' }]) {
    const { audio, fetched, made } = make({ manifest });
    audio.unlock();
    await flush();
    assert.deepEqual(fetched, [], JSON.stringify(manifest));
    audio.tick();
    assert.ok(made.oscillators.length > 0);
  }
  const noDec = make({ files: { 'sfx/shoot': fakeBuffer(0.2) }, noDecode: true });
  noDec.audio.unlock();
  await flush();
  assert.deepEqual(noDec.fetched, []);
  noDec.audio.sfx('shoot');
  assert.ok(noDec.made.oscillators.length > 0);
  const none = make({ files: { 'sfx/shoot': fakeBuffer(0.2) }, ctor: null });
  none.audio.unlock();
  none.audio.sfx('shoot');
  await flush();
  assert.deepEqual(none.fetched, []);
}));

test('A1: the game never imports the audio module (sound cannot change the simulation)', () => {
  for (const f of fs.readdirSync(path.join(root, 'src')).filter((x) => x.endsWith('.js'))) {
    if (['main.js', 'ui.js', 'audio.js'].includes(f)) continue;
    assert.ok(!/from '\.\/audio(\.files)?\.js'/.test(read(`src/${f}`)), `${f} does not import audio`);
  }
});
