// Which style each tile of a mix floor wears. Pure and deterministic from the floor seed: every room
// is fantasy (0) or gothic (1), at least one of each, and every other tile (corridors, walls) takes
// the style of the nearest room by walking outward over the grid, so a corridor looks like the room
// it leaves and the seam sits half way along it.
import { createRng, mixSeed } from './rng.js';
import { THEME } from './art.config.js';

export function roomStyles(layout, cfg = THEME) {
  const rng = createRng(mixSeed(layout.seed >>> 0, 0x57716)); // own stream: no other generator is touched
  const styles = (layout.rooms ?? []).map(() => (rng.chance(cfg.gothicRoomChance) ? 1 : 0));
  if (styles.length > 1 && styles.every((v) => v === styles[0])) styles[styles.length - 1] ^= 1;
  return styles;
}

// Uint8Array of width*height: 0 fantasy, 1 gothic.
export function styleMap(layout, width = layout.width, height = layout.height, cfg = THEME) {
  const out = new Uint8Array(width * height);
  const seen = new Uint8Array(width * height);
  const styles = roomStyles(layout, cfg);
  let queue = [];
  (layout.rooms ?? []).forEach((r, n) => {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        const i = y * width + x;
        if (x < 0 || y < 0 || x >= width || y >= height || seen[i]) continue;
        seen[i] = 1;
        out[i] = styles[n];
        queue.push(i);
      }
    }
  });
  while (queue.length) {
    const next = [];
    for (const i of queue) {
      const x = i % width;
      const y = (i - x) / width;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const j = ny * width + nx;
        if (seen[j]) continue;
        seen[j] = 1;
        out[j] = out[i];
        next.push(j);
      }
    }
    queue = next;
  }
  return out;
}
