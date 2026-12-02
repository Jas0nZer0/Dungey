// Screen shake. Events add trauma (0..1), trauma decays, and the draw offset is
// trauma^2 * maxOffset px. It has its own tiny random generator so it never touches the game's
// seeded RNG. The offset is applied by render.js to the world drawing only; the camera, the mouse,
// aim and the stairs arrow never read it. SHAKE.scale = 0 turns shake off entirely.
import { SHAKE } from './art.config.js';

export const shake = { trauma: 0, scale: SHAKE.scale };
let seed = 0x9e3779b9;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

export function addShake(amount) {
  if (shake.scale <= 0) return;
  shake.trauma = Math.min(1, shake.trauma + amount);
}

export function updateShake(dt) {
  shake.trauma = Math.max(0, shake.trauma - SHAKE.decay * dt);
}

export function setShakeScale(v) {
  shake.scale = Math.max(0, v);
  if (shake.scale === 0) shake.trauma = 0;
}

// Whole-pixel offset for this frame.
export function shakeOffset() {
  if (shake.scale <= 0 || shake.trauma <= 0) return { x: 0, y: 0 };
  const m = shake.trauma * shake.trauma * SHAKE.maxOffset * shake.scale;
  return { x: Math.round((rnd() * 2 - 1) * m), y: Math.round((rnd() * 2 - 1) * m) };
}
