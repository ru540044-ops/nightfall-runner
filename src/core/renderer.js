import { WebGLRenderer, PerspectiveCamera } from 'three';

// WebGLRenderer + 動的解像度（iOS の負荷対策）
export function createRenderer(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const camera = new PerspectiveCamera(75, 1, 0.1, 220);
  camera.rotation.order = 'YXZ';
  const maxPR = Math.min(window.devicePixelRatio || 1, 2);
  let pr = Math.min(maxPR, 1.5);
  let slow = 0, fast = 0;

  function resize() {
    const vv = window.visualViewport;
    const w = Math.round(vv ? vv.width : window.innerWidth);
    const h = Math.round(vv ? vv.height : window.innerHeight);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  window.visualViewport?.addEventListener('resize', resize);

  // フレーム時間が悪ければ解像度を下げ、余裕があれば戻す
  function adapt(dt) {
    if (dt > 0.026) { slow += dt; fast = 0; } else if (dt < 0.015) { fast += dt; slow = 0; } else { slow = fast = 0; }
    if (slow > 2 && pr > 0.75) { pr = Math.max(0.75, pr - 0.25); slow = 0; resize(); }
    else if (fast > 6 && pr < maxPR) { pr = Math.min(maxPR, pr + 0.25); fast = 0; resize(); }
  }
  return { renderer, camera, resize, adapt, get pixelRatio() { return pr; } };
}
