// Combat state and rules: projectiles, chasing enemies, damage, death, restart.
// No DOM access, so tests can run it in Node.
import {
  TILE, ENEMY_FLASH, ENEMY_KNOCKBACK, BULLET_DAMAGE, BULLET_RADIUS,
  SPAWN_MIN_DIST, SPAWN_MAX_DIST, TRANSITION, ARRIVAL_GRACE,
} from './config.js';
import { XP, PICK, SHIELD_IFRAMES } from './build.config.js';
import {
  build, resetBuild, weaponStats, rollOffer, applyCard, addXp,
} from './build.js';
import { DIFFICULTY } from './difficulty.config.js';
import { directorAt, phaseAt } from './director.js';
import { createGrid } from './spatial.js';
import { createFlowField, boxClear } from './flowfield.js';
import { SPAWN_TABLE, ENEMIES, STUCK, bossDef } from './enemies.config.js';
import { currentTheme } from './theme.js';
import {
  makeEnemy, makeBoss, thinkEnemy, resetEnemySerial,
} from './enemies.js';
import { isFloor, mapWidth, mapHeight, map, loadTiles, loadArena, ARENA_SPAWN } from './map.js';
import { shapeLair } from './lair.js';
import { LAIR } from './lair.config.js';
import { generateFloor } from './floorgen.js';
import { floorSeed } from './rng.js';
import { moveBody } from './collision.js';
import { player, syncView } from './entities.js';
import { holdCamera, releaseCamera, resetCamera } from './camera.js';
import { touchesTentacle, tentacleChain, tentacleEnergy, tentacleAnchor } from './tentacles.js';
import { bossPose } from './bossrig.js';
import { emit } from './fx.js';
import { FULL } from './meta.js';
import { EMBERS } from './meta.config.js';

// Render-only effects (sparks, puffs). Capped so a crowd of hits cannot grow the list without bound.
const MAX_EFFECTS = 160;
function addEffect(kind, x, y, r, secs) {
  if (game.effects.length < MAX_EFFECTS) game.effects.push({ kind, x, y, r, t: secs, max: secs });
}

// Rebuilt whenever the map size changes (arena 48x32, floors larger).
let grid = createGrid(mapWidth * TILE, mapHeight * TILE, TILE);
const rebuildGrid = () => { grid = createGrid(mapWidth * TILE, mapHeight * TILE, TILE); };
const nearBuf = [];
const flow = createFlowField(); // one shared BFS from the player's tile (src/flowfield.js)
export { flow };

export const game = {
  state: 'playing', // 'playing' | 'dead' (the run is over: see endReason)
  endReason: null, // null while playing, then 'death' | 'time' (the timer ran out) | 'quit'
  rules: FULL, // run rules from the skill tree (src/meta.js)
  timeLimit: FULL.timeLimit, // s; the run ends here unless rules.overtime
  embers: 0, // earned this run (fractions add up; the bank takes the floor)
  time: 0, // seconds survived this run
  timeOffset: 0, // seconds added to the clock the director reads; an extension or "part 2" can set it
  kills: 0,
  score: 0,
  hp: build.stats.maxHp,
  iframes: 0,
  fireCd: 0, // cooldown of the standard weapon (bolt); other weapons use weaponCd
  weaponCd: {}, // weapon id -> seconds until it fires again
  spawnCd: 1,
  overtimeStarted: false, // the 'overtime' event has fired this run
  transition: null, // a floor change in progress: { phase: 'out' | 'hold' | 'in', t, from, to } or null
  grace: 0, // seconds of arrival grace left (no spawns, no enemy attacks landing)
  projectiles: [], // { x, y, vx, vy, life, damage, pierce, r, color, hit }
  orbs: [], // xp orbs on the floor: { x, y, xp, t } (t = seconds left)
  blades: [], // orbit weapon blades this tick: { x, y, r } (render only)
  bladeAngle: 0,
  pick: null, // the open pick screen: { reason: 'level' | 'boss', options: [card], timeLeft } or null
  pickQueue: [], // reasons of picks waiting to open
  shield: false, // barrier ready to absorb a hit
  shieldT: 0, // barrier recharge progress, 0 to 1
  regenAcc: 0, // fractions of HP from Second Wind
  healAcc: 0, // fractions of HP from Siphon
  enemies: [], // { type, x, y, w, h, vx, vy, hp, maxHp, speed, flash, state, tell, ... } (see src/enemies.js)
  enemyProjectiles: [], // { x, y, vx, vy, life, damage, r } bolts fired by shooters and the boss
  hazards: [], // the boss's lasting dangers on the floor: tides ({ kind: 'tide', ... }) and whirlpools ({ kind: 'whirl', ... })
  effects: [], // short visual events { kind, x, y, r, t, max }, for the renderer only
  boss: null, // the living boss, or null (not in its arena, or already dead)
  arena: null, // while the lair is locked for the boss fight: { rect, doors } or null
  lairFx: null, // render clock for the lair: { doors, rect, ox, oy, t0, landed, endT } from the lock until the gates have risen again, or null
  bossDefeated: false, // true once this floor's boss has died
  stuckLog: [], // the last rescues of stuck enemies: { floor, seed, type, tx, ty, time } (see STUCK)
  stuckCount: 0, // rescues so far this run
  debug: false, // main.js sets it from ?debug; the HUD then shows the rescue count
  mapVersion: 0, // bumps whenever a new map is loaded, so the flow field knows to rebuild
  rng: Math.random, // tests replace this for determinism
  seed: 0, // run seed: with it, every floor of the run can be regenerated
  floor: 1, // floor number within the run, starting at 1
  floorTime: 0, // seconds spent on this floor; resets on descend (the run clock `time` does not)
  exitUnlocked: false, // false until the floor's boss dies ('boss'); once open they stay open
  layout: arenaLayout(), // the current floor: { spawn, exit, enemySpawns, rooms, ... } (exit is null in the arena)
};

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

// Every floor tile of the hand-built arena, used for enemy spawns there.
function arenaLayout() {
  const enemySpawns = [];
  for (let y = 1; y < mapHeight - 1; y++) for (let x = 1; x < mapWidth - 1; x++) if (isFloor(x, y)) enemySpawns.push([x, y]);
  return {
    arena: true, spawn: { ...ARENA_SPAWN }, exit: null, enemySpawns, rooms: [],
  };
}

function placePlayer(spawn) {
  player.x = (spawn.tx + 0.5) * TILE;
  player.y = (spawn.ty + 0.5) * TILE;
  player.vx = 0;
  player.vy = 0;
}

// Build floor n of the current run, load it into the map and put the player at its spawn.
// Only the map, enemies and projectiles change; the clock, score, kills and HP carry over.
function loadFloor(n) {
  game.floor = n;
  game.arena = null;
  game.lairFx = null;
  resetCamera();
  game.layout = shapeLair(generateFloor(floorSeed(game.seed, n))); // the boss room, grown (src/lair.js); the floor itself is floorgen's
  loadTiles(game.layout.tiles);
  rebuildGrid();
  game.floorTime = 0;
  game.exitUnlocked = false;
  placePlayer(game.layout.spawn);
  clearCombat();
  syncView(); // frame the new spawn now, at full black, so the view does not snap when play resumes
}

// Empty the field of everything that fights, and mark the map as new for the flow field.
function clearCombat() {
  game.projectiles.length = 0;
  game.blades.length = 0;
  game.orbs.length = 0;
  game.enemies.length = 0;
  game.enemyProjectiles.length = 0;
  game.hazards.length = 0;
  game.effects.length = 0;
  game.boss = null;
  game.bossDefeated = false;
  game.mapVersion++;
  game.stuckLog.length = 0;
  game.stuckCount = 0;
}

// Unlock the stairs. `why` is 'boss' (the only in-game reason). A boss death calls it.
export function unlockExit(why = 'boss') {
  game.exitUnlocked = why;
}

// Kept for old callers: there is no boss timer any more (T7), the boss waits in its lair.
export function bossTimeLeft() {
  return 0;
}

// The lair trigger: the player's tile inside the lair, LAIR.inset tiles in from its edge.
function playerInLair() {
  const r = game.layout.lair;
  if (!r) return false;
  const tx = Math.floor(player.x / TILE);
  const ty = Math.floor(player.y / TILE);
  const i = LAIR.inset;
  return tx >= r.x + i && tx < r.x + r.w - i && ty >= r.y + i && ty < r.y + r.h - i;
}

// The spot in the lair farthest from the player among its centre and four quarter points: where the boss wakes.
function bossSpot(r) {
  const spots = [[r.cx, r.cy], [r.x + (r.w >> 2), r.cy], [r.x + r.w - 1 - (r.w >> 2), r.cy], [r.cx, r.y + (r.h >> 2)], [r.cx, r.y + r.h - 1 - (r.h >> 2)]];
  let best = spots[0];
  let bestD = -1;
  for (const s of spots) {
    const d = Math.hypot((s[0] + 0.5) * TILE - player.x, (s[1] + 0.5) * TILE - player.y);
    if (d > bestD) { bestD = d; best = s; }
  }
  return best;
}

// The fight starts: every doorway of the lair is walled up, whatever fights outside is dismissed, and the boss wakes.
export function lockLair() {
  const r = game.layout.lair;
  game.arena = { rect: r, doors: r.doors };
  for (const [x, y] of r.doors) map[y][x] = '#';
  game.mapVersion++;
  game.enemies = game.enemies.filter((e) => Math.floor(e.x / TILE) >= r.x && Math.floor(e.x / TILE) < r.x + r.w && Math.floor(e.y / TILE) >= r.y && Math.floor(e.y / TILE) < r.y + r.h);
  game.enemyProjectiles.length = 0;
  game.grace = LAIR.grace;
  const [bx, by] = bossSpot(r);
  spawnBoss((bx + 0.5) * TILE, (by + 0.5) * TILE, bossDef(currentTheme(game.floor)));
  // the gates drop and the room's palette sweeps in from where the player stands; the thump comes when they land (updateGame)
  game.lairFx = { doors: r.doors, rect: r, ox: player.x, oy: player.y, t0: game.time, landed: false, endT: null };
  holdCamera({ x: (r.x + r.w / 2) * TILE, y: (r.y + r.h / 2) * TILE }); // the camera stays on the room, whole, until the boss is down
}

// The boss died: the doorways open again (the walls they were come back as floor).
function unlockLair() {
  const a = game.arena;
  if (!a) return;
  for (const [x, y] of a.doors) map[y][x] = '.';
  const v = game.layout.lair.vault;
  if (v) { // the wall to the stairs chamber opens: dust and a light where the stairs are
    for (const [x, y] of v.passage) game.effects.push({ kind: 'stomp', x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, r: 44, t: 0.9, max: 0.9, a: 0, w: 0, seed: x * 7 + y, def: bossDef(currentTheme(game.floor)) });
    game.effects.push({ kind: 'portal', x: (game.layout.exit.tx + 0.5) * TILE, y: (game.layout.exit.ty + 0.5) * TILE, r: 20, t: 1.3, max: 1.3, a: 0, w: 0, seed: 3, def: bossDef(currentTheme(game.floor)) });
    for (const [x, y] of v.passage) map[y][x] = '.';
  }
  game.arena = null;
  game.mapVersion++;
  if (game.lairFx) game.lairFx.endT = game.time; // the gates rise and the palette lets go
  releaseCamera(); // and the camera eases back to the player
  emit('doorOpen', { x: player.x, y: player.y });
}

// Swap in the next floor at once (the map, spawn point and cleared field). The stairs do not call
// this directly: they call beginDescend(), which fades out, swaps at full black, then fades in.
export function descend() {
  loadFloor(game.floor + 1);
  earnEmbers(EMBERS.perFloor);
  emit('descend');
}

// Start the floor change. Ignored while one is already running, so it cannot be repeated.
export function beginDescend() {
  if (game.transition) return false;
  game.transition = { phase: 'out', t: 0, from: game.floor, to: game.floor + 1 };
  return true;
}

// Fade progress for the renderer: 0 clear, 1 full black.
export function fadeLevel() {
  const tr = game.transition;
  if (!tr) return 0;
  if (tr.phase === 'hold') return 1;
  const len = TRANSITION[tr.phase];
  const k = len > 0 ? Math.min(1, tr.t / len) : 1;
  return tr.phase === 'out' ? k : 1 - k;
}

// Advance the floor change. Nothing else runs meanwhile: no clock, no spawns, no movement.
function updateTransition(dt) {
  let left = dt;
  while (game.transition) {
    const tr = game.transition;
    const len = TRANSITION[tr.phase];
    const step = Math.min(left, Math.max(0, len - tr.t));
    tr.t += step;
    left -= step;
    if (tr.t < len) return;
    if (tr.phase === 'out') {
      descend(); // full black: the style and the map change here
      tr.phase = 'hold';
    } else if (tr.phase === 'hold') tr.phase = 'in';
    else {
      game.transition = null;
      game.grace = ARRIVAL_GRACE;
      return;
    }
    tr.t = 0;
    if (left <= 0) return;
  }
}

// Start a new run. `seed` fixes the layout of every floor (random when omitted).
// `arena: true` loads the hand-built test arena instead of a generated floor.
export function resetGame({ seed = randomSeed(), arena = false, rules = FULL } = {}) {
  resetEnemySerial();
  resetBuild(); // permadeath: nothing of the previous build, XP or pending picks survives
  resetCamera(); // and no camera hold from the last run's boss room
  Object.assign(game, {
    overtimeStarted: false, arena: null, lairFx: null, transition: null, grace: 0, state: 'playing', time: 0, timeOffset: 0, kills: 0, score: 0, hp: build.stats.maxHp, iframes: 0, fireCd: 0, spawnCd: 1,
    rules, timeLimit: rules.timeLimit, endReason: null, embers: 0,
    seed: seed >>> 0, floor: 1, bladeAngle: 0, pick: null, shield: false, shieldT: 0, regenAcc: 0, healAcc: 0,
  });
  game.weaponCd = {};
  game.pickQueue.length = 0;
  if (arena) {
    loadArena();
    rebuildGrid();
    game.layout = arenaLayout();
    game.floorTime = 0;
    game.exitUnlocked = false;
    placePlayer(game.layout.spawn);
    clearCombat();
    syncView();
  } else {
    loadFloor(1);
  }
}

// Past the run timer: only reachable with the Overtime node (otherwise the run has ended).
export function inOvertime() {
  return game.time >= game.timeLimit;
}

// Add embers earned now; past the timer they count overtimeMul times. Kindling applies to all.
function earnEmbers(n) {
  game.embers += n * game.rules.emberMul * (inOvertime() ? EMBERS.overtimeMul : 1);
}

// Seconds left on the run timer (0 once it has run out).
export function timeLeft() {
  return Math.max(0, game.timeLimit - game.time);
}

// End the run. `why` is 'death' | 'time' | 'quit'. Ignored once the run is over.
export function endRun(why) {
  if (game.state !== 'playing') return;
  game.state = 'dead';
  game.endReason = why;
  game.pick = null;
  game.transition = null;
  if (why === 'time') emit('timeup');
}

// Advance the run clock and the per-second score. Returns false when the timer ran out and ended the
// run (never with Overtime: the run then goes on past the timer).
function tickClock(dt) {
  game.time += dt;
  if (!game.rules.overtime && game.time >= game.timeLimit) {
    game.time = game.timeLimit;
    endRun('time');
    return false;
  }
  game.score += DIFFICULTY.score.perSecond * dt;
  return true;
}

// Run clock plus the extension offset. Overtime and the run summary read this.
export function clockTime() {
  return game.time + game.timeOffset;
}

// The time the difficulty director reads: the clock plus DIFFICULTY.floorOffset per floor
// below the first. Deeper floors spawn tougher enemies; the player's stats never change.
export function directorTime() {
  return clockTime() + (game.floor - 1) * DIFFICULTY.floorOffset;
}

// Chaser stats for an enemy spawned at the given director time (seconds).
export function enemyStats(time) {
  const d = directorAt(time);
  return { speed: d.speed, hp: d.hp };
}

// Add an enemy of `type` (default chaser) at (x, y). Its HP and speed are the director's
// numbers for the current time, scaled by the type's multipliers (src/enemies.config.js).
export function spawnEnemy(x, y, type = 'chaser') {
  const e = makeEnemy(type, x, y, enemyStats(directorTime()));
  game.enemies.push(e);
  return e;
}

// Add the floor's boss at (x, y). It roars for a moment, then hunts the player.
export function spawnBoss(x, y, def) {
  const e = makeBoss(x, y, enemyStats(directorTime()), def);
  game.enemies.push(e);
  game.boss = e;
  emit('bossroar', { x, y });
  return e;
}

// End-of-run numbers for the summary screen.
export function runSummary() {
  const over = Math.max(0, clockTime() - DIFFICULTY.softCap);
  return {
    time: game.time,
    kills: game.kills,
    score: Math.floor(game.score),
    embers: Math.floor(game.embers),
    endReason: game.endReason,
    reachedOvertime: over > 0,
    overtime: Math.min(over, game.time),
  };
}

const ring = [];

// Pick a spawn point from the floor's list (open tiles away from the player's start room)
// in a ring around the player: at least SPAWN_MIN_DIST and at most SPAWN_MAX_DIST away, so
// enemies on a large floor arrive in seconds. If no point lies in the ring, any point at
// least SPAWN_MIN_DIST away will do.
function trySpawn(room) {
  const points = game.layout.enemySpawns;
  ring.length = 0;
  let far = -1;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot((points[i][0] + 0.5) * TILE - player.x, (points[i][1] + 0.5) * TILE - player.y);
    if (d < SPAWN_MIN_DIST) continue;
    if (d <= SPAWN_MAX_DIST) ring.push(i);
    else far = i;
  }
  const pick = ring.length ? ring[Math.floor(game.rng() * ring.length)] : far;
  if (pick < 0) return;
  const t = directorTime();
  let total = 0;
  for (const row of SPAWN_TABLE) if (row.from <= t) total += row.weight;
  let roll = game.rng() * total;
  let kind = SPAWN_TABLE[0];
  for (const row of SPAWN_TABLE) {
    if (row.from > t) continue;
    kind = row;
    roll -= row.weight;
    if (roll < 0) break;
  }
  const cx = (points[pick][0] + 0.5) * TILE;
  const cy = (points[pick][1] + 0.5) * TILE;
  const n = Math.max(1, Math.min(kind.pack, room));
  for (let i = 0; i < n; i++) {
    // A pack spreads in a small ring; spawn tiles have all eight neighbours open, so it fits.
    const a = (i / n) * Math.PI * 2;
    const r = n > 1 ? 9 : 0;
    spawnEnemy(cx + Math.cos(a) * r, cy + Math.sin(a) * r, kind.type);
  }
}

// Fire one volley of a projectile weapon along the aim direction. The cooldown restarts even if
// the muzzle sits inside a wall (nothing is spawned then).
function fireProjectiles(w) {
  const x0 = player.x + Math.cos(player.angle) * 14;
  const y0 = player.y + Math.sin(player.angle) * 14;
  if (!isFloor(Math.floor(x0 / TILE), Math.floor(y0 / TILE))) return;
  for (let i = 0; i < w.count; i++) {
    const a = player.angle + (i - (w.count - 1) / 2) * w.spread;
    game.projectiles.push({
      x: x0, y: y0, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, life: w.life,
      damage: w.damage, pierce: w.pierce, r: w.radius, color: w.color, hit: null,
    });
  }
  emit('shoot', { color: w.color });
}

// Count down every owned weapon and fire the ones that are ready. The bolt keeps its cooldown in
// game.fireCd (M2); the others use game.weaponCd. The orbit weapon has no cooldown (updateBlades).
function fireWeapons(dt) {
  game.fireCd = Math.max(0, game.fireCd - dt);
  for (const id of build.weapons) {
    const w = weaponStats(id);
    if (w.kind !== 'projectile') continue;
    if (id === 'bolt') {
      if (game.fireCd > 0) continue;
      game.fireCd = w.interval;
    } else {
      const cd = Math.max(0, (game.weaponCd[id] ?? 0) - dt);
      game.weaponCd[id] = cd;
      if (cd > 0) continue;
      game.weaponCd[id] = w.interval;
    }
    fireProjectiles(w);
  }
}

// One hit on an enemy: crit roll, damage, flash, knockback along (dx, dy). The boss ignores it
// while invulnerable. Used by bullets and blades.
function damageEnemy(e, dmg, dx, dy) {
  if (e.invuln) return;
  const st = build.stats;
  if (st.critChance > 0 && game.rng() < st.critChance) dmg *= st.critMul;
  e.hp -= dmg;
  e.flash = ENEMY_FLASH;
  addEffect('spark', e.x, e.y, 10, 0.16);
  emit('hit', { x: e.x, y: e.y, boss: e === game.boss });
  const k = ENEMY_KNOCKBACK * e.knock * st.knockMul;
  if (k > 0) {
    const len = Math.hypot(dx, dy) || 1;
    moveBody(e, (dx / len) * k, (dy / len) * k);
  }
}

const hitBuf = [];

function updateProjectiles(dt) {
  const list = game.projectiles;
  grid.build(game.enemies);
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    // Projectiles pushed in by hand (tests) may lack the weapon fields: they act as a base bolt.
    b.damage ??= BULLET_DAMAGE;
    b.r ??= BULLET_RADIUS;
    b.pierce ??= 0;
    let dead = b.life <= 0 || !isFloor(Math.floor(b.x / TILE), Math.floor(b.y / TILE));
    if (!dead) {
      // Overlapping enemies among the nearby candidates, lowest index first, so the outcome does
      // not depend on the grid's order. The cell is one tile, so a body up to 30 px wide is found
      // from its centre as long as the bullet radius is at most MAX_BULLET_RADIUS.
      hitBuf.length = 0;
      for (const j of grid.near(b.x, b.y, nearBuf)) {
        const e = game.enemies[j];
        if (e.def?.hurt) continue; // a boss with a hurtbox is tested below, where its body is
        const half = e.w / 2 + b.r;
        if (Math.abs(e.x - b.x) < half && Math.abs(e.y - b.y) < half) hitBuf.push(j);
      }
      hitBuf.sort((p, q) => p - q);
      for (const j of hitBuf) {
        const e = game.enemies[j];
        if (b.hit && b.hit.includes(e)) continue; // a piercing shot hits each enemy once
        damageEnemy(e, b.damage, b.vx, b.vy);
        if (b.pierce > 0) (b.hit ??= []).push(e);
        if (b.pierce-- <= 0) {
          dead = true;
          break;
        }
      }
      const B = game.boss;
      if (!dead && B?.def?.hurt && !(b.hit && b.hit.includes(B))) {
        if (bossBodyHit(B, b.x, b.y, b.r)) {
          damageEnemy(B, b.damage, b.vx, b.vy);
          if (b.pierce > 0) (b.hit ??= []).push(B);
          if (b.pierce-- <= 0) dead = true;
        } else {
          const ti = tentacleHit(B, b.x, b.y, b.r);
          if (ti >= 0 && !(b.hit && b.hit.includes(B.tentacles[ti]))) {
            damageTentacle(B, ti, b.damage);
            if (b.pierce > 0) (b.hit ??= []).push(B.tentacles[ti]);
            if (b.pierce-- <= 0) dead = true;
          }
        }
      }
    }
    if (dead) list.splice(i, 1);
  }
}

// ---- a boss with a hurtbox (def.hurt) is hit where its body is drawn, not where it stands: the box is lifted by `dy`. Bosses with tentacles
// (def.tentacle) also have each tentacle as a target of its own, with its own hit points; a shot that touches one hurts only that tentacle.
const tentScratch = [];
function bossBodyHit(e, x, y, r) {
  const h = e.def.hurt;
  return Math.abs(e.x - x) < h.w / 2 + r && Math.abs(e.y + h.dy - y) < h.h / 2 + r;
}
function bossRise(e) { return e?.def?.tentacle ? e.def.tentacle.originDy + bossPose(e, game.time).lift * 2 : 0; } // how far above the floor her tentacles are rooted
function tentacleHit(e, x, y, r) { // the index of the first living tentacle the shot touches, or -1
  if (!e.tentacles) return -1;
  const pose = bossPose(e, game.time);
  const lift = pose.lift * 2;
  const energy = tentacleEnergy(e, pose);
  const lash = game.effects.find((f) => f.kind === 'lashHit') ?? null; // a stretched tentacle is hit where it is drawn
  for (let i = 0; i < e.tentacles.length; i++) if (e.tentacles[i].alive && touchesTentacle(e, i, x, y, r, game.time, lift, energy, tentScratch, tentacleAnchor(e, pose), lash)) return i;
  return -1;
}
function damageTentacle(e, i, dmg) {
  const t = e.tentacles[i];
  t.hp -= dmg;
  t.flash = 0.14;
  const pose = bossPose(e, game.time);
  const pts = (tentacleChain(e, i, game.time, pose.lift * 2, tentacleEnergy(e, pose), tentScratch, tentacleAnchor(e, pose), game.effects.find((f) => f.kind === 'lashHit') ?? null), tentScratch);
  const mid = tentScratch[Math.floor(tentScratch.length * 0.6)];
  emit('hit', { x: mid.x, y: mid.y, boss: true });
  addEffect('spark', mid.x, mid.y, 10, 0.16);
  if (t.hp <= 0) { // shot off
    t.alive = false;
    game.score += 5;
    game.effects.push({ kind: 'sever', x: mid.x, y: mid.y, r: 46, t: 0.7, max: 0.7, a: 0, w: 0, seed: i * 13 + 5, def: e.def });
    emit('kill', { x: mid.x, y: mid.y, type: 'tentacle', big: false });
  }
}

// Orbit weapon: blades circle the player and cut enemies they touch, each enemy at most once per
// hitCd seconds. Uses the same spatial hash as bullets, so the cost is blades x nearby enemies.
function updateBlades(dt) {
  game.blades.length = 0;
  if (!build.weapons.includes('orbit')) return;
  const w = weaponStats('orbit');
  game.bladeAngle += w.spin * dt;
  for (let k = 0; k < w.blades; k++) {
    const a = game.bladeAngle + (k / w.blades) * Math.PI * 2;
    const bx = player.x + Math.cos(a) * w.radius;
    const by = player.y + Math.sin(a) * w.radius;
    game.blades.push({ x: bx, y: by, r: w.size, color: w.color });
    for (const j of grid.near(bx, by, nearBuf)) {
      const e = game.enemies[j];
      if (e.def?.hurt) continue; // a boss with a hurtbox is tested below
      const half = e.w / 2 + w.size;
      if (Math.abs(e.x - bx) >= half || Math.abs(e.y - by) >= half) continue;
      if (game.time - (e.bladeAt ?? -1e9) < w.hitCd) continue;
      e.bladeAt = game.time;
      damageEnemy(e, w.damage, bx - player.x, by - player.y);
    }
    const B = game.boss;
    if (B?.def?.hurt) { // a boss with a hurtbox: the blade cuts its body, or a tentacle, once per hitCd each
      if (bossBodyHit(B, bx, by, w.size)) {
        if (game.time - (B.bladeAt ?? -1e9) >= w.hitCd) { B.bladeAt = game.time; damageEnemy(B, w.damage, bx - player.x, by - player.y); }
      } else {
        const ti = tentacleHit(B, bx, by, w.size);
        if (ti >= 0 && game.time - (B.tentacles[ti].bladeAt ?? -1e9) >= w.hitCd) { B.tentacles[ti].bladeAt = game.time; damageTentacle(B, ti, w.damage); }
      }
    }
  }
}

// Remove dead enemies: kills, score, an XP orb, Siphon healing, and the boss reward. Minions of a summoner or boss give no XP, so they cannot be farmed.
function reapDead() {
  const sc = DIFFICULTY.score;
  const mult = phaseAt(clockTime()) === 'overtime' ? sc.overtimeMultiplier : 1;
  const alive = [];
  for (const e of game.enemies) {
    if (e.hp > 0) {
      alive.push(e);
      continue;
    }
    game.kills++;
    addEffect('puff', e.x, e.y, e.w, 0.36);
    emit('kill', { x: e.x, y: e.y, type: e.type, big: e.w >= 22 });
    game.score += sc.perEnemyHp * e.maxHp * mult;
    if (e.owner) e.owner.minions = Math.max(0, e.owner.minions - 1);
    else {
      dropOrb(e.x, e.y, XP.byType[e.type] ?? 1);
      earnEmbers(e === game.boss ? EMBERS.boss : (EMBERS.perKill[e.type] ?? 1));
    }
    const st = build.stats;
    if (st.healPerKill > 0) {
      game.healAcc += st.healPerKill;
      if (game.healAcc >= 1) {
        game.healAcc -= 1;
        game.hp = Math.min(st.maxHp, game.hp + 1);
      }
    }
    if (e === game.boss) {
      game.boss = null;
      game.bossDefeated = true;
      game.effects.push({ kind: 'bossdeath', x: e.x, y: e.y, r: e.def ? 150 : 90, t: e.def ? 1.7 : 0.6, max: e.def ? 1.7 : 0.6, seed: 5, def: e.def });
      emit('bossdeath', { x: e.x, y: e.y });
      if (!game.exitUnlocked) unlockExit('boss');
      unlockLair();
      game.hazards.length = 0; // the water goes with her
      game.pickQueue.push('boss'); // the boss reward: an upgrade choice
    }
  }
  game.enemies = alive;
}

// ---------- xp orbs ----------

// Leave an orb of `xp` at (x, y). Past the cap the oldest orb merges into this one.
function dropOrb(x, y, xp) {
  if (xp <= 0) return;
  const orb = { x, y, xp, t: XP.orb.life };
  emit('orbdrop', { x, y, xp });
  game.orbs.push(orb);
  if (game.orbs.length > XP.orb.max) orb.xp += game.orbs.shift().xp;
}

// Age orbs, and collect any the player touches. Collecting adds xp (which can queue a level-up).
function updateOrbs(dt) {
  const list = game.orbs;
  const r2 = XP.orb.pickupRadius ** 2;
  const pull2 = (game.rules?.pullRadius ?? 0) ** 2; // Magnet; without it orbs only come by touch
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    o.t -= dt;
    if (o.t <= 0) continue;
    const dx = player.x - o.x;
    const dy = player.y - o.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > r2 && d2 <= pull2) { // drift towards the player, but never into a wall
      const d = Math.sqrt(d2);
      const step = Math.min(d, XP.orb.pullSpeed * dt);
      const nx = o.x + (dx / d) * step;
      const ny = o.y + (dy / d) * step;
      if (isFloor(Math.floor(nx / TILE), Math.floor(ny / TILE))) {
        o.x = nx;
        o.y = ny;
      }
    }
    if ((o.x - player.x) ** 2 + (o.y - player.y) ** 2 <= r2) {
      const levels = addXp(o.xp);
      for (let k = 0; k < levels; k++) game.pickQueue.push('level');
      emit(levels > 0 ? 'levelup' : 'pickup', { xp: o.xp });
      continue;
    }
    list[w++] = o;
  }
  list.length = w;
}

// ---------- pick screen ----------

// Open the next queued pick, if none is open. A pick with no cards left to offer is dropped.
function openPick() {
  while (!game.pick && game.pickQueue.length) {
    const reason = game.pickQueue.shift();
    const options = rollOffer(game.rng, PICK.options);
    if (options.length) {
      game.pick = { reason, options, timeLeft: PICK.timeLimit };
      emit('pickopen', { reason });
    }
  }
}

// Take card `index` of the open pick (the keys 1 to 3). Returns false when there is no such card.
export function choosePick(index) {
  const p = game.pick;
  if (!p || !p.options[index]) return false;
  const heal = applyCard(p.options[index]);
  game.hp = Math.min(build.stats.maxHp, game.hp + heal);
  game.pick = null;
  emit('pickchoose', { index });
  openPick();
  return true;
}

// While a pick is open everything is frozen: the world (enemies, spawns, bullets, floor timer) and,
// since 0.2.0, the run clock, the run timer and the per-second score too (owner decision: with runs as
// short as 20 s a pick must not eat the run). Stalling still gains nothing, and the first card is
// taken when the pick's own time limit runs out.
function updatePick(dt) {
  game.pick.timeLeft -= dt;
  if (game.pick.timeLeft <= 0) choosePick(0);
}

// Second Wind and Barrier tick with the world.
function updateSustain(dt) {
  const st = build.stats;
  if (st.regenRate > 0) {
    game.regenAcc = Math.min(1, game.regenAcc + st.regenRate * dt);
    if (game.regenAcc >= 1 && game.hp < st.maxHp) {
      game.regenAcc -= 1;
      game.hp++;
    }
  }
  if (st.shieldRate > 0 && !game.shield) {
    game.shieldT += st.shieldRate * dt;
    if (game.shieldT >= 1) {
      game.shield = true;
      game.shieldT = 0;
    }
  }
}

// ---------- enemies ----------

// The player takes damage unless still invulnerable from the last hit.
function hurtPlayer(dmg) {
  if (game.iframes > 0 || game.state !== 'playing' || game.grace > 0) return false; // arrival grace: attacks are dropped, not queued
  if (game.shield) { // Barrier absorbs the whole hit
    game.shield = false;
    game.shieldT = 0;
    game.iframes = SHIELD_IFRAMES;
    emit('shield');
    return true;
  }
  game.hp -= dmg;
  game.iframes = build.stats.iframes;
  if (game.hp <= 0) { game.state = 'dead'; game.endReason = 'death'; }
  emit(game.state === 'dead' ? 'death' : 'hurt', { dmg });
  return true;
}

function shootBolt(x, y, angle, speed, damage, life, r, style, wob) {
  if (game.grace > 0) return;
  emit('ebolt');
  game.enemyProjectiles.push({
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, damage, r, style, wob, t: 0, bx: x, by: y,
  });
}

// Add a minion (a summoner's or the boss's) at a free spot near (x, y). Returns it, or null
// when the hard enemy cap is reached.
function spawnMinion(type, x, y) {
  if (game.enemies.length >= DIFFICULTY.enemyCap.max) return null;
  const size = ENEMIES[type].size;
  if (!boxClear(x, y, size)) return null;
  return spawnEnemy(x, y, type);
}

let fxSeed = 1;
const aiCtx = {
  game, player, flow, hurt: hurtPlayer, spawn: spawnMinion, shoot: shootBolt, hazard: (h) => { game.hazards.push(h); },
  effect: (kind, x, y, r, secs, a = 0, w = 0) => {
    game.effects.push({ kind, x, y, r, t: secs, max: secs, a, w, seed: fxSeed++, def: game.boss?.def }); // render-only; the seed only shapes the sparks
    if (kind === 'slam' || kind === 'sweep' || kind === 'slamHit' || kind === 'sweepHit' || kind === 'crash' || kind === 'splash') emit('slam', { x, y }); // the sweep lands with the slam's thump
    if (kind === 'roar') emit('bossroar', { x, y });
  },
};

function updateEnemies(dt) {
  const list = game.enemies;
  if (list.length) {
    // One BFS from the player's tile, only when the tile (or the map) changed.
    flow.update(mapWidth, mapHeight, Math.floor(player.x / TILE), Math.floor(player.y / TILE), game.mapVersion);
  }
  for (const e of list) thinkEnemy(e, aiCtx, dt);
  // Push overlapping enemies apart so a crowd spreads instead of stacking.
  // The grid limits each enemy to its neighbours, so the cost grows with n, not n^2.
  grid.build(list);
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.type === 'boss') continue; // too heavy to shove
    for (const j of grid.near(a.x, a.y, nearBuf)) {
      if (j <= i) continue;
      const b = list[j];
      if (b.type === 'boss' || a.unstick > 0 || b.unstick > 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const sep = (a.w + b.w) / 2;
      if (Math.abs(dx) >= sep || Math.abs(dy) >= sep) continue;
      const d = Math.hypot(dx, dy) || 1;
      const push = (sep - d) * 0.5 * 0.2;
      a.vx -= (dx / d) * push / dt;
      a.vy -= (dy / d) * push / dt;
      b.vx += (dx / d) * push / dt;
      b.vy += (dy / d) * push / dt;
    }
  }
  for (const e of list) {
    const ix = e.x;
    const iy = e.y;
    const intended = Math.hypot(e.vx, e.vy) * dt;
    moveBody(e, e.vx * dt, e.vy * dt);
    watchStuck(e, intended, Math.hypot(e.x - ix, e.y - iy), dt);
  }
}

// Track how long an enemy has been trying to walk without getting anywhere, and rescue it.
function watchStuck(e, intended, moved, dt) {
  const walking = e.state === 'move' || e.state === 'walk';
  if (!walking || e.unstick > 0 || intended < 0.5 * e.speed * dt || moved >= STUCK.ratio * intended) {
    e.stuckT = Math.max(0, e.stuckT - 2 * dt);
    return;
  }
  e.stuckT += dt;
  if (e.stuckT < STUCK.time) return;
  // Touching another enemy looks like a crowd jam, which usually clears by itself, so wait
  // longer before rescuing: three times as long. A body pinned alone is rescued at once.
  if (e.stuckT < STUCK.time * 3) {
    for (const j of grid.near(e.x, e.y, nearBuf)) {
      const o = game.enemies[j];
      if (o !== e && Math.abs(o.x - e.x) < (o.w + e.w) / 2 + 4 && Math.abs(o.y - e.y) < (o.h + e.h) / 2 + 4) return;
    }
  }
  e.stuckT = 0;
  e.unstick = STUCK.recover;
  game.stuckCount++;
  game.stuckLog.push({
    floor: game.floor, seed: game.seed, type: e.type, tx: Math.floor(e.x / TILE), ty: Math.floor(e.y / TILE), time: +game.time.toFixed(1),
  });
  if (game.stuckLog.length > 20) game.stuckLog.shift();
}

function touchesPlayer(e) {
  return Math.abs(e.x - player.x) < (e.w + player.w) / 2
    && Math.abs(e.y - player.y) < (e.h + player.h) / 2;
}

function updateEnemyProjectiles(dt) {
  const list = game.enemyProjectiles;
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i];
    if (b.wob) { // a wobbling bolt (an eel) runs along its line and swings from side to side across it
      b.t += dt;
      b.bx += b.vx * dt;
      b.by += b.vy * dt;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const off = b.wob.amp * Math.sin(b.wob.freq * b.t + b.wob.phase);
      b.x = b.bx - (b.vy / sp) * off;
      b.y = b.by + (b.vx / sp) * off;
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    b.life -= dt;
    let dead = b.life <= 0 || !isFloor(Math.floor(b.x / TILE), Math.floor(b.y / TILE));
    if (!dead && Math.abs(b.x - player.x) < player.w / 2 + b.r && Math.abs(b.y - player.y) < player.h / 2 + b.r) {
      hurtPlayer(b.damage); // a bolt that lands during invulnerability is spent for nothing
      dead = true;
    }
    if (dead) list.splice(i, 1);
  }
}

function updateEffects(dt) {
  const list = game.effects;
  for (let i = list.length - 1; i >= 0; i--) {
    list[i].t -= dt;
    if (list[i].t <= 0) list.splice(i, 1);
  }
}

// The boss's lasting dangers. A tide is a band of water crossing the room: it hurts once if the player is in it and not wholly inside one of its
// gaps. A whirlpool pulls the player toward its middle (up to `pull` px/s, more the closer, walls still stop them) and hurts in its core.
function updateHazards(dt) {
  const list = game.hazards;
  if (game.boss?.tentacles) for (const t of game.boss.tentacles) t.flash = Math.max(0, t.flash - dt);
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    h.t += dt;
    if (h.kind === 'tide') {
      if (h.delay > 0) { h.delay -= dt; continue; }
      h.pos += h.dir * h.speed * dt;
      if (h.dir > 0 ? h.pos - h.thick > h.e1 : h.pos + h.thick < h.e1) { list.splice(i, 1); continue; }
      if (h.hit) continue;
      const lo = h.dir > 0 ? h.pos - h.thick : h.pos;
      const hi = lo + h.thick;
      const along = h.axis === 'x' ? player.x : player.y;
      const across = h.axis === 'x' ? player.y : player.x;
      const half = player.w / 2;
      if (along + half <= lo || along - half >= hi) continue;
      if (h.gaps.some(([a, b]) => across - half >= a && across + half <= b)) continue; // standing wholly in a gap
      if (hurtPlayer(h.damage)) h.hit = true;
    } else if (h.kind === 'lash') {
      // a tentacle lash: when its delay is up the tentacles slam down along `n` evenly spaced strips; the player is hit if inside one (once)
      if (h.delay > 0) { h.delay -= dt; if (h.delay > 0) continue; }
      const gap = (Math.PI * 2) / h.n;
      const dx = player.x - h.x;
      const dy = player.y - h.y;
      for (let k = 0; k < h.n; k++) {
        const a = h.base + k * gap;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const along = dx * ux + dy * uy;
        const across = Math.abs(dx * uy - dy * ux);
        if (along > -10 && along < h.length + 10 && across <= h.width / 2 + player.w / 2) { hurtPlayer(h.damage); break; }
      }
      game.effects.push({ kind: 'lashHit', x: h.x, y: h.y, r: h.length, t: 0.85, max: 0.85, a: h.base, w: h.width, n: h.n, seed: Math.floor(h.base * 100) + h.n, def: game.boss?.def, rise: bossRise(game.boss) });
      emit('slam', { x: h.x, y: h.y });
      list.splice(i, 1);
    } else if (h.kind === 'hand') {
      // a grave hand: marked by its circle until `delay` is up, then it bursts out and hurts what stands in the circle (once); it lingers `linger` s, then sinks away
      if (h.delay > 0) { h.delay -= dt; if (h.delay > 0) continue; h.t = 0; }
      if (!h.fired) {
        h.fired = true;
        emit('slam', { x: h.x, y: h.y });
      }
      if (h.t >= h.erupt && !h.hit) { // the hand is up: it grabs
        h.hit = true;
        if (Math.hypot(player.x - h.x, player.y - h.y) <= h.r + player.w / 2) hurtPlayer(h.damage);
      }
      if (h.t >= h.erupt + h.linger) list.splice(i, 1);
    } else if (h.kind === 'cloud') {
      // a spore bomb: in the air until `delay` is up, then a cloud of poison that hurts the player every `tick` s while they stand in it
      if (h.delay > 0) { h.delay -= dt; if (h.delay > 0) continue; h.t = 0; }
      if (!h.fired) { h.fired = true; emit('slam', { x: h.x, y: h.y }); }
      h.life -= dt;
      if (h.life <= 0) { list.splice(i, 1); continue; }
      h.tickT = Math.max(0, h.tickT - dt);
      if (h.t > 0.4 && h.tickT <= 0 && Math.hypot(player.x - h.x, player.y - h.y) <= h.r + player.w / 4) { hurtPlayer(h.damage); h.tickT = h.tick; }
    } else if (h.kind === 'root') {
      // a root: waits for the wave, breaks the floor `erupt` s later (and hurts whoever stands on it, once), stands and sinks away
      if (h.delay > 0) { h.delay -= dt; if (h.delay > 0) continue; h.t = 0; }
      if (!h.fired) { h.fired = true; if ((h.seed & 3) === 0) emit('slam', { x: h.x, y: h.y }); }
      if (h.t >= h.erupt && !h.hit) { h.hit = true; if (Math.hypot(player.x - h.x, player.y - h.y) <= h.r + player.w / 2) hurtPlayer(h.damage); }
      if (h.t >= h.erupt + h.linger) list.splice(i, 1);
    } else if (h.kind === 'whirl') {
      h.life -= dt;
      if (h.life <= 0) { list.splice(i, 1); continue; }
      if (h.t < 0.6) continue; // opening
      const dx = h.x - player.x;
      const dy = h.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d < h.pullR && d > 1) {
        const s = h.pull * (1 - d / h.pullR) * dt;
        moveBody(player, (dx / d) * s, (dy / d) * s);
      }
      if (d < h.core) hurtPlayer(h.damage);
    }
  }
}

function updateDamage(dt) {
  game.iframes = Math.max(0, game.iframes - dt);
  updateEnemyProjectiles(dt);
  updateEffects(dt);
  if (game.iframes > 0) return;
  let dmg = 0;
  for (const e of game.enemies) if (e.contact > dmg && touchesPlayer(e)) dmg = e.contact;
  if (dmg > 0) hurtPlayer(dmg);
}

// One tick of combat. Call after the player has moved and aimed. Every owned weapon fires on its
// own along player.angle (see src/weapons.config.js). Weapons that need a button press (special
// attacks) are not built yet; add them as separate actions with their own key, not here.
export function updateGame(dt) {
  if (game.state !== 'playing') return;
  if (game.transition) {
    updateTransition(dt);
    return;
  }
  if (game.pick) {
    updatePick(dt);
    return;
  }
  if (!tickClock(dt)) return;
  game.floorTime += dt;
  const lf = game.lairFx;
  if (lf) {
    if (!lf.landed && game.time >= lf.t0 + LAIR.doorClose) {
      lf.landed = true;
      emit('slam', { x: lf.ox, y: lf.oy }); // the gates land
    }
    if (lf.endT !== null && game.time >= lf.endT + LAIR.release) game.lairFx = null;
  }
  if (!game.overtimeStarted && clockTime() >= DIFFICULTY.softCap) { // once per run, the tick overtime begins
    game.overtimeStarted = true;
    emit('overtime');
  }
  // The lair: walking into the boss room seals its doorways and wakes the boss. Nothing spawns on a timer.
  if (!game.arena && !game.bossDefeated && game.layout.lair && playerInLair()) lockLair();
  const exit = game.layout.exit;
  if (exit && game.exitUnlocked && Math.floor(player.x / TILE) === exit.tx && Math.floor(player.y / TILE) === exit.ty) {
    beginDescend();
    return;
  }
  fireWeapons(dt);
  updateProjectiles(dt);
  updateBlades(dt);
  reapDead();
  updateOrbs(dt);
  updateSustain(dt);
  if (game.grace <= 0 && !game.arena) game.spawnCd -= dt; // the spawn clock waits out the grace; it is off in the arena
  if (game.grace <= 0 && !game.arena && game.spawnCd <= 0) {
    const dir = directorAt(directorTime());
    game.spawnCd += dir.spawnInterval;
    for (let i = 0; i < dir.spawnBatch && game.enemies.length < dir.cap; i++) trySpawn(dir.cap - game.enemies.length);
  }
  updateEnemies(dt);
  updateHazards(dt);
  updateDamage(dt);
  if (game.grace > 0) game.grace = Math.max(0, game.grace - dt); // after this tick's spawns and attacks were held
  if (game.state === 'playing') openPick();
}
