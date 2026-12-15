import { SpotLight, Object3D } from 'three';
import { ATMO } from '../config/atmosphere.js';
import { game } from '../core/state.js';
import { bus } from '../core/events.js';

// 懐中電灯: カメラに固定した SpotLight（影なし）
export function createFlashlight(camera) {
  const F = ATMO.flashlight;
  const light = new SpotLight(0xfff2d0, 0, F.distance, F.angle, F.penumbra, 2);
  const target = new Object3D(); target.position.set(0, 0, -6);
  light.position.set(0.15, -0.1, 0); camera.add(light, target); light.target = target;
  return {
    toggle() { game.lightOn = !game.lightOn; bus.emit('lightToggle', game.lightOn); },
    update(t) {
      // 感染が進むと光が不安定になる
      const flick = game.bio < 25 && game.lightOn ? 0.75 + 0.25 * Math.sin(t * 37) * Math.sin(t * 11) : 1;
      light.intensity = game.lightOn ? F.intensity * flick : 0;
    },
  };
}
