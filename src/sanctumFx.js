// Purchase feedback on the Sanctum web. Pure state with an explicit clock (seconds), no DOM: ui.js
// records what a purchase changed, menus.js asks how each thing should look at time `t`.
//
// A purchase that works:  the box flashes gold, "-cost" floats up from it, ember sparks burst out (the
//                         small squares that fade as they fall), gold runs along each line it just lit, and nodes,
//                         hubs and lines it revealed fade in once the gold arrives.
// A purchase that fails:  the box shakes.
// Purely visual: nothing here touches the store or the rules.
import { NODE, BRANCHES } from './tree.config.js';
import { visibility } from './tree.js';
import { webLines, hubVisible, BOX } from './sanctumLayout.js';

export const FX = {
  flash: 0.35,
  float: 0.9, floatRise: 26,
  wire: 0.4,
  reveal: 0.45, revealDelay: 0.3, // fades start as the gold reaches the end of the lines
  shake: 0.3, shakePx: 4,
  spark: 0.55, sparks: 14,
};

export const sfx = { list: [] };
export const fxNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
const lineKey = (l) => `${l.a.join(',')}>${l.b.join(',')}`;

// 0..1 through an effect, or null when it has not started or is over.
function progress(e, t) {
  const p = (t - e.t0 - (e.delay ?? 0)) / e.dur;
  return p < 0 || p >= 1 ? null : p;
}
const find = (t, kind, test) => {
  for (const e of sfx.list) if (e.kind === kind && test(e)) { const p = progress(e, t); if (p !== null) return p; }
  return null;
};
// Before its delay a reveal is still hidden (alpha 0), so a revealed node does not flicker in early.
const revealAlpha = (t, kind, test) => {
  for (const e of sfx.list) {
    if (e.kind !== kind || !test(e)) continue;
    const p = (t - e.t0 - e.delay) / e.dur;
    if (p < 1) return Math.max(0, p) * (1 - e.from) + e.from;
  }
  return 1;
};

// Record a purchase of `id` for `cost`, given the ranks before and after.
export function bought(id, cost, before, after, t = fxNow(), rand = Math.random) {
  prune(t);
  const L = sfx.list;
  L.push({ kind: 'flash', id, t0: t, dur: FX.flash });
  L.push({ kind: 'float', id, text: `-${cost}`, t0: t, dur: FX.float });
  for (let i = 0; i < FX.sparks; i++) {
    const a = (i / FX.sparks) * Math.PI * 2 + rand() * 0.5;
    const v = 90 + rand() * 70;
    const c = Math.cos(a); const n = Math.sin(a);
    const edge = Math.min(BOX.w / 2 / (Math.abs(c) || 1e-9), BOX.h / 2 / (Math.abs(n) || 1e-9)); // start on the box's border
    L.push({ kind: 'spark', id, ox: c * edge, oy: n * edge, vx: c * v, vy: n * v, t0: t, dur: FX.spark * (0.7 + rand() * 0.3) });
  }
  const was = new Map(webLines(before, true).map((l) => [lineKey(l), l]));
  for (const l of webLines(after, true)) {
    const old = was.get(lineKey(l));
    if (l.met && (!old || !old.met)) L.push({ kind: 'wire', key: lineKey(l), t0: t, dur: FX.wire });
    else if (!old) L.push({ kind: 'line', key: lineKey(l), from: 0, t0: t, delay: FX.revealDelay, dur: FX.reveal });
  }
  for (const n of Object.values(NODE)) {
    const v0 = visibility(n.id, before);
    const v1 = visibility(n.id, after);
    if (v0 === v1 || v1 === 'hidden') continue;
    L.push({ kind: 'node', id: n.id, from: v0 === 'hidden' ? 0 : 0.35, t0: t, delay: FX.revealDelay, dur: FX.reveal });
  }
  for (const b of BRANCHES) {
    if (!hubVisible(b, before) && hubVisible(b, after)) L.push({ kind: 'hub', id: b.id, from: 0, t0: t, delay: FX.revealDelay, dur: FX.reveal });
  }
}

// Record a purchase of `id` that could not happen.
export function refused(id, t = fxNow()) {
  prune(t);
  sfx.list.push({ kind: 'shake', id, t0: t, dur: FX.shake });
}

// Drop finished effects (called on every new one, and by the renderer).
export function prune(t = fxNow()) {
  sfx.list = sfx.list.filter((e) => t < e.t0 + (e.delay ?? 0) + e.dur);
}
export const clear = () => { sfx.list = []; };

// ---------- what the renderer asks ----------
export const flashAlpha = (id, t) => { const p = find(t, 'flash', (e) => e.id === id); return p === null ? 0 : 0.7 * (1 - p); };
export const shakeX = (id, t) => { const p = find(t, 'shake', (e) => e.id === id); return p === null ? 0 : Math.round(Math.sin(p * Math.PI * 6) * FX.shakePx * (1 - p)) || 0; };
export const nodeAlpha = (id, t) => revealAlpha(t, 'node', (e) => e.id === id);
export const hubAlpha = (id, t) => revealAlpha(t, 'hub', (e) => e.id === id);
export const lineAlpha = (l, t) => revealAlpha(t, 'line', (e) => e.key === lineKey(l));
// How far the gold has run along a newly lit line (0..1), or null when it is not animating.
export const wireProgress = (l, t) => find(t, 'wire', (e) => e.key === lineKey(l));

// Floating "-cost" labels: [{ id, text, dy (px up from the box top), alpha }].
export function floats(t) {
  const out = [];
  for (const e of sfx.list) {
    if (e.kind !== 'float') continue;
    const p = progress(e, t);
    if (p !== null) out.push({ id: e.id, text: e.text, dy: FX.floatRise * p, alpha: p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4 });
  }
  return out;
}

// Sparks: [{ id, x, y (world px from the node centre), frame (0..frames-1), life (1 at birth, falling to 0) }].
export function sparks(t, frames = 4) {
  const out = [];
  for (const e of sfx.list) {
    if (e.kind !== 'spark') continue;
    const p = progress(e, t);
    if (p === null) continue;
    const s = p * e.dur;
    out.push({ id: e.id, x: e.ox + e.vx * s, y: e.oy + e.vy * s + 60 * s * s, frame: Math.min(frames - 1, Math.floor(p * frames)), life: 1 - p });
  }
  return out;
}
