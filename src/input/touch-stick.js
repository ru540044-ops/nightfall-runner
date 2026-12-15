import { input } from './input-state.js';

// 左下バーチャルスティック（Pointer Events、マルチタッチ対応）
export function initStick(el) {
  const knob = el.querySelector('.stick__knob');
  const R = 46, DEAD = 0.12;
  let id = null, cx = 0, cy = 0;
  function set(dx, dy) {
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    knob.style.setProperty('--dx', dx + 'px');
    knob.style.setProperty('--dy', dy + 'px');
    let mx = dx / R, my = -dy / R;
    if (Math.hypot(mx, my) < DEAD) mx = my = 0;
    input.moveX = mx; input.moveY = my;
  }
  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId; el.setPointerCapture(id);
    const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    set(e.clientX - cx, e.clientY - cy); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
  const end = (e) => { if (e.pointerId === id) { id = null; set(0, 0); } };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
