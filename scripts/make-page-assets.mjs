// Page assets for the itch.io page (M10). Reproducible: Playwright drives the BUNDLE (dist/) with a
// virtual clock (requestAnimationFrame and performance.now are replaced by a manual stepper) and a
// seeded Math.random, so the same code gives the same images. Output (default release/itch/):
//   cover.png (630x500: a gameplay crop at 2x, the pixel-font title), screenshots/01..06 (960x540),
//   gameplay.gif (480x270, at most 3 MB: itch.io's limit for a GIF cover).
//   node scripts/make-page-assets.mjs [--out release/itch] [--seed 7]
// The scenes use cheats the way the bot does (descend, spawnBoss, teleports); the art is the real render.
import fs from 'node:fs';
import path from 'node:path';
process.env.DUNGEY_DIST = '1';
const { launch, serve, parseArgs, GAME_ORIGIN, root } = await import('./harness-lib.mjs');
const { buildDist } = await import('./build.mjs');
const { rasterText, measureText } = await import('../src/art/font.js');
const { encodeGif } = await import('./gif-lib.mjs');
const { generateFloor } = await import('../src/floorgen.js');
const { floorSeed } = await import('../src/rng.js');
const { styleMap } = await import('../src/roomstyle.js');

const args = parseArgs();
const out = path.resolve(args.out ?? path.join(root, 'release', 'itch'));
const SEED = Number(args.seed ?? 7);
const GIF_LIMIT = 3 * 1024 * 1024;
fs.mkdirSync(path.join(out, 'screenshots'), { recursive: true });
await buildDist();

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
await serve(ctx);

// Virtual time: nothing advances until __tick() runs. Math.random is seeded, so spawns, drops and
// every other roll repeat. Date.now is left alone (only menu notices use it).
const VIRTUAL = (seed) => {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let vt = 1000; let q = [];
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  performance.now = () => vt;
  window.__tick = (n = 1) => { for (let i = 0; i < n; i++) { vt += 1000 / 60; const cbs = q; q = []; for (const cb of cbs) cb(vt); } };
};

async function boot(floorSetup) {
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  await page.addInitScript(VIRTUAL, SEED * 7919 + 1);
  await page.goto(`${GAME_ORIGIN}/?play&unlock=all&seed=${SEED}&shake=0`);
  await page.waitForFunction(() => window.__dungey, null, { polling: 50 });
  const t = (n) => page.evaluate((k) => window.__tick(k), n);
  await t(3);
  const api = {
    page, problems, tick: t,
    setup: (fn, arg) => page.evaluate(fn, arg),
    snap: () => page.evaluate(() => ({ enemies: __dungey.game.enemies.length, pick: !!__dungey.game.pick, floor: __dungey.game.floor, time: __dungey.game.time })),
    // step in 3-tick chunks until the condition holds (or `max` ticks pass), keeping the player alive
    async ticksUntil(cond, max) {
      for (let i = 0; i < max; i += 3) {
        await page.evaluate(() => { __dungey.game.hp = 99; });
        await t(3);
        if (await page.evaluate(cond)) return true;
      }
      console.log('  note: no clean busy frame within the limit; the picture may show a hit flash');
      return false;
    },
    // play for `sec` virtual seconds with the player standing; take card 1 whenever a pick opens
    async play(sec, until) {
      for (let i = 0; i < sec * 10; i++) {
        await page.evaluate(() => { const g = __dungey.game; g.hp = 99; });
        await t(6);
        if ((await api.snap()).pick) { await page.keyboard.press('1'); await t(2); }
        if (until && await page.evaluate(until)) break;
      }
    },
  };
  if (floorSetup) await floorSetup(api);
  return api;
}
// enemies and shots inside the view around the player
const BUSY = () => { const d = __dungey; const n = d.game.enemies.filter((e) => Math.abs(e.x - d.player.x) < 420 && Math.abs(e.y - d.player.y) < 230).length; return n >= 6 && d.game.projectiles.length >= 2 && d.game.iframes <= 0; }; // iframes > 0 would draw the red hurt flash
// Put a crowd round the player on floor tiles (never inside a wall), so the shot shows a fight before anyone lands a hit.
const STAGE = (list) => {
  const d = __dungey; const g = d.game; g.enemies.length = 0; g.spawnCd = 1e9;
  const floor = (x, y) => g.layout.tiles[Math.floor(y / 32)]?.[Math.floor(x / 32)] === '.';
  let placed = 0;
  for (const [dx, dy, type] of list) {
    for (const k of [1, 0.85, 0.7, 1.2, 0.55]) {
      const x = d.player.x + dx * k; const y = d.player.y + dy * k;
      if (floor(x, y) && floor(x + 12, y) && floor(x - 12, y) && floor(x, y + 12) && floor(x, y - 12)) { d.spawnEnemy(x, y, type); placed++; break; }
    }
  }
  g.iframes = 0; g.hp = 99; d.ui.hint.active = false; // no first-run controls box in the shot
  return placed;
};
const CROWD = [[-210, -70, 'chaser'], [230, 90, 'chaser'], [-170, 130, 'swarmer'], [-150, 150, 'swarmer'], [-185, 160, 'swarmer'], [280, -130, 'shooter'], [-300, 40, 'tank'], [60, -190, 'summoner'], [150, 190, 'chaser'], [-90, -150, 'shooter'], [330, 20, 'swarmer'], [310, 40, 'swarmer']];
const aim = (p, x, y) => p.mouse.move(x, y);
const png = (page, file) => page.screenshot({ path: file });
const shots = [];
const shot = async (api, name) => { const f = path.join(out, 'screenshots', name); await png(api.page, f); shots.push(name); return f; };

// ---------- 1. fantasy floor ----------
let fantasyFile; let coverShot = null; let coverPlayer = null; let coverScore = -1;
{
  const g = await boot();
  await g.setup(STAGE, CROWD);
  await aim(g.page, 700, 190);
  await g.ticksUntil(BUSY, 300);
  fantasyFile = await shot(g, '01-fantasy-floor.png');

  // gif: 4 s, every 4th tick (15 fps), player standing, scaled to 480x270 (an exact 2x reduction of 2x pixel art)
  const frames = [];
  for (let i = 0; i < 60; i++) {
    await g.page.evaluate(() => { __dungey.game.hp = 99; });
    await g.tick(4);
    const b64 = await g.page.evaluate(() => {
      const c = document.getElementById('game'); const s = document.createElement('canvas'); s.width = 480; s.height = 270;
      const x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, 480, 270);
      const u = new Uint8Array(x.getImageData(0, 0, 480, 270).data.buffer); let str = '';
      for (let i = 0; i < u.length; i += 0x8000) str += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return btoa(str);
    });
    frames.push(new Uint8ClampedArray(Buffer.from(b64, 'base64')));
  }
  const gif = encodeGif(480, 270, frames, frames.map((_, i) => (i % 3 === 2 ? 6 : 7)));
  if (gif.length > GIF_LIMIT) console.log(`gameplay.gif is ${gif.length} bytes, over the 3 MB limit: not written`);
  else { fs.writeFileSync(path.join(out, 'gameplay.gif'), gif); console.log(`gameplay.gif ${gif.length} bytes, ${frames.length} frames`); }
  if (g.problems.length) console.log('PROBLEMS (fantasy):', g.problems);
  await g.page.close();
}

// ---------- 2. floor 2, the room mix ----------
{
  const g = await boot();
  await g.setup(() => { __dungey.descend(); });
  await g.tick(5);
  // Find, in Node from the same floor data, the floor tile whose 30x17 view holds the most even mix of fantasy and gothic floor
  const layout = generateFloor(floorSeed(SEED, 2));
  const styles = styleMap(layout);
  let best = null;
  for (let ty = 8; ty < layout.height - 8; ty++) {
    for (let tx = 15; tx < layout.width - 15; tx++) {
      if (layout.tiles[ty][tx] !== '.') continue;
      let c0 = 0; let c1 = 0;
      for (let y = ty - 8; y <= ty + 8; y++) for (let x = tx - 15; x < tx + 15; x++) if (layout.tiles[y][x] === '.') { if (styles[y * layout.width + x]) c1++; else c0++; }
      const score = Math.min(c0, c1) - Math.abs(c0 - c1) * 0.2;
      if (c0 + c1 >= 220 && (!best || score > best.score)) best = { tx, ty, score, c0, c1 };
    }
  }
  await g.setup(([x, y]) => { __dungey.player.x = (x + 0.5) * 32; __dungey.player.y = (y + 0.5) * 32; }, [best.tx, best.ty]);
  await g.setup(STAGE, CROWD);
  await aim(g.page, 700, 250);
  await g.ticksUntil(BUSY, 300);
  await shot(g, '02-floor2-mix.png');
  console.log('mix spot', JSON.stringify(best));
  if (g.problems.length) console.log('PROBLEMS (mix):', g.problems);
  await g.page.close();
}

// ---------- 3 and 4. gothic floor and the boss ----------
{
  const g = await boot();
  await g.setup(() => { __dungey.descend(); __dungey.descend(); });
  await g.tick(5);
  await g.setup(STAGE, CROWD);
  await aim(g.page, 260, 300);
  await g.ticksUntil(BUSY, 300);
  await shot(g, '03-gothic-floor.png');
  await g.setup(() => { const d = __dungey; d.game.enemies.length = 0; d.spawnBoss(d.player.x + 150, d.player.y - 30); });
  await aim(g.page, 700, 220);
  await g.tick(70);
  await shot(g, '04-boss.png');
  if (g.problems.length) console.log('PROBLEMS (gothic, boss):', g.problems);
  await g.page.close();
}

// ---------- 5. the pick screen ----------
{
  const g = await boot();
  await aim(g.page, 700, 190);
  await g.play(14);
  await g.setup(() => { __dungey.game.pickQueue.push('boss'); });
  await g.tick(8);
  await shot(g, '05-pick-screen.png');
  if (g.problems.length) console.log('PROBLEMS (pick):', g.problems);
  await g.page.close();
}

// ---------- 6. the Tab map ----------
{
  const g = await boot();
  await g.setup(() => { __dungey.descend(); __dungey.descend(); });
  await g.tick(5);
  const rooms = await g.setup(() => __dungey.game.layout.rooms.map((r) => [r.x + r.w / 2, r.y + r.h / 2]));
  const start = await g.setup(() => [__dungey.player.x, __dungey.player.y]);
  for (const [tx, ty] of rooms.slice(0, Math.ceil(rooms.length * 0.65))) {
    await g.setup(([x, y]) => { __dungey.player.x = (x + 0.5) * 32; __dungey.player.y = (y + 0.5) * 32; }, [tx, ty]);
    await g.tick(4);
  }
  await g.setup(([x, y]) => { __dungey.game.enemies.length = 0; __dungey.player.x = x; __dungey.player.y = y; }, start);
  await g.tick(4);
  await g.page.keyboard.press('Tab');
  await g.tick(4);
  await shot(g, '06-tab-map.png');
  if (g.problems.length) console.log('PROBLEMS (map):', g.problems);
  await g.page.close();
}

// ---------- the cover frame: a tight crowd, no hit flash yet ----------
{
  const g = await boot();
  const TIGHT = [[-120, -40, 'chaser'], [130, 30, 'chaser'], [-90, 90, 'swarmer'], [-70, 100, 'swarmer'], [100, -90, 'swarmer'], [150, 90, 'tank'], [-160, 20, 'chaser'], [10, 130, 'swarmer'], [60, -120, 'shooter']];
  await g.setup(STAGE, TIGHT);
  await aim(g.page, 740, 200);
  for (let i = 0; i < 60; i++) {
    await g.page.evaluate(() => { __dungey.game.hp = 99; });
    await g.tick(2);
    const sc = await g.page.evaluate(() => { const d = __dungey; if (d.game.iframes > 0) return -1; return d.game.enemies.filter((e) => Math.hypot(e.x - d.player.x, e.y - d.player.y) < 130).length * 10 + d.game.projectiles.length; });
    if (sc > coverScore) { coverScore = sc; coverShot = await g.page.screenshot(); coverPlayer = await g.page.evaluate(() => ({ x: __dungey.player.x - __dungey.camera.x, y: __dungey.player.y - __dungey.camera.y })); }
  }
  console.log('cover frame score', coverScore);
  await g.page.close();
}

// ---------- cover: 630x500 ----------
{
  const { x: px, y: py } = coverPlayer;
  // a 315x250 window of the gameplay screenshot (at 2x it fills 630x500 with chunky pixels), centred on the player, lowered so the title sits over the floor
  const cx = Math.max(0, Math.min(778 - 315, Math.round(px - 157))); // stays left of the minimap
  const cy = Math.max(0, Math.min(540 - 250, Math.round(py - 150)));
  const title = rasterText('DUNGEY', 10, [255, 216, 107]);
  const tag = rasterText('A twin-stick dungeon roguelike', 2, [235, 235, 235]);
  const free = rasterText('Free. Plays in your browser.', 2, [255, 216, 107]);
  const page = await ctx.newPage();
  await page.setContent('<canvas id="c" width="630" height="500"></canvas>');
  const src = `data:image/png;base64,${coverShot.toString('base64')}`;
  const dataUrl = await page.evaluate(async ({ src, cx, cy, title, tag, free }) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.getElementById('c'); const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(img, cx, cy, 315, 250, 0, 0, 630, 500);
    const g = x.createLinearGradient(0, 0, 0, 500);
    g.addColorStop(0, 'rgba(6,4,12,0.88)'); g.addColorStop(0.42, 'rgba(6,4,12,0.55)'); g.addColorStop(0.62, 'rgba(6,4,12,0)'); g.addColorStop(0.86, 'rgba(6,4,12,0)'); g.addColorStop(1, 'rgba(6,4,12,0.8)');
    x.fillStyle = g; x.fillRect(0, 0, 630, 500);
    const put = async (r, dx, dy) => { const id = new ImageData(new Uint8ClampedArray(r.data), r.w, r.h); const t = document.createElement('canvas'); t.width = r.w; t.height = r.h; t.getContext('2d').putImageData(id, 0, 0); x.drawImage(t, dx, dy); };
    await put(title, Math.round((630 - title.w) / 2), 46);
    await put(tag, Math.round((630 - tag.w) / 2), 176);
    await put(free, Math.round((630 - free.w) / 2), 450);
    return c.toDataURL('image/png');
  }, { src, cx, cy, title: { data: [...title.data], w: title.w, h: title.h }, tag: { data: [...tag.data], w: tag.w, h: tag.h }, free: { data: [...free.data], w: free.w, h: free.h } });
  fs.writeFileSync(path.join(out, 'cover.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  await page.close();
}
await browser.close();
console.log(`wrote cover.png, ${shots.length} screenshots and gameplay.gif to ${path.relative(root, out)}/`);
