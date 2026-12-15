import { input } from './input-state.js';
import { bus } from '../core/events.js';

// 右下アクションボタン。data-btn: jump attack kick dash light slide
const HELD = new Set(['dash', 'jump']);
export function initButtons(root) {
  root.querySelectorAll('[data-btn]').forEach((btn) => {
    const name = btn.dataset.btn;
    const ids = new Set();
    btn.addEventListener('pointerdown', (e) => {
      ids.add(e.pointerId); btn.setPointerCapture(e.pointerId); btn.classList.add('is-down');
      if (name === 'slide') input.press('crouch');
      else input.press(name);
      if (HELD.has(name)) input.held[name] = true;
      e.preventDefault();
    });
    const up = (e) => {
      ids.delete(e.pointerId);
      if (ids.size === 0) { btn.classList.remove('is-down'); if (HELD.has(name)) input.held[name] = false; }
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  });
  // iOS のジェスチャ（ピンチ拡大・長押しメニュー）抑止
  ['gesturestart', 'gesturechange', 'contextmenu'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  bus.on('start', () => input.reset());
}
