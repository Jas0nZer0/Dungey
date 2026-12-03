// The overtime cue: pure numbers, no DOM, no game import. render.js draws the pulse and main.js feeds
// the music step; nothing in the simulation reads this.
import { OVERTIME_CUE } from './art.config.js';
import { DIFFICULTY } from './difficulty.config.js';

// `clock` is the run clock (clockTime()). Off before the soft cap.
export function overtimeCue(clock, cfg = OVERTIME_CUE, softCap = DIFFICULTY.softCap) {
  if (!(clock >= softCap)) return { on: false, ramp: 0, pulse: 0, vignette: 0, music: 0 };
  const into = clock - softCap;
  const ramp = cfg.rampSeconds > 0 ? Math.min(1, into / cfg.rampSeconds) : 1;
  const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * cfg.pulseHz * into - Math.PI / 2); // starts at 0, so it eases in
  return {
    on: true,
    ramp,
    pulse,
    vignette: cfg.vignette > 0 ? cfg.vignette * ramp * (0.35 + 0.65 * pulse) : 0,
    music: cfg.music > 0 ? cfg.music * ramp : 0,
  };
}
