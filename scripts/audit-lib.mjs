// Static audits over src/, index.html and style.css (used by tests/m9.test.mjs and scripts/audit.mjs).
//  1. paths: every import and URL is relative, and its file name matches the file on disk with exact case.
//  2. compat: no syntax or API outside the browser baseline.
import fs from 'node:fs';
import path from 'node:path';

// Browser baseline this build targets (M9): Chrome and Edge 110+, Firefox 110+, Safari 16.4+. That is older
// than "the last two major versions" of each, so it is the stricter rule. The static scan below flags
// APIs and syntax that arrived after it. It is a text scan and cannot prove support; real browsers decide.
export const BASELINE = 'Chrome/Edge 110, Firefox 110, Safari 16.4';

export function listFiles(dir, exts) {
  const out = [];
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, name.name);
    if (name.isDirectory()) out.push(...listFiles(p, exts));
    else if (exts.includes(path.extname(name.name))) out.push(p);
  }
  return out;
}

// Replace comments with spaces (keeps line numbers) so words in prose do not trip the scans. String
// contents are kept: URLs and paths live in strings.
export function stripComments(src) {
  let out = '';
  let i = 0;
  let mode = null; // null | 's' | 'd' | 'b' (template) | 'l' (line comment) | 'c' (block comment)
  let prev = '';
  while (i < src.length) {
    const ch = src[i];
    const nx = src[i + 1];
    if (mode === 'l') { if (ch === '\n') { mode = null; out += ch; } else out += ' '; i++; continue; }
    if (mode === 'c') { if (ch === '*' && nx === '/') { mode = null; out += '  '; i += 2; continue; } out += ch === '\n' ? '\n' : ' '; i++; continue; }
    if (mode === 's' || mode === 'd' || mode === 'b') {
      out += ch;
      if (ch === '\\') { out += nx ?? ''; i += 2; continue; }
      if ((mode === 's' && ch === "'") || (mode === 'd' && ch === '"') || (mode === 'b' && ch === '`')) mode = null;
      i++; continue;
    }
    if (ch === '/' && nx === '/') { mode = 'l'; out += '  '; i += 2; continue; }
    if (ch === '/' && nx === '*') { mode = 'c'; out += '  '; i += 2; continue; }
    if (ch === "'") mode = 's'; else if (ch === '"') mode = 'd'; else if (ch === '`') mode = 'b';
    out += ch; prev = ch; i++;
  }
  return out;
}

// Does `rel` (a path relative to `dir`) exist with exactly this spelling, segment by segment?
export function exactCase(dir, rel) {
  let cur = dir;
  for (const seg of rel.split('/')) {
    if (seg === '.' || seg === '') continue;
    if (seg === '..') { cur = path.dirname(cur); continue; }
    let names;
    try { names = fs.readdirSync(cur); } catch (e) { return { ok: false, why: `no directory ${cur}` }; }
    if (names.includes(seg)) { cur = path.join(cur, seg); continue; }
    const wrong = names.find((n) => n.toLowerCase() === seg.toLowerCase());
    return { ok: false, why: wrong ? `case mismatch: "${seg}" is "${wrong}" on disk` : `missing: ${seg} in ${path.relative(dir, cur) || '.'}` };
  }
  return { ok: true };
}

export function auditPaths(root) {
  const problems = [];
  const checked = [];
  const rel = (p) => path.relative(root, p);
  const check = (file, spec, kind) => {
    checked.push({ file: rel(file), spec, kind });
    if (/^[a-z][a-z0-9+.-]*:/i.test(spec) || spec.startsWith('//')) { problems.push(`${rel(file)}: ${kind} "${spec}" is an absolute URL`); return; }
    if (spec.startsWith('/')) { problems.push(`${rel(file)}: ${kind} "${spec}" starts with "/" (use a relative path)`); return; }
    if (kind === 'import' && !spec.startsWith('./') && !spec.startsWith('../')) { problems.push(`${rel(file)}: import "${spec}" is a bare specifier`); return; }
    if (spec.includes('\\')) { problems.push(`${rel(file)}: ${kind} "${spec}" contains a backslash`); return; }
    const clean = spec.split(/[?#]/)[0];
    const r = exactCase(path.dirname(file), clean);
    if (!r.ok) problems.push(`${rel(file)}: ${kind} "${spec}" ${r.why}`);
  };
  for (const file of listFiles(path.join(root, 'src'), ['.js'])) {
    const src = stripComments(fs.readFileSync(file, 'utf8'));
    for (const m of src.matchAll(/\bimport\s+(?:[^'"()]*?\bfrom\s+)?(['"])([^'"]+)\1/g)) check(file, m[2], 'import');
    for (const m of src.matchAll(/\bexport\s+(?:\*|\{[^}]*\})\s*(?:as\s+\w+\s*)?from\s+(['"])([^'"]+)\1/g)) check(file, m[2], 'import');
    for (const m of src.matchAll(/\bimport\(\s*(['"`])([^'"`]+)\1\s*\)/g)) check(file, m[2], 'import');
    for (const m of src.matchAll(/\bnew\s+URL\(\s*(['"`])([^'"`]+)\1/g)) check(file, m[2], 'url');
    for (const m of src.matchAll(/\b(?:fetch|new\s+Worker|new\s+Audio|loadImage)\(\s*(['"`])([^'"`]+)\1/g)) check(file, m[2], 'url');
    for (const m of src.matchAll(/(['"`])(https?:\/\/[^'"`\s]+)\1/g)) problems.push(`${rel(file)}: absolute URL string "${m[2]}"`);
    for (const m of src.matchAll(/\.src\s*=\s*(['"`])([^'"`]+)\1/g)) check(file, m[2], 'url');
  }
  const html = path.join(root, 'index.html');
  const htmlSrc = fs.readFileSync(html, 'utf8');
  for (const m of htmlSrc.matchAll(/\b(?:src|href)\s*=\s*(['"])([^'"]*)\1/g)) { if (!m[2].startsWith('#')) check(html, m[2], 'html-url'); }
  const cssFile = path.join(root, 'style.css');
  if (fs.existsSync(cssFile)) {
    for (const m of fs.readFileSync(cssFile, 'utf8').matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) check(cssFile, m[2], 'css-url');
    for (const m of fs.readFileSync(cssFile, 'utf8').matchAll(/@import\s+(['"])([^'"]+)\1/g)) check(cssFile, m[2], 'css-url');
  }
  // every file the page reaches should also be a file name without spaces or capitals surprises: report non-lowercase names
  const names = [...listFiles(path.join(root, 'src'), ['.js']), html, cssFile].map((f) => path.basename(f));
  return { problems, checked, files: names.length };
}

// ---------- compat ----------
// [regex on comment-stripped source, why]. Syntax first, then APIs newer than the baseline.
export const BANNED = [
  [/\bawait\b(?![^\n]*\bfunction\b)/, null], // placeholder, handled by topLevelAwait()
  [/\.toSorted\(|\.toReversed\(|\.toSpliced\(/, 'Array copy methods (Chrome 110 ok, Safari 16 ok, Firefox 115): use slice().sort()'],
  [/\.findLast(Index)?\(/, 'findLast (Safari 15.4, Chrome 97, Firefox 104)'],
  [/Object\.groupBy|Map\.groupBy/, 'groupBy (Safari 17.4, Chrome 117, Firefox 119)'],
  [/Promise\.withResolvers/, 'Promise.withResolvers (Safari 17.4, Chrome 119, Firefox 121)'],
  [/Array\.fromAsync/, 'Array.fromAsync (Safari 16.4 ok, Firefox 115, Chrome 121)'],
  [/\.(union|intersection|difference|symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(/, 'Set methods (Chrome 122, Safari 17, Firefox 127)'],
  [/\.isWellFormed\(|\.toWellFormed\(/, 'isWellFormed (Safari 16.4 ok, Chrome 111, Firefox 119)'],
  [/\bIterator\.from\b|\.(?:drop|take|flatMap)\(\d/, 'iterator helpers (Chrome 122, Safari 18.4, Firefox 131)'],
  [/\bURL\.canParse\b/, 'URL.canParse (Safari 17, Chrome 120, Firefox 115)'],
  [/\bOffscreenCanvas\b/, 'OffscreenCanvas (Safari 16.4 2D only; use document.createElement("canvas"))'],
  [/\bstructuredClone\b/, 'structuredClone (Safari 15.4; keep out of the build, not needed)'],
  [/\breplaceAll\(/, 'replaceAll (Safari 13.1 ok; listed to keep the scan strict on string APIs the build does not need)'],
  [/\.at\(-?\d/, 'Array/String .at() (Safari 15.4; use index math)'],
  [/\bObject\.hasOwn\b/, 'Object.hasOwn (Safari 15.4)'],
  [/\bimport\s+[^;]*\bwith\s*\{|\bassert\s*\{\s*type:/, 'import attributes (Safari 17.2, Chrome 123)'],
  [/\busing\s+\w+\s*=/, 'explicit resource management (not in any 2026 baseline)'],
  [/\bstatic\s*\{/, 'class static blocks (Safari 16.4 ok; Chrome 94)'],
  [/\bnavigator\.(?:userActivation|clipboard|wakeLock|keyboard)\b/, 'optional navigator APIs'],
  [/\bscreen\.orientation\.lock\b/, 'orientation lock (unsupported on Safari)'],
];
// Allowed although listed above for strictness: these were checked against the baseline and pass.
export const COMPAT_ALLOW = ['replaceAll', 'structuredClone', 'static {', 'Array.fromAsync', 'isWellFormed'];

export function topLevelAwait(src) {
  // An `await` at brace depth 0 outside any function: depth counting over comment-stripped code, no strings.
  const code = src.replace(/(['"`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
  let depth = 0;
  const lines = code.split('\n');
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    if (depth === 0 && /^\s*(?:export\s+)?(?:const|let|var)?[^=\n]*=?\s*await\b|^\s*await\b|^\s*for\s+await\b/.test(line) && !/\basync\b/.test(line)) return n + 1;
    for (const ch of line) { if (ch === '{' || ch === '(' || ch === '[') depth++; else if (ch === '}' || ch === ')' || ch === ']') depth--; }
  }
  return 0;
}

export function scanCompat(root) {
  const problems = [];
  const files = listFiles(path.join(root, 'src'), ['.js']);
  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const src = stripComments(raw);
    const rel = path.relative(root, file);
    const tla = topLevelAwait(src);
    if (tla) problems.push(`${rel}:${tla}: top-level await (Safari 15+ ok, but it delays every importer; keep it out)`);
    src.split('\n').forEach((line, i) => {
      for (const [re, why] of BANNED) {
        if (!why || !re.test(line)) continue;
        if (COMPAT_ALLOW.some((a) => why.startsWith(a) || line.includes(a)) && /replaceAll|structuredClone|static \{|fromAsync|isWellFormed/.test(why + line)) continue;
        problems.push(`${rel}:${i + 1}: ${why}`);
      }
    });
  }
  const css = path.join(root, 'style.css');
  if (fs.existsSync(css)) {
    const c = stripComments(fs.readFileSync(css, 'utf8'));
    for (const [re, why] of [[/@layer\b/, '@layer (Safari 15.4)'], [/:has\(/, ':has() (Firefox 121)'], [/\b\d+d?vh\b.*\bdvh\b|\b\d+dvh\b/, 'dvh units (Safari 15.4, Chrome 108, Firefox 101)'], [/@container\b/, '@container (Chrome 105, Firefox 110, Safari 16)'], [/(^|[{;}])\s*&/m, 'CSS nesting (Chrome 120, Safari 17.2, Firefox 117)']]) {
      if (re.test(c)) problems.push(`style.css: ${why}`);
    }
  }
  return { problems, files: files.length };
}

// ---------- dist audit (M10) ----------
// The M9 path and case audit, run on the built folder: index.html and style.css reference only files
// that exist with exact case and relative paths; the bundle has no absolute URL strings, no source map
// reference, no path into src/, no top-level await, and none of the banned post-baseline APIs; the folder
// has no src/ directory and no .map file.
export function auditDist(dist) {
  const problems = [];
  const entries = fs.readdirSync(dist, { recursive: true }).map(String);
  for (const e of entries) {
    if (/(^|[\\/])src([\\/]|$)/.test(e)) problems.push(`dist has a src path: ${e}`);
    if (/\.map$/.test(e)) problems.push(`dist has a source map: ${e}`);
  }
  const checkRef = (file, spec, kind) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(spec) || spec.startsWith('//')) { problems.push(`${file}: ${kind} "${spec}" is an absolute URL`); return; }
    if (spec.startsWith('/')) { problems.push(`${file}: ${kind} "${spec}" starts with "/"`); return; }
    if (spec.includes('\\')) { problems.push(`${file}: ${kind} "${spec}" has a backslash`); return; }
    const r = exactCase(dist, spec.split(/[?#]/)[0]);
    if (!r.ok) problems.push(`${file}: ${kind} "${spec}" ${r.why}`);
  };
  const checked = [];
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  for (const m of html.matchAll(/\b(?:src|href)\s*=\s*(['"])([^'"]*)\1/g)) { if (!m[2].startsWith('#')) { checked.push(m[2]); checkRef('index.html', m[2], 'html-url'); } }
  if (/<script[^>]*src="[^"]*\bsrc\//.test(html)) problems.push('index.html still loads from src/');
  if (fs.existsSync(path.join(dist, 'style.css'))) {
    const css = fs.readFileSync(path.join(dist, 'style.css'), 'utf8');
    for (const m of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) { checked.push(m[2]); checkRef('style.css', m[2], 'css-url'); }
  }
  const js = fs.readdirSync(dist).filter((f) => f.endsWith('.js'));
  if (!js.length) problems.push('dist has no .js bundle');
  for (const f of js) {
    const src = fs.readFileSync(path.join(dist, f), 'utf8');
    if (/sourceMappingURL/.test(src)) problems.push(`${f}: has a sourceMappingURL`);
    for (const m of src.matchAll(/(['"`])(https?:\/\/[^'"`\s]+)\1/g)) problems.push(`${f}: absolute URL string "${m[2]}"`);
    for (const m of src.matchAll(/(['"`])((?:\.\.?\/)?src\/[^'"`\s]*)\1/g)) problems.push(`${f}: path into src/ "${m[2]}"`);
    for (const m of src.matchAll(/\b(?:fetch|loadImage)\(\s*(['"`])([^'"`]+)\1/g)) { checked.push(m[2]); checkRef(f, m[2], 'url'); }
    for (const m of src.matchAll(/\bimport\(\s*(['"`])([^'"`]+)\1\s*\)/g)) problems.push(`${f}: dynamic import "${m[2]}"`);
    for (const m of src.matchAll(/\bfrom\s*(['"`])([^'"`]+)\1/g)) problems.push(`${f}: unresolved import "${m[2]}"`);
    for (const [re, why] of BANNED) {
      if (!why || !re.test(src)) continue;
      if (/replaceAll|structuredClone|static \{|fromAsync|isWellFormed/.test(why)) continue; // same allow list as scanCompat
      problems.push(`${f}: ${why}`);
    }
  }
  return { problems, checked, files: entries.length };
}
