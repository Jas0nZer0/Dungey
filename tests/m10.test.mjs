// M10: packaging and publish. Headless checks that need no browser and no esbuild: the version label and
// credits line on the title screen, the page kit in step with the game's own help text, the README
// statements, the dist audit and the zip writer, and the committed release files. The bundle itself is
// tested once by `npm run release` (scripts/release.mjs: smoke test, iframe harness, soak).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { installFakeCanvas } from './helpers/fake-canvas.mjs';

globalThis.AudioContext = function StubAudioContext() {};
installFakeCanvas();
const root = new URL('..', import.meta.url).pathname;
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const pkg = JSON.parse(read('package.json'));

const CFG = await import('../src/ui.config.js');
const { VERSION } = await import('../src/config.js');
const Font = await import('../src/art/font.js');
const Menus = await import('../src/menus.js');
const audit = await import('../scripts/audit-lib.mjs');
const { makeZip, crc32 } = await import('../scripts/zip-lib.mjs');

// ---------- version and credits on the title screen ----------

test('the version label, package.json and the zip name all come from VERSION in src/config.js', () => {
  assert.equal(VERSION, pkg.version);
  assert.equal(CFG.VERSION_LABEL, `v${VERSION}`);
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});

test('the title screen draws the version label and the credits line at 2x without overflow or overlap', () => {
  const calls = [];
  const state = { size: 14, align: 'left', color: '#fff' };
  const g = {
    ctx: new Proxy({}, { get: () => () => {}, set: () => true }),
    TXT: state, VIEW_W: 960, VIEW_H: 540,
    fill() {}, panel() {},
    txt: (text, x, y) => calls.push({ text, x, y, size: state.size, align: state.align }),
  };
  Menus.drawTitle(g);
  const credits = calls.find((c) => c.text === CFG.CREDITS);
  const version = calls.find((c) => c.text === CFG.VERSION_LABEL);
  const logo = calls.find((c) => c.text === 'DUNGEY');
  assert.ok(credits, 'the credits line is drawn');
  assert.ok(version, 'the version label is drawn');
  assert.match(CFG.CREDITS, /code, art and audio/i);
  assert.match(CFG.CREDITS, /Claude/);
  assert.equal(Font.fontScale(credits.size), 2, 'credits are 2x text');
  assert.equal(Font.fontScale(version.size), 2, 'the version is 2x text');
  const cw = Font.measureText(CFG.CREDITS, 2);
  const vw = Font.measureText(CFG.VERSION_LABEL, 2);
  assert.ok(cw <= 960 - 40, `credits are ${cw} px wide`);
  const credLeft = 480 - cw / 2; const credRight = 480 + cw / 2;
  const verLeft = version.x - vw; // right-aligned
  assert.equal(version.align, 'right');
  assert.ok(version.x <= 960 - 8 && verLeft > credRight + 16, 'the version sits right of the credits, inside the view');
  assert.ok(credLeft >= 8);
  // vertical: both lines sit above the DUNGEY heading (5x, 7 rows of capitals)
  assert.ok(credits.y + 4 < logo.y - 7 * Font.fontScale(logo.size), 'credits clear the logo');
  assert.ok(version.y + 4 < logo.y - 7 * Font.fontScale(logo.size), 'version clears the logo');
});

// ---------- package.json and the build ----------

test('package.json: build, package and release scripts, esbuild locked to one version, no runtime dependency', () => {
  for (const k of ['test', 'build', 'package', 'release']) assert.ok(pkg.scripts[k], `script ${k}`);
  assert.ok(!pkg.dependencies, 'no runtime dependencies');
  assert.match(pkg.devDependencies.esbuild, /^\d+\.\d+\.\d+$/, 'esbuild is an exact version, not a range');
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(lock.packages['node_modules/esbuild'].version, pkg.devDependencies.esbuild);
  assert.equal(fs.existsSync(path.join(root, 'LICENSE')), false, 'all rights reserved: no LICENSE file');
});

test('the dev build stays unbundled: index.html loads src/main.js and no source file imports esbuild', () => {
  assert.match(read('index.html'), /<script type="module" src="src\/main\.js">/);
  for (const f of fs.readdirSync(path.join(root, 'src'), { recursive: true })) {
    if (String(f).endsWith('.js')) assert.ok(!/esbuild/.test(read(`src/${f}`)), `${f} does not mention esbuild`);
  }
  assert.ok(/--dist/.test(read('scripts/harness-lib.mjs')), 'the browser scripts have a --dist option');
});

// Pages deploys the bundle, not src/: browsers cache each Pages file for 10 minutes, and old cached
// modules mixed with new ones failed to load (a black screen) right after a deploy. The bundle's URL
// carries the commit so a new index.html never loads an old game.js.
test('the Pages workflow deploys the bundle, versioned by commit', () => {
  const y = read('.github/workflows/pages.yml');
  assert.match(y, /npm run build/);
  assert.match(y, /BUILD_ID: \$\{\{ github\.sha \}\}/);
  assert.match(y, /path: dist\b/);
  assert.ok(!/cp -r [^\n]*src/.test(y), 'src/ is not deployed');
});

// ---------- the dist audit ----------

function tmpDist(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dungey-dist-'));
  for (const [name, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), body); }
  return dir;
}
const GOOD = { 'index.html': '<link rel="stylesheet" href="style.css"><script type="module" src="game.js"></script>', 'style.css': 'body{margin:0}', 'game.js': 'console.log(1)' };

test('dist audit: a clean bundle passes', () => {
  const r = audit.auditDist(tmpDist(GOOD));
  assert.deepEqual(r.problems, []);
  assert.ok(r.checked.length >= 2);
});

test('dist audit self-test: it catches a wrong-case file, an absolute path, a src folder, a source map, an absolute URL and a banned API', () => {
  const bad = (extra, expect) => {
    const r = audit.auditDist(tmpDist({ ...GOOD, ...extra }));
    assert.ok(r.problems.some((p) => expect.test(p)), `expected ${expect} in ${JSON.stringify(r.problems)}`);
  };
  bad({ 'index.html': '<script type="module" src="Game.js"></script>' }, /case mismatch|missing/);
  bad({ 'index.html': '<script type="module" src="/game.js"></script>' }, /starts with "\/"/);
  bad({ 'index.html': '<script type="module" src="https://x.test/game.js"></script>' }, /absolute URL/);
  bad({ 'src/main.js': 'x' }, /src path/);
  bad({ 'game.js.map': '{}' }, /source map/);
  bad({ 'game.js': 'fetch("https://cdn.test/a.png")' }, /absolute URL string/);
  bad({ 'game.js': 'x.toSorted()' }, /Array copy methods/);
  bad({ 'game.js': 'a();\n//# sourceMappingURL=game.js.map' }, /sourceMappingURL/);
  bad({ 'game.js': 'import("./src/x.js")' }, /dynamic import|path into src/);
});

// ---------- the zip writer ----------

function readZip(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(end + 10); let pos = buf.readUInt32LE(end + 16);
  const out = [];
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(pos), 0x02014b50);
    const method = buf.readUInt16LE(pos + 10); const crc = buf.readUInt32LE(pos + 16); const csize = buf.readUInt32LE(pos + 20); const usize = buf.readUInt32LE(pos + 24);
    const nlen = buf.readUInt16LE(pos + 28); const elen = buf.readUInt16LE(pos + 30); const clen = buf.readUInt16LE(pos + 32); const off = buf.readUInt32LE(pos + 42);
    const name = buf.toString('utf8', pos + 46, pos + 46 + nlen);
    const lnlen = buf.readUInt16LE(off + 26); const lelen = buf.readUInt16LE(off + 28);
    const raw = buf.subarray(off + 30 + lnlen + lelen, off + 30 + lnlen + lelen + csize);
    const data = method === 8 ? zlib.inflateRawSync(raw) : raw;
    assert.equal(data.length, usize); assert.equal(crc32(data), crc);
    out.push({ name, data });
    pos += 46 + nlen + elen + clen;
  }
  return out;
}

test('zip writer: round trip, index.html at the root, deterministic bytes', () => {
  const files = [{ name: 'style.css', data: Buffer.from('a{}'.repeat(100)) }, { name: 'index.html', data: Buffer.from('<html></html>') }, { name: 'game.js', data: Buffer.from('x'.repeat(5000)) }];
  const a = makeZip(files); const b = makeZip([...files].reverse());
  assert.ok(a.equals(b), 'same bytes whatever the input order');
  const back = readZip(a);
  assert.deepEqual(back.map((f) => f.name), ['game.js', 'index.html', 'style.css']);
  assert.equal(back.find((f) => f.name === 'game.js').data.toString(), 'x'.repeat(5000));
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
});

// ---------- the committed release files ----------

test('release/dungey-<version>.zip: index.html at the root, no src/, no source map, only the three game files', () => {
  const zip = fs.readFileSync(path.join(root, 'release', `dungey-${VERSION}.zip`));
  const names = readZip(zip).map((f) => f.name);
  assert.ok(names.includes('index.html'), 'index.html at the zip root');
  assert.deepEqual(names.sort(), ['game.js', 'index.html', 'style.css']);
  assert.ok(zip.length < 200 * 1024, `the zip is ${zip.length} bytes`);
  const html = readZip(zip).find((f) => f.name === 'index.html').data.toString();
  assert.match(html, /src="game\.js"/);
  assert.ok(!/src\/main\.js/.test(html));
});

const pngSize = (f) => { const b = fs.readFileSync(path.join(root, f)); assert.equal(b.toString('ascii', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('page assets exist: a 630x500 cover, 4 to 6 screenshots at 960x540 and a GIF under 3 MB', () => {
  assert.deepEqual(pngSize('release/itch/cover.png'), [630, 500]);
  const shots = fs.readdirSync(path.join(root, 'release/itch/screenshots')).filter((f) => f.endsWith('.png')).sort();
  assert.ok(shots.length >= 4 && shots.length <= 6, `${shots.length} screenshots`);
  for (const s of shots) assert.deepEqual(pngSize(`release/itch/screenshots/${s}`), [960, 540], s);
  const gif = path.join(root, 'release/itch/gameplay.gif');
  if (fs.existsSync(gif)) {
    const b = fs.readFileSync(gif);
    assert.equal(b.toString('ascii', 0, 6), 'GIF89a');
    assert.ok(b.length <= 3 * 1024 * 1024, `the GIF is ${b.length} bytes`);
  }
});

// ---------- the page kit ----------

const page = read('release/itch/PAGE.md');

test('PAGE.md controls are the how-to-play screen, word for word', () => {
  for (const row of CFG.HOWTO) assert.ok(page.includes(`| ${row.label} | ${row.does} |`), `controls row "${row.label}: ${row.does}" is in PAGE.md`);
  for (const line of CFG.HOWTO_GOAL) assert.ok(typeof line === 'string');
});

test('PAGE.md has every field the owner needs and the tags come from the agreed list', () => {
  for (const heading of ['## Title', '## Tagline', '## Description', '## Controls text', '## Page settings', '## Generative AI disclosure', '## Upload checklist', '## What to check in the draft']) assert.ok(page.includes(heading), heading);
  assert.ok(/\*\*Credits\*\*/.test(page) && /\*\*Known issues/.test(page) && /\*\*Features\*\*/.test(page) && /\*\*Browser support/.test(page));
  const tags = /\| Tags \| ([^|]+) \|/.exec(page)[1].split(',').map((t) => t.trim());
  const allowed = ['roguelike', 'shooter', 'twin-stick', 'dungeon-crawler', 'pixel-art', 'fantasy', 'gothic', 'singleplayer', 'browser'];
  assert.ok(tags.length <= 10 && tags.every((t) => allowed.includes(t)), tags.join(','));
  assert.match(page, /\| Genre \| \w+/);
  assert.match(page, /\| Release status \| In development/);
  assert.ok(page.includes(CFG.CREDITS), 'the in-game credits line is quoted');
  assert.match(page, /Firefox and Safari have not been verified/);
  assert.match(page, /Chrome/);
  assert.match(page, /auto-fire/i);
  assert.match(page, /boss/i);
  assert.match(page, /stairs/i);
  assert.match(page, /10 minute soft cap, then overtime/);
  assert.match(page, /upgrade/i);
  assert.match(page, /AI/);
});

test('PAGE.md upload checklist: numbered steps in order, and every setting the decisions require', () => {
  const steps = [...page.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
  assert.ok(steps.length >= 12);
  assert.deepEqual(steps, steps.map((_, i) => i + 1), 'steps are numbered 1, 2, 3 ...');
  const checklist = page.slice(page.indexOf('## Upload checklist'), page.indexOf('## What to check in the draft'));
  const order = ['HTML', `dungey-${VERSION}.zip`, 'played in the browser', '960', '540', 'Fullscreen button', 'allowfullscreen', 'Mobile friendly', 'No payments', 'Draft', 'Public'];
  let at = -1;
  for (const word of order) { const i = checklist.indexOf(word, at + 1); assert.ok(i > at, `"${word}" appears, in order`); at = i; }
  const verify = page.slice(page.indexOf('## What to check in the draft'));
  for (const w of ['loads', 'Play', 'Audio', 'Fullscreen', 'fade', 'Saving', 'Esc', 'tab', 'Firefox', 'Safari']) assert.ok(new RegExp(w, 'i').test(verify), `draft check mentions ${w}`);
});

test('the zip named in PAGE.md and the README is the zip package.mjs writes', () => {
  const src = read('scripts/package.mjs');
  assert.match(src, /dungey-\$\{VERSION/);
  assert.ok(page.includes(`release/dungey-${VERSION}.zip`));
  assert.ok(read('README.md').includes(`release/dungey-${VERSION}.zip`));
});

// ---------- README ----------

test('README states how to build and release, the license, the AI disclosure and the browser support', () => {
  const r = read('README.md');
  for (const c of ['npm run build', 'npm run package', 'npm run release', 'npm test']) assert.ok(r.includes(c), c);
  assert.match(r, /All rights reserved/);
  assert.match(r, /no open-source license/i);
  assert.match(r, /code, art and audio of Dungey were made with Claude/i);
  assert.match(r, /Tested in Chrome/);
  assert.match(r, /Firefox and Safari have not been verified/);
  assert.match(r, /GitHub Pages/);
});
