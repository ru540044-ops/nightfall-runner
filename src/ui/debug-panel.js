import { bus } from '../core/events.js';

// デバッグ: 昼/夜 強制切替ボタン + FPS 表示
export function createDebugPanel() {
  const fps = document.getElementById('fps'); let acc = 0, n = 0;
  document.getElementById('dbg-phase').addEventListener('click', () => bus.emit('debug:togglePhase'));
  return {
    update(dt, info) {
      acc += dt; n++;
      if (acc >= 0.5) { fps.textContent = `${Math.round(n / acc)} FPS · x${info.pr.toFixed(2)}`; acc = 0; n = 0; }
    },
  };
}
