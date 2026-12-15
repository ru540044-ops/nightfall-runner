import { input } from './input-state.js';

// 画面右半分ドラッグで視点移動
export function initLook(el, sens = 0.0048) {
  let id = null, lx = 0, ly = 0;
  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId; el.setPointerCapture(id); lx = e.clientX; ly = e.clientY; e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    input.addLook((e.clientX - lx) * sens, (e.clientY - ly) * sens);
    lx = e.clientX; ly = e.clientY;
  });
  const end = (e) => { if (e.pointerId === id) id = null; };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
