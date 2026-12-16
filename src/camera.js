// Camera follows a target and clamps to the map. x,y are the top-left of the
// view in world pixels, rounded to whole pixels so tiles stay crisp.
// T7: while a boss fight locks the lair the camera is held on a point (the room's middle) instead of following the player, so the whole
// room stays in view; taking the hold on or off eases the camera over `EASE_TIME` seconds instead of snapping.
import { TILE, VIEW_W, VIEW_H } from './config.js';
import { mapWidth, mapHeight } from './map.js';

export const EASE_TIME = 1.2; // s to ease between following and holding
const EASE_RATE = 6; // how fast the camera closes in on its target while easing (1 / s)

export const camera = { x: 0, y: 0, hold: null, ease: 0 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Hold the camera on a world point (px), or let it go with `releaseCamera`.
export function holdCamera(point) {
  camera.hold = { x: point.x, y: point.y };
  camera.ease = EASE_TIME;
}
export function releaseCamera() {
  camera.hold = null;
  camera.ease = EASE_TIME;
}
// Drop any hold and ease at once (a new floor or run).
export function resetCamera() {
  camera.hold = null;
  camera.ease = 0;
}

// `dt` > 0 lets the camera ease while a hold has just been taken or dropped; without it the camera snaps to its target.
export function updateCamera(target, dt = 0) {
  const maxX = Math.max(0, mapWidth * TILE - VIEW_W);
  const maxY = Math.max(0, mapHeight * TILE - VIEW_H);
  const t = camera.hold ?? target;
  const wantX = clamp(t.x - VIEW_W / 2, 0, maxX);
  const wantY = clamp(t.y - VIEW_H / 2, 0, maxY);
  if (dt > 0 && camera.ease > 0) {
    camera.ease -= dt;
    const k = 1 - Math.exp(-dt * EASE_RATE);
    camera.x = Math.round(camera.x + (wantX - camera.x) * k);
    camera.y = Math.round(camera.y + (wantY - camera.y) * k);
    return;
  }
  camera.x = Math.round(wantX);
  camera.y = Math.round(wantY);
}
