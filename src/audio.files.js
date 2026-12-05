// Audio files (A-series): the names the game looks for, where each plays, and the size caps. Plain data,
// shared by src/audio.js, scripts/audio-manifest.mjs and the tests. Files live in assets/audio/music/<name>.mp3
// and assets/audio/sfx/<name>.mp3; assets/audio/manifest.js (generated) lists the ones that exist. A name with no
// file plays its synthesised version from src/audio.js, so every file is optional.

export const AUDIO_DIR = 'assets/audio';
export const AUDIO_EXT = '.mp3';

// Music tracks. `loop: false` marks a sting (plays once). `theme` ties a floor track to a THEMES id in
// src/art.config.js (its synth variant is the fallback). Cues other than the floor tracks arrive in A2.
export const MUSIC_TRACKS = {
  title: { loop: true, where: 'title, how-to-play, settings and history opened from the title (A2)' },
  sanctum: { loop: true, where: 'the Sanctum skill tree (A2)' },
  'floor1-keep': { loop: true, theme: 'keep', where: 'floor 1, the Keep' },
  'floor2-sunken': { loop: true, theme: 'sunken', where: 'floor 2, Sunken Halls' },
  'floor3-crypt': { loop: true, theme: 'crypt', where: 'floor 3, the Crypt' },
  'floor4-caverns': { loop: true, theme: 'caverns', where: 'floor 4, Fungal Caverns' },
  'floor5-forge': { loop: true, theme: 'forge', where: 'floor 5, Ember Forge' },
  'floor6-abyss': { loop: true, theme: 'abyss', where: 'floor 6, The Abyss' },
  'floor7-hell': { loop: true, theme: 'hell', where: 'floor 7 and deeper, Hell' },
  boss: { loop: true, where: 'while the floor boss is alive (A2)' },
  'boss-hell': { loop: true, where: 'the boss on floor 7 and deeper; falls back to boss (A2)' },
  overtime: { loop: true, where: 'past 10:00 with Overtime, no boss alive (A2)' },
  'death-screen': { loop: true, where: 'the end screen after death, time up or quit (A2)' },
  'sting-death': { loop: false, where: 'once, the moment the player dies (A2)' },
  'sting-timesup': { loop: false, where: 'once, when the run timer runs out (A2)' },
  'sting-bossdown': { loop: false, where: 'once, when the boss dies (A2)' },
  'sting-descend': { loop: false, where: 'once, when the floor fade-out starts (A2)' },
};
export const MUSIC_NAMES = Object.keys(MUSIC_TRACKS);
// The floor track of a synth music id (THEMES[*].music), or undefined.
export const trackOfMusic = (musicId) => MUSIC_NAMES.find((n) => MUSIC_TRACKS[n].theme === musicId);

// Sound effects: one optional file per name in the SFX table of src/audio.js (a test keeps them in step).
export const SFX_NAMES = ['shoot', 'hit', 'kill', 'hurt', 'shield', 'orbdrop', 'pickup', 'levelup', 'pickopen', 'pickchoose', 'ebolt', 'slam', 'bossroar', 'bossdeath', 'descend', 'death'];

// Size budget (owner, 2026-12-05). MP3: music 44.1 kHz stereo 160 kbps CBR, effects 128 kbps mono.
export const AUDIO_BUDGET = {
  loopBytes: 3.5 * 1024 * 1024, // a music loop (at most about 2:30)
  stingBytes: 400 * 1024, // a sting (at most about 15 s)
  sfxBytes: 60 * 1024, // an effect (at most about 2 s)
  totalBytes: 40 * 1024 * 1024, // every audio file together
};
export const capOf = (kind, name) => (kind === 'sfx' ? AUDIO_BUDGET.sfxBytes : MUSIC_TRACKS[name]?.loop === false ? AUDIO_BUDGET.stingBytes : AUDIO_BUDGET.loopBytes);

export const AUDIO_FILES = {
  crossfade: 1.0, // s between two music loops, and from a synth variant to its file
  maxDecodedMusic: 3, // decoded music tracks kept (about 10 MB a minute each); the encoded bytes stay for all
  silence: 0.001, // -60 dB: leading and trailing samples below this are skipped by the loop points
};
