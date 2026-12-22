// Enemy types and their behaviour states. Pure of the DOM; game.js calls thinkEnemy() once per
// enemy per tick, then handles separation and movement. Every ground enemy reaches the player
// through the shared flow field (src/flowfield.js), so walls and cover never stop one.
//
// An enemy is { type, x, y, w, h, vx, vy, hp, maxHp, speed, flash, contact, knock, state,
// stateT, cd, tell, tellMax, aim, ... }. `state` is the behaviour state, `stateT` the seconds left
// in it, `tell` the name of the attack being telegraphed (null when none) and `tellMax` its
// total windup, so a renderer can draw progress. An attack never deals damage during its tell.
import { ENEMIES, BOSS, MAX_WALK_SPEED, FLOW } from './enemies.config.js';
import { TILE } from './config.js';
import { lineOfSight, waypoint, boxClear } from './flowfield.js';
import { aliveCount, tentacleSpeed } from './tentacles.js';

const MODE_HOLD = 0.4; // s a ranged unit keeps its retreat, chase or hold mode before it may switch
const AIM_LOCK = 0.2; // s before a windup ends at which the aim stops tracking the player
let serial = 0; // staggers waypoint refreshes across enemies
// A new run restarts the count, so one run seed always plays out the same way (the balance sim relies on it).
export function resetEnemySerial() {
  serial = 0;
}

// ---------- construction ----------

// `base` is the director's { speed, hp } for the spawn time. The type only scales it.
export function makeEnemy(type, x, y, base) {
  const T = ENEMIES[type];
  if (!T) throw new Error(`unknown enemy type ${type}`);
  const hp = Math.max(1, Math.round(base.hp * T.hpMul));
  const speed = Math.min(base.speed * T.speedMul, MAX_WALK_SPEED);
  const n = serial++;
  const e = {
    type, x, y, w: T.size, h: T.size, vx: 0, vy: 0, hp, maxHp: hp, speed, flash: 0,
    contact: T.contact, knock: T.knock,
    state: 'move', stateT: 0, cd: 0, tell: null, tellMax: 0, aim: 0,
    wpT: n % FLOW.repath, wpx: x, wpy: y, phase: (n * 2.399) % (Math.PI * 2),
    owner: null, minions: 0, invuln: false, stuckT: 0, unstick: 0, mode: 'chase', modeT: 0, cornered: false,
  };
  if (type === 'shooter' || type === 'tank') e.cd = T.cooldown * 0.5;
  if (type === 'summoner') e.cd = T.cooldown * 0.5;
  return e;
}

export function makeBoss(x, y, base, def = BOSS) {
  const hp = Math.round(def.hpBase + def.hpPerDirectorHp * base.hp);
  const n = serial++;
  const tc = def.tentacle;
  const th = tc ? Math.round(tc.hp + tc.hpPerDirectorHp * base.hp) : 0;
  return {
    tentacles: tc ? Array.from({ length: tc.count }, () => ({ hp: th, max: th, alive: true, flash: 0 })) : null,
    type: 'boss', x, y, w: def.size, h: def.size, vx: 0, vy: 0, hp, maxHp: hp, speed: def.speed, flash: 0,
    contact: def.contact, knock: def.knock, def,
    state: 'wake', stateT: def.wakeTime, cd: 0, tell: 'wake', tellMax: def.wakeTime, aim: 0, attack: null, atkIdx: 0,
    wpT: n % FLOW.repath, wpx: x, wpy: y, phase: 1, owner: null, minions: 0, invuln: false, stuckT: 0, unstick: 0,
    mode: 'hold', modeT: 0, cornered: false, // for a boss that keeps its distance (def.keep)
  };
}

// ---------- helpers ----------

// Set the velocity toward (tx, ty). With `dt`, never overshoot: the last step lands on the point.
function walkTo(e, tx, ty, speed, dt = 0) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) { e.vx = 0; e.vy = 0; return; }
  const sp = dt > 0 ? Math.min(speed, len / dt) : speed;
  e.vx = (dx / len) * sp;
  e.vy = (dy / len) * sp;
}

const wp = { x: 0, y: 0 };
const rescue = { tx: 0, ty: 0 };

// Walk toward the player along the flow field.
function chase(e, ctx, speed, dt) {
  const { player, flow } = ctx;
  if (--e.wpT <= 0 || Math.hypot(e.wpx - e.x, e.wpy - e.y) < 3) {
    e.wpT = FLOW.repath;
    if (waypoint(flow, e, player.x, player.y, wp)) {
      e.wpx = wp.x;
      e.wpy = wp.y;
    } else {
      e.wpx = player.x; // on an unreachable tile: walk straight and let wall sliding sort it out
      e.wpy = player.y;
    }
  }
  walkTo(e, e.wpx, e.wpy, speed, dt);
}

// Back away from the player along open floor: step to the neighbouring tile centre that is
// farthest from the player by flow-field distance. Walking straight away pins a body against
// the first wall it meets; this follows the floor instead. In a dead end or corner (no
// neighbour is farther) it is cornered: retreat() returns false and keepRange latches `cornered`.
const NX = [1, -1, 0, 0, 1, 1, -1, -1];
const NY = [0, 0, 1, -1, 1, -1, 1, -1];
function retreat(e, ctx, dt) {
  const { flow } = ctx;
  const tx = Math.floor(e.x / TILE);
  const ty = Math.floor(e.y / TILE);
  let best = flow.at(tx, ty);
  let bx = -1;
  let by = -1;
  for (let k = 0; k < 8; k++) {
    const nx = tx + NX[k];
    const ny = ty + NY[k];
    const nd = flow.at(nx, ny);
    if (nd <= best) continue;
    if (k >= 4 && (flow.at(tx + NX[k], ty) < 0 || flow.at(tx, ty + NY[k]) < 0)) continue; // no corner cutting
    best = nd;
    bx = nx;
    by = ny;
  }
  if (bx < 0) { e.vx = 0; e.vy = 0; return false; }
  walkTo(e, (bx + 0.5) * TILE, (by + 0.5) * TILE, e.speed, dt);
  return true;
}

// Hold a band of distance from the player: close in beyond keepMax or without line of sight,
// back off inside keepMin, stand still between.
function keepRange(e, ctx, T, dt) {
  const { player } = ctx;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy);
  const los = lineOfSight(e.x, e.y, player.x, player.y);
  e.los = los;
  // A unit with `cornerClose` that has nowhere left to back into closes in instead of standing and
  // firing: it latches `cornered`, chases until the player is clearly out of its keepMin band
  // (cornerRelease x keepMin, a wide hysteresis so it cannot flip back and shake), then resumes.
  if (e.cornered && d > T.keepMin * T.cornerRelease) e.cornered = false;
  let want = 'hold';
  if (e.cornered) want = 'chase';
  else if (los && d < T.keepMin) want = 'retreat';
  else if (!los || d > T.keepMax) want = 'chase';
  // Commit to a mode for MODE_HOLD seconds. At a corner edge, line of sight flips every tick;
  // without this a unit retreats on sight, chases on no sight, and shakes on the spot.
  e.modeT -= dt;
  if (want !== e.mode && e.modeT <= 0) {
    e.mode = want;
    e.modeT = MODE_HOLD;
  }
  if (e.mode === 'retreat') {
    if (!retreat(e, ctx, dt) && T.cornerClose) { e.cornered = true; e.mode = 'chase'; e.modeT = MODE_HOLD; }
  } else if (e.mode === 'chase') chase(e, ctx, e.speed, dt);
  else { e.vx = 0; e.vy = 0; }
  return { d, los };
}

function startWindup(e, name, time, ctx) {
  e.state = 'windup';
  e.stateT = time;
  e.tell = name;
  e.tellMax = time;
  e.aim = Math.atan2(ctx.player.y - e.y, ctx.player.x - e.x);
}

// While winding up, keep aiming at the player until the last AIM_LOCK seconds.
function trackAim(e, ctx) {
  if (e.stateT > AIM_LOCK) e.aim = Math.atan2(ctx.player.y - e.y, ctx.player.x - e.x);
}

function endTell(e) {
  e.tell = null;
  e.tellMax = 0;
}

// Drop `count` minions in a ring around e, as many as the owner's cap and open floor allow.
function summonMinions(e, ctx, type, count, maxMinions) {
  let made = 0;
  for (let i = 0; i < count && e.minions < maxMinions; i++) {
    const a = (i / count) * Math.PI * 2 + e.phase;
    const ring = e.type === 'boss' ? e.w / 2 + 22 : 24;
    const m = ctx.spawn(type, e.x + Math.cos(a) * ring, e.y + Math.sin(a) * ring)
      ?? (e.type === 'boss' ? ctx.spawn(type, e.x + Math.cos(a) * (ring + 44), e.y + Math.sin(a) * (ring + 44)) : null); // a second ring when the first is blocked
    if (!m) continue;
    if (e.type === 'boss') ctx.effect('portal', m.x, m.y, 20, 0.7); // each squire arrives in a column of light
    m.owner = e;
    e.minions++;
    made++;
  }
  return made;
}

// ---------- per-type behaviour ----------

function thinkChaser(e, ctx, dt) {
  chase(e, ctx, e.speed, dt);
}

function thinkSwarmer(e, ctx, dt) {
  chase(e, ctx, e.speed, dt);
  const T = ENEMIES.swarmer;
  // Weave sideways across the line of travel.
  const len = Math.hypot(e.vx, e.vy);
  if (len > 1e-6) {
    const w = Math.sin(ctx.game.time * T.wobbleHz * Math.PI * 2 + e.phase) * T.wobble * e.speed;
    const ux = e.vx / len;
    const uy = e.vy / len;
    e.vx += -uy * w;
    e.vy += ux * w;
  }
}

function thinkShooter(e, ctx, dt) {
  const T = ENEMIES.shooter;
  e.cd -= dt;
  if (e.state === 'windup') {
    e.vx = 0;
    e.vy = 0;
    trackAim(e, ctx);
    e.stateT -= dt;
    if (e.stateT <= 0) {
      ctx.shoot(e.x, e.y, e.aim, T.boltSpeed, T.boltDamage, T.boltLife, T.boltRadius);
      e.state = 'move';
      e.cd = T.cooldown;
      endTell(e);
    }
    return;
  }
  const { d, los } = keepRange(e, ctx, T, dt);
  // Cornered and closing in: inside meleeRange it fights with contact damage only, no point-blank bolts.
  if (e.cornered && d < T.meleeRange) return;
  if (e.cd <= 0 && los && d <= T.keepMax + 60) startWindup(e, 'shot', T.windup, ctx);
}

function thinkTank(e, ctx, dt) {
  const T = ENEMIES.tank;
  e.cd -= dt;
  switch (e.state) {
    case 'windup':
      e.vx = 0;
      e.vy = 0;
      trackAim(e, ctx);
      e.stateT -= dt;
      if (e.stateT <= 0) { e.state = 'charge'; e.stateT = T.chargeTime; endTell(e); }
      break;
    case 'charge':
      e.vx = Math.cos(e.aim) * T.chargeSpeed;
      e.vy = Math.sin(e.aim) * T.chargeSpeed;
      e.stateT -= dt;
      if (e.stateT <= 0) { e.state = 'recover'; e.stateT = T.recover; }
      break;
    case 'recover':
      e.vx = 0;
      e.vy = 0;
      e.stateT -= dt;
      if (e.stateT <= 0) { e.state = 'move'; e.cd = T.cooldown; }
      break;
    default: {
      chase(e, ctx, e.speed, dt);
      const d = Math.hypot(ctx.player.x - e.x, ctx.player.y - e.y);
      if (e.cd <= 0 && d <= T.chargeRange && lineOfSight(e.x, e.y, ctx.player.x, ctx.player.y)) {
        startWindup(e, 'charge', T.windup, ctx);
      }
    }
  }
}

function thinkSummoner(e, ctx, dt) {
  const T = ENEMIES.summoner;
  e.cd -= dt;
  if (e.state === 'windup') {
    e.vx = 0;
    e.vy = 0;
    e.stateT -= dt;
    if (e.stateT <= 0) {
      summonMinions(e, ctx, T.minion, T.count, T.maxMinions);
      e.state = 'move';
      e.cd = T.cooldown;
      endTell(e);
    }
    return;
  }
  keepRange(e, ctx, T, dt);
  if (e.cd <= 0 && e.minions < T.maxMinions) startWindup(e, 'summon', T.windup, ctx);
}

// ---------- boss ----------
// A boss runs in up to three phases (src/enemies.config.js BOSSES): its health falls below `phase2At`, then `phase3At`
// of the maximum. Per-phase numbers are arrays [phase 1, 2, 3]; the old walking boss (BOSS) has two phases and falls back.

const perPhase = (B, e, key, legacy) => {
  const list = B[key];
  if (list) return list[Math.min(e.phase, list.length) - 1];
  return legacy(B, e);
};
const bossSpeed = (e) => { const B = e.def ?? BOSS; return perPhase(B, e, 'speeds', (b, x) => (x.phase >= 2 ? b.phase2Speed : b.speed)) * tentacleSpeed(e); }; // fewer tentacles, slower
const bossThink = (e) => { const B = e.def ?? BOSS; return perPhase(B, e, 'thinks', (b, x) => (x.phase >= 2 ? b.phase2ThinkTime : b.thinkTime)); };
const bossList = (e) => { const B = e.def ?? BOSS; return perPhase(B, e, 'attacks', (b, x) => (x.phase >= 2 ? b.phase2Attacks : b.phase1Attacks)); };

function pickBossAttack(e, ctx) {
  const B = e.def ?? BOSS;
  const list = bossList(e);
  const d = Math.hypot(ctx.player.x - e.x, ctx.player.y - e.y);
  for (let i = 0; i < list.length; i++) {
    const name = list[(e.atkIdx + i) % list.length];
    if ((name === 'slam' || name === 'sweep') && d > B[name].range) continue;
    if (!B[name]) continue; // an attack this boss does not have
    if ((name === 'lash' || name === 'slam') && e.tentacles && !aliveCount(e)) continue; // her tentacle attacks need tentacles
    if (name === 'summon' && e.minions >= B.summon.maxMinions) continue;
    e.atkIdx = (e.atkIdx + i + 1) % list.length;
    return name;
  }
  // Nothing fits (for example only slam is left and the player is far): an attack with no range limit always works.
  const noArms = e.tentacles && !aliveCount(e);
  return list.find((n) => B[n] && !B[n].range && !(n === 'summon' && e.minions >= B.summon.maxMinions) && !(noArms && (n === 'lash' || n === 'slam'))) ?? (B.fan ? 'fan' : list.find((n) => !(noArms && (n === 'lash' || n === 'slam'))) ?? list[0]);
}

// The wave timer: the boss calls squires on a clock (a gap per phase), besides any summon in its attack list.
function waveDue(e) {
  const B = e.def ?? BOSS;
  return !!B.waveEvery && e.waveT <= 0 && e.minions < B.summon.maxMinions;
}

// How far a body of the boss's size can run along its aim before it meets a wall or an object (px, up to CHARGE_REACH): where a charge
// would end if nothing else stopped it. The telegraph is drawn to this point.
const CHARGE_REACH = 900;
export function chargeReach(e) {
  const ux = Math.cos(e.aim);
  const uy = Math.sin(e.aim);
  let d = 0;
  while (d < CHARGE_REACH && boxClear(e.x + ux * (d + 8), e.y + uy * (d + 8), e.w)) d += 8;
  return d;
}

// ---- the Sea Hag's attacks: what each one will cover is worked out when its windup starts (`e.plan`), drawn by the telegraph and then used as is
const TAU2 = Math.PI * 2;
function h01(a, b) { // a stable pseudo-random number in [0, 1), so the same boss in the same place always plans the same
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const byPhase = (list, e) => list[Math.min(e.phase, list.length) - 1];

// A wall of water crossing the lair from one side, with gaps to stand in.
function planTide(e, ctx, B) {
  const L = ctx.game.layout.lair;
  if (!L) return;
  const n = (e.atkN = (e.atkN ?? 0) + 1);
  const T = B.tide;
  const side = Math.floor(h01(n, 11) * 4);
  const axis = side < 2 ? 'x' : 'y';
  const dir = side % 2 === 0 ? 1 : -1;
  const x0 = L.x * TILE;
  const x1 = (L.x + L.w) * TILE;
  const y0 = L.y * TILE;
  const y1 = (L.y + L.h) * TILE;
  const from = axis === 'x' ? y0 : x0;
  const to = axis === 'x' ? y1 : x1;
  const a0 = axis === 'x' ? x0 : y0;
  const a1 = axis === 'x' ? x1 : y1;
  const bands = [];
  for (let b = 0; b < byPhase(T.bands, e); b++) {
    const count = byPhase(T.gaps, e);
    const w = byPhase(T.gapW, e);
    const slice = (to - from) / count;
    const gaps = [];
    for (let i = 0; i < count; i++) {
      const lo = from + slice * i + w / 2 + 12;
      const hi = from + slice * (i + 1) - w / 2 - 12;
      const c = lo + (hi - lo) * h01(n * 7 + b, 31 + i);
      gaps.push([c - w / 2, c + w / 2]);
    }
    bands.push({ gaps, delay: b * T.bandDelay });
  }
  e.plan = { kind: 'tide', axis, dir, from, to, e0: dir > 0 ? a0 : a1, e1: dir > 0 ? a1 : a0, thick: T.thick, speed: T.speed, damage: T.damage, bands };
}

// Whirlpools: the first opens where the player stands, the others round them, kept apart and inside the room.
function planWhirl(e, ctx, B) {
  const L = ctx.game.layout.lair;
  if (!L) return;
  const n = (e.atkN = (e.atkN ?? 0) + 1);
  const m = 70;
  const cx = (v) => Math.max(L.x * TILE + m, Math.min((L.x + L.w) * TILE - m, v));
  const cy = (v) => Math.max(L.y * TILE + m, Math.min((L.y + L.h) * TILE - m, v));
  const spots = [{ x: cx(ctx.player.x), y: cy(ctx.player.y) }];
  const count = byPhase(B.whirl.count, e);
  for (let i = 1; i < count; i++) {
    let pick = null;
    for (let t = 0; t < 8 && !(pick && pick.ok); t++) {
      const a = h01(n * 13 + i, 50 + t) * TAU2;
      const r = 120 + 130 * h01(n * 17 + i, 80 + t);
      const s = { x: cx(ctx.player.x + Math.cos(a) * r), y: cy(ctx.player.y + Math.sin(a) * r) };
      s.ok = spots.every((o) => Math.hypot(o.x - s.x, o.y - s.y) >= 110);
      if (!pick || s.ok) pick = s;
    }
    spots.push({ x: pick.x, y: pick.y });
  }
  e.plan = { kind: 'whirl', spots, pullR: B.whirl.pullR, core: B.whirl.core };
}

// Grave hands: the first circle is under the player, the rest scatter round them, kept apart and inside the room.
function planHands(e, ctx, B) {
  const L = ctx.game.layout.lair;
  if (!L) return;
  const n = (e.atkN = (e.atkN ?? 0) + 1);
  const H = B.hands;
  const m = 60;
  const cx = (v) => Math.max(L.x * TILE + m, Math.min((L.x + L.w) * TILE - m, v));
  const cy = (v) => Math.max(L.y * TILE + m, Math.min((L.y + L.h) * TILE - m, v));
  const spots = [{ x: cx(ctx.player.x), y: cy(ctx.player.y) }];
  const count = byPhase(H.count, e);
  for (let i = 1; i < count; i++) {
    let pick = null;
    for (let t = 0; t < 8 && !(pick && pick.ok); t++) {
      const a = h01(n * 19 + i, 60 + t) * TAU2;
      const r = 70 + 150 * h01(n * 23 + i, 90 + t);
      const s = { x: cx(ctx.player.x + Math.cos(a) * r), y: cy(ctx.player.y + Math.sin(a) * r) };
      s.ok = spots.every((o) => Math.hypot(o.x - s.x, o.y - s.y) >= H.radius * 1.7);
      if (!pick || s.ok) pick = s;
    }
    spots.push({ x: pick.x, y: pick.y });
  }
  e.plan = { kind: 'hands', spots, radius: H.radius, stagger: H.stagger };
}

// Spore bombs: the first lands where the player stands, the others round them, kept apart and inside the room.
function planSpores(e, ctx, B) {
  const L = ctx.game.layout.lair;
  if (!L) return;
  const n = (e.atkN = (e.atkN ?? 0) + 1);
  const S = B.spores;
  const m = S.radius + 14;
  const cx = (v) => Math.max(L.x * TILE + m, Math.min((L.x + L.w) * TILE - m, v));
  const cy = (v) => Math.max(L.y * TILE + m, Math.min((L.y + L.h) * TILE - m, v));
  const spots = [{ x: cx(ctx.player.x), y: cy(ctx.player.y) }];
  const count = byPhase(S.count, e);
  for (let i = 1; i < count; i++) {
    let pick = null;
    for (let t = 0; t < 8 && !(pick && pick.ok); t++) {
      const a = h01(n * 37 + i, 130 + t) * TAU2;
      const r = 90 + 170 * h01(n * 41 + i, 150 + t);
      const s = { x: cx(ctx.player.x + Math.cos(a) * r), y: cy(ctx.player.y + Math.sin(a) * r) };
      s.ok = spots.every((o) => Math.hypot(o.x - s.x, o.y - s.y) >= S.radius * 1.6);
      if (!pick || s.ok) pick = s;
    }
    spots.push({ x: pick.x, y: pick.y });
  }
  e.plan = { kind: 'spores', spots, radius: S.radius };
}

// Roots: evenly spaced rays from her, turned so the player starts in the gap between two; each root point is a spot along a ray with the time the wave reaches it.
function planRoots(e, ctx, B) {
  const R = B.roots;
  const n = byPhase(R.rays, e);
  const base = Math.atan2(ctx.player.y - e.y, ctx.player.x - e.x) + Math.PI / n;
  const points = [];
  for (let k = 0; k < n; k++) {
    const a = base + (k / n) * TAU2;
    for (let d = R.start, j = 0; d <= R.length; d += R.gap, j++) points.push({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, delay: j * R.delay, ray: k });
  }
  e.plan = { kind: 'roots', n, base, start: R.start, length: R.length, radius: R.radius, points };
}

// Where the lich will reappear: inside the room, clear of walls, between minDist and maxDist from the player and well away from where he is.
function planBlink(e, ctx, B) {
  const L = ctx.game.layout.lair;
  if (!L) return;
  const n = (e.atkN = (e.atkN ?? 0) + 1);
  const K = B.blink;
  const m = 80;
  let best = null;
  for (let t = 0; t < 14; t++) {
    const x = L.x * TILE + m + (L.w * TILE - 2 * m) * h01(n * 29 + t, 110);
    const y = L.y * TILE + m + (L.h * TILE - 2 * m) * h01(n * 31 + t, 120);
    const dp = Math.hypot(x - ctx.player.x, y - ctx.player.y);
    const de = Math.hypot(x - e.x, y - e.y);
    if (dp < K.minDist || dp > K.maxDist || de < 140 || !boxClear(x, y, e.w)) continue;
    best = { x, y };
    break;
  }
  e.plan = { kind: 'blink', x: best ? best.x : e.x, y: best ? best.y : e.y, from: { x: e.x, y: e.y } };
}

function planAttack(e, ctx, B) {
  e.plan = null;
  if (e.attack === 'tide') planTide(e, ctx, B);
  else if (e.attack === 'whirl') planWhirl(e, ctx, B);
  else if (e.attack === 'hands') planHands(e, ctx, B);
  else if (e.attack === 'blink') planBlink(e, ctx, B);
  else if (e.attack === 'spores') planSpores(e, ctx, B);
  else if (e.attack === 'roots') planRoots(e, ctx, B);
}

// Bolts in one volley (a row of the wall).
// How many rays the tentacle lash throws: one per tentacle she still has, up to the phase's number.
export const lashRays = (e, B) => { const n = B.lash.rays[Math.min(e.phase, B.lash.rays.length) - 1]; return e.tentacles ? Math.min(n, aliveCount(e)) : n; };

export const fanBolts = (B, phase) => (phase >= 3 ? B.fan.phase3Bolts ?? B.fan.phase2Bolts : phase === 2 ? B.fan.phase2Bolts : B.fan.bolts);

function fireFan(e, ctx, B) {
  const n = fanBolts(B, e.phase);
  const rows = e.phase >= 3 ? (B.fan.rows3 ?? 1) : e.phase === 2 ? (B.fan.rows2 ?? 1) : 1;
  for (let r = 0; r < rows; r++) { // later rows are slower and offset by half a gap: a wall with moving holes
    const step = n === 1 ? 0 : B.fan.spread / (n - 1);
    for (let i = 0; i < n; i++) {
      const a = e.aim + B.fan.spread * (n === 1 ? 0 : i / (n - 1) - 0.5) + (r % 2 ? step / 2 : 0);
      ctx.shoot(e.x, e.y, a, B.fan.boltSpeed * (1 - 0.24 * r), B.fan.boltDamage, B.fan.boltLife, B.fan.boltRadius, 'quarrel');
    }
  }
}

function resolveBossAttack(e, ctx) {
  const { player } = ctx;
  const B = e.def ?? BOSS;
  switch (e.attack) {
    case 'slam': {
      ctx.effect('slamHit', e.x, e.y, B.slam.radius, 0.9);
      const d = Math.hypot(player.x - e.x, player.y - e.y);
      if (d <= B.slam.radius) ctx.hurt(B.slam.damage);
      if (B.slam.ring && e.phase >= 2) { // the shockwave: a ring of bolts leaves the slam, with one gap in it
        const n = e.tentacles ? Math.max(3, Math.round(B.slam.ring * aliveCount(e) / e.tentacles.length)) : B.slam.ring; // fewer tentacles, fewer bolts
        for (let i = 0; i < n; i++) if (i !== 0) ctx.shoot(e.x, e.y, e.aim + (i / n) * Math.PI * 2, B.slam.ringSpeed, 1, 2.5, 4, 'orb');
      }
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.slam.recover;
      break;
    }
    case 'sweep': {
      ctx.effect('sweepHit', e.x, e.y, B.sweep.radius, 0.7, e.aim, B.sweep.arc);
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      let da = Math.atan2(dy, dx) - e.aim;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.hypot(dx, dy) <= B.sweep.radius + player.w / 2 && Math.abs(da) <= B.sweep.arc / 2) ctx.hurt(B.sweep.damage);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.sweep.recover;
      break;
    }
    case 'fan':
      fireFan(e, ctx, B);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.fan.recover;
      break;
    case 'tide': {
      const pl = e.plan;
      if (pl) for (const band of pl.bands) ctx.hazard({ kind: 'tide', axis: pl.axis, dir: pl.dir, from: pl.from, to: pl.to, e0: pl.e0, e1: pl.e1, pos: pl.e0, thick: pl.thick, speed: pl.speed, damage: pl.damage, gaps: band.gaps, delay: band.delay, hit: false, t: 0 });
      ctx.effect('splash', e.x, e.y, e.w * 1.4, 0.8);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.tide.recover;
      break;
    }
    case 'whirl': {
      const pl = e.plan;
      if (pl) for (const s of pl.spots) ctx.hazard({ kind: 'whirl', x: s.x, y: s.y, pullR: B.whirl.pullR, core: B.whirl.core, life: B.whirl.life, pull: B.whirl.pull, damage: B.whirl.damage, t: 0 });
      ctx.effect('splash', e.x, e.y, e.w * 1.4, 0.8);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.whirl.recover;
      break;
    }
    case 'lash': { // the tentacles lash out along the rays the telegraph showed; from phase 2 they sweep again, turned half a gap
      const Lh = B.lash;
      const n = lashRays(e, B);
      if (n < 1) { e.state = 'recover'; e.stateT = 0.3; break; } // nothing left to lash with
      const gap = TAU2 / n;
      const base = e.aim + gap / 2; // the player stands in a gap when it lands
      const strike = (turn, delay) => ctx.hazard({ kind: 'lash', x: e.x, y: e.y, n, base: base + turn, width: Lh.width, length: Lh.length, damage: Lh.damage, delay, hit: false, t: 0, fired: false });
      strike(0, 0);
      const again = byPhase(Lh.again, e);
      if (again) strike(gap / 2, again);
      ctx.effect('splash', e.x, e.y, e.w * 1.6, 0.8);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = Lh.recover + again;
      break;
    }
    case 'eel': {
      const E = B.eel;
      const n = byPhase(E.count, e);
      for (let i = 0; i < n; i++) {
        const a = e.aim + E.spread * (n === 1 ? 0 : i / (n - 1) - 0.5);
        ctx.shoot(e.x, e.y, a, E.speed, E.damage, E.life, E.r, 'eel', { amp: E.amp, freq: E.freq, phase: (i % 2) * Math.PI });
      }
      ctx.effect('splash', e.x, e.y, e.w, 0.6);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = E.recover;
      break;
    }
    case 'souls': { // a fan of soul wisps that weave across their line
      const S = B.souls;
      const n = byPhase(S.count, e);
      for (let i = 0; i < n; i++) {
        const a = e.aim + S.spread * (n === 1 ? 0 : i / (n - 1) - 0.5);
        ctx.shoot(e.x, e.y, a, S.speed, S.damage, S.life, S.r, 'soul', { amp: S.amp, freq: S.freq, phase: (i % 2) * Math.PI });
      }
      ctx.effect('soulBurst', e.x, e.y - 70, e.w, 0.6);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = S.recover;
      break;
    }
    case 'hands': { // the circles that were marked open: a hand bursts from each, one after the other
      const pl = e.plan;
      const H = B.hands;
      if (pl) pl.spots.forEach((s, i) => ctx.hazard({ kind: 'hand', x: s.x, y: s.y, r: H.radius, delay: i * H.stagger, erupt: H.erupt, linger: H.linger, damage: H.damage, t: 0, fired: false, hit: false, seed: i * 7 + 3 }));
      ctx.effect('soulBurst', e.x, e.y - 70, e.w, 0.6);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = H.recover;
      break;
    }
    case 'nova': { // rings of bone-bolts, each with gaps, the later ones slower and turned half a step
      const N = B.nova;
      const rings = byPhase(N.rings, e);
      const per = N.bolts / N.gaps;
      for (let r = 0; r < rings; r++) {
        for (let i = 0; i < N.bolts; i++) {
          if (i % per === 0) continue; // a gap
          ctx.shoot(e.x, e.y, e.aim + ((i + (r % 2 ? 0.5 : 0)) / N.bolts) * TAU2, N.speed * (1 - N.slower * r), N.damage, N.life, N.r, 'soul');
        }
      }
      ctx.effect('soulBurst', e.x, e.y - 70, e.w * 1.6, 0.8);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = N.recover;
      break;
    }
    case 'spores': { // the bombs land on the marked spots one after the other and burst into poison
      const pl = e.plan;
      const S = B.spores;
      if (pl) pl.spots.forEach((s, i) => ctx.hazard({ kind: 'cloud', x: s.x, y: s.y, r: S.radius, delay: S.flight + i * S.stagger, flight: S.flight, from: { x: e.x, y: e.y - 60 }, life: S.life, tick: S.tick, tickT: 0, damage: S.damage, t: 0, fired: false, seed: i * 11 + 5 }));
      ctx.effect('sporeBurst', e.x, e.y - 60, e.w * 0.7, 0.6);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = S.recover;
      break;
    }
    case 'roots': { // the wave runs out along the rays the telegraph showed
      const pl = e.plan;
      const R = B.roots;
      if (pl) for (const q of pl.points) ctx.hazard({ kind: 'root', x: q.x, y: q.y, r: R.radius, delay: q.delay, erupt: R.erupt, linger: R.linger, damage: R.damage, t: 0, fired: false, hit: false, seed: Math.round(q.x * 3 + q.y) });
      ctx.effect('sporeBurst', e.x, e.y, e.w * 0.6, 0.5);
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = R.recover;
      break;
    }
    case 'blink': { // he is gone in smoke and returns where the telegraph marked
      const pl = e.plan;
      if (pl && boxClear(pl.x, pl.y, e.w)) {
        ctx.effect('blinkOut', e.x, e.y - 70, e.w, 0.8);
        e.x = pl.x;
        e.y = pl.y;
        e.vx = 0;
        e.vy = 0;
        ctx.effect('blinkIn', e.x, e.y - 70, e.w, 0.8);
      }
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.blink.recover;
      break;
    }
    case 'charge':
      e.state = 'attack';
      e.stateT = B.charge.maxTime ?? B.charge.time; // a failsafe: the charge really ends on the player or a wall
      e.chargeBlocked = 0;
      e.lastX = e.x;
      e.lastY = e.y;
      break;
    case 'summon':
      summonMinions(e, ctx, B.summon.minion, e.phase >= 3 && B.summon.lowCount ? B.summon.lowCount : B.summon.count, B.summon.maxMinions);
      if (B.waveEvery) e.waveT = B.waveEvery[Math.min(e.phase, B.waveEvery.length) - 1];
      e.state = 'recover';
      e.strikeT = 0;
      e.stateT = B.summon.recover;
      break;
    default:
      e.state = 'recover';
      e.stateT = 0.5;
  }
  endTell(e);
}

function thinkBoss(e, ctx, dt) {
  const B = e.def ?? BOSS;
  const { player } = ctx;
  const d = Math.hypot(player.x - e.x, player.y - e.y);
  if (e.waveT === undefined) e.waveT = B.waveEvery ? B.waveEvery[0] : 1e9;
  e.waveT -= dt;

  // Phase change: an invulnerable roar, then faster, with new attacks.
  const want = B.phase3At && e.hp <= e.maxHp * B.phase3At ? 3 : e.hp <= e.maxHp * B.phase2At ? 2 : 1;
  if (want > e.phase) {
    e.prevPhase = e.phase;
    e.phase = want;
    e.state = 'transition';
    e.stateT = B.transitionTime;
    e.invuln = true;
    e.atkIdx = 0;
    e.tell = 'enrage';
    e.tellMax = B.transitionTime;
    if (B.waveEvery) e.waveT = Math.min(e.waveT, 2.5); // every new phase opens with a wave
    ctx.effect('roar', e.x, e.y, 250, 1.1);
  }

  e.stateT -= dt;
  if (e.strikeT !== undefined) e.strikeT += dt; // how long since the last attack landed (the rig's strike and settle)
  switch (e.state) {
    case 'wake':
      e.vx = 0;
      e.vy = 0;
      if (e.stateT <= 0) { e.state = 'walk'; e.stateT = bossThink(e); endTell(e); }
      break;
    case 'transition':
      e.vx = 0;
      e.vy = 0;
      if (e.stateT <= 0) { e.invuln = false; e.state = 'walk'; e.stateT = bossThink(e); endTell(e); }
      break;
    case 'walk':
      if (B.keep) { e.speed = bossSpeed(e); keepRange(e, ctx, B.keep, dt); } else chase(e, ctx, bossSpeed(e), dt); // a caster holds her distance
      
      if (e.stateT <= 0) {
        e.attack = waveDue(e) ? 'summon' : pickBossAttack(e, ctx);
        e.strikeT = undefined;
        startWindup(e, e.attack, B[e.attack].windup, ctx);
        planAttack(e, ctx, B);
        e.vx = 0;
        e.vy = 0;
      }
      break;
    case 'windup':
      e.vx = 0;
      e.vy = 0;
      if (e.attack !== 'slam' && e.attack !== 'summon' && e.attack !== 'tide' && e.attack !== 'whirl') trackAim(e, ctx);
      if (e.attack === 'charge') e.chargeLen = chargeReach(e); // where the telegraph ends: the wall or object it would run into
      if (e.stateT <= 0) resolveBossAttack(e, ctx);
      break;
    case 'attack': // the charge itself
      e.vx = Math.cos(e.aim) * B.charge.speed;
      e.vy = Math.sin(e.aim) * B.charge.speed;
      {
        // The charge runs until it meets the player, or a wall or an object (it stops making headway along its line), or the failsafe time.
        const ux = Math.cos(e.aim);
        const uy = Math.sin(e.aim);
        const head = ((e.x - e.lastX) * ux + (e.y - e.lastY) * uy) / (B.charge.speed * dt || 1); // 1 = full speed
        e.chargeBlocked = head < 0.35 && e.stateT < (B.charge.maxTime ?? B.charge.time) - 0.1 ? e.chargeBlocked + 1 : 0;
        e.lastX = e.x;
        e.lastY = e.y;
        const hit = Math.abs(e.x - player.x) < (e.w + player.w) / 2 && Math.abs(e.y - player.y) < (e.h + player.h) / 2;
        let end = null;
        if (hit) end = 'player';
        else {
          // A wall or an object ends it before it can touch it, at any angle: if this tick's step would overlap one, it closes the last gap
          // in a straight line (so it lands flush, never sliding along it) and stops.
          const step = B.charge.speed * dt;
          if (!boxClear(e.x + ux * step, e.y + uy * step, e.w)) {
            let lo = 0;
            let hi = step;
            for (let i = 0; i < 5; i++) { const mid = (lo + hi) / 2; if (boxClear(e.x + ux * mid, e.y + uy * mid, e.w)) lo = mid; else hi = mid; }
            e.x += ux * lo;
            e.y += uy * lo;
            end = 'wall';
          } else if (e.chargeBlocked >= 2) end = 'wall'; // anything else that stops it dead (a backstop)
          else if (e.stateT <= 0) end = 'time';
        }
        if (end) {
          e.vx = 0; // no step this tick: the boss stops where it is, whatever the angle
          e.vy = 0;
          if (end === 'player') ctx.hurt(B.charge.damage);
          if (end === 'wall') ctx.effect('crash', e.x + ux * (e.w / 2), e.y + uy * (e.w / 2), e.w, 0.9, e.aim); // into the wall: rubble, sparks, a shake
          else ctx.effect('stomp', e.x, e.y, e.w * 0.9, 0.7); // otherwise it lands in a burst of dust
          if (e.phase >= 3 && B.charge.twice && !e.charged) { // a second charge straight away, from where it stopped
            e.charged = true;
            e.vx = 0;
            e.vy = 0;
            startWindup(e, 'charge', B.charge.windup * 0.6, ctx);
          } else {
            e.charged = false;
            e.strikeT = 0;
            e.state = 'recover';
            e.stateT = end === 'wall' ? (B.charge.stun ?? B.charge.recover) : B.charge.recover; // a boss that hits a wall is stunned a moment
          }
        }
      }
      break;
    case 'recover':
      e.vx = 0;
      e.vy = 0;
      if (e.stateT <= 0) {
        e.state = 'walk';
        e.stateT = bossThink(e);
      }
      break;
    default:
      break;
  }
  void d;
}

// ---------- entry point ----------

const THINK = {
  chaser: thinkChaser, shooter: thinkShooter, swarmer: thinkSwarmer, tank: thinkTank, summoner: thinkSummoner, boss: thinkBoss,
};

// Set e.vx and e.vy for this tick and advance the behaviour state. `ctx` carries { game, player,
// flow, hurt(dmg), spawn(type, x, y), shoot(x, y, angle, speed, damage, life, radius),
// effect(kind, x, y, r, secs) }.
export function thinkEnemy(e, ctx, dt) {
  e.flash = Math.max(0, e.flash - dt);
  if (e.unstick > 0) {
    // Rescue walk: back to this tile's centre, then centre to centre along the flow field.
    e.unstick -= dt;
    const hx = (Math.floor(e.x / TILE) + 0.5) * TILE;
    const hy = (Math.floor(e.y / TILE) + 0.5) * TILE;
    if (Math.hypot(hx - e.x, hy - e.y) > 0.5) walkTo(e, hx, hy, e.speed, dt);
    else if (ctx.flow.next(Math.floor(e.x / TILE), Math.floor(e.y / TILE), rescue)) walkTo(e, (rescue.tx + 0.5) * TILE, (rescue.ty + 0.5) * TILE, e.speed, dt);
    else walkTo(e, ctx.player.x, ctx.player.y, e.speed, dt);
    return;
  }
  THINK[e.type](e, ctx, dt);
}
