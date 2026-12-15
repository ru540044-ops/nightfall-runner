import { Timer } from 'three';

// setAnimationLoop + Timer（Clock は r183 で非推奨）。dt は 1/20 秒でクランプ
export function startLoop(renderer, update) {
  const timer = new Timer();
  timer.connect(document);
  renderer.setAnimationLoop((ts) => {
    timer.update(ts);
    update(Math.min(timer.getDelta(), 1 / 20));
  });
}
