// Fixed-timestep loop. update(STEP) runs at 60 Hz regardless of display refresh rate.
import { STEP } from './config.js';

const MAX_FRAME = 0.25; // seconds; clamps long stalls so we never spiral
export const stats = { updates: 0 };

let paused = false;
let halted = false; // set by halt() after a fatal error: no more updates, no more frames
let resyncNext = false; // set by resync(): the next frame uses dt 0, so a long hidden stretch is not simulated
let onPauseChange = () => {};

export function isPaused() {
  return paused;
}

export function setPaused(value) {
  if (paused === value) return;
  paused = value;
  onPauseChange(paused);
}

export function togglePause() {
  setPaused(!paused);
}

// Stop the loop for good (a fatal error). The canvas keeps its last image, so a message can be drawn on it.
export function halt() {
  halted = true;
}

export const isHalted = () => halted;

// Forget the time spent away. Call it when the tab becomes visible again so the first frame back
// does not feed the accumulator a stale gap (the MAX_FRAME clamp stays as the second line of defence).
export function resync() {
  resyncNext = true;
}

export function startLoop({ update, render, onPause }) {
  if (onPause) onPauseChange = onPause;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    if (halted) return;
    const dt = resyncNext ? 0 : Math.min(Math.max((now - last) / 1000, 0), MAX_FRAME);
    resyncNext = false;
    last = now;
    if (!paused) {
      acc += dt;
      while (acc >= STEP) {
        update(STEP);
        stats.updates++;
        acc -= STEP;
      }
    } else {
      acc = 0;
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((t) => { last = t; frame(t); });
}
