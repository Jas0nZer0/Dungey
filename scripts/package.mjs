// npm run package: builds dist/ and writes release/dungey-<version>.zip with index.html at the zip root.
// Runs the dist path and case audit first and fails if it finds anything. The zip is deterministic
// (sorted names, fixed timestamps), so rebuilding unchanged code gives identical bytes.
import fs from 'node:fs';
import path from 'node:path';
import { buildDist, dist, root } from './build.mjs';
import { auditDist } from './audit-lib.mjs';
import { makeZip } from './zip-lib.mjs';

export const VERSION = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version; // equals VERSION in src/config.js (tests/m10.test.mjs)
export const ZIP_NAME = `dungey-${VERSION}.zip`;
export const zipPath = path.join(root, 'release', ZIP_NAME);

const b = await buildDist();
const a = auditDist(dist);
console.log(`dist audit: ${a.files} entries, ${a.checked.length} references checked, ${a.problems.length} problems`);
a.problems.forEach((p) => console.log(`  ${p}`));
if (a.problems.length) process.exit(1);

const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => { const full = path.join(e.parentPath ?? e.path, e.name); return { name: path.relative(dist, full).split(path.sep).join('/'), data: fs.readFileSync(full) }; });
if (!files.some((f) => f.name === 'index.html')) throw new Error('index.html is not at the zip root');
fs.mkdirSync(path.dirname(zipPath), { recursive: true });
const zip = makeZip(files);
fs.writeFileSync(zipPath, zip);

const rows = files.sort((x, y) => (x.name < y.name ? -1 : 1)).map((f) => `  ${String(f.data.length).padStart(8)}  ${f.name}`);
console.log(`bundle: ${b.bytes} bytes from ${b.inputs} modules`);
console.log(`files in ${path.relative(root, zipPath)}:\n${rows.join('\n')}`);
console.log(`  ${String(files.reduce((n, f) => n + f.data.length, 0)).padStart(8)}  total uncompressed`);
console.log(`zip: ${path.relative(root, zipPath)} ${zip.length} bytes`);
