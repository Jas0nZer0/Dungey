// Minimap and full-map overlay with fog of war. No DOM import: `createMinimap({ makeCanvas })` takes a
// canvas factory, so Node tests pass a fake one.
//
// State: one byte per tile, `explored` (0 unseen, 1 floor, 2 wall, 3 prop). It only grows while a
// floor lasts and is cleared when the map changes (a new floor, a new run), detected by
// game.mapVersion and the layout object. The stairs are an ordinary floor tile here: they are
// drawn exactly like any other floor, before and after they unlock. The arrow (src/arrow.js) is
// the only pointer to them.
//
// Drawing: a cache canvas of one pixel per tile holds everything explored. Revealing writes the
// new pixels and uploads only the changed rectangle; the theme changing (at most once a floor)
// repaints the cache once from `explored`. A frame is then one drawImage of the window around
// the player, a few small rectangles for markers, and nothing that loops over tiles.
import { map, mapWidth, mapHeight } from './map.js';
import { TILE } from './config.js';
import { MINIMAP } from './ui.config.js';

const UNSEEN = 0;
const FLOOR = 1;
const WALL = 2;
const PROP = 3;

const css = (c) => `rgba(${c[0]},${c[1]},${c[2]},${(c[3] ?? 255) / 255})`;

export function createMinimap({ makeCanvas }) {
  let w = 0;
  let h = 0;
  let explored = new Uint8Array(0);
  let count = 0;
  let owner = null; // { version, layout } the explored set belongs to
  let lastTx = -1e9;
  let lastTy = -1e9;
  let canvas = null;
  let cctx = null;
  let img = null;
  let dirty = null; // { x0, y0, x1, y1 } changed pixels not yet uploaded
  let level = -1; // theme the pixels are painted for
  let pal = null; // { floor, wall, prop, bg, player, enemy, boss } colours for that theme

  function allocate() {
    w = mapWidth;
    h = mapHeight;
    explored = new Uint8Array(w * h);
    count = 0;
    canvas = makeCanvas(w, h);
    cctx = canvas.getContext('2d');
    img = cctx.createImageData(w, h); // transparent: unexplored tiles show the panel behind
    dirty = null;
    level = -1; // repaint colours on the next setColors
  }

  function paint(i, code) {
    if (!pal) return;
    const c = code === WALL ? pal.wall : code === PROP ? pal.prop : pal.floor;
    const o = i * 4;
    img.data[o] = c[0];
    img.data[o + 1] = c[1];
    img.data[o + 2] = c[2];
    img.data[o + 3] = 255;
  }

  function mark(x, y) {
    const i = y * w + x;
    if (explored[i] !== UNSEEN) return;
    const ch = map[y][x];
    const code = ch === '#' ? WALL : ch === 'o' ? PROP : FLOOR;
    explored[i] = code;
    count++;
    paint(i, code);
    if (!dirty) dirty = { x0: x, y0: y, x1: x, y1: y };
    else {
      if (x < dirty.x0) dirty.x0 = x;
      if (y < dirty.y0) dirty.y0 = y;
      if (x > dirty.x1) dirty.x1 = x;
      if (y > dirty.y1) dirty.y1 = y;
    }
  }

  // Is the line from (x0, y0) to (x1, y1) clear of walls? Bresenham; the end tile may be a wall.
  function sees(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;
    while (x !== x1 || y !== y1) {
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
      if (x === x1 && y === y1) return true;
      if (map[y]?.[x] === '#' || map[y]?.[x] === undefined) return false;
    }
    return true;
  }

  function reveal(tx, ty) {
    const R = MINIMAP.revealRadius;
    const R2 = R * R;
    for (let y = Math.max(0, ty - R); y <= Math.min(h - 1, ty + R); y++) {
      for (let x = Math.max(0, tx - R); x <= Math.min(w - 1, tx + R); x++) {
        const dx = x - tx;
        const dy = y - ty;
        if (dx * dx + dy * dy > R2) continue;
        if (explored[y * w + x] !== UNSEEN) continue;
        if ((Math.abs(dx) <= 1 && Math.abs(dy) <= 1) || sees(tx, ty, x, y)) mark(x, y);
      }
    }
  }

  function flush() {
    if (!dirty) return;
    cctx.putImageData(img, 0, 0, dirty.x0, dirty.y0, dirty.x1 - dirty.x0 + 1, dirty.y1 - dirty.y0 + 1);
    dirty = null;
  }

  const api = {
    // Reveal around the player's tile. `version` is game.mapVersion and `layout` is game.layout: a change
    // in either means a new map, so the explored set starts again. Cheap when the tile has not changed.
    track(version, layout, tx, ty) {
      if (!owner || owner.version !== version || owner.layout !== layout || w !== mapWidth || h !== mapHeight || !canvas) {
        allocate();
        owner = { version, layout };
        lastTx = -1e9;
        lastTy = -1e9;
      }
      if (tx === lastTx && ty === lastTy) return false;
      lastTx = tx;
      lastTy = ty;
      const before = count;
      reveal(tx, ty);
      flush();
      return count !== before;
    },
    // Paint colours for a theme (any key; a new key repaints). `colors` is the sheet's token table ([r, g, b, a] each).
    setColors(lv, colors) {
      if (lv === level && pal) return;
      pal = {
        floor: colors.mapFloor, wall: colors.mapWall, prop: colors.mapProp,
        bg: css(colors.mapBg), player: css(colors.mapPlayer), enemy: css(colors.mapEnemy), boss: css(colors.mapBoss),
        frame: css(colors.panelEdge),
      };
      level = lv;
      if (!canvas) return;
      for (let i = 0; i < explored.length; i++) if (explored[i] !== UNSEEN) paint(i, explored[i]);
      dirty = null;
      cctx.putImageData(img, 0, 0);
    },
    // Is tile (x, y) explored? (tests, and the enemy filter)
    isExplored: (x, y) => x >= 0 && y >= 0 && x < w && y < h && explored[y * w + x] !== UNSEEN,
    get count() { return count; },
    get size() { return { w, h }; },
    get canvas() { return canvas; },
    get explored() { return explored; },

    // The HUD minimap: a window of the cache around the player, then enemies and the player.
    draw(ctx, player, enemies) {
      if (!canvas || !pal) return;
      const { viewW, viewH, px, x, y } = MINIMAP;
      const ptx = player.x / TILE;
      const pty = player.y / TILE;
      const sx0 = Math.floor(ptx - viewW / 2);
      const sy0 = Math.floor(pty - viewH / 2);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(x, y, viewW * px, viewH * px);
      const cx0 = Math.max(0, sx0);
      const cy0 = Math.max(0, sy0);
      const cx1 = Math.min(w, sx0 + viewW);
      const cy1 = Math.min(h, sy0 + viewH);
      if (cx1 > cx0 && cy1 > cy0) {
        ctx.drawImage(canvas, cx0, cy0, cx1 - cx0, cy1 - cy0, x + (cx0 - sx0) * px, y + (cy0 - sy0) * px, (cx1 - cx0) * px, (cy1 - cy0) * px);
      }
      // Enemies: near the player and on explored tiles only (see MINIMAP.enemyRadius).
      const rr = MINIMAP.enemyRadius;
      let boss = null;
      ctx.fillStyle = pal.enemy;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        const tx = Math.floor(e.x / TILE);
        const ty = Math.floor(e.y / TILE);
        if (Math.abs(tx - ptx) > rr || Math.abs(ty - pty) > rr) continue;
        if (tx < sx0 || ty < sy0 || tx >= sx0 + viewW || ty >= sy0 + viewH) continue;
        if (explored[ty * w + tx] === UNSEEN) continue;
        if (e.type === 'boss') { boss = e; continue; }
        ctx.fillRect(x + (tx - sx0) * px, y + (ty - sy0) * px, px, px);
      }
      if (boss) {
        ctx.fillStyle = pal.boss;
        ctx.fillRect(x + (Math.floor(boss.x / TILE) - sx0) * px - 1, y + (Math.floor(boss.y / TILE) - sy0) * px - 1, px + 2, px + 2);
      }
      // The player: a light square with a dark rim, drawn last.
      const mx = x + (Math.floor(ptx) - sx0) * px;
      const my = y + (Math.floor(pty) - sy0) * px;
      ctx.fillStyle = '#000000';
      ctx.fillRect(mx - 2, my - 2, px + 4, px + 4);
      ctx.fillStyle = pal.player;
      ctx.fillRect(mx - 1, my - 1, px + 2, px + 2);
      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, viewW * px + 1, viewH * px + 1);
    },

    // Size and position of the full-map overlay: the whole floor at the largest whole-number scale
    // that fits, centred. Pure of the cache, so tests and the renderer agree.
    overlayRect(viewW) {
      const o = MINIMAP.overlay;
      const scale = Math.max(1, Math.floor(Math.min(o.maxW / (w || 1), o.maxH / (h || 1))));
      return { scale, x: Math.floor((viewW - w * scale) / 2), y: o.top, w: w * scale, h: h * scale };
    },
    // The full map: explored tiles of the whole floor plus the player. No enemies.
    drawFull(ctx, viewW, player) {
      if (!canvas || !pal) return null;
      const r = api.overlayRect(viewW);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16);
      ctx.drawImage(canvas, 0, 0, w, h, r.x, r.y, r.w, r.h);
      const mx = r.x + Math.floor(player.x / TILE) * r.scale;
      const my = r.y + Math.floor(player.y / TILE) * r.scale;
      ctx.fillStyle = '#000000';
      ctx.fillRect(mx - 2, my - 2, r.scale + 4, r.scale + 4);
      ctx.fillStyle = pal.player;
      ctx.fillRect(mx - 1, my - 1, r.scale + 2, r.scale + 2);
      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x - 8.5, r.y - 8.5, r.w + 17, r.h + 17);
      return r;
    },
  };
  return api;
}
