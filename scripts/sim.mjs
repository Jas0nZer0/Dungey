// Balance report: node scripts/sim.mjs [--seeds N] [--policies a,b,c] [--max 1800] [--paths] [--json]
// Plays N seeded runs per policy with the scripted player in scripts/sim-lib.mjs and prints when each
// policy dies. `--paths` adds one `path:<card>` policy per card (stack that card whenever offered).
// Runs are spread over worker threads; every run is deterministic for its (policy, seed).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { simulateRun, median } from './sim-lib.mjs';
import { DIFFICULTY } from '../src/difficulty.config.js';
import { XP, PICK } from '../src/build.config.js';
import { UPGRADES } from '../src/upgrades.config.js';
import { WEAPONS } from '../src/weapons.config.js';
import { ENEMIES, BOSS, SPAWN_TABLE } from '../src/enemies.config.js';

// `--set difficulty.enemyHp.atSoftCap=9` overrides a tuning number for this run only (nothing is
// written to disk), so curve ideas can be tried quickly. Roots: difficulty, xp, pick, upgrades,
// weapons, enemies, boss. Array roots use the index (spawn.1.weight=2).
const ROOTS = { difficulty: DIFFICULTY, xp: XP, pick: PICK, upgrades: UPGRADES, weapons: WEAPONS, enemies: ENEMIES, boss: BOSS, spawn: SPAWN_TABLE };
function applySets(sets) {
  for (const set of sets) {
    const [path, value] = set.split('=');
    const keys = path.split('.');
    let o = ROOTS[keys.shift()];
    while (keys.length > 1) o = o[keys.shift()];
    o[keys[0]] = Number(value);
  }
}

if (!isMainThread) {
  applySets(workerData.sets);
  const results = [];
  for (const job of workerData.jobs) {
    const r = simulateRun({ seed: job.seed, policy: job.policy, maxSeconds: workerData.max });
    results.push({ policy: job.policy, ...r });
  }
  parentPort.postMessage(results);
} else {
  const arg = (name, def) => {
    const i = process.argv.indexOf(`--${name}`);
    return i < 0 ? def : process.argv[i + 1];
  };
  const seeds = Number(arg('seeds', 12));
  const max = Number(arg('max', 1800));
  let policies = arg('policies', 'random,greedy-damage,greedy-survival,balanced').split(',');
  if (process.argv.includes('--paths')) {
    const { UPGRADES } = await import('../src/upgrades.config.js');
    const { WEAPONS } = await import('../src/weapons.config.js');
    for (const id of Object.keys(UPGRADES)) policies.push(`path:u:${id}`);
    for (const [id, w] of Object.entries(WEAPONS)) if (w.card) policies.push(`path:w:${id}`);
  }
  const sets = [];
  process.argv.forEach((a, i) => { if (a === '--set') sets.push(process.argv[i + 1]); });
  const jobs = [];
  for (let s = 1; s <= seeds; s++) for (const policy of policies) jobs.push({ policy, seed: s });
  const nWorkers = Math.min(os.cpus().length, jobs.length);
  const chunks = Array.from({ length: nWorkers }, () => []);
  jobs.forEach((j, i) => chunks[i % nWorkers].push(j));
  const all = (await Promise.all(chunks.map((jobsOfWorker) => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { jobs: jobsOfWorker, max, sets } });
    w.on('message', resolve);
    w.on('error', reject);
  })))).flat();

  const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const rows = policies.map((policy) => {
    const rs = all.filter((r) => r.policy === policy);
    const mins = rs.map((r) => r.time / 60);
    return {
      policy, n: rs.length, median: median(mins), p25: q(mins, 0.25), p75: q(mins, 0.75), min: Math.min(...mins), max: Math.max(...mins),
      survivors: rs.filter((r) => r.survived).length, level: median(rs.map((r) => r.level)),
      floor: median(rs.map((r) => r.floor)), contact: rs.filter((r) => r.cause === 'contact').length,
    };
  });
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
  else {
    const f = (x) => x.toFixed(1).padStart(5);
    console.log(`${seeds} seeds per policy, runs end at death or ${max / 60} min (minutes shown)`);
    console.log('policy'.padEnd(22), 'median   p25   p75   min   max  alive  level floor  contact-deaths');
    for (const r of rows) {
      console.log(r.policy.padEnd(22), f(r.median), f(r.p25), f(r.p75), f(r.min), f(r.max), String(r.survivors).padStart(5), f(r.level), f(r.floor), `${r.contact}/${r.n}`);
    }
  }
}
