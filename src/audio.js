// Synthesised audio: sound effects and a step sequencer with one music variant per floor theme, all WebAudio oscillators and
// noise. A-series: any effect or floor track may also come from a file (assets/audio/, listed in the generated
// assets/audio/manifest.js); a name with no file, or whose file fails, plays its synthesised version here. Browsers only start audio after a user gesture, so nothing is created
// until unlock() runs from the first key press or click. Every entry point is wrapped so a missing
// or throwing WebAudio disables sound and never stops the game.
//
// Graph: sources -> sfxGain -> masterGain -> compressor -> destination
//        one layer per music variant (MUSIC order) -> musicGain -> masterGain
//        a file loop (one at a time) -> its gain -> musicGain; a file effect -> its gain -> sfxGain
// M8's settings screen hooks setMasterVolume, setMusicVolume, setSfxVolume and setMuted.
import { AUDIO, THEMES } from './art.config.js';
import { AUDIO_FILES, MUSIC_TRACKS, SFX_NAMES, trackOfMusic } from './audio.files.js';
import { AUDIO_MANIFEST } from '../assets/audio/manifest.js';

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

// ---------- music data ----------
const STEPS_PER_BAR = 16;
const BARS = 4;
const PATTERN_LEN = STEPS_PER_BAR * BARS;
// One variant per music id (THEMES[*].music in src/art.config.js). A variant has a tempo, the bass root
// of each bar (the overtime step reuses it, so it stays in key) and `play(n, t, v)`, which schedules
// pattern step n (0..PATTERN_LEN-1) at time t. `v` carries tone, noise, midi, the step length, the bar,
// the step in the bar and the variant's own layer gain (`dest`).
export const MUSIC = {
  // Keep: D minor, i VII VI VII, a driving dark-fantasy groove: four-on-the-floor kick, snare on 2 and
  // 4, eighth-note saw bass, hats, and short power-chord stabs. No plinky arpeggios.
  keep: {
    bpm: AUDIO.bpm,
    bass: [38, 36, 34, 36], // D2 C2 Bb1 C2
    stab: [50, 48, 46, 48], // power chord roots (D3 C3 Bb2 C3), fifth added
    stabSteps: [0, 3, 6, 10, 12, 14],
    octaveSteps: [6, 14], // bass jumps an octave here
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: f }) {
      if (s % 4 === 0) { // kick
        tone({ type: 'sine', f0: 130, f1: 42, t, dur: 0.16, vol: 0.55, dest: f });
        noise({ t, dur: 0.02, vol: 0.12, type: 'lowpass', f0: 3000, dest: f });
      }
      if (s === 4 || s === 12) { // snare
        noise({ t, dur: 0.16, vol: 0.3, type: 'bandpass', f0: 1900, q: 0.7, dest: f });
        tone({ type: 'triangle', f0: 210, f1: 110, t, dur: 0.1, vol: 0.2, dest: f });
      }
      noise({ t, dur: 0.03, vol: s % 2 === 0 ? 0.05 : 0.025, type: 'highpass', f0: 7000, dest: f }); // hats on every 16th
      if (s % 2 === 0) { // eighth-note bass
        const note = this.bass[bar] + (this.octaveSteps.includes(s) ? 12 : 0);
        tone({ type: 'sawtooth', f0: m(note), t, dur: stepDur * 1.7, vol: 0.2, attack: 0.003, dest: f });
        tone({ type: 'square', f0: m(note - 12), t, dur: stepDur * 1.7, vol: 0.14, attack: 0.003, dest: f });
      }
      if (this.stabSteps.includes(s)) { // power-chord stab
        for (const iv of [0, 7, 12]) tone({ type: 'sawtooth', f0: m(this.stab[bar] + iv), t, dur: stepDur * 1.6, vol: 0.055, attack: 0.004, detune: iv === 7 ? 6 : -6, dest: f });
      }
    },
  },
  // Crypt: A harmonic minor, i VI iv V (E major carries the raised seventh), slow pad, drone, a heartbeat
  // kick, a heavy bass pulse and sparse bells.
  crypt: {
    bpm: AUDIO.bpm,
    bass: [45, 41, 38, 40],
    chord: [[0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]],
    root: [57, 53, 50, 52],
    bells: { 0: 81, 10: 80, 16: 77, 26: 76, 32: 74, 42: 77, 48: 80, 58: 81 },
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: g }) {
      if (s === 0) { // pad and drone hold the whole bar
        const bd = stepDur * STEPS_PER_BAR;
        for (const iv of this.chord[bar]) {
          tone({ type: 'sawtooth', f0: m(this.root[bar] + iv), t, dur: bd, vol: 0.05, attack: 0.5, dest: g, detune: -7 });
          tone({ type: 'sawtooth', f0: m(this.root[bar] + iv), t, dur: bd, vol: 0.05, attack: 0.5, dest: g, detune: 7 });
        }
        tone({ type: 'sawtooth', f0: m(this.bass[bar]), t, dur: bd, vol: 0.16, attack: 0.3, dest: g });
      }
      if (s === 0 || s === 3 || s === 8 || s === 11) tone({ type: 'sine', f0: 78, f1: 38, t, dur: 0.18, vol: s % 8 === 0 ? 0.45 : 0.3, dest: g });
      if (s === 4 || s === 12) noise({ t, dur: 0.18, vol: 0.2, type: 'bandpass', f0: 1200, q: 0.7, dest: g });
      if (s % 2 === 0) tone({ type: 'sawtooth', f0: m(this.bass[bar]), t, dur: stepDur * 1.5, vol: 0.12, attack: 0.003, dest: g });
      if (s % 2 === 1) noise({ t, dur: 0.03, vol: 0.03, type: 'highpass', f0: 6500, dest: g });
      const b = this.bells[n];
      if (b) {
        tone({ type: 'sine', f0: m(b), t, dur: 1.4, vol: 0.12, attack: 0.005, dest: g });
        tone({ type: 'sine', f0: m(b) * 2.76, t, dur: 0.5, vol: 0.04, attack: 0.005, dest: g });
      }
    },
  },
  // Sunken Halls: D Dorian (the raised sixth, B natural, is its colour), i IV VII v at 96 bpm. A soft
  // kick, a slow rolling bass, a damp low pad and plucks that echo down the flooded halls: each pluck
  // repeats twice, quieter and duller, three sixteenths apart. Now and then a drop falls.
  sunken: {
    bpm: 96,
    bass: [38, 43, 36, 33], // D2 G2 C2 A1
    pad: [[50, 53, 57], [55, 59, 62], [48, 52, 55], [45, 48, 52]], // Dm G C Am
    plucks: { 0: 74, 6: 81, 12: 77, 16: 79, 22: 83, 28: 81, 32: 72, 38: 76, 44: 79, 48: 69, 52: 71, 56: 74, 60: 76 },
    drops: [9, 25, 41, 57],
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: d }) {
      if (s === 0) for (const p of this.pad[bar]) tone({ type: 'triangle', f0: m(p), t, dur: stepDur * 16, vol: 0.035, attack: 0.9, dest: d, detune: p % 2 ? 5 : -5 });
      if (s === 0 || s === 10) tone({ type: 'sine', f0: 92, f1: 40, t, dur: 0.22, vol: 0.38, dest: d });
      if (s === 4 || s === 12) noise({ t, dur: 0.12, vol: 0.09, type: 'bandpass', f0: 900, q: 1.4, dest: d });
      if (s === 0 || s === 6 || s === 8 || s === 14) {
        const note = this.bass[bar] + (s === 8 ? 7 : 0);
        tone({ type: 'triangle', f0: m(note), t, dur: stepDur * 3, vol: 0.2, attack: 0.01, dest: d });
        tone({ type: 'sine', f0: m(note - 12), t, dur: stepDur * 3, vol: 0.16, attack: 0.01, dest: d });
      }
      if (s % 4 === 2) noise({ t, dur: 0.025, vol: 0.02, type: 'highpass', f0: 6000, dest: d });
      const p = this.plucks[n];
      if (p) { // the pluck and its two echoes
        tone({ type: 'triangle', f0: m(p), t, dur: 0.3, vol: 0.13, attack: 0.003, dest: d });
        tone({ type: 'sine', f0: m(p), t: t + stepDur * 3, dur: 0.3, vol: 0.06, attack: 0.003, dest: d });
        tone({ type: 'sine', f0: m(p), t: t + stepDur * 6, dur: 0.3, vol: 0.028, attack: 0.003, dest: d });
      }
      if (this.drops.includes(n)) tone({ type: 'sine', f0: 1900, f1: 950, t, dur: 0.07, vol: 0.05, dest: d });
    },
  },
  // Fungal Caverns: E minor pentatonic (E G A B D), i VII iv III at 104 bpm. Airy pads in open fifths
  // that swell in slowly, a soft kick, wooden knocks in two pitches, a round bass and sparse glassy
  // plucks. No third-heavy chords, so it floats.
  caverns: {
    bpm: 104,
    bass: [40, 38, 45, 43], // E2 D2 A2 G2
    pad: [[52, 59, 62], [50, 57, 64], [57, 64, 67], [55, 62, 69]],
    knocks: { 0: 1, 3: 0, 6: 0, 10: 1, 12: 0, 15: 0 }, // step -> high (1) or low (0) wood
    plucks: { 4: 76, 14: 79, 20: 74, 30: 71, 36: 76, 46: 83, 52: 81, 62: 79 },
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: d }) {
      if (s === 0) {
        const bd = stepDur * 16;
        for (const p of this.pad[bar]) {
          tone({ type: 'sine', f0: m(p), t, dur: bd, vol: 0.05, attack: 1.2, dest: d, detune: -8 });
          tone({ type: 'triangle', f0: m(p + 12), t, dur: bd, vol: 0.018, attack: 1.6, dest: d, detune: 8 });
        }
        noise({ t, dur: bd * 0.8, vol: 0.018, type: 'bandpass', f0: 2600, f1: 1400, q: 0.6, dest: d }); // breath of air
      }
      if (s === 0 || s === 8) tone({ type: 'sine', f0: 84, f1: 38, t, dur: 0.2, vol: 0.36, dest: d });
      const k = this.knocks[s];
      if (k !== undefined) {
        const f = k ? 1250 : 720;
        noise({ t, dur: 0.035, vol: 0.13, type: 'bandpass', f0: f, q: 5, dest: d });
        tone({ type: 'sine', f0: f * 0.6, f1: f * 0.5, t, dur: 0.05, vol: 0.1, dest: d });
      }
      if (s === 0 || s === 6 || s === 8 || s === 11) tone({ type: 'triangle', f0: m(this.bass[bar] + (s === 11 ? 7 : 0)), t, dur: stepDur * 2.5, vol: 0.2, attack: 0.01, dest: d });
      const p = this.plucks[n];
      if (p) {
        tone({ type: 'sine', f0: m(p), t, dur: 1.1, vol: 0.1, attack: 0.004, dest: d });
        tone({ type: 'sine', f0: m(p) * 3.01, t, dur: 0.35, vol: 0.025, attack: 0.004, dest: d });
      }
    },
  },
  // Ember Forge: E Phrygian (the flat second, F natural, is its colour), i bII i VII at 140 bpm, a step
  // faster and heavier than the Keep. A kick on every beat with a double kick before bars' ends, palm-muted
  // sixteenth chugs on the low E, an anvil ring for the backbeat over the snare, power-chord hits and a
  // harsh square lead.
  forge: {
    bpm: 140,
    bass: [40, 41, 40, 38], // E2 F2 E2 D2
    stab: [52, 53, 52, 50],
    stabSteps: [0, 7, 10],
    chug: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14], // the muted sixteenths
    lead: { 0: 64, 3: 65, 6: 64, 8: 71, 22: 72, 24: 71, 28: 69, 32: 64, 35: 65, 38: 67, 40: 65, 52: 62, 56: 64, 60: 65 },
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: f }) {
      if (s % 4 === 0 || s === 14 || (bar === 3 && s === 15)) { // kick, doubled before the bar line
        tone({ type: 'sine', f0: 120, f1: 36, t, dur: 0.18, vol: 0.6, dest: f });
        noise({ t, dur: 0.02, vol: 0.14, type: 'lowpass', f0: 2600, dest: f });
      }
      if (s === 4 || s === 12) { // snare and the anvil ring
        noise({ t, dur: 0.14, vol: 0.28, type: 'bandpass', f0: 1700, q: 0.8, dest: f });
        noise({ t, dur: 0.05, vol: 0.12, type: 'bandpass', f0: 3400, q: 12, dest: f });
        tone({ type: 'square', f0: 1318, t, dur: 0.22, vol: 0.035, attack: 0.001, dest: f });
        tone({ type: 'sine', f0: 1318 * 2.7, t, dur: 0.12, vol: 0.03, attack: 0.001, dest: f });
      }
      if (s % 2 === 1) noise({ t, dur: 0.025, vol: 0.03, type: 'highpass', f0: 7500, dest: f });
      if (this.chug.includes(s)) { // palm-muted chug, the octave below under it
        const note = this.bass[bar];
        tone({ type: 'sawtooth', f0: m(note), t, dur: stepDur * 0.8, vol: 0.19, attack: 0.002, dest: f });
        tone({ type: 'square', f0: m(note - 12), t, dur: stepDur * 0.8, vol: 0.15, attack: 0.002, dest: f });
      }
      if (this.stabSteps.includes(s)) {
        for (const iv of [0, 7, 12]) tone({ type: 'sawtooth', f0: m(this.stab[bar] + iv), t, dur: stepDur * 2.2, vol: 0.06, attack: 0.003, detune: iv === 7 ? 8 : -8, dest: f });
      }
      const l = this.lead[n];
      if (l) tone({ type: 'square', f0: m(l), t, dur: stepDur * 2.5, vol: 0.05, attack: 0.004, detune: 5, dest: f });
    },
  },
  // The Abyss: C Locrian (a flat second and a flat fifth over the root, so it never settles), 60 bpm and
  // almost empty: a low C drone under a diminished pad (C Eb Gb) that swells in over the bar, the tritone
  // humming above the drone, a far-off thud and a few high notes that fall into the dark. A cold wind.
  abyss: {
    bpm: 60,
    bass: [36, 36, 37, 36], // C2 C2 Db2 C2
    pad: [[48, 51, 54], [48, 51, 54], [49, 53, 56], [46, 51, 54]], // Cdim, Cdim, Db, Bb-Eb-Gb
    bells: { 6: 75, 22: 78, 41: 73, 58: 70 },
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: d }) {
      if (s === 0) {
        const bd = stepDur * 16;
        tone({ type: 'sine', f0: m(this.bass[bar]), t, dur: bd, vol: 0.2, attack: 1.5, dest: d });
        tone({ type: 'triangle', f0: m(this.bass[bar] - 12), t, dur: bd, vol: 0.12, attack: 2, dest: d });
        tone({ type: 'sine', f0: m(54), t, dur: bd, vol: 0.025, attack: 2.5, dest: d, detune: 9 }); // the tritone (Gb) hum
        for (const p of this.pad[bar]) tone({ type: 'sawtooth', f0: m(p), t, dur: bd, vol: 0.016, attack: 2.4, dest: d, detune: p % 2 ? 6 : -6 });
        noise({ t, dur: bd, vol: 0.02, type: 'bandpass', f0: 500, f1: 260, q: 0.5, dest: d }); // wind
      }
      if (s === 0 || (s === 10 && bar % 2 === 1)) tone({ type: 'sine', f0: 62, f1: 30, t, dur: 0.5, vol: 0.32, dest: d }); // a far-off thud
      const b = this.bells[n];
      if (b) {
        tone({ type: 'sine', f0: m(b), f1: m(b) * 0.97, t, dur: 2.4, vol: 0.06, attack: 0.01, dest: d });
        tone({ type: 'sine', f0: m(b) * 2.76, t, dur: 0.7, vol: 0.015, attack: 0.01, dest: d });
      }
    },
  },
  // Hell: D Locrian at 176 bpm, quick and chaotic. Blast beats (kick and snare trading sixteenths), tremolo-
  // picked saws over a riff that leans on the flat second, tritone stabs (D with G sharp, written Ab), and
  // random stutters (three picks squeezed into one sixteenth), dropouts, kick runs and falling tom fills.
  // The randomness comes from this variant's own small RNG (mulberry32 on `rngState`), never the game's,
  // so the seeded simulation never sees it. `reseed(k)` restarts it (the tests pin the pattern with it);
  // otherwise it runs on, so no two passes of the four bars sound the same.
  hell: {
    bpm: 176,
    bass: [38, 39, 38, 44], // D2 Eb2 D2 Ab2
    riff: [[62, 63, 62, 60], [63, 65, 63, 62], [62, 63, 68, 67], [68, 67, 65, 63]], // the tremolo note of each beat
    stab: [50, 50, 50, 56], // D3 + Ab3 + D4; over the Ab bar, Ab3 + D4 + Ab4
    rngState: 0x5eed,
    plan: null,
    reseed(k) { this.rngState = k >>> 0; this.plan = null; },
    rand() {
      let x = (this.rngState = (this.rngState + 0x6d2b79f5) >>> 0);
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    },
    // What one bar does: the drum mode, which sixteenths stutter or drop out, an extra stab, a fill at the end.
    newPlan(bar) {
      const r = () => this.rand();
      const roll = r();
      const mode = roll < 0.55 ? 'blast' : (roll < 0.8 ? 'double' : 'groove');
      const stutters = [];
      for (let i = 0; i < 3; i++) if (r() < 0.6) stutters.push(Math.floor(r() * 16));
      const gaps = [];
      if (r() < 0.35) { const g0 = 4 + Math.floor(r() * 9); gaps.push(g0, g0 + 1); }
      const fill = r() < (bar === 3 ? 0.75 : 0.2);
      const stab = 2 + Math.floor(r() * 12);
      return { mode, stutters, gaps, fill, stab };
    },
    play(n, t, { tone, noise, midi: m, stepDur, bar, s, dest: h }) {
      if (s === 0 || !this.plan) this.plan = this.newPlan(bar);
      const P = this.plan;
      const fill = P.fill && s >= 12;
      const kick = (tt) => { tone({ type: 'sine', f0: 110, f1: 40, t: tt, dur: 0.09, vol: 0.45, dest: h }); noise({ t: tt, dur: 0.015, vol: 0.1, type: 'lowpass', f0: 3000, dest: h }); };
      const snare = (tt) => noise({ t: tt, dur: 0.08, vol: 0.2, type: 'bandpass', f0: 1900, q: 0.7, dest: h });
      if (fill) { // a tom fill in thirty-seconds, falling
        for (let k = 0; k < 2; k++) {
          const tt = t + (k * stepDur) / 2;
          const f0 = 260 - (s - 12) * 40 - k * 20;
          tone({ type: 'sine', f0, f1: f0 * 0.45, t: tt, dur: 0.09, vol: 0.32, dest: h });
          noise({ t: tt, dur: 0.04, vol: 0.1, type: 'bandpass', f0: 1400, q: 0.9, dest: h });
        }
      } else if (P.mode === 'blast') { // kick and snare trade sixteenths
        if (s % 2 === 0) kick(t); else snare(t);
      } else if (P.mode === 'double') { // a kick on every sixteenth, snare on the backbeat
        kick(t);
        if (s % 8 === 4) snare(t);
      } else { // a half beat to breathe: kick on the beat and before it, snare on 3
        if (s % 4 === 0 || s % 8 === 6) kick(t);
        if (s === 8) snare(t);
      }
      if (s === 0) noise({ t, dur: 0.6, vol: 0.08, type: 'highpass', f0: 5000, dest: h }); // crash
      if (s % 2 === 0 && !fill) noise({ t, dur: 0.03, vol: 0.035, type: 'highpass', f0: 8000, dest: h });
      if (!P.gaps.includes(s)) { // tremolo-picked saws, the bass under them
        const note = this.riff[bar][s >> 2];
        const picks = P.stutters.includes(s) ? 3 : 1;
        for (let k = 0; k < picks; k++) {
          const tt = t + (k * stepDur) / picks;
          const d = (stepDur / picks) * 0.85;
          tone({ type: 'sawtooth', f0: m(note), t: tt, dur: d, vol: 0.065, attack: 0.002, detune: -9, dest: h });
          tone({ type: 'sawtooth', f0: m(note), t: tt, dur: d, vol: 0.065, attack: 0.002, detune: 9, dest: h });
        }
        tone({ type: 'square', f0: m(this.bass[bar]), t, dur: stepDur * 0.8, vol: 0.12, attack: 0.002, dest: h });
      }
      if (s === 0 || s === 10 || s === P.stab) { // the tritone stab: root, tritone, octave
        for (const iv of [0, 6, 12]) tone({ type: 'sawtooth', f0: m(this.stab[bar] + iv), t, dur: stepDur * 1.8, vol: 0.055, attack: 0.003, detune: iv === 6 ? 10 : -10, dest: h });
      }
    },
  },
};
export const MUSIC_IDS = Object.keys(MUSIC);
// Music ids in floor order (floor 1 first), for prefetching the next floor's track.
const THEME_ORDER = Object.keys(MUSIC_TRACKS).map((n) => MUSIC_TRACKS[n].theme).filter(Boolean);
// The music variant a floor theme plays (an unknown theme plays the first variant).
export const musicOf = (themeId) => (Object.prototype.hasOwnProperty.call(MUSIC, THEMES[themeId]?.music ?? '') ? THEMES[themeId].music : MUSIC_IDS[0]);

export function createAudio({
  AudioContextCtor = globalThis.AudioContext ?? globalThis.webkitAudioContext,
  setTimer = (fn, ms) => setInterval(fn, ms),
  clearTimer = (id) => clearInterval(id),
  manifest = AUDIO_MANIFEST, // { music: { name: { path, bytes, gain?, loopStart?, loopEnd? } }, sfx: { ... } }
  // Fetches one file named by the manifest (a relative path under assets/audio/) as an ArrayBuffer.
  fetchFile = (url) => globalThis.fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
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
    hidden: false, // tab in the background: the context is suspended
    intensity: 0, // overtime music step 0..1
    variant: MUSIC_IDS[0], // the music variant playing (an id in MUSIC), set through setTheme
  };
  let ctx = null;
  let masterG = null;
  let musicG = null;
  let sfxG = null;
  let layers = {}; // music id -> its layer gain
  let noiseBuf = null;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  let voiceEnds = [];
  let live = 0; // one-shot nodes created and not yet ended (tests read it through api.liveNodes())
  const lastPlayed = {};
  const stepDurOf = (id) => 60 / MUSIC[id].bpm / 4; // a sixteenth at the variant's tempo

  // resume() can reject (no gesture yet) and older Safari returns undefined: never let either surface.
  function resumeContext() {
    if (!ctx || typeof ctx.resume !== 'function' || ctx.state === 'running' || ctx.state === 'closed') return;
    const p = ctx.resume();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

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
    for (const id of MUSIC_IDS) ramp(layers[id].gain, id === state.variant && !fileCovers(id) ? 1 : 0, 0.5);
  }

  // ---------- graph ----------
  function build() {
    ctx = new AudioContextCtor();
    masterG = ctx.createGain();
    musicG = ctx.createGain();
    sfxG = ctx.createGain();
    layers = {};
    for (const id of MUSIC_IDS) layers[id] = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    for (const id of MUSIC_IDS) layers[id].connect(musicG);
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
    for (const id of MUSIC_IDS) layers[id].gain.value = id === state.variant ? 1 : 0;
  }

  // ---------- voices ----------
  function track(end) {
    voiceEnds.push(end);
  }
  function busy(now) {
    voiceEnds = voiceEnds.filter((e) => e > now);
    return voiceEnds.length >= AUDIO.maxVoices;
  }

  // When a one-shot source ends, disconnect it and its chain. A finished source is released by the
  // spec, but Safari has kept finished nodes alive until disconnect() is called, and the music
  // sequencer makes about 25 nodes a step; disconnecting keeps the graph from growing over a long session.
  function releaseOnEnd(source, ...chain) {
    source.onended = () => {
      for (const n of [source, ...chain]) { try { n.disconnect(); } catch (err) { /* already gone */ } }
      live -= 1 + chain.length;
    };
    live += 1 + chain.length;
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
    releaseOnEnd(o, g);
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
    releaseOnEnd(src, f, g);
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
    // XP: the drop is a bright pop, the pickup a two-note chime that climbs with a chain of pickups. Both are loud on purpose.
    orbdrop: (t) => { tone({ type: 'sine', f0: 1000, f1: 1900, t, dur: 0.09, vol: 0.3 }); tone({ type: 'triangle', f0: 2600, t, dur: 0.06, vol: 0.14 }); },
    pickup: (t, o) => {
      const k = 1.05 ** Math.min(10, o?.chain ?? 0);
      tone({ type: 'sine', f0: 760 * k, f1: 1100 * k, t, dur: 0.12, vol: 0.42 });
      tone({ type: 'triangle', f0: 1520 * k, f1: 2200 * k, t: t + 0.05, dur: 0.14, vol: 0.28 });
    },
    levelup: (t) => [72, 76, 79, 84].forEach((n, i) => tone({ type: 'triangle', f0: midi(n), t: t + i * 0.07, dur: 0.25, vol: 0.34 })),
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

  // ---------- files (A-series) ----------
  // Nothing is fetched before unlock(). Effects are fetched and decoded at once (small); a music track is fetched
  // and decoded when its floor comes up, with the next floor's track right after it. At most
  // AUDIO_FILES.maxDecodedMusic tracks stay decoded; the encoded bytes of every fetched track stay. A failure falls
  // back to synth for that one name and warns once; it never disables the rest of the sound.
  const files = { sfx: {}, music: {} }; // name -> 'loading' | 'ready' | 'failed' (tests read it)
  const entryOf = (kind, name) => {
    const e = manifest?.[kind]?.[name];
    return e && typeof e.path === 'string' ? e : null;
  };
  const sfxBuf = {}; // name -> { buffer, gain }
  const encoded = {}; // music name -> Promise<ArrayBuffer>
  const decoded = new Map(); // music name -> { buffer, loopStart, loopEnd, gain }, least recently used first
  let fileMusic = null; // the loop playing now: { name, src, g, t0, off, d }
  let held = null; // { name, pos }: the loop position kept across a pause
  let filesStarted = false;
  const warned = new Set();
  function fileFailed(kind, name, err) {
    files[kind][name] = 'failed';
    if (kind === 'music') decoded.delete(name);
    const key = `${kind}/${name}`;
    if (!warned.has(key)) { warned.add(key); console.warn(`Dungey audio: ${key} plays its synthesised version:`, err?.message ?? err); }
  }
  // decodeAudioData detaches its input, so it gets a copy. Promise form, or the callback form of older Safari.
  function decode(bytes) {
    return new Promise((res, rej) => {
      const p = ctx.decodeAudioData(bytes.slice(0), res, rej);
      if (p && typeof p.then === 'function') p.then(res, rej);
    }).then((buf) => {
      if (!buf || !(buf.length > 0)) throw new Error('decoded to nothing');
      return buf;
    });
  }
  // Loop points: the manifest's seconds if given, else the first and last sample above AUDIO_FILES.silence on any
  // channel, which skips the padding MP3 encoders put at both ends.
  function loopPoints(buf, e) {
    const chans = [];
    for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c));
    const loud = (i) => chans.some((d) => Math.abs(d[i]) > AUDIO_FILES.silence);
    let i0 = 0;
    while (i0 < buf.length - 1 && !loud(i0)) i0++;
    let i1 = buf.length - 1;
    while (i1 > i0 && !loud(i1)) i1--;
    let a = i0 / buf.sampleRate;
    let b = (i1 + 1) / buf.sampleRate;
    if (Number.isFinite(e.loopStart)) a = e.loopStart;
    if (Number.isFinite(e.loopEnd)) b = e.loopEnd;
    if (!(b > a)) { a = 0; b = buf.duration; }
    return { loopStart: a, loopEnd: b };
  }
  function loadSfx() {
    for (const name of SFX_NAMES) {
      const e = entryOf('sfx', name);
      if (!e) continue;
      files.sfx[name] = 'loading';
      Promise.resolve().then(() => fetchFile(e.path)).then(decode).then((buffer) => {
        sfxBuf[name] = { buffer, gain: Number.isFinite(e.gain) ? e.gain : 1 };
        files.sfx[name] = 'ready';
      }).catch((err) => fileFailed('sfx', name, err));
    }
  }
  // Fetch (once) and decode a music track; when it is ready the music re-checks what should play.
  function requestMusic(name) {
    const e = name && MUSIC_TRACKS[name] ? entryOf('music', name) : null;
    if (!e || files.music[name] === 'failed') return;
    if (decoded.has(name)) { const d = decoded.get(name); decoded.delete(name); decoded.set(name, d); return; }
    if (files.music[name] === 'loading') return;
    files.music[name] = 'loading';
    encoded[name] ??= Promise.resolve().then(() => fetchFile(e.path));
    encoded[name].then(decode).then((buffer) => {
      decoded.set(name, { buffer, gain: Number.isFinite(e.gain) ? e.gain : 1, ...loopPoints(buffer, e) });
      files.music[name] = 'ready';
      for (const old of decoded.keys()) { // keep the newest few, never the one playing
        if (decoded.size <= AUDIO_FILES.maxDecodedMusic) break;
        if (old !== fileMusic?.name && old !== name) { decoded.delete(old); files.music[old] = 'evicted'; }
      }
      syncMusic();
    }).catch((err) => { delete encoded[name]; fileFailed('music', name, err); });
  }
  // The floor track of the variant playing, and the next floor's (prefetched so a floor change finds it ready).
  const wantTrack = () => trackOfMusic(state.variant);
  function requestFloorMusic() {
    requestMusic(wantTrack());
    requestMusic(trackOfMusic(THEME_ORDER[THEME_ORDER.indexOf(state.variant) + 1]));
  }
  // True while the variant `id` is replaced by its file (its synth layer is silent and schedules nothing).
  function fileCovers(id) {
    return !!fileMusic && fileMusic.name === trackOfMusic(id);
  }
  function posOf(f, now) {
    let p = f.off + (now - f.t0);
    const { loopStart: a, loopEnd: b } = f.d;
    if (p >= b && b > a) p = a + ((p - a) % (b - a));
    return p;
  }
  function startFileMusic(name) {
    const d = decoded.get(name);
    const now = ctx.currentTime;
    const resume = held?.name === name;
    const off = resume ? held.pos : d.loopStart;
    held = null;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = d.buffer;
    src.loop = true;
    src.loopStart = d.loopStart;
    src.loopEnd = d.loopEnd;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(d.gain, now + (resume ? 0.05 : AUDIO_FILES.crossfade));
    src.connect(g);
    g.connect(musicG);
    src.start(now, off);
    fileMusic = { name, src, g, t0: now, off, d };
  }
  // Fade the playing loop out and stop it. `keep` remembers its position (a pause) and fades quickly.
  function stopFileMusic(keep) {
    const f = fileMusic;
    fileMusic = null;
    const now = ctx.currentTime;
    if (keep) held = { name: f.name, pos: posOf(f, now) };
    const end = now + (keep ? 0.12 : AUDIO_FILES.crossfade);
    if (typeof f.g.gain.cancelScheduledValues === 'function') f.g.gain.cancelScheduledValues(now);
    f.g.gain.setValueAtTime(Math.max(0.0001, f.g.gain.value), now);
    f.g.gain.linearRampToValueAtTime(0.0001, end);
    f.src.onended = () => { for (const n of [f.src, f.g]) { try { n.disconnect(); } catch (err) { /* already gone */ } } };
    f.src.stop(end);
  }
  // Start, swap or stop the file loop to match what should play now. Cheap when nothing changes.
  function syncMusic() {
    if (!ctx || !usable()) return;
    const n = wantTrack();
    const want = state.unlocked && !state.paused && n && decoded.has(n) ? n : null;
    try {
      if (fileMusic && fileMusic.name !== want) stopFileMusic(state.paused);
      if (want && !fileMusic) startFileMusic(want);
    } catch (err) {
      fileMusic = null;
      if (want) fileFailed('music', want, err);
    }
    applyGains();
  }
  function startFiles() {
    if (filesStarted) return;
    filesStarted = true;
    try {
      if (typeof ctx.decodeAudioData !== 'function') throw new Error('no decodeAudioData');
      loadSfx();
      requestFloorMusic();
    } catch (err) { console.warn('Dungey audio: files off, synth only:', err?.message ?? err); }
  }
  // An effect from its file: the same gate as the synth (throttle, voice cap, volume, mute) has already passed.
  function playSfxFile(file, t, rate) {
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = file.buffer;
    if (rate !== 1 && src.playbackRate) src.playbackRate.value = rate;
    g.gain.value = file.gain;
    src.connect(g);
    g.connect(sfxG);
    releaseOnEnd(src, g);
    src.start(t);
    track(t + file.buffer.duration / rate);
  }

  // ---------- music ----------
  // Only the current variant schedules notes; on a switch the old layer's last notes fade with its gain.
  function scheduleStep(n, t) {
    const bar = Math.floor(n / STEPS_PER_BAR) % BARS;
    const s = n % STEPS_PER_BAR;
    if (fileCovers(state.variant)) return; // its file plays instead (and the overtime layer only goes over synth)
    const V = MUSIC[state.variant];
    const stepDur = stepDurOf(state.variant);
    V.play(n, t, { tone, noise, midi, stepDur, bar, s, dest: layers[state.variant] });
    if (state.intensity > 0) { // overtime step: stays inside the floor's key (it reuses the bass root) and its layer gains
      const I = state.intensity;
      const root = V.bass[bar];
      if (s % 4 === 2) tone({ type: 'sine', f0: 120, f1: 45, t, dur: 0.12, vol: 0.4 * I, dest: musicG });
      noise({ t, dur: 0.03, vol: 0.06 * I, type: 'highpass', f0: 8000, dest: musicG });
      if (s === 0) tone({ type: 'triangle', f0: midi(root - 12), t, dur: stepDur * STEPS_PER_BAR, vol: 0.2 * I, attack: 0.4, dest: musicG });
    }
  }

  function tick() {
    if (!ctx || state.paused || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextTime < now) nextTime = now + 0.05; // after a stall, do not replay the backlog
    while (nextTime < now + 0.25) {
      scheduleStep(step, nextTime);
      nextTime += stepDurOf(state.variant);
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
    // Safe to call on every gesture: when the context is already running it does nothing. Safari
    // reports 'interrupted' (a call, Siri, another tab) and Chrome 'suspended'; both need resume() from a gesture.
    unlock: guard(() => {
      if (!ctx) build();
      else if (ctx.state === 'running' && state.unlocked) return;
      state.unlocked = true;
      if (!state.hidden) resumeContext();
      applyGains();
      if (!state.paused) startTimer();
      startFiles();
      syncMusic();
    }),
    // True once the context is running (sound can play). The page keeps its gesture listeners until then.
    running: () => !!ctx && ctx.state === 'running',
    contextState: () => (ctx ? ctx.state : 'none'), // 'none' before the first gesture (tests and the browser checks read it)
    // The tab went to the background or came back: suspend the context while hidden, resume on return.
    setHidden: guard((h) => {
      state.hidden = !!h;
      if (!ctx) return;
      if (state.hidden) {
        stopTimer();
        if (typeof ctx.suspend === 'function') { const p = ctx.suspend(); if (p && typeof p.catch === 'function') p.catch(() => {}); }
      } else {
        resumeContext();
        if (state.unlocked && !state.paused) startTimer();
      }
    }),
    sfx: guard((name, opts) => {
      if (!ctx || ctx.state !== 'running' || state.muted) return;
      const fn = SFX[name];
      if (!fn) return;
      const now = ctx.currentTime;
      const gap = AUDIO.minGap[name] ?? 0;
      if (gap && now - (lastPlayed[name] ?? -1) < gap) return;
      if (busy(now)) return;
      lastPlayed[name] = now;
      const file = sfxBuf[name];
      if (file) playSfxFile(file, now + 0.005, name === 'pickup' ? 1.05 ** Math.min(10, opts?.chain ?? 0) : 1);
      else fn(now + 0.005, opts);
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
      syncMusic();
    }),
    // The floor's theme id (src/art.config.js THEMES): switches to its music variant with a short
    // crossfade. Called every frame; it does nothing while the variant stays the same.
    setTheme: guard((themeId) => {
      const id = musicOf(themeId);
      if (id === state.variant) return;
      state.variant = id;
      if (filesStarted) requestFloorMusic();
      syncMusic(); // applies the gains too
    }),
    // 0..1: the overtime step. Adds an off-beat kick, hats and a low drone on top of the current variant;
    // 0 plays nothing extra. It never changes which variant plays.
    setIntensity: guard((v) => { state.intensity = clamp01(v); }),
    files, // A-series: per name, 'loading' | 'ready' | 'failed' | 'evicted'
    fileMusic: () => fileMusic?.name ?? null, // the music file playing now, or null (synth)
    decodedMusic: () => [...decoded.keys()],
    liveNodes: () => live, // one-shot nodes still connected (a leak check: it must fall back to near 0)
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
