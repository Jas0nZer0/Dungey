// Headless balance simulation: a scripted player plays a whole run with no browser, and the
// result says when and why it died. Used by scripts/sim.mjs (full report) and tests/sim.test.mjs.
//
// The movement and aiming script is the same for every policy, so a policy only differs in
// WHICH CARD IT PICKS. It models a competent but not expert player:
//  - it reacts 10 times a second, not every frame;
//  - it auto-aims at the nearest visible enemy (the boss first when it is close) with a little noise;
//  - it kites: of 16 headings it takes the one that keeps away from enemies and bolts, avoids walls
//    and, once the stairs are open, follows the shortest walk to them; it does not dodge telegraphs
//    on purpose, so it is below a human who reads the tells.
//  - it walks over XP orbs it can see (the orbs are the only way to level up);
// It never uses information a player lacks, except that it knows where the stairs are (a real player
// finds them with the arrow after the boss dies).
import { TILE, STEP, PLAYER_SPEED } from '../src/config.js';
import { player, stepPlayer } from '../src/entities.js';
import {
  game, resetGame, updateGame, choosePick,
} from '../src/game.js';
import { build, cardKey, cardTags } from '../src/build.js';
import { isFloor, mapWidth, mapHeight } from '../src/map.js';
import { distanceField } from '../src/floorgen.js';
import { lineOfSight } from '../src/flowfield.js';
import { createRng } from '../src/rng.js';

// ---------- pick policies: (cards, rng) -> index ----------

const rank = (c, order) => {
  const tags = cardTags(c);
  for (let i = 0; i < order.length; i++) if (tags.includes(order[i])) return order.length - i;
  return 0;
};
const best = (cards, score) => {
  let bi = 0;
  cards.forEach((c, i) => { if (score(c) > score(cards[bi])) bi = i; });
  return bi;
};

export const POLICIES = {
  // Skips every pick: the base weapon and base stats for the whole run. This is the M2/M3 game, the
  // baseline a human playtest reported (it could not keep pace past about minute 5).
  none: () => -1,
  // Uniform random card.
  random: (cards, rng) => rng.int(cards.length),
  // Weapons first, then offence, then utility, then defence. Ties go to the first card.
  'greedy-damage': (cards) => best(cards, (c) => rank(c, ['weapon', 'offense', 'utility', 'defense'])),
  // Defence first, then utility, then offence.
  'greedy-survival': (cards) => best(cards, (c) => rank(c, ['defense', 'utility', 'offense'])),
  // Alternates: offence on even picks, defence on odd picks.
  balanced: (cards) => best(cards, (c) => rank(c, build.picks.length % 2 ? ['defense', 'weapon', 'offense', 'utility'] : ['weapon', 'offense', 'defense', 'utility'])),
};

// "Stack this one card whenever it is offered, otherwise pick at random": `path:power`, `path:w:lance`...
export function pathPolicy(key) {
  return (cards, rng) => {
    const i = cards.findIndex((c) => cardKey(c) === key);
    return i >= 0 ? i : rng.int(cards.length);
  };
}

export function policyByName(name) {
  if (POLICIES[name]) return POLICIES[name];
  if (name.startsWith('path:')) return pathPolicy(name.slice(5));
  throw new Error(`unknown policy ${name}`);
}

// ---------- movement and aim ----------

const HEADINGS = 16;
const dirs = Array.from({ length: HEADINGS }, (_, i) => [Math.cos((i / HEADINGS) * Math.PI * 2), Math.sin((i / HEADINGS) * Math.PI * 2)]);
const tileFloor = (x, y) => isFloor(Math.floor(x / TILE), Math.floor(y / TILE));

let fieldKey = '';
let field = null;
// Shortest-walk field to the stairs, rebuilt once per floor.
function exitField() {
  const key = `${game.seed}:${game.floor}`;
  if (key !== fieldKey) {
    fieldKey = key;
    const e = game.layout.exit;
    field = e ? distanceField(mapWidth, mapHeight, isFloor, e.tx, e.ty) : null;
  }
  return field;
}

// Unit vector towards the stairs along the shortest walk, or null.
function stairsDir() {
  if (!game.exitUnlocked || !game.layout.exit) return null;
  const f = exitField();
  const tx = Math.floor(player.x / TILE);
  const ty = Math.floor(player.y / TILE);
  let bestD = f[tx + ty * mapWidth];
  let bx = 0;
  let by = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const d = f[tx + dx + (ty + dy) * mapWidth];
    if (d >= 0 && d < bestD) { bestD = d; bx = dx; by = dy; }
  }
  // Aim for the centre of the next tile so the body lines up with corridors.
  const gx = (tx + bx + 0.5) * TILE - player.x;
  const gy = (ty + by + 0.5) * TILE - player.y;
  const len = Math.hypot(gx, gy) || 1;
  return [gx / len, gy / len];
}

export const TUNE = { orb: 3, far: 0, density: 0, enemyK: 2400, goalRoom: 1.4 };
let heading = [0, 0];
function chooseHeading() {
  const goal = stairsDir();
  // Weak pull towards the middle of the room the player is in (open ground to circle in).
  let room = null;
  const tx = Math.floor(player.x / TILE);
  const ty = Math.floor(player.y / TILE);
  for (const r of game.layout.rooms) {
    if (tx < r.x || ty < r.y || tx >= r.x + r.w || ty >= r.y + r.h) continue;
    const gx = (r.cx + 0.5) * TILE - player.x;
    const gy = (r.cy + 0.5) * TILE - player.y;
    const len = Math.hypot(gx, gy);
    if (len > 3 * TILE) room = [gx / len, gy / len];
    break;
  }
  // Orbs: head for the nearest one within sight and 320 px (a player sees them and grabs them).
  let orb = null;
  let od = 320;
  for (const o of game.orbs) {
    const d = Math.hypot(o.x - player.x, o.y - player.y);
    if (d < od && lineOfSight(player.x, player.y, o.x, o.y)) { od = d; orb = o; }
  }
  const orbDir = orb ? [(orb.x - player.x) / od, (orb.y - player.y) / od] : null;
  let bestScore = -Infinity;
  let bestDir = heading;
  const near = [];
  for (const e of game.enemies) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < 340) near.push(e);
  }
  for (const [dx, dy] of dirs) {
    let score = 0;
    // Walls: how far this heading runs free (up to 192 px). Short runs are heavily penalised, and
    // long runs are preferred, which keeps the kiter out of corners and dead ends.
    let free = 0;
    while (free < 192 && tileFloor(player.x + dx * (free + 16), player.y + dy * (free + 16))) free += 16;
    score += (free >= 192 ? 0 : free < 40 ? -40 : free < 80 ? -14 : -5) + free / 64;
    if (room) score += TUNE.goalRoom * (dx * room[0] + dy * room[1]);
    const qx = player.x + dx * 80;
    const qy = player.y + dy * 80;
    const fx = player.x + dx * 170;
    const fy = player.y + dy * 170;
    for (const e of near) {
      const d = Math.max(10, Math.hypot(e.x - qx, e.y - qy) - e.w / 2 - 10);
      score -= TUNE.enemyK / (d * d) * (e.contact ?? 1);
      if (TUNE.far || TUNE.density) {
        const df = Math.hypot(e.x - fx, e.y - fy);
        if (TUNE.far) score -= TUNE.far * TUNE.enemyK / (Math.max(20, df - 20) ** 2);
        if (TUNE.density && df < 160) score -= TUNE.density;
      }
    }
    // Bolts: with the player walking this heading, would the bolt pass within a body's width?
    for (const b of game.enemyProjectiles) {
      const rx = b.x - player.x;
      const ry = b.y - player.y;
      if (rx * rx + ry * ry > 360 * 360) continue;
      const vx = b.vx - dx * PLAYER_SPEED * 0.8;
      const vy = b.vy - dy * PLAYER_SPEED * 0.8;
      const vv = vx * vx + vy * vy || 1;
      const tc = -(rx * vx + ry * vy) / vv;
      if (tc < 0 || tc > 0.8) continue;
      const miss = Math.hypot(rx + vx * tc, ry + vy * tc);
      if (miss < b.r + 16) score -= 25 * (1 - miss / (b.r + 16));
    }
    // Telegraphs: stay out of a slam ring and out of a charge lane.
    for (const e of game.enemies) {
      if (!e.tell) continue;
      const ex = e.x;
      const ey = e.y;
      if (e.tell === 'slam' && Math.hypot(ex - qx, ey - qy) < 135) score -= 30;
      if (e.tell === 'charge') {
        const ax = Math.cos(e.aim ?? 0);
        const ay = Math.sin(e.aim ?? 0);
        const along = (qx - ex) * ax + (qy - ey) * ay;
        const lateral = Math.abs(-(qx - ex) * ay + (qy - ey) * ax);
        if (along > -20 && along < 460 && lateral < 44) score -= 30;
      }
    }
    if (orbDir) score += TUNE.orb * (dx * orbDir[0] + dy * orbDir[1]);
    if (goal) score += 4.5 * (dx * goal[0] + dy * goal[1]);
    score += 0.6 * (dx * heading[0] + dy * heading[1]); // inertia, so it does not jitter
    if (score > bestScore) { bestScore = score; bestDir = [dx, dy]; }
  }
  heading = bestDir;
}

function aim(rng) {
  const px = player.x;
  const py = player.y;
  let target = null;
  let bd = Infinity;
  for (const e of game.enemies) {
    let d = Math.hypot(e.x - px, e.y - py);
    if (e === game.boss && d < 450) d -= 200; // the boss is the priority target once it is close
    if (d < bd) { bd = d; target = e; }
  }
  if (!target) return;
  if (bd > 500) return;
  // A target behind a wall is only shot at if nothing visible is close.
  if (!lineOfSight(px, py, target.x, target.y)) {
    let alt = null;
    let ad = Infinity;
    for (const e of game.enemies) {
      const d = Math.hypot(e.x - px, e.y - py);
      if (d < ad && d < 300 && lineOfSight(px, py, e.x, e.y)) { ad = d; alt = e; }
    }
    if (alt) target = alt;
  }
  player.angle = Math.atan2(target.y - py, target.x - px) + (rng.next() - 0.5) * 0.1;
}

// ---------- one run ----------

// Play one run. Returns { time, floor, level, kills, picks, causeOfDeath, survived, maxEnemies }.
// opts: { seed, policy (name or function), maxSeconds = 1800, dt = STEP, reactionTicks = 6 }
export function simulateRun({
  seed, policy = 'random', maxSeconds = 1800, dt = STEP, reactionTicks = 6, onTick = null,
}) {
  const pick = typeof policy === 'function' ? policy : policyByName(policy);
  const worldRng = createRng(seed * 7919 + 1);
  const policyRng = createRng(seed * 104729 + 3);
  resetGame({ seed });
  game.rng = worldRng.next;
  fieldKey = '';
  heading = [0, 0];
  let ticks = 0;
  let maxEnemies = 0;
  let lastHit = '';
  while (game.state === 'playing' && game.time < maxSeconds) {
    if (game.pick) {
      const i = pick(game.pick.options, policyRng);
      if (i < 0) { // skip: drop this pick and everything queued behind it
        game.pick = null;
        game.pickQueue.length = 0;
      } else choosePick(i);
      continue;
    }
    if (ticks % reactionTicks === 0) chooseHeading();
    aim(policyRng);
    stepPlayer(player, heading[0], heading[1], dt, build.stats.moveMul);
    const hp = game.hp;
    updateGame(dt);
    if (game.hp < hp) lastHit = game.enemies.some((e) => Math.abs(e.x - player.x) < (e.w + player.w) / 2 + 2 && Math.abs(e.y - player.y) < (e.h + player.h) / 2 + 2) ? 'contact' : 'ranged';
    ticks++;
    const nonBoss = game.boss ? game.enemies.length - 1 : game.enemies.length; // the boss lives in game.enemies but is not counted against the cap
    if (nonBoss > maxEnemies) maxEnemies = nonBoss;
    if (onTick) onTick(ticks);
  }
  return {
    seed,
    time: game.time,
    survived: game.state === 'playing',
    floor: game.floor,
    level: build.level,
    kills: game.kills,
    picks: [...build.picks],
    synergies: [...build.active],
    cause: lastHit,
    maxEnemies,
  };
}

export const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
