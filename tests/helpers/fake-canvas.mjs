// A recording stand-in for the browser canvas, for tests that run render.js in Node.
// Main canvas: records every call with its arguments, and the net translate offset in force at
// each drawImage. Offscreen canvases (the sprite atlas) keep real pixel buffers.
export function installFakeCanvas() {
  const rec = { calls: [], sets: {}, tx: 0, ty: 0 };
  const stack = [];
  const ctx = new Proxy({}, {
    get(_t, k) {
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return (...a) => { rec.calls.push({ k, a }); return { addColorStop() {} }; };
      // save and restore keep the translate offset and the style properties, like a real context
      if (k === 'save') return () => { stack.push([rec.tx, rec.ty, { ...rec.sets }]); rec.calls.push({ k }); };
      if (k === 'restore') return () => { const [x, y, sets] = stack.pop() ?? [0, 0, {}]; rec.tx = x; rec.ty = y; rec.sets = sets; rec.calls.push({ k }); };
      if (k === 'translate') return (x, y) => { rec.tx += x; rec.ty += y; rec.calls.push({ k, a: [x, y] }); };
      return (...a) => {
        rec.calls.push({
          k, a, tx: rec.tx, ty: rec.ty, shadow: rec.sets.shadowBlur ?? 0, fill: rec.sets.fillStyle,
        });
        return a[0];
      };
    },
    set(_t, k, v) { rec.sets[k] = v; return true; },
  });
  const offscreen = (w, h) => ({
    width: w,
    height: h,
    getContext: () => ({
      createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }),
      putImageData() {},
      drawImage() {},
      fillRect() {},
    }),
  });
  globalThis.document = {
    getElementById: () => ({ getContext: () => ctx, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }),
    createElement: () => offscreen(1, 1),
  };
  globalThis.window = { addEventListener() {}, innerWidth: 960, innerHeight: 540 };
  return {
    rec,
    offscreen,
    reset() { rec.calls = []; rec.sets = {}; rec.tx = 0; rec.ty = 0; stack.length = 0; },
    count: (k) => rec.calls.filter((c) => c.k === k).length,
    of: (k) => rec.calls.filter((c) => c.k === k),
  };
}
