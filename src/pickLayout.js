// Where the pick cards sit on screen (view pixels). Shared by the renderer and by click handling,
// so what is drawn is what can be clicked. Pure, no DOM.
import { VIEW_W } from './config.js';
import { wrapText } from './art/font.js';

export const CARD_W = 250;
export const CARD_H = 230;
export const CARD_Y = 140;
const GAP = 24;

// Rectangles { x, y, w, h } for n cards, centred.
export function pickCardRects(n) {
  const x0 = (VIEW_W - (CARD_W * n + GAP * (n - 1))) / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: x0 + i * (CARD_W + GAP), y: CARD_Y, w: CARD_W, h: CARD_H,
  }));
}

// Index of the card under (x, y), or -1.
export function cardAt(x, y, n) {
  const rects = pickCardRects(n);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// The effect text and the synergy line of a card, as rows { text, y, syn } with y from the card's top
// (baselines, 2x text). Four rows fit at a 19 px pitch; five fit at 17. The font never gets smaller.
export function cardTextRows(descText, synNames, cw = CARD_W) {
  const desc = wrapText(descText ?? '', cw - 24, 2);
  const syn = synNames.length ? wrapText(`Synergy: ${synNames.join(', ')}`, cw - 24, 2) : [];
  const pitch = desc.length + syn.length <= 4 ? 19 : 17;
  return [
    ...desc.map((text, n) => ({ text, y: 150 + n * pitch, syn: false })),
    ...syn.map((text, n) => ({ text, y: 154 + (desc.length + n) * pitch, syn: true })),
  ];
}
