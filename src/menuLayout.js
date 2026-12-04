// Where menu items sit on screen (view pixels). Shared by the renderer and by mouse handling, so
// what is drawn is what can be clicked. Pure, no DOM. Same idea as src/pickLayout.js.
import { VIEW_W } from './config.js';
import { MENU } from './ui.config.js';

// Items per context. kind: 'button' | 'slider' | 'toggle'. A slider has a value 0 to 1.
export const MENUS = {
  title: [
    { id: 'play', label: 'Play', kind: 'button' },
    { id: 'howto', label: 'How to play', kind: 'button' },
    { id: 'history', label: 'Run history', kind: 'button' },
    { id: 'settings', label: 'Settings', kind: 'button' },
    { id: 'sanctum', label: 'Sanctum', kind: 'button' }, // last, so the older menu paths keep their indexes
  ],
  pause: [
    { id: 'resume', label: 'Resume', kind: 'button' },
    { id: 'settings', label: 'Settings', kind: 'button' },
    { id: 'howto', label: 'How to play', kind: 'button' },
    { id: 'quit', label: 'Quit to title', kind: 'button' },
  ],
  howto: [{ id: 'back', label: 'Back', kind: 'button' }],
  history: [{ id: 'back', label: 'Back', kind: 'button' }],
  settings: [
    { id: 'master', label: 'Volume', kind: 'slider' },
    { id: 'music', label: 'Music', kind: 'slider' },
    { id: 'sfx', label: 'Effects', kind: 'slider' },
    { id: 'shake', label: 'Screen shake', kind: 'slider' },
    { id: 'mute', label: 'Mute', kind: 'toggle' },
    { id: 'fullscreen', label: 'Fullscreen', kind: 'toggle' },
    { id: 'back', label: 'Back', kind: 'button' },
  ],
};

const TOP = { title: 164, pause: 228, howto: 478, history: 488 };
const ROW_TOP = 112;
const ROW_GAP = 44;
export const TRACK = { x: 400, w: 300 };

// Rectangles for a context: [{ id, label, kind, x, y, w, h, track? }]. Slider rows are wide, with
// the track inside; buttons are centred.
export function menuRects(context) {
  const items = MENUS[context] ?? [];
  const { w, h, gap } = MENU.button;
  return items.map((it, i) => {
    if (context === 'settings') {
      if (it.id === 'back') {
        return { ...it, x: (VIEW_W - w) / 2, y: ROW_TOP + 6 * ROW_GAP + 14, w, h };
      }
      return { ...it, x: 150, y: ROW_TOP + i * ROW_GAP, w: VIEW_W - 300, h: 36, track: { x: TRACK.x, w: TRACK.w } };
    }
    if (context === 'howto' || context === 'history') return { ...it, x: (VIEW_W - w) / 2, y: TOP[context], w, h };
    return { ...it, x: (VIEW_W - w) / 2, y: TOP[context] + i * (h + gap), w, h };
  });
}

// Index of the item under (x, y), or -1.
export function itemAt(context, x, y) {
  const rects = menuRects(context);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// Slider value (0 to 1) for a pointer x over a slider rectangle.
export function sliderValue(rect, x) {
  const t = rect.track;
  return Math.max(0, Math.min(1, (x - t.x) / t.w));
}
