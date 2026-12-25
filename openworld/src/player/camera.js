// カメラ: 後ろから見る・自分の目で見る。壁にめりこまないように寄り、車では進む向きへゆっくり回る
import { eyeOf } from '../cars/cockpit.js';
import { lookLens, setLens } from '../render/lens.js';

export function createCamera(camera, solids) {
  const C = { yaw: 0, pitch: -0.12, first: false, fix: null, dist: 3.2, idle: 9, x: 0, y: 0, z: 0, shake: 0, fov: 62, off: 0 }, wrap = (a) => a - Math.round(a / 6.28319) * 6.28319, sm = (a, b, k) => a + (b - a) * k; const B = {}; let fx = 0, fy = 0, fz = 0, ready = false, bob = 0, roll = 0;
  C.snap = () => { ready = false; }; const zoom = (f) => { C.fov = f; if (Math.abs(camera.fov - f) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); } };
  /** t = { x, y, z, yaw, speed, kind: 'walk' | 'car' | 'train', model, steps, lean } */
  C.update = (dt, I, t, time) => {
    if (C.fix) { const f = C.fix; if (f.tx === undefined) setLens(camera, f.x, f.y, f.z, f.pitch, f.yaw, f.roll || 0); else lookLens(camera, f.x, f.y, f.z, f.tx, f.ty, f.tz); ready = false; return zoom(f.fov || 55); }   // 遊びの間は、遊びが決めた所から見る
    const car = t.kind === 'car', moved = Math.abs(I.lookX) + Math.abs(I.lookY) > 1e-4; C.idle = moved || (I.dragging() && I.touch) ? 0 : C.idle + dt; C.yaw = wrap(C.yaw - I.lookX); C.pitch = Math.max(-1.25, Math.min(1.1, C.pitch - I.lookY));
    if (car && C.idle > (I.touch ? 0.7 : 1.1) && t.speed > 1) { const back = t.back ? Math.PI : 0; C.yaw += wrap(t.yaw + Math.PI + back - C.yaw) * Math.min(1, dt * 2.6); C.pitch += ((C.first ? -0.03 : -0.16) - C.pitch) * Math.min(1, dt * 1.6); } else if (!car && t.kind === 'walk' && I.touch && C.idle > 1.2 && t.speed > 1) C.yaw += wrap(t.yaw + Math.PI - C.yaw) * Math.min(1, dt * 0.9);
    const sy = Math.sin(C.yaw), cy = Math.cos(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch), big = car ? 1 : t.size || 1, H = car ? (t.model.bike ? 1.25 : t.model.H * 0.8) : 1.5 * big + Math.max(0, big - 1) * 0.7, k = ready ? 1 - Math.exp(-dt * (car ? 26 : t.sky ? 18 + t.speed : 16)) : 1; fx = sm(fx, t.x, k); fy = sm(fy, t.y + H, ready ? 1 - Math.exp(-dt * (t.sky ? 24 : 11)) : 1); fz = sm(fz, t.z, k); ready = true;
    if (t.lens?.self) { const h = t.y + (t.eye ? t.eye - 0.05 : 1.56), d = 0.86, q = solids.ray(t.x, h, t.z, t.x + sy * d, h, t.z + cy * d, 0.08); setLens(camera, t.x + sy * d * q + cy * 0.14, h - sp * 0.5 + 0.05, t.z + cy * d * q - sy * 0.14, C.pitch, C.yaw); return zoom(56); }
    let X = 0, Y = 0, Z = 0, body = null; if (C.first) {
      let ex = t.x, ey = t.y + (t.eye || 1.63 * big), ez = t.z; const s = Math.sin(t.yaw), c = Math.cos(t.yaw); if (car) { const e = t.model.bike ? [0, 1.52, 0.12] : eyeOf(t.model, t.side); ex += s * e[2] + c * e[0]; ez += c * e[2] - s * e[0]; ey = t.y + e[1]; body = B; B.x = t.x; B.y = t.y; B.z = t.z; B.yaw = t.yaw; B.up = e[1]; } else { ex += s * 0.12; ez += c * 0.12; bob = sm(bob, t.speed > 0.5 ? Math.sin(t.steps * Math.PI) * 0.028 * Math.min(1.6, t.speed / 2.4) : 0, Math.min(1, dt * 14)); ey += bob; } X = ex; Y = ey; Z = ez;
    } else {
      const want = car ? 3.4 + t.model.L * 0.62 + Math.min(2.2, t.speed * 0.045) : t.kind === 'train' ? 13 : 3.05 * big + (t.sky ? 0.9 + Math.min(1.5, t.speed * 0.025) : 0), side = car || t.kind === 'train' ? 0 : 0.42 * big, lift = car ? 0.55 : 0; let ox = fx + cy * side, oy = fy + lift, oz = fz - sy * side; if (side) { const q = solids.ray(fx, fy, fz, ox, oy, oz, 0.14); ox = fx + (ox - fx) * q; oz = fz + (oz - fz) * q; }
      const bx = sy * cp, by = -sp, bz = cy * cp, q = solids.ray(ox, oy, oz, ox + bx * want, oy + by * want, oz + bz * want, 0.2), d = Math.max(0.5 * Math.min(1, big), want * q - 0.06); C.dist = d < C.dist ? sm(C.dist, d, Math.min(1, dt * 30)) : sm(C.dist, d, Math.min(1, dt * 3.5)); const g = solids.ground(ox + bx * C.dist, oz + bz * C.dist, oy, 0.1) + 0.22; X = ox + bx * C.dist; Y = Math.max(g, oy + by * C.dist); Z = oz + bz * C.dist;
    }
    if (C.shake > 0.001) { C.shake *= Math.exp(-dt * 5); X += Math.sin(time * 71) * C.shake * 0.12; Y += Math.sin(time * 93) * C.shake * 0.1; } roll = sm(roll, C.first && t.lean ? t.lean * 0.7 : 0, Math.min(1, dt * 6)); setLens(camera, X, Y, Z, C.pitch, C.yaw, -roll, body);
    if (t.lens) return zoom((Math.atan(0.6 / t.lens.zoom) * 360) / Math.PI); const f = (car || t.sky ? 62 + Math.min(16, t.speed * 0.3) : t.speed > 4 ? 66 : 62) + (innerHeight > innerWidth ? 10 : 0); C.fov = sm(C.fov, f, Math.min(1, dt * 3)); if (Math.abs(camera.fov - C.fov) > 0.05) { camera.fov = C.fov; camera.updateProjectionMatrix(); }
  };
  return C;
}
