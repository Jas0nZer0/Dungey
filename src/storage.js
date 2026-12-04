// Local save data: high score, bests, run history and settings, in localStorage under one
// namespaced key. No DOM import: `createStore({ getStorage })` takes a function that returns the
// storage object, so tests pass stubs (one that throws, one that is full, one that returns garbage).
//
// Rules:
//  - Every access to window.localStorage, including the property read itself, sits in try/catch
//    (it can throw in some itch.io embeds and private windows).
//  - If storage is missing or a write fails, the store keeps working from memory for the session
//    and `status()` says why, so the UI can show a small notice. The game never stops.
//  - One key, `dungey.v1`, holding `{ v: 2, best, runs, settings, hintSeen, embers, lifetimeEmbers,
//    ranks }`. The key name kept its old `v1` so 0.1 saves are found; the `v` field is the real version.
//    Version 1 data (0.1 and 0.1.1) is migrated on read: everything is kept and the progression fields
//    start empty. Anything else that is not valid JSON of that shape is treated as empty. Each field is
//    validated and clamped on read.
//  - `ranks` maps skill tree node ids to owned ranks; `embers` is the unspent bank.
//  - Only numbers and booleans are stored: scores, times, a seed, volumes. Nothing personal.

export const STORAGE_KEY = 'dungey.v1';
export const STORAGE_VERSION = 2;
export const MIN_VERSION = 1; // oldest version that is migrated rather than dropped
const MAX_EMBERS = 1e9;
const MAX_RANK = 99;
export const MAX_RUNS = 20; // run history length

export const DEFAULT_SETTINGS = Object.freeze({
  master: 0.8, music: 0.5, sfx: 0.9, muted: false, fullscreen: false, shake: 1,
});

const num = (v, lo, hi, dflt) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
const bool = (v, dflt) => (typeof v === 'boolean' ? v : dflt);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function emptyData() {
  return {
    v: STORAGE_VERSION,
    best: { score: 0, time: 0, kills: 0, embers: 0 }, // score: still recorded, no longer shown (0.2.0)
    runs: [],
    settings: { ...DEFAULT_SETTINGS },
    hintSeen: false,
    embers: 0, // unspent
    lifetimeEmbers: 0, // every ember ever earned (for stats and balance)
    ranks: {}, // skill tree node id -> owned rank
  };
}

// Node ids are short lowercase words (src/tree.config.js); anything else is dropped on read.
const RANK_ID = /^[a-z][a-z0-9]{0,23}$/;

// One run record, or null when it is not valid.
export function cleanRun(r) {
  if (!isObj(r)) return null;
  const { time, kills, score, floor, seed } = r;
  if (![time, kills, score, floor, seed].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  return {
    time: Math.min(1e6, Math.max(0, time)),
    kills: Math.min(1e7, Math.max(0, Math.floor(kills))),
    score: Math.min(1e12, Math.max(0, Math.floor(score))),
    floor: Math.min(1e4, Math.max(1, Math.floor(floor))),
    overtime: r.overtime === true,
    seed: Math.floor(seed) >>> 0,
    embers: Math.floor(num(r.embers, 0, MAX_EMBERS, 0)), // 0 for runs saved before 0.2.0
    timeUp: r.timeUp === true, // the run ended on the timer rather than by death

  };
}

// Turn anything parsed from storage into valid data. Wrong shape or an unknown version gives empty
// data. Version 1 migrates: its fields are read exactly as before, and the version 2 fields (embers,
// lifetimeEmbers, ranks) are simply absent from it, so they start empty.
export function validate(raw) {
  const d = emptyData();
  if (!isObj(raw) || !Number.isInteger(raw.v) || raw.v < MIN_VERSION || raw.v > STORAGE_VERSION) return d;
  if (isObj(raw.best)) {
    d.best = {
      score: Math.floor(num(raw.best.score, 0, 1e12, 0)),
      time: num(raw.best.time, 0, 1e6, 0),
      kills: Math.floor(num(raw.best.kills, 0, 1e7, 0)),
      embers: Math.floor(num(raw.best.embers, 0, MAX_EMBERS, 0)),
    };
  }
  if (Array.isArray(raw.runs)) {
    for (const r of raw.runs) {
      const c = cleanRun(r);
      if (c) d.runs.push(c);
      if (d.runs.length >= MAX_RUNS) break;
    }
  }
  // Saves from before "most embers" was a best: take it from the stored runs.
  for (const r of d.runs) d.best.embers = Math.max(d.best.embers, r.embers);
  if (isObj(raw.settings)) {
    const s = raw.settings;
    d.settings = {
      master: num(s.master, 0, 1, DEFAULT_SETTINGS.master),
      music: num(s.music, 0, 1, DEFAULT_SETTINGS.music),
      sfx: num(s.sfx, 0, 1, DEFAULT_SETTINGS.sfx),
      muted: bool(s.muted, DEFAULT_SETTINGS.muted),
      fullscreen: bool(s.fullscreen, DEFAULT_SETTINGS.fullscreen),
      shake: num(s.shake, 0, 2, DEFAULT_SETTINGS.shake),
    };
  }
  d.hintSeen = raw.hintSeen === true;
  d.embers = Math.floor(num(raw.embers, 0, MAX_EMBERS, 0));
  d.lifetimeEmbers = Math.max(d.embers, Math.floor(num(raw.lifetimeEmbers, 0, MAX_EMBERS, 0)));
  if (isObj(raw.ranks)) {
    for (const [id, n] of Object.entries(raw.ranks)) {
      if (!RANK_ID.test(id) || typeof n !== 'number' || !Number.isFinite(n)) continue;
      const r = Math.min(MAX_RANK, Math.max(0, Math.floor(n)));
      if (r > 0) d.ranks[id] = r;
    }
    // The root node 'skilltree' came after the first 0.2.0 dev build: a save that already owns ranks
    // gets it free, so nothing it bought becomes unreachable.
    if (Object.keys(d.ranks).length && !d.ranks.skilltree) d.ranks.skilltree = 1;
  }
  return d;
}

// The default way to reach storage. Reading the `localStorage` property can itself throw.
export const browserStorage = () => globalThis.localStorage;

export function createStore({ getStorage = browserStorage } = {}) {
  let storage = null;
  let problem = null; // null | 'unavailable' | 'full' | 'blocked'
  let data = emptyData();

  const isQuota = (err) => err?.name === 'QuotaExceededError' || err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err?.code === 22 || err?.code === 1014;

  // Find a usable storage object: reach it, then prove it by a write and a delete. A full storage
  // still reads, so it is kept (its old data loads) and reported as 'full'.
  function open() {
    let s = null;
    try {
      s = getStorage();
      if (!s || typeof s.getItem !== 'function' || typeof s.setItem !== 'function') throw new Error('no storage');
    } catch (err) {
      storage = null;
      problem = 'unavailable';
      return;
    }
    storage = s;
    try {
      s.setItem(`${STORAGE_KEY}.probe`, '1');
      s.removeItem?.(`${STORAGE_KEY}.probe`);
    } catch (err) {
      if (isQuota(err)) problem = 'full';
      else { storage = null; problem = 'unavailable'; }
    }
  }

  function load() {
    if (!storage) return;
    try {
      const text = storage.getItem(STORAGE_KEY);
      if (text === null || text === undefined) return;
      data = validate(JSON.parse(text));
    } catch (err) {
      data = emptyData(); // corrupt JSON, or a read that threw
    }
  }

  function save() {
    if (!storage) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (problem === 'full' || problem === 'blocked') problem = null; // saving works again
      return true;
    } catch (err) {
      // quota error or a storage that went away: keep playing from memory
      problem = isQuota(err) ? 'full' : 'blocked';
      return false;
    }
  }

  open();
  load();

  const api = {
    get data() { return data; },
    get settings() { return data.settings; },
    // null when saving works, else 'unavailable' | 'full' | 'blocked'
    status: () => problem,
    // A short line for the title and settings screens, or '' when all is well.
    notice() {
      if (problem === 'unavailable') return 'Saving is off: progress lasts this session only.';
      if (problem === 'full') return 'Storage full: progress lasts this session only.';
      if (problem) return 'Storage blocked: progress lasts this session only.';
      return '';
    },
    save,
    updateSettings(patch) {
      const s = validate({ v: STORAGE_VERSION, settings: { ...data.settings, ...patch } }).settings;
      data.settings = s;
      save();
      return s;
    },
    markHintSeen() {
      if (data.hintSeen) return;
      data.hintSeen = true;
      save();
    },
    // Add a finished run. Returns which bests it beat: { score, time, kills, embers } booleans.
    recordRun(run) {
      const r = cleanRun(run);
      if (!r) return { score: false, time: false, kills: false, embers: false };
      const b = data.best;
      const beat = { score: r.score > b.score, time: r.time > b.time, kills: r.kills > b.kills, embers: r.embers > b.embers };
      if (beat.embers) b.embers = r.embers;
      if (beat.score) b.score = r.score;
      if (beat.time) b.time = r.time;
      if (beat.kills) b.kills = r.kills;
      data.embers = Math.min(MAX_EMBERS, data.embers + r.embers); // every run banks what it earned
      data.lifetimeEmbers = Math.min(MAX_EMBERS, data.lifetimeEmbers + r.embers);
      data.runs.unshift(r); // newest first
      if (data.runs.length > MAX_RUNS) data.runs.length = MAX_RUNS;
      save();
      return beat;
    },
    // Owned rank of a skill tree node (0 when not owned).
    rank: (id) => data.ranks[id] ?? 0,
    // Spend `cost` embers to raise node `id` by one rank. False (and nothing changes) when the bank is
    // short. Which nodes may be bought, and their costs, are the tree's rules (src/tree.config.js).
    buyRank(id, cost) {
      if (!RANK_ID.test(id) || !(cost >= 0) || cost > data.embers) return false;
      data.embers -= Math.floor(cost);
      data.ranks[id] = Math.min(MAX_RANK, (data.ranks[id] ?? 0) + 1);
      save();
      return true;
    },
    // Forget everything (used by tests and a console command).
    clear() {
      data = emptyData();
      save();
    },
  };
  return api;
}

// The game's store. Created on first import; nothing here touches the DOM.
export const store = createStore();
