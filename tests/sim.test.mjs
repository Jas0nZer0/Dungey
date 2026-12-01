// M6 balance simulation tests.
// Default `npm test`: fast checks that the sim is deterministic and plays a real run.
// `SIM=1 npm test` (about 8 minutes on 4 cores) also runs the full balance gate described in
// MILESTONES.md M6 through scripts/sim.mjs: where each policy dies, and whether any single path
// trivialises or collapses the run. These need a quiet machine, which is why they are opt-in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { simulateRun, POLICIES } from '../scripts/sim-lib.mjs';

test('sim: one seed and policy always plays out the same run', () => {
  const a = simulateRun({ seed: 2, policy: 'greedy-damage', maxSeconds: 120 });
  const b = simulateRun({ seed: 2, policy: 'greedy-damage', maxSeconds: 120 });
  simulateRun({ seed: 9, policy: 'random', maxSeconds: 60 }); // another run in between must not matter
  const c = simulateRun({ seed: 2, policy: 'greedy-damage', maxSeconds: 120 });
  assert.deepEqual(a, b);
  assert.deepEqual(a, c);
});

test('sim: the scripted player plays, kills, levels up and picks cards', () => {
  const r = simulateRun({ seed: 3, policy: 'greedy-damage', maxSeconds: 150 });
  assert.ok(r.time >= 60, `died at ${r.time}`);
  assert.ok(r.kills > 30, `kills ${r.kills}`);
  assert.ok(r.picks.length >= 2, `picks ${r.picks}`);
  assert.ok(['none', 'random', 'greedy-damage', 'greedy-survival', 'balanced'].every((p) => p in POLICIES));
});

test('sim: skipping every pick (policy none) leaves the base build', () => {
  const r = simulateRun({ seed: 3, policy: 'none', maxSeconds: 120 });
  assert.deepEqual(r.picks, []);
  assert.ok(r.level >= 2, 'it still levels, it just skips the cards');
});

const full = process.env.SIM ? test : test.skip;

// Thresholds, and why:
//  - a reasonable build policy (greedy-damage, balanced) has a median death inside the 8 to 14 minute window;
//  - the policy that plays the cards worst on purpose (random, greedy-survival) is not below 5 minutes;
//  - no single-card path has a median under 5 minutes (too weak) or over 14 minutes (trivial);
//  - the 75th percentile of the strongest path stays under 15 minutes, so the strong tail is not far past the edge.
// The baseline `none` (no cards at all) is reported, not gated: it is the M2 game, and it is expected to die early.
full('sim balance gate: policies land in the window and no single path trivialises or collapses the run', () => {
  const out = execFileSync('node', ['scripts/sim.mjs', '--seeds', '24', '--max', '1200', '--paths', '--json',
    '--policies', 'none,random,greedy-damage,greedy-survival,balanced'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = JSON.parse(out.trim().split('\n').pop());
  const by = Object.fromEntries(rows.map((r) => [r.policy, r]));
  for (const r of rows) console.log(`# ${r.policy.padEnd(20)} median ${r.median.toFixed(1)} p25 ${r.p25.toFixed(1)} p75 ${r.p75.toFixed(1)} min ${r.min.toFixed(1)} max ${r.max.toFixed(1)} alive@20 ${r.survivors}`);
  for (const p of ['greedy-damage', 'balanced']) {
    assert.ok(by[p].median >= 8 && by[p].median <= 14, `${p} median ${by[p].median}`);
  }
  for (const p of ['random', 'greedy-survival']) assert.ok(by[p].median >= 5, `${p} median ${by[p].median}`);
  const paths = rows.filter((r) => r.policy.startsWith('path:'));
  for (const r of paths) {
    assert.ok(r.median >= 5, `${r.policy} too weak: median ${r.median}`);
    assert.ok(r.median <= 14, `${r.policy} trivialises the run: median ${r.median}`);
  }
  const strongest = paths.reduce((a, b) => (b.median > a.median ? b : a));
  assert.ok(strongest.p75 <= 15, `strongest path ${strongest.policy} p75 ${strongest.p75}`);
});
