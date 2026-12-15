import { PLAYER } from '../config/player.js';
import { input } from '../input/input-state.js';
import { game } from '../core/state.js';
import { createPlayer } from './player-state.js';
import { createStamina } from './stamina.js';
import { updateMovement } from './movement.js';
import { tryMantle, updateMantle } from './mantle.js';
import { createFlashlight } from './flashlight.js';
import { createMelee } from './melee.js';
import { damage } from './health.js';

// プレイヤー統括: 入力 → 視点 → 移動/マントル → 近接 → カメラ反映
export function createPlayerController(camera, col, getEnemies) {
  const p = createPlayer(), stamina = createStamina(), flash = createFlashlight(camera), melee = createMelee(camera, getEnemies);
  let t = 0, eye = PLAYER.eye;
  const sync = (dt) => {
    const targetEye = p.mantle ? PLAYER.eye - 0.25 : p.h < PLAYER.height ? PLAYER.eyeCrouch : PLAYER.eye;
    eye += (targetEye - eye) * Math.min(1, dt * 12);
    p.shake = Math.max(0, p.shake - dt * 2.5);
    const sh = p.shake * 0.08, bob = p.grounded && !p.slide ? Math.sin(t * 9) * Math.min(1, Math.hypot(p.vx, p.vz) / 7) * 0.035 : 0;
    camera.position.set(p.x + (Math.random() - 0.5) * sh, p.y + eye + bob + (Math.random() - 0.5) * sh, p.z);
    camera.rotation.set(p.pitch, p.yaw, p.slide ? -0.06 : 0);
    const fov = 75 + (p.dashing ? 7 : 0) + (p.slide ? 4 : 0);
    if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 8); camera.updateProjectionMatrix(); }
  };
  return {
    p, stamina,
    update(dt) {
      t += dt;
      const [dx, dy] = input.takeLook();
      p.yaw -= dx; p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch - dy));
      if (input.take('light')) flash.toggle();
      stamina.update(dt);
      if (p.mantle) updateMantle(p, dt);
      else { updateMovement(p, dt, col, stamina); tryMantle(p, col, stamina); }
      melee.update(dt, p, stamina);
      flash.update(t);
      sync(dt);
    },
    // 敵からの被弾
    takeHit(dmg, fromX, fromZ) {
      damage(dmg, 'enemy');
      const dx = p.x - fromX, dz = p.z - fromZ, d = Math.hypot(dx, dz) || 1;
      p.vx += dx / d * 3; p.vz += dz / d * 3;
    },
    get eyePos() { return [p.x, p.y + eye, p.z]; },
    get inSafe() { return game.inSafe; },
  };
}
