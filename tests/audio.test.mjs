// M7: audio. A fake AudioContext records nodes and parameter changes, so the graph, the volume
// controls, pause, mute, throttling and the fail-safe paths are all checked without a browser.
// Whether the sound is pleasant is a human check. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { createAudio, MUSIC, MUSIC_IDS, musicOf } = await import('../src/audio.js');
const { AUDIO, THEMES } = await import('../src/art.config.js');

function makeFake({ failOn } = {}) {
  const made = { ctx: null, oscillators: [], gains: [], filters: [], sources: [], constructed: 0, timers: [] };
  class Param {
    constructor(v = 0) { this.value = v; this.targets = []; }
    setValueAtTime(v) { this.value = v; }
    linearRampToValueAtTime(v) { this.peak = Math.max(this.peak ?? 0, v); }
    exponentialRampToValueAtTime() {}
    setTargetAtTime(v) { this.value = v; this.targets.push(v); }
  }
  class Node { connect(n) { (this.out ??= []).push(n); } }
  class FakeContext {
    constructor() {
      made.constructed++;
      if (failOn === 'constructor') throw new Error('no audio here');
      made.ctx = this;
      this.state = 'suspended';
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = new Node();
    }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() { const g = new Node(); g.gain = new Param(1); made.gains.push(g); return g; }
    createDynamicsCompressor() { return new Node(); }
    createBuffer(c, len) { const d = new Float32Array(len); return { getChannelData: () => d }; }
    createOscillator() {
      if (failOn === 'oscillator') throw new Error('oscillator exploded');
      const o = new Node();
      o.frequency = new Param(440); o.detune = new Param(0);
      o.start = (t) => { o.startT = t; }; o.stop = () => {};
      made.oscillators.push(o);
      return o;
    }
    createBufferSource() { const s = new Node(); s.start = () => {}; s.stop = () => {}; made.sources.push(s); return s; }
    createBiquadFilter() { const f = new Node(); f.frequency = new Param(); f.Q = new Param(); made.filters.push(f); return f; }
  }
  return { made, FakeContext };
}

const make = (opts) => {
  const { made, FakeContext } = makeFake(opts);
  const timers = [];
  const audio = createAudio({
    AudioContextCtor: FakeContext,
    setTimer: (fn) => { timers.push(fn); return timers.length; },
    clearTimer: (id) => { timers[id - 1] = null; },
  });
  return { audio, made, timers };
};
// gain nodes in creation order: master, music, sfx, then one layer per music variant (MUSIC order: keep, crypt, ...)
const gains = (made) => ({
  master: made.gains[0], music: made.gains[1], sfx: made.gains[2],
  ...Object.fromEntries(MUSIC_IDS.map((id, i) => [id, made.gains[3 + i]])),
});
const last = (g) => g.gain.targets.at(-1) ?? g.gain.value;

test('nothing is created before the first gesture, and sounds before it are dropped quietly', () => {
  const { audio, made } = make();
  audio.sfx('hit');
  audio.tick();
  assert.equal(made.constructed, 0, 'no AudioContext until unlock');
  assert.equal(audio.state.unlocked, false);
});

test('unlock creates the context, resumes it, and starts the music sequencer', () => {
  const { audio, made, timers } = make();
  audio.unlock();
  assert.equal(made.constructed, 1);
  assert.equal(made.ctx.state, 'running', 'a suspended context is resumed by the gesture');
  assert.equal(audio.state.unlocked, true);
  assert.ok(timers.some(Boolean), 'the sequencer timer runs');
  audio.unlock();
  assert.equal(made.constructed, 1, 'a second gesture reuses the context');
});

test('the graph has separate master, music and sfx gains, plus one gain per music layer', () => {
  const { audio, made } = make();
  audio.unlock();
  const g = gains(made);
  assert.equal(made.gains.length, 3 + MUSIC_IDS.length);
  assert.ok(g.music.out.includes(g.master) && g.sfx.out.includes(g.master));
  for (const id of MUSIC_IDS) assert.ok(g[id].out.includes(g.music), `${id} layer feeds the music gain`);
  assert.equal(g.master.gain.value, AUDIO.master);
  assert.equal(g.music.gain.value, AUDIO.music);
  assert.equal(g.sfx.gain.value, AUDIO.sfx);
});

test('master, music and sfx volumes are separate, clamped, and work before and after unlock', () => {
  const { audio, made } = make();
  audio.setMasterVolume(0.2); // before unlock: stored
  audio.setMusicVolume(0.3);
  audio.setSfxVolume(0.4);
  audio.unlock();
  const g = gains(made);
  assert.equal(g.master.gain.value, 0.2);
  assert.equal(g.music.gain.value, 0.3);
  assert.equal(g.sfx.gain.value, 0.4);
  audio.setMasterVolume(5);
  assert.equal(last(g.master), 1, 'clamped to 1');
  audio.setSfxVolume(-1);
  assert.equal(last(g.sfx), 0, 'clamped to 0');
  assert.equal(last(g.music), 0.3, 'music is independent of sfx');
  audio.setMusicVolume(0.9);
  assert.equal(last(g.music), 0.9);
  assert.equal(last(g.master), 1, 'master is independent of music');
});

test('mute silences the master and restores it; toggleMute flips it', () => {
  const { audio, made } = make();
  audio.unlock();
  const g = gains(made);
  audio.setMasterVolume(0.7);
  audio.setMuted(true);
  assert.equal(last(g.master), 0);
  const before = made.oscillators.length;
  audio.sfx('kill');
  assert.equal(made.oscillators.length, before, 'no sfx voices are built while muted');
  assert.equal(audio.toggleMute(), false);
  assert.equal(last(g.master), 0.7, 'unmuting restores the volume');
  assert.equal(audio.toggleMute(), true);
  assert.equal(last(g.master), 0);
});

test('pause stops the sequencer and silences the music; resume restarts it', () => {
  const { audio, made, timers } = make();
  audio.unlock();
  const g = gains(made);
  made.ctx.currentTime = 1;
  audio.tick();
  const playing = made.oscillators.length;
  assert.ok(playing > 0, 'music notes are scheduled while running');
  audio.setPaused(true);
  assert.equal(last(g.music), AUDIO.pauseDuck, 'music is ducked');
  assert.ok(timers.every((t) => t === null), 'the sequencer timer is cleared');
  made.ctx.currentTime = 5;
  audio.tick();
  assert.equal(made.oscillators.length, playing, 'no notes are scheduled while paused');
  audio.setPaused(false);
  assert.equal(last(g.music), AUDIO.music, 'music returns');
  assert.ok(timers.some(Boolean), 'the timer restarts');
  made.ctx.currentTime = 6;
  audio.tick();
  assert.ok(made.oscillators.length > playing, 'notes resume');
});

test('the sequencer schedules ahead in time order and never replays a backlog after a stall', () => {
  const { audio, made } = make();
  audio.unlock();
  made.ctx.currentTime = 0;
  audio.tick();
  const starts = made.oscillators.map((o) => o.startT);
  assert.ok(starts.every((t) => t < 0.05 + 0.25 + 0.2), 'only about a quarter second ahead');
  made.ctx.currentTime = 600; // a ten minute stall (tab hidden)
  const n = made.oscillators.length;
  audio.tick();
  const burst = made.oscillators.length - n;
  assert.ok(burst < 80, `a stall schedules a small burst, not ten minutes of music (${burst})`);
});

// oscillators connect to a per-voice gain, so count notes through the voice gain's destination
const toLayer = (made, layer) => made.gains.filter((v) => v.out?.includes(layer)).length;
const play = (x, seconds = 4) => { for (let i = 0; i < seconds * 10; i++) { x.made.ctx.currentTime += 0.1; x.audio.tick(); } };

test('T1: every floor theme plays its own music variant, and only that variant schedules notes', () => {
  for (const theme of Object.keys(THEMES)) {
    const x = make();
    x.audio.unlock();
    x.audio.setTheme(theme);
    play(x);
    const g = gains(x.made);
    const want = musicOf(theme);
    assert.equal(want, THEMES[theme].music, `${theme} names a variant that exists`);
    assert.ok(toLayer(x.made, g[want]) > 0, `${theme}: notes on the ${want} layer`);
    for (const id of MUSIC_IDS) {
      if (id !== want) assert.equal(toLayer(x.made, g[id]), 0, `${theme}: no notes on the ${id} layer`);
      assert.equal(last(g[id]), id === want ? 1 : 0, `${theme}: ${id} layer gain`);
    }
  }
});

test('T1: a theme switch crossfades the layers, and an unknown theme plays the first', () => {
  const x = make();
  x.audio.unlock();
  x.audio.setTheme('keep');
  play(x, 2);
  const g = gains(x.made);
  const before = toLayer(x.made, g.crypt);
  x.audio.setTheme('crypt');
  assert.equal(x.audio.state.variant, 'crypt');
  assert.equal(last(g.keep), 0);
  assert.equal(last(g.crypt), 1);
  const keepBefore = toLayer(x.made, g.keep);
  play(x, 2);
  assert.ok(toLayer(x.made, g.crypt) > before, 'crypt notes after the switch');
  assert.equal(toLayer(x.made, g.keep), keepBefore, 'no new keep notes after the switch');
  x.audio.setTheme('no-such-theme');
  assert.equal(x.audio.state.variant, MUSIC_IDS[0]);
  for (const id of MUSIC_IDS) assert.ok(MUSIC[id].bpm > 0 && MUSIC[id].bass.length === 4 && typeof MUSIC[id].play === 'function', id);
});

test('T1: the overtime step uses the current variant\'s bass root', () => {
  for (const id of MUSIC_IDS) {
    const theme = Object.keys(THEMES).find((t) => THEMES[t].music === id);
    const x = make();
    x.audio.unlock();
    x.audio.setTheme(theme);
    x.audio.setIntensity(1);
    const freqs = [];
    const orig = x.made.ctx.createOscillator.bind(x.made.ctx);
    x.made.ctx.createOscillator = () => { const o = orig(); const set = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (v, t) => { freqs.push(v); set(v, t); }; return o; };
    play(x, 2);
    const drone = 440 * 2 ** ((MUSIC[id].bass[0] - 12 - 69) / 12);
    assert.ok(freqs.some((f) => Math.abs(f - drone) < 1e-6), `${id}: the overtime drone sits on the bar's bass root an octave down`);
  }
});

test('sound effects are throttled and capped so a crowd of hits cannot flood the graph', () => {
  const { audio, made } = make();
  audio.unlock();
  made.ctx.currentTime = 10;
  const before = made.oscillators.length + made.sources.length;
  for (let i = 0; i < 200; i++) audio.sfx('hit');
  const hits = made.oscillators.length + made.sources.length - before;
  assert.ok(hits <= 3, `200 hits at the same instant make at most one hit sound (${hits} voices)`);
  made.ctx.currentTime = 20;
  for (let i = 0; i < 200; i++) { made.ctx.currentTime += 0.0001; audio.sfx('levelup'); audio.sfx('slam'); audio.sfx('hurt'); }
  const voices = made.oscillators.length + made.sources.length;
  assert.ok(voices < 120, `voices stay bounded (${voices})`);
});

test('every sound effect name the game emits plays without error', () => {
  const { audio, made } = make();
  audio.unlock();
  made.ctx.currentTime = 1;
  for (const name of ['shoot', 'hit', 'kill', 'hurt', 'shield', 'pickup', 'orbdrop', 'levelup', 'pickopen', 'pickchoose', 'ebolt', 'slam', 'bossroar', 'bossdeath', 'descend', 'death']) {
    made.ctx.currentTime += 2;
    const n = made.oscillators.length + made.sources.length;
    audio.sfx(name, { chain: 3 });
    assert.ok(made.oscillators.length + made.sources.length > n, `${name} makes sound`);
  }
  assert.equal(audio.state.failed, false);
  audio.sfx('no-such-sound');
});

test('fail-safe: no WebAudio at all', () => {
  const audio = createAudio({ AudioContextCtor: undefined });
  assert.equal(audio.state.available, false);
  audio.unlock();
  audio.sfx('hit');
  audio.setMasterVolume(0.5);
  audio.setMuted(true);
  audio.setPaused(true);
  audio.setTheme('crypt');
  audio.tick();
  assert.equal(audio.toggleMute(), false);
});

test('fail-safe: a constructor that throws disables sound and never reaches the caller', () => {
  const { audio } = make({ failOn: 'constructor' });
  const warn = console.warn;
  console.warn = () => {};
  try {
    audio.unlock();
    audio.sfx('hit');
    audio.setTheme('crypt');
    audio.tick();
  } finally { console.warn = warn; }
  assert.equal(audio.state.failed, true);
});

test('fail-safe: a node that throws mid-sound disables sound and the game call returns normally', () => {
  const { audio, made } = make({ failOn: 'oscillator' });
  const warn = console.warn;
  console.warn = () => {};
  try {
    audio.unlock(); // the first tick of music may throw inside the timer
    made.ctx.currentTime = 1;
    audio.tick();
    audio.sfx('kill');
    audio.sfx('hurt');
  } finally { console.warn = warn; }
  assert.equal(audio.state.failed, true);
});

test('the M key is a game key (default prevented) and main.js toggles mute from it, also while paused', async () => {
  const handlers = {};
  globalThis.window = { addEventListener: (t, fn) => { handlers[t] = fn; }, innerWidth: 960, innerHeight: 540 };
  const canvas = { addEventListener() {} };
  const { initInput, drainPresses } = await import('../src/input.js');
  initInput(canvas, (x, y) => ({ x, y }));
  for (const key of ['m', 'M']) {
    let prevented = false;
    handlers.keydown({ key, repeat: false, preventDefault() { prevented = true; } });
    assert.ok(prevented, `${key} is prevented`);
  }
  assert.ok(drainPresses().includes('m'), 'M is queued lowercase');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  // M8: the key handling moved to ui.js onKeyDown, which main.js installs as a window keydown listener
  // (not in update), so mute still works while the loop is paused.
  const ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /k === 'm'\) setSetting\('mute', !store\.settings\.muted\)/, 'ui.js toggles mute on M (through setSetting, which calls audio.setMuted)');
  assert.match(main, /window\.addEventListener\('keydown', onKeyDown\)/, 'main.js installs the global key handler');
  const update = main.slice(main.indexOf('function update(dt)'), main.indexOf('// ---------- audio and feel'));
  assert.ok(!update.includes('toggleMute'), 'mute is handled outside the paused update loop');
  assert.match(main, /audio\.setPaused\(isPaused\(\)\)/, 'pause is forwarded to the audio each frame');
  assert.match(main, /'keydown', 'mousedown'/, 'audio unlocks on the first key press or click');
});

// peak gain of the voices a sound creates
function peakOf(name, opts) {
  const { audio, made } = make();
  audio.unlock();
  made.ctx.currentTime = 5;
  const before = made.gains.length;
  audio.sfx(name, opts);
  return Math.max(...made.gains.slice(before).map((g) => g.gain.peak ?? 0));
}

test('XP drop and pickup sounds are loud: well above the hit and shoot sounds', () => {
  const pickup = peakOf('pickup');
  const drop = peakOf('orbdrop');
  console.log(`# peak gains: pickup ${pickup}, orbdrop ${drop}, hit ${peakOf('hit')}, shoot ${peakOf('shoot')}, kill ${peakOf('kill')}, levelup ${peakOf('levelup')}`);
  assert.ok(pickup >= 0.4, `pickup ${pickup}`);
  assert.ok(drop >= 0.28, `orbdrop ${drop}`);
  assert.ok(pickup >= 3 * peakOf('hit'), 'pickup is at least 3x the hit sound');
  assert.ok(drop >= 2 * peakOf('shoot'));
  assert.ok(peakOf('levelup') >= 0.3);
  assert.ok(peakOf('pickup', { chain: 8 }) >= 0.4, 'a chain keeps the loudness');
});

test('the music is fast and driving: at least 125 bpm, a kick on every beat, snare on 2 and 4', () => {
  assert.ok(MUSIC.keep.bpm >= 125, `${MUSIC.keep.bpm} bpm`);
  const { audio, made } = make();
  audio.unlock();
  audio.setTheme('keep');
  made.ctx.currentTime = 0;
  const kicks = [];
  const origCreate = made.ctx.createOscillator.bind(made.ctx);
  made.ctx.createOscillator = () => { const o = origCreate(); const f = o.frequency; const set = f.setValueAtTime.bind(f); f.setValueAtTime = (v, t) => { if (v === 130) kicks.push(t); set(v, t); }; return o; };
  for (let i = 0; i < 60; i++) { made.ctx.currentTime += 0.1; audio.tick(); }
  const beat = 60 / MUSIC.keep.bpm;
  assert.ok(kicks.length >= 8, `kicks ${kicks.length}`);
  for (let i = 1; i < kicks.length; i++) assert.ok(Math.abs(kicks[i] - kicks[i - 1] - beat) < 1e-6, 'kicks land on every beat');
});

// ---------- T3: Sunken Halls and Fungal Caverns ----------
// Run one variant's whole 4-bar pattern against recording stand-ins for tone, noise and midi.
function score(id) {
  const notes = [];
  const tones = [];
  let noises = 0;
  const stepDur = 60 / MUSIC[id].bpm / 4;
  for (let n = 0; n < 64; n++) {
    const midi = (k) => { notes.push(k); return 440 * 2 ** ((k - 69) / 12); };
    MUSIC[id].play(n, n * stepDur, { tone: (o) => tones.push({ ...o, n }), noise: () => { noises++; }, midi, stepDur, bar: Math.floor(n / 16), s: n % 16, dest: null });
  }
  return { notes, tones, noises, stepDur };
}

test('T3: the sunken and caverns variants exist, are slower than the Keep, and play in their own keys', () => {
  for (const id of ['sunken', 'caverns']) {
    assert.ok(MUSIC_IDS.includes(id) && musicOf(id) === id, `${id} plays its own music`);
    assert.ok(MUSIC[id].bpm < MUSIC.keep.bpm && MUSIC[id].bpm >= 80, `${id}: ${MUSIC[id].bpm} bpm`);
  }
  const keys = { sunken: [2, 4, 5, 7, 9, 11, 0], caverns: [4, 7, 9, 11, 2] }; // D Dorian; E minor pentatonic
  for (const [id, pcs] of Object.entries(keys)) {
    const { notes } = score(id);
    assert.ok(notes.length > 40, `${id}: ${notes.length} pitched notes`);
    for (const k of notes) assert.ok(pcs.includes(((k % 12) + 12) % 12), `${id}: midi ${k} is in the key`);
    for (const b of MUSIC[id].bass) assert.ok(pcs.includes(b % 12), `${id}: bass root ${b} in key (the overtime step reuses it)`);
  }
  assert.ok(score('sunken').notes.includes(71) || score('sunken').notes.includes(83), 'sunken uses the Dorian B natural');
});

test('T3: sunken plucks echo twice, quieter, three sixteenths apart; caverns has wooden knocks and long pads', () => {
  const { tones, stepDur } = score('sunken');
  const plucks = tones.filter((o) => o.type === 'triangle' && o.dur === 0.3);
  assert.equal(plucks.length, Object.keys(MUSIC.sunken.plucks).length);
  for (const p of plucks) {
    const echoes = tones.filter((o) => o.f0 === p.f0 && o.n === p.n && o !== p).sort((a, b) => a.t - b.t);
    assert.equal(echoes.length, 2, 'two echoes');
    assert.ok(Math.abs(echoes[0].t - p.t - 3 * stepDur) < 1e-9 && Math.abs(echoes[1].t - p.t - 6 * stepDur) < 1e-9, 'three sixteenths apart');
    assert.ok(echoes[0].vol < p.vol && echoes[1].vol < echoes[0].vol, 'each echo quieter');
  }
  const c = score('caverns');
  assert.ok(c.noises >= 6 * 4, `caverns knocks (${c.noises} noise bursts)`);
  const pads = c.tones.filter((o) => o.attack >= 1);
  assert.ok(pads.length >= 4 * 3 && pads.every((o) => o.dur >= 16 * c.stepDur - 1e-9), 'airy pads swell over the whole bar');
});

// ---------- T4: Ember Forge and The Abyss ----------
// Every event a variant schedules over its 4 bars, in order, with every parameter.
function events(id) {
  const ev = [];
  const stepDur = 60 / MUSIC[id].bpm / 4;
  for (let n = 0; n < 64; n++) MUSIC[id].play(n, n * stepDur, { tone: (o) => ev.push(['t', o]), noise: (o) => ev.push(['n', o]), midi: (k) => 440 * 2 ** ((k - 69) / 12), stepDur, bar: Math.floor(n / 16), s: n % 16, dest: null });
  return ev;
}

test('T4: Keep, Crypt, Sunken Halls and Fungal Caverns sound exactly as in T3 (SHA-1 of every scheduled event)', async () => {
  const { createHash } = await import('node:crypto');
  const sha = (id) => createHash('sha1').update(JSON.stringify(events(id))).digest('hex');
  assert.equal(sha('keep'), '666e42508f5d65363665bd8999dc860b7c5169f8');
  assert.equal(sha('crypt'), '2a0d269b7ae34193b2f9b94c5138262cf164e591');
  assert.equal(sha('sunken'), '08b42332f65652dd9781d8511d41b4a3e25fe618');
  assert.equal(sha('caverns'), 'fc1b9c2d71e86f66728465dccef1b1073bf114f3');
  assert.equal(sha('forge'), '79389c815b91a849b0720a2e868ada56d33e9b6d'); // T4's own, pinned for T5
  assert.equal(sha('abyss'), '143922f9137f9515de73803ed35bd2f6ed336684');
  for (const id of ['keep', 'crypt', 'sunken', 'caverns']) assert.equal(MUSIC[id].bpm, { keep: AUDIO.bpm, crypt: AUDIO.bpm, sunken: 96, caverns: 104 }[id]);
});

test('T4: Ember Forge plays E Phrygian, faster than the Keep, with a kick on every beat and the flat second', () => {
  assert.ok(MUSIC_IDS.includes('forge') && musicOf('forge') === 'forge');
  assert.ok(MUSIC.forge.bpm > MUSIC.keep.bpm && MUSIC.forge.bpm <= 150, `${MUSIC.forge.bpm} bpm`);
  const pcs = [4, 5, 7, 9, 11, 0, 2]; // E F G A B C D
  const { notes, tones, noises } = score('forge');
  for (const k of notes) assert.ok(pcs.includes(((k % 12) + 12) % 12), `forge: midi ${k} is in E Phrygian`);
  for (const b of MUSIC.forge.bass) assert.ok(pcs.includes(b % 12), `forge: bass root ${b} in key`);
  assert.ok(notes.some((k) => k % 12 === 5), 'forge uses the Phrygian F natural');
  const kicks = tones.filter((o) => o.f0 === 120).map((o) => o.n % 16);
  for (let s = 0; s < 16; s += 4) assert.ok(kicks.includes(s), `a kick on step ${s}`);
  assert.ok(tones.length > score('keep').tones.length && noises > 0, `more pitched hits than the Keep (${tones.length})`);
  assert.ok(tones.filter((o) => o.type === 'square' && o.f0 < 100).length >= 32, 'a sub-octave chug under the bass');
});

test('T4: The Abyss is a sparse drone in C Locrian: slow, a drone over every bar, few events, the tritone', () => {
  assert.ok(MUSIC_IDS.includes('abyss') && musicOf('abyss') === 'abyss');
  assert.ok(MUSIC.abyss.bpm <= 70, `${MUSIC.abyss.bpm} bpm`);
  const pcs = [0, 1, 3, 5, 6, 8, 10]; // C Db Eb F Gb Ab Bb
  const { notes, tones, stepDur } = score('abyss');
  for (const k of notes) assert.ok(pcs.includes(((k % 12) + 12) % 12), `abyss: midi ${k} is in C Locrian`);
  for (const b of MUSIC.abyss.bass) assert.ok(pcs.includes(b % 12), `abyss: bass root ${b} in key`);
  assert.ok(notes.some((k) => k % 12 === 6), 'abyss sounds the flat fifth (Gb)');
  const drones = tones.filter((o) => o.dur >= 16 * stepDur - 1e-9 && o.attack >= 1);
  assert.ok(drones.length >= 4 * 3, 'a long swelling drone every bar');
  const perBar = events('abyss').length / 4;
  assert.ok(perBar < 15 && perBar * 3 < events('crypt').length / 4, `sparse: ${perBar} events a bar`);
});

// ---------- T5: Hell ----------
// Every event of `loops` passes over the 4 bars, the RNG restarted from `seed` first; `bars` groups them per bar.
function hellRun(seed, loops = 1) {
  MUSIC.hell.reseed(seed);
  const ev = [];
  const stepDur = 60 / MUSIC.hell.bpm / 4;
  for (let n = 0; n < 64 * loops; n++) {
    const p = n % 64;
    const rec = (kind) => (o) => ev.push({ kind, n, s: p % 16, bar: Math.floor(n / 16), o });
    MUSIC.hell.play(p, n * stepDur, { tone: rec('t'), noise: rec('n'), midi: (k) => { ev.push({ kind: 'm', n, k }); return 440 * 2 ** ((k - 69) / 12); }, stepDur, bar: Math.floor(p / 16), s: p % 16, dest: null });
  }
  return { ev, stepDur };
}

test('T5: Hell plays D Locrian at about 176 bpm with tritone stabs (D against G sharp)', () => {
  assert.ok(MUSIC_IDS.includes('hell') && musicOf('hell') === 'hell');
  assert.ok(MUSIC.hell.bpm >= 170 && MUSIC.hell.bpm <= 182, `${MUSIC.hell.bpm} bpm`);
  assert.ok(MUSIC.hell.bpm > MUSIC.forge.bpm, 'the fastest floor');
  const pcs = [2, 3, 5, 7, 8, 10, 0]; // D Eb F G Ab Bb C
  const { ev } = hellRun(1, 4);
  const notes = ev.filter((e) => e.kind === 'm').map((e) => e.k);
  assert.ok(notes.length > 400, `${notes.length} pitched notes`);
  for (const k of notes) assert.ok(pcs.includes(((k % 12) + 12) % 12), `hell: midi ${k} is in D Locrian`);
  for (const b of MUSIC.hell.bass) assert.ok(pcs.includes(b % 12), `hell: bass root ${b} in key (the overtime step reuses it)`);
  // a stab sounds D and the tritone above it (Ab = G sharp) at the same instant
  const at = new Map();
  for (const e of ev) if (e.kind === 't' && e.o.type === 'sawtooth' && e.o.dur > 0.12) at.set(e.o.t, [...(at.get(e.o.t) ?? []), Math.round(12 * Math.log2(e.o.f0 / 440) + 69)]);
  const tritones = [...at.values()].filter((ks) => ks.some((a) => ks.includes(a + 6) && [2, 8].includes(a % 12)));
  assert.ok(tritones.length >= 4 * 4 * 2, `${tritones.length} tritone stabs in 16 bars`);
});

test('T5: Hell is quick and chaotic: blast beats, tremolo saws on the sixteenths, stutters, dropouts and fills', () => {
  const { ev, stepDur } = hellRun(1, 8);
  const bars = 32;
  const kicks = ev.filter((e) => e.kind === 't' && e.o.f0 === 110);
  const snares = ev.filter((e) => e.kind === 'n' && e.o.f0 === 1900);
  // a blast bar: kick on every even sixteenth, snare on every odd one, over the first 12 steps at least
  let blast = 0;
  for (let b = 0; b < bars; b++) {
    const k = new Set(kicks.filter((e) => e.bar === b).map((e) => e.s));
    const sn = new Set(snares.filter((e) => e.bar === b).map((e) => e.s));
    if ([0, 2, 4, 6, 8, 10].every((s) => k.has(s)) && [1, 3, 5, 7, 9, 11].every((s) => sn.has(s))) blast++;
  }
  assert.ok(blast >= bars / 4 && blast < bars, `${blast} of ${bars} bars are blast beats, not all`);
  // tremolo: twin detuned saws on most sixteenths
  const saws = ev.filter((e) => e.kind === 't' && e.o.type === 'sawtooth' && e.o.dur <= stepDur);
  const sawSteps = new Set(saws.map((e) => e.n));
  assert.ok(sawSteps.size >= bars * 16 * 0.85 && sawSteps.size < bars * 16, `saws on ${sawSteps.size} of ${bars * 16} sixteenths (some drop out)`);
  // stutters: three picks squeezed into one sixteenth
  const per = new Map();
  for (const e of saws) per.set(e.n, (per.get(e.n) ?? 0) + 1);
  const stutters = [...per.values()].filter((c) => c === 6).length;
  assert.ok(stutters >= bars / 2, `${stutters} stuttered sixteenths in ${bars} bars`);
  // fills: falling toms in thirty-seconds at the end of some bars
  const toms = ev.filter((e) => e.kind === 't' && e.o.type === 'sine' && e.o.f0 !== 110 && e.s >= 12);
  const fillBars = new Set(toms.map((e) => e.bar));
  assert.ok(fillBars.size >= 4 && fillBars.size < bars, `${fillBars.size} bars end in a fill`);
  for (const e of toms) assert.ok(e.o.f1 < e.o.f0, 'a tom falls in pitch');
});

test('T5: Hell\'s randomness is its own: reseeding repeats it, passes differ, and it never touches the game\'s RNG', async () => {
  const { createHash } = await import('node:crypto');
  const sha = (seed) => createHash('sha1').update(JSON.stringify(hellRun(seed, 1).ev)).digest('hex');
  assert.equal(sha(1), sha(1), 'the same seed plays the same four bars');
  assert.notEqual(sha(1), sha(2), 'another seed plays them differently');
  assert.equal(sha(1), '520140470ae2b5a6ed226ee20569dc2b4c260be6', 'pinned for T6 and later');
  const { ev } = hellRun(1, 2);
  const pass = (k) => JSON.stringify(ev.filter((e) => Math.floor(e.n / 64) === k).map((e) => (e.kind === 'm' ? [e.k] : [e.kind, e.s, { ...e.o, t: +(e.o.t % (64 * 60 / MUSIC.hell.bpm / 4)).toFixed(6) }])));
  assert.notEqual(pass(0), pass(1), 'the second pass over the four bars sounds different from the first');
  // the source: no game RNG, no Math.random anywhere in the audio code
  const src = fs.readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  assert.ok(!/Math\.random/.test(src), 'audio.js never calls Math.random');
  assert.ok(!/from '\.\/(rng|game|entities|floorgen)\.js'/.test(src), 'audio.js imports no game module');
  // playing Hell with Math.random gone still works
  const orig = Math.random;
  Math.random = () => { throw new Error('Math.random called'); };
  try { hellRun(3, 2); } finally { Math.random = orig; }
  // and a seeded run ends in the same state whether or not Hell's music plays alongside it
  const { game, resetGame, updateGame } = await import('../src/game.js');
  const { player } = await import('../src/entities.js');
  const { createRng } = await import('../src/rng.js');
  const { STEP } = await import('../src/config.js');
  const run = (music) => {
    resetGame({ seed: 77 });
    const rng = createRng(5);
    game.rng = () => rng.next();
    MUSIC.hell.reseed(9);
    for (let i = 0; i < 1500; i++) {
      player.angle = i * 0.1;
      updateGame(STEP);
      if (music) MUSIC.hell.play(i % 64, i * 0.085, { tone() {}, noise() {}, midi: (k) => k, stepDur: 0.085, bar: Math.floor((i % 64) / 16), s: i % 16, dest: null });
    }
    return JSON.stringify({ k: game.kills, s: Math.round(game.score * 100), n: game.enemies.length, hp: game.hp, p: game.projectiles.length, t: game.time.toFixed(3) });
  };
  assert.equal(run(true), run(false));
  game.rng = Math.random;
});
