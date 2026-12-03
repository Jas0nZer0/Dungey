// Fatal error handling. A thrown error or a rejected promise anywhere in the game stops the loop and
// draws a short message on the canvas instead of leaving a frozen picture. The error itself is never
// swallowed: the handlers do not call preventDefault, so the browser still logs it to the console.
//
// Rules: the handler runs once (a second error while crashed is ignored), it never throws (everything
// that touches the canvas sits in try/catch), and it does not use the game's text cache or art, since
// those may be what broke. Errors from browser extensions are ignored: they are not the game's.
// No blanket try/catch wraps the frame; a bug still surfaces in the console with its stack.

const EXTENSION = /^(chrome|moz|safari|safari-web)-extension:/i;

const state = { crashed: false, message: '' };
export const crashed = () => state.crashed;
export const crashMessage = () => state.message;
export function resetCrash() { state.crashed = false; state.message = ''; }

// One line of readable text from whatever was thrown.
export function describeError(e) {
  let text = '';
  try {
    const v = e?.error ?? e?.reason ?? e;
    text = v?.message ?? (typeof v === 'string' ? v : e?.message ?? '');
    if (!text && v != null && typeof v !== 'object') text = String(v);
    const name = v?.name && v.name !== 'Error' ? `${v.name}: ` : '';
    text = `${name}${text}`;
  } catch (err) { /* keep whatever we have */ }
  text = String(text || 'Unknown error').replace(/\s+/g, ' ').trim();
  return text.length > 160 ? `${text.slice(0, 157)}...` : text;
}

// True when the event came from an extension script (its file name or stack carries the extension scheme).
export function fromExtension(e) {
  try {
    const stack = e?.error?.stack ?? e?.reason?.stack ?? '';
    return EXTENSION.test(e?.filename ?? '') || /(chrome|moz|safari|safari-web)-extension:\/\//i.test(stack);
  } catch (err) { return false; }
}

// Draw the message on a 2D context of `w` x `h`. Never throws.
export function drawCrash(ctx, w, h, message) {
  try {
    ctx.save?.();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ff7a6b';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('Something went wrong', w / 2, h / 2 - 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px monospace';
    const maxChars = Math.max(20, Math.floor((w - 80) / 9));
    const words = message.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      if (line && line.length + word.length + 1 > maxChars) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
    lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + i * 20));
    ctx.fillStyle = '#b8b8b8';
    ctx.font = '14px monospace';
    ctx.fillText('The game has stopped. Reload the page to start again.', w / 2, h / 2 + 24 + Math.min(4, lines.length) * 20);
    ctx.restore?.();
  } catch (err) { /* nothing more can be done */ }
}

// Install the window handlers. `onCrash(message)` stops the loop, silences audio and draws; it is
// called at most once. `target` is injectable for tests.
export function installCrashHandler(onCrash, target = globalThis.window) {
  const handle = (e) => {
    if (state.crashed || fromExtension(e)) return;
    state.crashed = true;
    state.message = describeError(e);
    try { onCrash(state.message); } catch (err) { /* the handler must not throw */ }
  };
  target?.addEventListener?.('error', handle);
  target?.addEventListener?.('unhandledrejection', handle);
  return handle;
}
