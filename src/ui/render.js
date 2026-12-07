/** Tiny pub/sub so any screen can ask every screen to redraw. */
const renderers = new Set();

export function onRender(fn) {
  renderers.add(fn);
}

export function refresh() {
  renderers.forEach(fn => {
    try { fn(); } catch (error) { console.error(error); }
  });
}
