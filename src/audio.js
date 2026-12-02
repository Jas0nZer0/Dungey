// Synthesised audio: sound effects and a two-theme step sequencer, all WebAudio oscillators and
// noise. No sample files. Browsers only start audio after a user gesture, so nothing is created
// until unlock() runs from the first key press or click. Every entry point is wrapped so a missing
// or throwing WebAudio disables sound and never stops the game.
//
// Graph: sources -> sfxGain -> masterGain -> compressor -> destination
//        music layers (fantasy, gothic) -> musicGain -> masterGain
// M8's settings screen hooks setMasterVolume, setMusicVolume, setSfxVolume and setMuted.
import { AUDIO } from './art.config.js';

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

// ---------- music data ----------
const STEPS_PER_BAR = 16;
const BARS = 4;
const PATTERN_LEN = STEPS_PER_BAR * BARS;
// Fantasy: C major, I vi IV V, plucked arpeggio over a walking bass, a light hat.
const FANTASY = {
  bass: [48, 45, 41, 43],
  chord: [[0, 4, 7, 12], [0, 3, 7, 12], [0, 4, 7, 12], [0, 4, 7, 11]], // intervals above the chord root + 24
  root: [60, 57, 53, 55],
  arpOrder: [0, 1, 2, 3, 2, 1, 2, 1],
  melody: { 0: 76, 4: 79, 8: 81, 12: 79, 20: 77, 24: 76, 28: 74, 32: 76, 36: 79, 40: 84, 44: 81, 52: 79, 56: 77, 60: 79 },
};
// Gothic: A harmonic minor, i VI iv V (E major carries the raised seventh), slow pad, drone,
// a heartbeat and sparse bells.
const GOTHIC = {
  bass: [45, 41, 38, 40],
  chord: [[0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]],
  root: [57, 53, 50, 52],
  bells: { 0: 81, 10: 80, 16: 77, 26: 76, 32: 74, 42: 77, 48: 80, 58: 81 },
};

export function createAudio({
  AudioContextCtor = globalThis.AudioContext ?? globalThis.webkitAudioContext,
  setTimer = (fn, ms) => setInterval(fn, ms),
  clearTimer = (id) => clearInterval(id),
} = {}) {
  const state = {
    available: typeof AudioContextCtor === 'function', // false when the browser has no WebAudio
    failed: false, // true after WebAudio threw; sound stays off for the session
    unlocked: false,
    master: AUDIO.master,
    music: AUDIO.music,
    sfx: AUDIO.sfx,
    muted: false,
    paused: false,
    blend: 0, // theme blend 0 fantasy .. 1 gothic, set by setThemeBlend
  };
  let ctx = null;
  let masterG = null;
  let musicG = null;
  let sfxG = null;
  let fantasyG = null;
  let gothicG = null;
  let noiseBuf = null;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  let voiceEnds = [];
  const lastPlayed = {};
  const stepDur = 60 / AUDIO.bpm / 4;

  const usable = () => state.available && !state.failed;
  const guard = (fn) => (...args) => {
    if (!usable()) return undefined;
    try { return fn(...args); } catch (err) {
      state.failed = true;
      if (timer !== null) { clearTimer(timer); timer = null; }
      console.warn('Dungey audio disabled:', err?.message ?? err);
      return undefined;
    }
  };

  // ---------- gains ----------
  function ramp(param, value, t = 0.04) {
    if (typeof param.setTargetAtTime === 'function') param.setTargetAtTime(value, ctx.currentTime, t);
    else param.value = value;
  }
  function applyGains() {
    if (!ctx) return;
    ramp(masterG.gain, state.muted ? 0 : state.master);
    ramp(musicG.gain, state.paused ? AUDIO.pauseDuck : state.music, state.paused ? 0.03 : 0.12);
    ramp(sfxG.gain, state.sfx);
    ramp(fantasyG.gain, 1 - state.blend, 0.5);
    ramp(gothicG.gain, state.blend, 0.5);
  }

  // ---------- graph ----------
  function build() {
    ctx = new AudioContextCtor();
    masterG = ctx.createGain();
    musicG = ctx.createGain();
    sfxG = ctx.createGain();
    fantasyG = ctx.createGain();
    gothicG = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    fantasyG.connect(musicG);
    gothicG.connect(musicG);
    musicG.connect(masterG);
    sfxG.connect(masterG);
    masterG.connect(comp);
    comp.connect(ctx.destination);
    // one second of white noise, shared by every noise burst
    const len = Math.max(1, Math.floor(ctx.sampleRate));
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < len; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; }
    masterG.gain.value = state.muted ? 0 : state.master;
    musicG.gain.value = state.music;
    sfxG.gain.value = state.sfx;
    fantasyG.gain.value = 1 - state.blend;
    gothicG.gain.value = state.blend;
  }

  // ---------- voices ----------
  function track(end) {
    voiceEnds.push(end);
  }
  function busy(now) {
    voiceEnds = voiceEnds.filter((e) => e > now);
    return voiceEnds.length >= AUDIO.maxVoices;
  }

  // One oscillator with an attack/decay envelope, f0 sliding to f1.
  function tone({ type = 'sine', f0, f1 = f0, t, dur, vol, attack = 0.004, dest = sfxG, detune = 0 }) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    if (detune) o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.03);
    track(t + dur + 0.03);
  }

  // A burst of filtered noise.
  function noise({ t, dur, vol, type = 'lowpass', f0 = 2000, f1 = f0, q = 1, dest = sfxG }) {
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.03);
    track(t + dur + 0.03);
  }

  // ---------- sound effects ----------
  const SFX = {
    shoot: (t) => tone({ type: 'square', f0: 880, f1: 420, t, dur: 0.07, vol: 0.05 }),
    hit: (t) => { noise({ t, dur: 0.05, vol: 0.12, type: 'bandpass', f0: 1800, q: 2 }); tone({ type: 'triangle', f0: 320, f1: 140, t, dur: 0.05, vol: 0.08 }); },
    kill: (t) => { tone({ type: 'square', f0: 320, f1: 60, t, dur: 0.18, vol: 0.1 }); noise({ t, dur: 0.15, vol: 0.12, f0: 1000, f1: 200 }); },
    hurt: (t) => { tone({ type: 'sawtooth', f0: 190, f1: 50, t, dur: 0.35, vol: 0.28 }); noise({ t, dur: 0.25, vol: 0.22, f0: 700, f1: 150 }); },
    shield: (t) => { tone({ type: 'triangle', f0: 900, f1: 300, t, dur: 0.25, vol: 0.18 }); noise({ t, dur: 0.12, vol: 0.1, type: 'highpass', f0: 3000 }); },
    pickup: (t, o) => tone({ type: 'sine', f0: 660 * 1.04 ** Math.min(8, o?.chain ?? 0), f1: 1000 * 1.04 ** Math.min(8, o?.chain ?? 0), t, dur: 0.09, vol: 0.1 }),
    levelup: (t) => [72, 76, 79, 84].forEach((n, i) => tone({ type: 'triangle', f0: midi(n), t: t + i * 0.07, dur: 0.22, vol: 0.18 })),
    pickopen: (t) => { tone({ type: 'sine', f0: midi(67), t, dur: 0.3, vol: 0.14 }); tone({ type: 'sine', f0: midi(74), t: t + 0.08, dur: 0.35, vol: 0.12 }); },
    pickchoose: (t) => { tone({ type: 'triangle', f0: 520, f1: 780, t, dur: 0.12, vol: 0.16 }); tone({ type: 'sine', f0: 1040, t: t + 0.06, dur: 0.2, vol: 0.1 }); },
    ebolt: (t) => tone({ type: 'sawtooth', f0: 520, f1: 260, t, dur: 0.12, vol: 0.06 }),
    slam: (t) => { noise({ t, dur: 0.5, vol: 0.4, f0: 420, f1: 60 }); tone({ type: 'sine', f0: 95, f1: 35, t, dur: 0.5, vol: 0.45 }); },
    bossroar: (t) => {
      tone({ type: 'sawtooth', f0: 92, f1: 52, t, dur: 0.9, vol: 0.26, attack: 0.08 });
      tone({ type: 'sawtooth', f0: 98, f1: 55, t, dur: 0.9, vol: 0.22, attack: 0.08, detune: 12 });
      noise({ t, dur: 0.9, vol: 0.16, type: 'bandpass', f0: 320, f1: 160, q: 0.8 });
    },
    bossdeath: (t) => { tone({ type: 'sawtooth', f0: 220, f1: 30, t, dur: 1.4, vol: 0.3 }); noise({ t, dur: 1.2, vol: 0.3, f0: 1400, f1: 80 }); },
    descend: (t) => [79, 74, 71, 67].forEach((n, i) => tone({ type: 'triangle', f0: midi(n), t: t + i * 0.1, dur: 0.3, vol: 0.18 })),
    death: (t) => { tone({ type: 'sawtooth', f0: 330, f1: 38, t, dur: 1.3, vol: 0.28 }); noise({ t, dur: 0.9, vol: 0.2, f0: 900, f1: 90 }); },
  };

  // ---------- music ----------
  function scheduleStep(n, t) {
    const bar = Math.floor(n / STEPS_PER_BAR) % BARS;
    const s = n % STEPS_PER_BAR;
    const floor = AUDIO.musicLayerFloor;
    if (1 - state.blend > floor) { // fantasy
      const F = FANTASY;
      if (s === 0 || s === 6 || s === 8 || s === 14) tone({ type: 'triangle', f0: midi(F.bass[bar]), t, dur: stepDur * 3, vol: 0.32, dest: fantasyG });
      if (s % 2 === 0) {
        const iv = F.chord[bar][F.arpOrder[(s / 2) % F.arpOrder.length] % F.chord[bar].length];
        tone({ type: 'square', f0: midi(F.root[bar] + 12 + iv), t, dur: stepDur * 2.2, vol: 0.05, dest: fantasyG });
      }
      const m = F.melody[n];
      if (m) tone({ type: 'triangle', f0: midi(m), t, dur: stepDur * 3.5, vol: 0.14, attack: 0.01, dest: fantasyG });
      if (s % 4 === 2) noise({ t, dur: 0.04, vol: 0.05, type: 'highpass', f0: 6000, dest: fantasyG });
    }
    if (state.blend > floor) { // gothic
      const G = GOTHIC;
      if (s === 0) { // pad and drone hold the whole bar
        const bd = stepDur * STEPS_PER_BAR;
        for (const iv of G.chord[bar]) {
          tone({ type: 'sawtooth', f0: midi(G.root[bar] + iv), t, dur: bd, vol: 0.05, attack: 0.5, dest: gothicG, detune: -7 });
          tone({ type: 'sawtooth', f0: midi(G.root[bar] + iv), t, dur: bd, vol: 0.05, attack: 0.5, dest: gothicG, detune: 7 });
        }
        tone({ type: 'sawtooth', f0: midi(G.bass[bar]), t, dur: bd, vol: 0.16, attack: 0.3, dest: gothicG });
      }
      if (s === 0 || s === 3) tone({ type: 'sine', f0: 78, f1: 38, t, dur: 0.18, vol: s === 0 ? 0.4 : 0.26, dest: gothicG });
      const b = G.bells[n];
      if (b) {
        tone({ type: 'sine', f0: midi(b), t, dur: 1.4, vol: 0.12, attack: 0.005, dest: gothicG });
        tone({ type: 'sine', f0: midi(b) * 2.76, t, dur: 0.5, vol: 0.04, attack: 0.005, dest: gothicG });
      }
    }
  }

  function tick() {
    if (!ctx || state.paused || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextTime < now) nextTime = now + 0.05; // after a stall, do not replay the backlog
    while (nextTime < now + 0.25) {
      scheduleStep(step, nextTime);
      nextTime += stepDur;
      step = (step + 1) % PATTERN_LEN;
    }
  }

  function startTimer() {
    if (timer !== null || !ctx) return;
    nextTime = ctx.currentTime + 0.05;
    timer = setTimer(guard(tick), 50);
  }
  function stopTimer() {
    if (timer === null) return;
    clearTimer(timer);
    timer = null;
  }

  // ---------- public API ----------
  const api = {
    state,
    // Call from the first key press or click. Creates the context inside the gesture.
    unlock: guard(() => {
      if (!ctx) build();
      state.unlocked = true;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      applyGains();
      if (!state.paused) startTimer();
    }),
    sfx: guard((name, opts) => {
      if (!ctx || ctx.state === 'suspended' || state.muted) return;
      const fn = SFX[name];
      if (!fn) return;
      const now = ctx.currentTime;
      const gap = AUDIO.minGap[name] ?? 0;
      if (gap && now - (lastPlayed[name] ?? -1) < gap) return;
      if (busy(now)) return;
      lastPlayed[name] = now;
      fn(now + 0.005, opts);
    }),
    setMasterVolume: guard((v) => { state.master = clamp01(v); applyGains(); }),
    setMusicVolume: guard((v) => { state.music = clamp01(v); applyGains(); }),
    setSfxVolume: guard((v) => { state.sfx = clamp01(v); applyGains(); }),
    setMuted: guard((m) => { state.muted = !!m; applyGains(); }),
    toggleMute() { api.setMuted(!state.muted); return state.muted; },
    // Pause stops the sequencer and silences the music; resuming picks it up again.
    setPaused: guard((p) => {
      if (state.paused === !!p) return;
      state.paused = !!p;
      applyGains();
      if (!ctx) return;
      if (state.paused) stopTimer();
      else if (state.unlocked) startTimer();
    }),
    // 0 fantasy .. 1 gothic: crossfades the two music layers.
    setThemeBlend: guard((b) => {
      const v = clamp01(b);
      if (Math.abs(v - state.blend) < 0.01 && v !== 0 && v !== 1) return;
      state.blend = v;
      applyGains();
    }),
    tick: guard(tick), // the timer calls this; tests call it to drive the clock by hand
  };
  // The setters above stay callable before unlock (they only store the value); this lets a
  // test or M8 read what would play.
  api.mixer = () => ({
    master: state.muted ? 0 : state.master, music: state.paused ? AUDIO.pauseDuck : state.music, sfx: state.sfx,
  });
  return api;
}

// The game's audio. It creates no AudioContext until unlock().
export const audio = createAudio();
export const setMasterVolume = (v) => audio.setMasterVolume(v);
export const setMusicVolume = (v) => audio.setMusicVolume(v);
export const setSfxVolume = (v) => audio.setSfxVolume(v);
export const setMuted = (m) => audio.setMuted(m);
export const toggleMute = () => audio.toggleMute();
