// npm run release: the release gate. Runs, in order, and stops with a non-zero exit at the first failure:
//   1. npm test
//   2. build + package (dist audit inside) -> release/dungey-<version>.zip
//   3. bundle smoke test (scripts/smoke-dist.mjs)
//   4. the M9 iframe harness against dist/ at 960x540 and the other sizes (scripts/browser-m9.mjs --dist)
//   5. a 3-minute soak on dist/ (scripts/soak.mjs --dist --minutes 3), which must report 0 problems
// Option: --soak-minutes N (default 3). There is no way to skip the tests.
import { spawnSync } from 'node:child_process';
import { parseArgs } from './harness-lib.mjs';

const args = parseArgs();
const soakMinutes = String(args['soak-minutes'] ?? 3);
const node = process.execPath;
const plan = [
  { name: 'npm test', cmd: ['npm', ['test']] },
  { name: 'build and package', cmd: [node, ['scripts/package.mjs']] },
  { name: 'bundle smoke test', cmd: [node, ['scripts/smoke-dist.mjs']] },
  { name: 'iframe harness on dist/ (960x540 and five other sizes)', cmd: [node, ['scripts/browser-m9.mjs', '--dist', '--out', 'soak-out/m9-dist']] },
  { name: `${soakMinutes}-minute soak on dist/`, cmd: [node, ['scripts/soak.mjs', '--dist', '--minutes', soakMinutes, '--label', 'release-dist']] },
];
const results = [];
for (const step of plan) {
  if (step.skip) { results.push([step.name, 'SKIPPED']); continue; }
  console.log(`\n===== ${step.name} =====`);
  const t0 = Date.now();
  const r = spawnSync(step.cmd[0], step.cmd[1], { stdio: 'inherit' });
  const sec = ((Date.now() - t0) / 1000).toFixed(0);
  results.push([step.name, r.status === 0 ? `ok (${sec}s)` : `FAILED (exit ${r.status ?? r.signal})`]);
  if (r.status !== 0) break;
}
console.log('\n===== release gate =====');
for (const [n, v] of results) console.log(`${v.startsWith('FAILED') ? 'FAIL' : 'PASS'}  ${n}: ${v}`);
const bad = results.some(([, v]) => v.startsWith('FAILED')) || results.length < plan.length;
console.log(bad ? 'RELEASE GATE FAILED' : 'RELEASE GATE PASSED');
process.exit(bad ? 1 : 0);
