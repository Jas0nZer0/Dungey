// Fullscreen on the game's container, failing safe. Every path is wrapped: an unsupported browser,
// a denied request, a missing gesture, or an iframe without `allowfullscreen` returns a reason
// string and never throws. `env` is injectable so Node tests can pass a stub document.
const defaultEnv = () => ({ doc: globalThis.document });

export function fullscreenElement(doc) {
  return doc?.fullscreenElement ?? doc?.webkitFullscreenElement ?? null;
}

export function isFullscreen(env = defaultEnv()) {
  try { return !!fullscreenElement(env.doc); } catch (err) { return false; }
}

// Can fullscreen be requested at all here? false when the API is missing or the page forbids it
// (an iframe without allowfullscreen reports fullscreenEnabled false).
export function canFullscreen(env = defaultEnv()) {
  try {
    const d = env.doc;
    if (!d) return false;
    if (d.fullscreenEnabled === false || d.webkitFullscreenEnabled === false) return false;
    const el = d.getElementById?.('wrap') ?? d.documentElement;
    return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen));
  } catch (err) {
    return false;
  }
}

// Enter or leave fullscreen. Resolves to { ok, on, reason }. Call it inside a key or click handler.
export async function toggleFullscreen(env = defaultEnv()) {
  try {
    const d = env.doc;
    if (!d) return { ok: false, on: false, reason: 'unsupported' };
    if (isFullscreen(env)) {
      const exit = d.exitFullscreen ?? d.webkitExitFullscreen;
      if (exit) await exit.call(d);
      return { ok: true, on: false, reason: '' };
    }
    if (!canFullscreen(env)) return { ok: false, on: false, reason: 'unsupported' };
    const el = d.getElementById?.('wrap') ?? d.documentElement;
    const req = el.requestFullscreen ?? el.webkitRequestFullscreen;
    await req.call(el);
    return { ok: true, on: true, reason: '' };
  } catch (err) {
    return { ok: false, on: isFullscreen(env), reason: 'denied' };
  }
}

// Short text for a failed toggle, for the settings screen.
export const fullscreenMessage = (reason) => (reason === 'unsupported'
  ? 'Fullscreen is not available here.'
  : 'Fullscreen was blocked by the browser.');
