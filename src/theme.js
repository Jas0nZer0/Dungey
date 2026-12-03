// The look of a floor. Pure functions, no DOM, no game import. The look depends on the floor only,
// never on the run clock: floor 1 is fantasy, floor 2 mixes both styles room by room, floor 3 and
// deeper are gothic (numbers in THEME, src/art.config.js). Overtime does not change it.
import { THEME } from './art.config.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// 'fantasy' | 'mix' | 'gothic' for a 1-based floor number.
export function floorTheme(floor = 1, cfg = THEME) {
  if (floor >= cfg.gothicFrom) return 'gothic';
  if (floor >= cfg.mixFrom) return 'mix';
  return 'fantasy';
}

// Blend 0 (fantasy) to 1 (gothic) used for the mood vignette and the music. A mix floor is 0.5, so
// the music layers both styles at equal strength.
export function floorBlend(floor = 1, cfg = THEME) {
  const t = floorTheme(floor, cfg);
  return t === 'gothic' ? 1 : t === 'mix' ? 0.5 : 0;
}

// Manual override for checking the look: `?theme=fantasy|gothic|split|auto` or a number from 0 to 1
// (one palette level for the whole floor). null means automatic. 'split' forces the per-room mix
// on any floor.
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

export const themeOverride = () => override;

// True when this floor draws two styles side by side (rooms are fantasy or gothic).
export function themeSplit(floor = 1) {
  if (override !== null) return false;
  return split || floorTheme(floor) === 'mix';
}

// The blend the renderer, the minimap and the music should use for this floor right now.
export function currentBlend(floor = 1) {
  if (override !== null) return override;
  if (split) return 0.5;
  return floorBlend(floor);
}
