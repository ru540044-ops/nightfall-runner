// 戦いの音: 近くで戦う人数に合わせて、刃の音・ときの声・太鼓
import * as sound from './sound.js';
let beat = 0, clash = 0, shout = 0;
export function battleSound(s, view, run, dt) {
  if (!run) return;
  let n = 0;
  for (const f of s.foes) if ((f.target || f.wall) && Math.hypot(f.x - view.x, f.z - view.z) < view.dist) n++;
  if (!n) { clash = shout = 0; return; }
  const k = Math.min(1, n / 6);
  if ((clash -= dt) <= 0) { clash = 0.05 + Math.random() * 0.22 * (1.3 - k); sound.clang(0.03 + 0.05 * k * Math.random()); }
  if ((shout -= dt) <= 0) { shout = 1.6 + Math.random() * 2.6; sound.cry(0.05 + 0.08 * k); }
  if ((beat -= dt) <= 0) { beat = s.wave.total ? 0.62 : 1.3; sound.drum(1, 0.22 + 0.2 * k); }
}
