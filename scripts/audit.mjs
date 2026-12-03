// Run both static audits: node scripts/audit.mjs
import path from 'node:path';
import { auditPaths, scanCompat, BASELINE } from './audit-lib.mjs';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const p = auditPaths(root);
const c = scanCompat(root);
console.log(`paths: ${p.checked.length} references checked in ${p.files} files, ${p.problems.length} problems`);
p.problems.forEach((x) => console.log(`  ${x}`));
console.log(`compat (${BASELINE}): ${c.files} files scanned, ${c.problems.length} problems`);
c.problems.forEach((x) => console.log(`  ${x}`));
process.exit(p.problems.length || c.problems.length ? 1 : 0);
