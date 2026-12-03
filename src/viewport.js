// Canvas fitting, pure so Node tests can drive it. The canvas is VIEW_W x VIEW_H internal pixels,
// shown with CSS `image-rendering: pixelated`. Crisp means every game pixel covers a whole number of
// DEVICE pixels, so the scale is chosen in device pixels (CSS px x devicePixelRatio) and floored
// once it reaches 1. Below 1 (a window smaller than the game) the scale is fractional so nothing is cut off.
import { VIEW_W, VIEW_H } from './config.js';

// Returns the CSS size to give the canvas and the scale in device pixels per game pixel.
export function fitCanvas(winW, winH, dpr = 1) {
  const r = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const w = Math.max(1, Number.isFinite(winW) ? winW : 1);
  const h = Math.max(1, Number.isFinite(winH) ? winH : 1);
  let scale = Math.min((w * r) / VIEW_W, (h * r) / VIEW_H);
  const integer = scale >= 1;
  if (integer) scale = Math.floor(scale);
  scale = Math.max(scale, 1 / VIEW_H); // never 0: a 0-size canvas breaks the mouse mapping
  return { cssW: (VIEW_W * scale) / r, cssH: (VIEW_H * scale) / r, scale, integer };
}

// Map a client point to game space from the canvas's bounding rect. A zero-size rect (hidden or a
// 0x0 iframe) returns null so callers can keep the last position instead of using NaN.
export function mapToGame(cx, cy, rect) {
  if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null;
  return { x: ((cx - rect.left) / rect.width) * VIEW_W, y: ((cy - rect.top) / rect.height) * VIEW_H };
}
