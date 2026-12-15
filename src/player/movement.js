import { PLAYER, STAMINA } from '../config/player.js';
import { input } from '../input/input-state.js';
import { bus } from '../core/events.js';
import { damage } from './health.js';

const approach = (v, t, a) => (v < t ? Math.min(v + a, t) : Math.max(v - a, t));

// 移動・ダッシュ・ジャンプ・スライド・しゃがみ・落下ダメージ
export function updateMovement(p, dt, col, stamina) {
  const P = PLAYER, sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const mx = input.moveX, my = input.moveY, mag = Math.min(1, Math.hypot(mx, my));
  let wx = -sin * my + cos * mx, wz = -cos * my - sin * mx;
  const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
  const speed = Math.hypot(p.vx, p.vz);

  // しゃがみ / スライド（crouch 入力はトグル）
  if (input.take('crouch') && p.grounded) {
    if (!p.crouch && speed > P.slideMinSpeed && p.slide <= 0) { p.slide = P.slideTime; p.slideDx = p.vx / speed; p.slideDz = p.vz / speed; p.crouch = true; }
    else p.crouch = !p.crouch;
  }
  if (p.slide > 0) { p.slide -= dt; if (p.slide <= 0) p.slide = 0; }
  const wantH = p.crouch ? P.crouchHeight : P.height;
  if (wantH > p.h) { if (!col.overlaps(p.x, p.y, p.z, P.radius, wantH)) p.h = wantH; else p.crouch = true; }
  else p.h = wantH;

  p.dashing = input.held.dash && my > 0.3 && !stamina.exhausted && p.grounded && !p.crouch;
  if (p.dashing) stamina.drain(15, dt);

  // 接地中の水平速度
  if (p.grounded) {
    if (p.slide > 0) {
      const sp = P.slideEnd + (P.slideSpeed - P.slideEnd) * (p.slide / P.slideTime);
      p.vx = p.slideDx * sp; p.vz = p.slideDz * sp;
    } else {
      const target = (p.crouch ? P.crouchSpeed : p.dashing ? P.dash : P.walk) * (p.dashing ? 1 : mag);
      const a = P.groundAccel * dt;
      p.vx = approach(p.vx, wx * target, a); p.vz = approach(p.vz, wz * target, a);
    }
  } else if (wl > 0) {
    const t = Math.max(P.walk, speed), a = P.airAccel * dt;
    p.vx = approach(p.vx, wx * t, a); p.vz = approach(p.vz, wz * t, a);
  }

  // ジャンプ（コヨーテ + 先行入力）
  if (input.take('jump')) p.jumpBuf = P.jumpBuffer; else p.jumpBuf -= dt;
  p.coyote = p.grounded ? P.coyote : p.coyote - dt;
  if (p.jumpBuf > 0 && p.coyote > 0 && p.slide <= 0) {
    const tired = stamina.exhausted;
    p.vy = P.jumpV * (tired ? P.fatigueJumpV : 1);
    if (tired) { p.vx *= P.fatigueJumpH; p.vz *= P.fatigueJumpH; }
    stamina.spend(STAMINA.jump);
    p.jumpBuf = 0; p.coyote = 0; p.grounded = false; p.crouch = false; p.slide = 0;
    bus.emit('jump', {}); bus.emit('noise', { x: p.x, y: p.y, z: p.z, r: 8 });
  }
  p.vy = Math.max(-P.maxFall, p.vy - P.gravity * dt);

  const was = p.grounded;
  const res = col.move(p, dt, P.radius, p.h);
  p.grounded = res.ground;
  if (!p.grounded) p.peakY = Math.max(p.peakY, p.y);
  if (!was && p.grounded) {
    const drop = p.peakY - p.y;
    if (drop > 0.8) bus.emit('land', { drop });
    if (drop > P.fall.safe) { damage((drop - P.fall.safe) * P.fall.perMeter, 'fall'); p.shake = Math.min(1, drop / 10); }
    bus.emit('noise', { x: p.x, y: p.y, z: p.z, r: Math.min(16, 4 + drop * 1.5) });
  }
  if (p.grounded) p.peakY = p.y;

  // 足音ノイズ（ダッシュ時）
  p.noiseT -= dt;
  if (p.dashing && p.noiseT <= 0) { p.noiseT = 0.4; bus.emit('noise', { x: p.x, y: p.y, z: p.z, r: 16 }); }
  if (p.grounded && speed > 1 && p.slide <= 0) { p.stepT -= dt * speed; if (p.stepT <= 0) { p.stepT = 2.2; bus.emit('step', { dash: p.dashing, y: p.y, crouch: p.crouch }); } }
  if (p.y < -5) damage(999, 'fall');
}
