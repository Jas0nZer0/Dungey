// A tiny event bus for game feel. game.js emits (shoot, hit, kill, hurt, ...), main.js wires
// audio and screen shake to the events. Emitting with no listeners costs one Map lookup, and no
// listener can change game state, so the simulation stays identical with or without audio.
const listeners = new Map();

export function on(type, fn) {
  if (!listeners.has(type)) listeners.set(type, []);
  listeners.get(type).push(fn);
}

export function emit(type, data) {
  const list = listeners.get(type);
  if (!list) return;
  for (const fn of list) {
    try { fn(data); } catch (err) { /* a broken listener must never stop the game */ }
  }
}

export function clearListeners() {
  listeners.clear();
}
