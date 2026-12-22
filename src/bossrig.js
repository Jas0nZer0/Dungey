// The boss rig's poses (T7). Pure functions of the boss's state and the clock, no DOM: the renderer turns the result into drawImage
// calls (src/render.js drawBoss). Units are native pixels (2 px on screen) and radians; positive rot turns clockwise, and a part
// rests with its weapon tip pointing down. Parts: `body` (leans about its feet), `offhand` (the shield), `weapon` (the blade).
//
// An attack is animated from keyframes: REST, then `wind` as the windup runs (its tell), then `strike` over STRIKE seconds from the
// moment it lands (e.strikeT, counted by the boss's own think), then back to REST over SETTLE seconds. A held pose (the charge's
// dash, the phase roar) is shown for as long as that state lasts.

export const STRIKE = 0.22;
export const SETTLE = 0.45;

const Z = { dx: 0, dy: 0, rot: 0 };
const key = (o = {}) => ({
  body: { ...Z, ...o.body }, offhand: { ...Z, ...o.offhand }, weapon: { ...Z, ...o.weapon }, cap: { ...Z, ...o.cap }, legRate: o.legRate ?? 1, lift: o.lift ?? 0, // legRate: how fast the tentacle frames cycle, as a multiple of the boss's own; lift: the whole figure raised off the ground, in native pixels (a floating boss)
});
export const REST = key();

// Keyframes per attack. Edit these to change a swing; the tests only check that they are finite and that the tells differ.
export const POSES = {
  // greatsword sweep: raised back over the shoulder, then a wide slash across the front
  sweep: {
    wind: key({ weapon: { rot: 2.7, dx: -3, dy: -6 }, body: { rot: -0.1 }, offhand: { dx: -2 } }),
    strike: key({ weapon: { rot: -1.6, dx: 3 }, body: { rot: 0.14, dx: 5 }, offhand: { dx: 3 } }),
  },
  // shield bash: the shield is drawn back, then thrust forward with the whole body behind it
  slam: {
    wind: key({ offhand: { dx: -5, rot: -0.2 }, body: { rot: -0.08, dx: -2 }, weapon: { rot: 0.5, dx: -2 } }),
    strike: key({ offhand: { dx: 14, dy: -1, rot: 0.1 }, body: { rot: 0.12, dx: 5 }, weapon: { rot: -0.4 } }),
  },
  // crossbow volley: the blade aloft like a signal, the shield up to aim over, and a recoil
  fan: {
    wind: key({ weapon: { rot: -2.9, dy: -8 }, offhand: { dx: 6, dy: -5, rot: -0.25 }, body: { dy: -1 } }),
    strike: key({ weapon: { rot: -2.2, dy: -5 }, offhand: { dx: 9, dy: -5 }, body: { dx: -4, rot: -0.06 } }),
  },
  // calling the squires: both arms raised, the body rising, then slammed down
  summon: {
    wind: key({ weapon: { rot: -3.14, dy: -10 }, offhand: { dx: 2, dy: -8, rot: -0.3 }, body: { dy: -3 } }),
    strike: key({ weapon: { rot: -3, dy: -4 }, offhand: { dy: -3 }, body: { dy: 2 } }),
  },
  // shield charge: crouching back, then a hard lean with the shield out front
  charge: {
    wind: key({ body: { rot: -0.1, dx: -3 }, offhand: { dx: 2, rot: -0.2 }, weapon: { rot: 1.1, dx: -2 } }),
    strike: key({ body: { rot: 0.2, dx: 6 }, offhand: { dx: 12, dy: 1, rot: 0.15 }, weapon: { rot: 1.6, dx: -4 } }),
  },
};
// ---- the Sea Hag: not a fighter but a conductor. She floats, her tentacles never rest, and her long arms do the work: raised and parted for the tide,
// stirring for the whirlpools, a lantern held up like a lure for the eels. `offhand` is her left arm (lantern), `weapon` her right (the water orb); both hang from the
// shoulders, and a positive turn raises the left arm and a negative one the right. `lift` raises the whole figure.
export const HAG_POSES = {
  tide: {
    wind: key({ offhand: { rot: 2.2 }, weapon: { rot: -2.2 }, lift: 8, body: { rot: -0.03 } }),
    strike: key({ offhand: { rot: 0.35, dy: 1 }, weapon: { rot: -0.35, dy: 1 }, lift: 1, body: { dy: 2, rot: 0.05 } }),
  },
  whirl: {
    wind: key({ offhand: { rot: 1.35 }, weapon: { rot: -1.35 }, lift: 6, body: { rot: 0.02 } }),
    strike: key({ offhand: { rot: 0.2, dy: 1 }, weapon: { rot: -0.2, dy: 1 }, lift: 2 }),
  },
  eel: {
    wind: key({ offhand: { rot: 2.7 }, weapon: { rot: -0.7 }, lift: 7, body: { rot: -0.08 } }),
    strike: key({ offhand: { rot: 1.1 }, weapon: { rot: -1.9 }, lift: 4, body: { dx: -3, rot: 0.04 } }),
  },
  slam: {
    wind: key({ offhand: { rot: 1.7 }, weapon: { rot: -1.7 }, lift: 13, body: { rot: -0.04 } }),
    strike: key({ offhand: { rot: 0.25 }, weapon: { rot: -0.25 }, lift: -2, body: { dy: 3 } }),
  },
  // the tentacle lash: she rears up with her arms flung wide while the tentacles thrash (legRate), then drops as they slam down
  lash: {
    wind: key({ offhand: { rot: 2.0 }, weapon: { rot: -2.0 }, lift: 11, body: { rot: -0.05 }, legRate: 3.2 }),
    strike: key({ offhand: { rot: 0.4, dy: 1 }, weapon: { rot: -0.4, dy: 1 }, lift: -1, body: { dy: 3, rot: 0.06 }, legRate: 0.4 }),
  },
  summon: {
    wind: key({ offhand: { rot: 2.8 }, weapon: { rot: -2.8 }, lift: 12, body: { dy: -1 } }),
    strike: key({ offhand: { rot: 0.7 }, weapon: { rot: -0.7 }, lift: 3, body: { dy: 1 } }),
  },
};
// Things she does with her arms while an attack winds up (a stirring for the whirlpools): [amplitude (rad), frequency (rad/s), phase]
export const HAG_OSC = { whirl: { offhand: [0.55, 9, 0], weapon: [0.55, 9, Math.PI] }, eel: { offhand: [0.1, 12, 0] }, tide: { offhand: [0.12, 8, 0], weapon: [0.12, 8, 1] } };
export const HAG_ROAR = key({ offhand: { rot: 2.1 }, weapon: { rot: -2.1 }, lift: 12, body: { dy: -1 } });
// The Lich: tall and still. The staff is upright in his right fist and the witchfire hand hangs at his left; a cast raises them.
export const LICH_POSES = {
  souls: {
    wind: key({ offhand: { rot: 2.5 }, weapon: { rot: -0.45, dy: -4 }, lift: 9, body: { rot: -0.03 } }),
    strike: key({ offhand: { rot: 0.9 }, weapon: { rot: 0.35, dy: 2 }, lift: 4, body: { dy: 1, rot: 0.04 } }),
  },
  hands: {
    wind: key({ offhand: { rot: 1.4 }, weapon: { rot: 0, dy: -9 }, lift: 8, body: { rot: -0.02 } }),
    strike: key({ offhand: { rot: 0.4 }, weapon: { rot: 0, dy: 7 }, lift: 3, body: { dy: 3, rot: 0.03 } }),
  },
  nova: {
    wind: key({ offhand: { rot: 2.7 }, weapon: { rot: -1.05 }, lift: 16, body: { rot: 0 } }),
    strike: key({ offhand: { rot: 0.15, dy: 1 }, weapon: { rot: 0.1, dy: 1 }, lift: 3, body: { dy: 2 } }),
  },
  summon: {
    wind: key({ offhand: { rot: 3.0 }, weapon: { rot: 0, dy: -11 }, lift: 12, body: { rot: -0.04 } }),
    strike: key({ offhand: { rot: 0.5 }, weapon: { rot: 0, dy: 6 }, lift: 3, body: { dy: 3 } }),
  },
  blink: {
    wind: key({ offhand: { rot: 1.0 }, weapon: { rot: -0.3 }, lift: 4, body: { rot: -0.06 } }),
    strike: key({ offhand: { rot: 0.3 }, weapon: { rot: 0.1 }, lift: 6, body: { rot: 0.02 } }),
  },
};
export const LICH_OSC = { summon: { offhand: [0.12, 10, 0] }, nova: { offhand: [0.1, 8, 0], weapon: [0.1, 8, Math.PI] } };
export const LICH_ROAR = key({ offhand: { rot: 2.8 }, weapon: { rot: -1.2, dy: -6 }, lift: 16, body: { dy: -1 } });
// The Mother Cap: rooted. She swells and squats rather than walks; her root arms rear up and drive into the floor.
const CAP_PLUNGE = key({ body: { dy: 3 }, cap: { dy: 4 }, offhand: { rot: -0.15, dy: 9 }, weapon: { rot: 0.15, dy: 9 } });
const CAP_LAND = key({ body: { dy: 4 }, cap: { dy: 7 }, offhand: { rot: 1.1, dy: 5 }, weapon: { rot: -1.1, dy: 5 } });
export const CAP_POSES = {
  spores: { // she squats and swells, pressing the cap down on the bombs, then pops them off it
    wind: key({ body: { dy: 3 }, cap: { dy: 6 }, offhand: { rot: 0.5, dy: 3 }, weapon: { rot: -0.5, dy: 3 } }),
    strike: key({ body: { dy: -2 }, cap: { dy: -7 }, offhand: { rot: 1.5, dy: -4 }, weapon: { rot: -1.5, dy: -4 } }),
  },
  roots: { // both arms go up and hang there, then plunge: they hit the ground as the first roots break it
    wind: key({ body: { dy: -2 }, cap: { dy: -3 }, offhand: { rot: 2.5, dy: -3 }, weapon: { rot: -2.5, dy: -3 } }),
    strike: CAP_PLUNGE,
    keys: [[0.5, key({ body: { dy: -2 }, cap: { dy: -3 }, offhand: { rot: 2.5, dy: -3 }, weapon: { rot: -2.5, dy: -3 } })], [0.9, key({ body: { dy: -3 }, cap: { dy: -4 }, offhand: { rot: 2.8, dy: -5 }, weapon: { rot: -2.8, dy: -5 } })], [1, CAP_PLUNGE]],
  },
  slam: { // a deep squat, a leap off her roots, and she lands exactly as it hits
    wind: key({ body: { dy: -3 }, cap: { dy: -6 }, lift: 20 }),
    strike: CAP_LAND,
    keys: [[0.5, key({ body: { dy: 5 }, cap: { dy: 8 }, offhand: { rot: 0.5, dy: 4 }, weapon: { rot: -0.5, dy: 4 } })], [0.8, key({ body: { rot: 0.04 }, cap: { dy: -5, rot: -0.03 }, offhand: { rot: 1.7, dy: -4 }, weapon: { rot: -1.7, dy: -4 }, lift: 20 })], [0.91, key({ cap: { dy: -8 }, offhand: { rot: 2.2, dy: -5 }, weapon: { rot: -2.2, dy: -5 }, lift: 22 })], [1, CAP_LAND]],
  },
  summon: { // she shakes the sporelings out from under the cap
    wind: key({ body: { dy: 1 }, cap: { dy: -4 }, offhand: { rot: 1.2 }, weapon: { rot: -1.2 } }),
    strike: key({ body: { dy: 2 }, cap: { dy: 5 }, offhand: { rot: 0.3 }, weapon: { rot: -0.3 } }),
  },
};
export const CAP_OSC = { summon: { offhand: [0.25, 9, 0], weapon: [0.25, 9, Math.PI], cap: [0.05, 22, 0] }, roots: { offhand: [0.08, 14, 0], weapon: [0.08, 14, 1] } };
export const CAP_ROAR = key({ offhand: { rot: 2.4, dy: -4 }, weapon: { rot: -2.4, dy: -4 }, body: { dy: -2 }, cap: { dy: -7 } });
export const BOSS_POSES = { keep: POSES, sunken: HAG_POSES, crypt: LICH_POSES, caverns: CAP_POSES };
export const BOSS_OSC = { sunken: HAG_OSC, crypt: LICH_OSC, caverns: CAP_OSC };
export const BOSS_ROAR = { sunken: HAG_ROAR, crypt: LICH_ROAR, caverns: CAP_ROAR };

// The roar between phases: blade up, shield flung out, shaking.
export const ROAR = key({ weapon: { rot: -3.14, dy: -10 }, offhand: { dx: -5, dy: -6, rot: -0.5 }, body: { dy: -2, rot: -0.05 } });

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => x * x * (3 - 2 * x);
const easeOut = (x) => 1 - (1 - x) * (1 - x);

function mix(a, b, t) {
  const out = { lift: (a.lift ?? 0) + ((b.lift ?? 0) - (a.lift ?? 0)) * t, legRate: (a.legRate ?? 1) + ((b.legRate ?? 1) - (a.legRate ?? 1)) * t };
  for (const part of ['body', 'offhand', 'weapon', 'cap']) {
    out[part] = {
      dx: a[part].dx + (b[part].dx - a[part].dx) * t,
      dy: a[part].dy + (b[part].dy - a[part].dy) * t,
      rot: a[part].rot + (b[part].rot - a[part].rot) * t,
    };
  }
  return out;
}

// A windup with several beats: `keys` is [[p, pose], ...]; the pose eases from one to the next as the windup runs 0..1.
function track(rest, keys, p) {
  let p0 = 0;
  let from = rest;
  for (const [p1, to] of keys) {
    if (p <= p1) return mix(from, to, ease(clamp01((p - p0) / (p1 - p0))));
    p0 = p1;
    from = to;
  }
  return mix(from, from, 0);
}

// The pose of boss `e` at clock `T` (seconds). Returns { parts: { body, offhand, weapon }, leg: 0 | 1 | 2, cast: 0..1, swing: 0..1 }.
// `cast` is how hard it is gathering power (the renderer glows with it), `swing` how far through a strike it is.
export function bossPose(e, T) {
  const id = e.def?.id;
  const hover = e.def?.hover ?? 0; // a floating boss: how high it rides above the floor in its idle
  const rest = hover ? key({ lift: hover }) : REST;
  const walkFrame = Math.floor(T * 5) % 4;
  let parts = mix(rest, rest, 0);
  let cast = 0;
  let swing = 0;
  const atk = (e.def?.poses ?? BOSS_POSES[id] ?? POSES)[e.attack]; // a boss may bring its own keyframes (def.poses, def.roar)
  const osc = e.def?.osc ?? BOSS_OSC[id];
  if (e.state === 'wake') {
    const p = clamp01(1 - e.stateT / (e.tellMax || 1));
    parts = mix(key({ body: { dy: 8, rot: -0.1 }, weapon: { rot: 0.6 }, lift: hover ? -2 : 0 }), rest, ease(p));
  } else if (e.state === 'transition') {
    const p = clamp01(1 - e.stateT / (e.tellMax || 1));
    const rise = ease(clamp01(p * 4)) * (1 - ease(clamp01((p - 0.8) * 5)));
    const roar = e.def?.roar ?? BOSS_ROAR[id] ?? ROAR;
    parts = mix(rest, roar, rise);
    parts.body.dx += Math.sin(T * 55) * 1.1 * rise;
    parts.body.dy += Math.sin(T * 47) * 0.8 * rise;
    cast = rise;
  } else if (e.state === 'windup' && atk) {
    const p = clamp01(1 - e.stateT / (e.tellMax || 1));
    parts = atk.keys ? track(rest, atk.keys, p) : mix(rest, atk.wind, ease(p));
    parts.weapon.rot += Math.sin(T * 38) * 0.03 * p; // it trembles as it gathers
    for (const [part, [amp, freq, ph]] of Object.entries(osc?.[e.attack] ?? {})) parts[part].rot += amp * Math.sin(freq * T + ph) * clamp01(p * 2.5); // e.g. the hag stirring the water
    cast = p;
  } else if (e.state === 'attack' && atk) { // the charge itself: held at the strike pose
    parts = mix(atk.strike, atk.strike, 0);
    swing = 1;
  } else if (e.strikeT !== undefined && atk && e.strikeT < STRIKE + SETTLE) {
    const s = clamp01(e.strikeT / STRIKE);
    const back = ease(clamp01((e.strikeT - STRIKE) / SETTLE));
    parts = mix(atk.keys ? atk.strike : mix(atk.wind, atk.strike, easeOut(s)), rest, back); // a tracked windup has already landed: it starts from the blow
    swing = s * (1 - back);
  } else if (hover) {
    // floating: the figure rides up and down on its own slow swell, the arms drift, and nothing is planted on the ground
    parts.lift = hover + 1.6 * Math.sin(T * 2.1);
    parts.body.dy = 0;
    parts.body.rot = 0.02 * Math.sin(T * 1.3);
    parts.offhand.rot = 0.14 * Math.sin(T * 1.9);
    parts.weapon.rot = -0.14 * Math.sin(T * 1.9 + 1.2);
  } else {
    // walking: the body bobs a pixel with the stride and the blade sways
    parts.body.dy = walkFrame % 2 ? 0 : 1;
    parts.weapon.rot = Math.sin(T * 3) * 0.05;
  }
  let face = 0;
  if (e.def?.rooted) { // a planted boss breathes instead of walking; its cap rides on its own spring, and it has a face
    if (e.state === 'walk' || e.state === 'recover') {
      const calm = e.strikeT !== undefined && e.strikeT < STRIKE + SETTLE ? 0.3 : 1;
      parts.body.dy += (0.5 + 0.5 * Math.sin(T * 2)) * calm;
      parts.cap.dy += Math.sin(T * 2 - 0.7) * 1.5 * calm;
      parts.cap.rot += Math.sin(T * 1.1) * 0.018 * calm;
      parts.offhand.rot += Math.sin(T * 1.6) * 0.1 * calm;
      parts.weapon.rot -= Math.sin(T * 1.6 + 0.8) * 0.1 * calm;
    }
    if (e.strikeT !== undefined && e.strikeT < 1.1 && atk) { // the blow runs up through her: the cap rocks and settles
      const d = Math.exp(-4.5 * e.strikeT);
      parts.cap.dy += Math.sin(e.strikeT * 26) * 4 * d;
      parts.cap.rot += Math.sin(e.strikeT * 19) * 0.05 * d;
    }
    if (e.flash > 0) parts.cap.dy += 1; // she flinches
    const asleep = e.state === 'wake' && e.stateT / (e.tellMax || 1) > 0.45;
    if (asleep) { parts.cap.dy += 5; parts.cap.rot += 0.03; }
    if (asleep || ((e.state === 'walk') && T % 3.7 < 0.13)) face = 1;
    else if (e.state === 'transition' || swing > 0.15 || (e.state === 'windup' && cast > 0.7)) face = 2;
  }
  const leg = [0, 1, 2, 1][Math.floor(T * (e.def?.legFps ?? 5) * (parts.legRate ?? 1)) % 4];
  return { parts, face, leg, cast, swing, lift: parts.lift };
}

// Where a point of a part's canvas (native pixels) ends up after the pose: the part's own turn about its pivot, then the body's lean.
// Used to put flames on the blade tip and glows on the eyes.
export function partPoint(design, pose, part, pt) {
  const rot = (p, c, a) => {
    const dx = p[0] - c[0];
    const dy = p[1] - c[1];
    return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  let p = pt;
  if (part !== 'body') {
    const q = pose.parts[part];
    const piv = design.pivots[part];
    p = rot(p, piv, q.rot);
    p = [p[0] + q.dx, p[1] + q.dy];
  }
  const b = pose.parts.body;
  p = rot(p, design.pivots.body, b.rot);
  return [p[0] + b.dx, p[1] + b.dy];
}
