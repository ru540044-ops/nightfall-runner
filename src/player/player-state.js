import { PLAYER } from '../config/player.js';
import { START } from '../world/layout.js';

// プレイヤーの物理状態（各モジュールが共有して読み書き）
export function createPlayer() {
  return {
    x: START.x, y: START.y, z: START.z, vx: 0, vy: 0, vz: 0,
    yaw: Math.PI, pitch: 0, h: PLAYER.height, eyeY: PLAYER.eye,
    grounded: true, coyote: 0, jumpBuf: 0, peakY: START.y,
    crouch: false, slide: 0, slideDx: 0, slideDz: 0, dashing: false, stepT: 0, noiseT: 0,
    mantle: null, shake: 0, dead: false,
  };
}
