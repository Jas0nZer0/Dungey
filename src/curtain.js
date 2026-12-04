// Screen transitions (owner, 0.2.0): a quick fade through black when the player moves between the
// menus, the Sanctum and a run. Pure: render.js keeps the last frame of the old screen and asks
// `curtainAt` what to draw over the new one.
//
// The screen changes at once (input and state never wait); the fade-out is drawn from a picture of
// the old screen's last frame, so it looks like a fade out then in.
export const CURTAIN = { out: 0.15, in: 0.2 };

// Which "place" the player is in. Overlays opened from the pause menu belong to the run.
export function sceneOf(ui) {
  if (!ui.screen) return 'run';
  if (ui.screen === 'sanctum') return 'sanctum';
  if (ui.screen !== 'title' && ui.from === 'pause') return 'run';
  return 'menu';
}

// What to draw `dt` seconds after a change: { old: alpha of the old frame, black: alpha of black over
// it }, or null once the fade is over.
export function curtainAt(dt) {
  if (dt < 0) return { old: 1, black: 0 };
  if (dt < CURTAIN.out) return { old: 1, black: dt / CURTAIN.out };
  const p = (dt - CURTAIN.out) / CURTAIN.in;
  if (p < 1) return { old: 0, black: 1 - p };
  return null;
}
