import { input } from './input-state.js';
import { bus } from '../core/events.js';
import { game } from '../core/state.js';

// PC 用: WASD + マウス(PointerLock)。Space ジャンプ / Shift ダッシュ / C スライド・しゃがみ / LMB 攻撃 / Q キック / F ライト / N 昼夜切替
export function initKeyboardMouse(canvas) {
  const k = {};
  const upd = () => {
    input.moveX = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    input.moveY = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    input.held.dash = !!(k.ShiftLeft || k.ShiftRight);
    input.held.jump = !!k.Space;
  };
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    k[e.code] = true;
    if (e.code === 'Space') input.press('jump');
    if (e.code === 'KeyC' || e.code === 'ControlLeft') input.press('crouch');
    if (e.code === 'KeyQ') input.press('kick');
    if (e.code === 'KeyF') input.press('light');
    if (e.code === 'KeyE') input.press('act');
    if (e.code === 'KeyJ' || e.code === 'Tab') { bus.emit('ui:journal'); e.preventDefault(); }
    if (e.code === 'KeyP') bus.emit('ui:settings');
    if (e.code === 'KeyN') bus.emit('debug:togglePhase');
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    upd();
  });
  addEventListener('keyup', (e) => { k[e.code] = false; upd(); });
  canvas.addEventListener('mousedown', (e) => {
    if (game.status !== 'playing') return;
    if (document.pointerLockElement !== canvas) { canvas.requestPointerLock?.(); return; }
    if (e.button === 0) input.press('attack');
    if (e.button === 2) input.press('kick');
  });
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) input.addLook(e.movementX * 0.0022, e.movementY * 0.0022);
  });
}
