// Release build: bundles src/ into dist/game.js (one minified ES module, no sourcemap) and writes
// dist/index.html and dist/style.css with relative paths only. Dev (index.html + src/) is untouched.
//   npm run build            (needs the esbuild dev dependency: npm install)
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { scanAudio, manifestSource } from './audio-manifest.mjs';

export const root = path.resolve(new URL('..', import.meta.url).pathname);
export const dist = path.join(root, 'dist');
export const BUNDLE = 'game.js';

export async function buildDist() {
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  // A-series: refresh assets/audio/manifest.js from the folder first (the bundle includes it), and stop on a
  // file with an unknown name, a wrong extension or over its size cap.
  const audio = scanAudio(root);
  if (audio.problems.length) throw new Error(`audio files: ${audio.problems.join('; ')}`);
  const manifestFile = path.join(root, 'assets/audio/manifest.js');
  const manifestText = manifestSource(audio.manifest);
  if (!fs.existsSync(manifestFile) || fs.readFileSync(manifestFile, 'utf8') !== manifestText) fs.writeFileSync(manifestFile, manifestText);
  // Targets match the M9 baseline (scripts/audit-lib.mjs BASELINE).
  const r = await build({
    entryPoints: [path.join(root, 'src/main.js')],
    outfile: path.join(dist, BUNDLE),
    bundle: true,
    minify: true,
    format: 'esm',
    target: ['chrome110', 'firefox110', 'safari16.4'],
    sourcemap: false,
    legalComments: 'none',
    logLevel: 'silent',
    metafile: true,
  });
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  // BUILD_ID (the Pages deploy passes the commit) goes on the bundle's URL, so a browser that cached an
  // older game.js fetches the new one with the new index.html.
  const id = (process.env.BUILD_ID ?? '').replace(/[^\w.-]/g, '');
  const out = html.replace('src="src/main.js"', `src="${BUNDLE}${id ? `?v=${id}` : ''}"`);
  if (out === html) throw new Error('index.html no longer has src="src/main.js"; update scripts/build.mjs');
  fs.writeFileSync(path.join(dist, 'index.html'), out);
  fs.copyFileSync(path.join(root, 'style.css'), path.join(dist, 'style.css'));
  // The audio files the manifest names, at the same relative paths the game fetches.
  for (const kind of ['music', 'sfx']) {
    for (const e of Object.values(audio.manifest[kind])) {
      fs.mkdirSync(path.dirname(path.join(dist, e.path)), { recursive: true });
      fs.copyFileSync(path.join(root, e.path), path.join(dist, e.path));
    }
  }
  return { inputs: Object.keys(r.metafile.inputs).length, bytes: fs.statSync(path.join(dist, BUNDLE)).size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const r = await buildDist();
  const src = fs.readdirSync(path.join(root, 'src'), { recursive: true }).filter((f) => f.endsWith('.js')).reduce((n, f) => n + fs.statSync(path.join(root, 'src', f)).size, 0);
  console.log(`built dist/: ${BUNDLE} ${r.bytes} bytes from ${r.inputs} modules (${src} bytes of source)`);
}
