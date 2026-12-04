// The look of a floor. Pure functions, no DOM, no game import. Each floor wears one named theme
// (THEMES and FLOOR_THEMES in src/art.config.js): the look depends on the floor only, never on the run
// clock, and overtime does not change it. Floors past the end of the table wear the last theme.
import { THEMES, FLOOR_THEMES, THEME_ALIASES } from './art.config.js';

export const THEME_IDS = Object.keys(THEMES);

// Theme id for a 1-based floor number.
export function floorTheme(floor = 1) {
  const n = Math.max(1, Math.floor(Number(floor) || 1));
  return FLOOR_THEMES[Math.min(n, FLOOR_THEMES.length) - 1];
}

// A theme id from a name or alias, or null when it names no theme.
export function resolveTheme(name) {
  if (typeof name !== 'string') return null;
  const id = THEME_ALIASES[name] ?? name;
  return Object.prototype.hasOwnProperty.call(THEMES, id) ? id : null;
}

// Manual override for checking the look: `?theme=<id>` (or the old `fantasy` and `gothic`) forces one
// theme on every floor; `auto`, nothing or an unknown name means automatic.
let override = null;

export function setThemeMode(mode) {
  override = resolveTheme(mode);
}

export const themeOverride = () => override;

// The theme the renderer, the minimap and the music use for this floor right now.
export function currentTheme(floor = 1) {
  return override ?? floorTheme(floor);
}

export const themeInfo = (id) => THEMES[id];
