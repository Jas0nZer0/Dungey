// The fantasy to gothic shift. Pure functions, no DOM, no game import: render.js and the tests pass
// the run clock and floor in. The rule and its numbers live in THEME (src/art.config.js).
import { THEME } from './art.config.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Blend 0 (fantasy) to 1 (gothic) for a run clock in seconds and a 1-based floor number:
// smoothstep(clamp01(max(0, (clock - timeStart) / (timeFull - timeStart)) + (floor - 1) * perFloor)).
export function themeBlend(clock, floor = 1, cfg = THEME) {
  const time = Math.max(0, (clock - cfg.timeStart) / (cfg.timeFull - cfg.timeStart));
  const p = clamp01(time + (floor - 1) * cfg.perFloor);
  return p * p * (3 - 2 * p);
}

// Manual override for checking the look without waiting: `?theme=fantasy|gothic|auto|split` or a
// number from 0 to 1. null means automatic. 'split' draws the left half fantasy, the right gothic.
let override = null;
let split = false;

export function setThemeMode(mode) {
  override = null;
  split = false;
  if (mode === undefined || mode === null || mode === '' || mode === 'auto') return;
  if (mode === 'fantasy') override = 0;
  else if (mode === 'gothic') override = 1;
  else if (mode === 'split') split = true;
  else if (Number.isFinite(Number(mode))) override = clamp01(Number(mode));
}

export const themeSplit = () => split;
export const themeOverride = () => override;

// The blend the renderer should use right now.
export function currentBlend(clock, floor) {
  return override ?? themeBlend(clock, floor);
}
