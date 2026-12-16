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
  body: { ...Z, ...o.body }, offhand: { ...Z, ...o.offhand }, weapon: { ...Z, ...o.weapon },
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
// The Sea Hag's keyframes: she raises the trident for the tide, points it for the whirlpools, holds her lantern up like a lure for the eels, rears up and
// comes down for the tentacle slam, and lifts both arms for the piranha.
export const HAG_POSES = {
  tide: {
    wind: key({ weapon: { rot: -2.9, dy: -8 }, offhand: { dy: -4, rot: -0.3 }, body: { dy: -2, rot: -0.05 } }),
    strike: key({ weapon: { rot: -0.9, dx: 4 }, offhand: { dx: 2 }, body: { rot: 0.14, dx: 4, dy: 2 } }),
  },
  whirl: {
    wind: key({ weapon: { rot: -1.6, dx: 3, dy: -2 }, offhand: { rot: 0.4, dx: 2 }, body: { dy: -1, rot: -0.03 } }),
    strike: key({ weapon: { rot: -0.2, dx: 2 }, offhand: { rot: -0.2, dy: -3 }, body: { rot: 0.08, dy: 1 } }),
  },
  eel: {
    wind: key({ offhand: { dx: 2, dy: -8, rot: -0.4 }, weapon: { rot: -2.4, dy: -4 }, body: { dy: -1 } }),
    strike: key({ offhand: { dy: -4 }, weapon: { rot: -1.4, dx: 2 }, body: { dx: -3, rot: -0.05 } }),
  },
  slam: {
    wind: key({ body: { dy: -5, rot: -0.05 }, offhand: { dy: -3, dx: -3 }, weapon: { rot: -2.2, dy: -6 } }),
    strike: key({ body: { dy: 3, rot: 0.06 }, offhand: { dy: 1 }, weapon: { rot: 0.3, dy: 2 } }),
  },
  summon: {
    wind: key({ weapon: { rot: -3.14, dy: -10 }, offhand: { dx: 2, dy: -9, rot: -0.3 }, body: { dy: -3 } }),
    strike: key({ weapon: { rot: -3, dy: -4 }, offhand: { dy: -3 }, body: { dy: 2 } }),
  },
};
export const BOSS_POSES = { keep: POSES, sunken: HAG_POSES };

// The roar between phases: blade up, shield flung out, shaking.
export const ROAR = key({ weapon: { rot: -3.14, dy: -10 }, offhand: { dx: -5, dy: -6, rot: -0.5 }, body: { dy: -2, rot: -0.05 } });

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => x * x * (3 - 2 * x);
const easeOut = (x) => 1 - (1 - x) * (1 - x);

function mix(a, b, t) {
  const out = {};
  for (const part of Object.keys(REST)) {
    out[part] = {
      dx: a[part].dx + (b[part].dx - a[part].dx) * t,
      dy: a[part].dy + (b[part].dy - a[part].dy) * t,
      rot: a[part].rot + (b[part].rot - a[part].rot) * t,
    };
  }
  return out;
}

// The pose of boss `e` at clock `T` (seconds). Returns { parts: { body, offhand, weapon }, leg: 0 | 1 | 2, cast: 0..1, swing: 0..1 }.
// `cast` is how hard it is gathering power (the renderer glows with it), `swing` how far through a strike it is.
export function bossPose(e, T) {
  const walkFrame = Math.floor(T * 5) % 4;
  const leg = [0, 1, 2, 1][walkFrame];
  let parts = mix(REST, REST, 0);
  let cast = 0;
  let swing = 0;
  const atk = (e.def?.poses ?? BOSS_POSES[e.def?.id] ?? POSES)[e.attack]; // a boss may bring its own keyframes (def.poses, def.roar)
  if (e.state === 'wake') {
    const p = clamp01(1 - e.stateT / (e.tellMax || 1));
    parts = mix(key({ body: { dy: 8, rot: -0.1 }, weapon: { rot: 0.6 } }), REST, ease(p));
  } else if (e.state === 'transition') {
    const p = clamp01(1 - e.stateT / (e.tellMax || 1));
    const rise = ease(clamp01(p * 4)) * (1 - ease(clamp01((p - 0.8) * 5)));
    const roar = e.def?.roar ?? ROAR;
    parts = mix(REST, roar, rise);
    parts.body.dx += Math.sin(T * 55) * 1.1 * rise;
    parts.body.dy += Math.sin(T * 47) * 0.8 * rise;
    cast = rise;
  } else if (e.state === 'windup' && atk) {
    const p = clamp01(1 - e.stateT / (e.tellMax || 1));
    parts = mix(REST, atk.wind, ease(p));
    parts.weapon.rot += Math.sin(T * 38) * 0.03 * p; // it trembles as it gathers
    cast = p;
  } else if (e.state === 'attack' && atk) { // the charge itself: held at the strike pose
    parts = mix(atk.strike, atk.strike, 0);
    swing = 1;
  } else if (e.strikeT !== undefined && atk && e.strikeT < STRIKE + SETTLE) {
    const s = clamp01(e.strikeT / STRIKE);
    const back = ease(clamp01((e.strikeT - STRIKE) / SETTLE));
    parts = mix(mix(atk.wind, atk.strike, easeOut(s)), REST, back);
    swing = s * (1 - back);
  } else {
    // walking: the body bobs a pixel with the stride and the blade sways
    parts.body.dy = walkFrame % 2 ? 0 : 1;
    parts.weapon.rot = Math.sin(T * 3) * 0.05;
  }
  return { parts, leg, cast, swing };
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
