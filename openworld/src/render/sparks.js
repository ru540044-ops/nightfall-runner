// ひかりの粒: 銃口の光・弾の線・火花・なぐった時の光。1 回でまとめて描く
import { BEND } from '../world/bend.js';
import * as THREE from 'three';

const CAP = 72;
export function createSparks(scene, camera) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xy * 2.;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <opaque_fragment>', 'float gl = max(0., 1. - length(vQ)); gl *= gl; outgoingLight *= gl; diffuseColor.a = 1.;\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = () => 'ow-sparks';
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, CAP), C = new THREE.Color(), M = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), F = {}, T = {}, O = new THREE.Vector3(); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.setColorAt(0, C.set(0)); scene.add(mesh);
  const L = Array.from({ length: CAP }, () => ({ on: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dx: 0, dy: 1, dz: 0, long: 0.1, wide: 0.1, r: 1, g: 1, b: 1, drop: 0 })); let at = 0;
  /** (x, y, z) から向き (dx, dy, dz) に長さ long の光 */
  const put = (x, y, z, dx, dy, dz, long, wide, life, r, g, b, v = 0, drop = 0) => { const q = L[(at = (at + 1) % CAP)]; q.on = q.life = life; BEND.to(x, y, z, q); BEND.dir(x, y, z, dx, dy, dz, N); dx = N.x; dy = N.y; dz = N.z; const l = Math.hypot(dx, dy, dz) || 1; q.dx = dx / l; q.dy = dy / l; q.dz = dz / l; q.vx = q.dx * v; q.vy = q.dy * v; q.vz = q.dz * v; q.long = long; q.wide = wide; q.r = r; q.g = g; q.b = b; q.drop = drop; }, R = () => Math.random() * 2 - 1;
  return {
    /** 弾の線 */ line(p, q) { const a = BEND.to(p.x, p.y, p.z, F), b = BEND.to(q.x, q.y, q.z, T), d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (d > 1.5) { put(p.x, p.y, p.z, 0, 1, 0, d, 0.035, 0.07, 2.4, 1.7, 0.8); const e = L[at]; e.x = (a.x + b.x) / 2; e.y = (a.y + b.y) / 2; e.z = (a.z + b.z) / 2; e.dx = (b.x - a.x) / d; e.dy = (b.y - a.y) / d; e.dz = (b.z - a.z) / d; } },
    /** 銃口の光 */ muzzle(p, dx, dy, dz, k = 1) { put(p.x + dx * 0.1 * k, p.y + dy * 0.1, p.z + dz * 0.1 * k, dx, dy, dz, 0.5 * k, 0.17 * k, 0.06, 9, 5.4, 1.8); for (let i = 0; i < 3; i++) put(p.x, p.y, p.z, dx * 0.3 + R(), dy + R(), dz * 0.3 + R(), 0.3 * k, 0.07 * k, 0.05, 7, 4, 1.2); put(p.x, p.y, p.z, 0, 1, 0, 1.3 * k, 1.3 * k, 0.06, 0.5, 0.3, 0.1); },
    /** 壁や車に当たった火花 */ hit(x, y, z, n = 6) { put(x, y, z, 0, 1, 0, 0.3, 0.3, 0.09, 3, 2, 0.9); for (let i = 0; i < n; i++) put(x, y, z, R(), Math.random() * 1.2, R(), 0.09, 0.016, 0.25 + Math.random() * 0.2, 5, 2.8, 0.9, 2.5 + Math.random() * 3, 9); },
    /** なぐった・けった時 */ star(x, y, z, k = 1) { put(x, y, z, 0, 1, 0, 0.42 * k, 0.42 * k, 0.11, 1.5, 1.35, 1); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + Math.random(); N.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(Math.cos(a)); O.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(Math.sin(a)); N.add(O); const { x: u, y: v, z: w } = N; put(x + u * 0.16 * k, y + v * 0.16 * k, z + w * 0.16 * k, u, v, w, 0.26 * k, 0.035 * k, 0.13, 3.4, 3, 2, 1.6); } },
    update(dt) {
      let n = 0; for (const q of L) { if (q.on <= 0) continue; q.on -= dt; if (q.on <= 0) continue; q.vy -= q.drop * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; A.set(q.dx, q.dy, q.dz); N.set(camera.position.x - q.x, camera.position.y - q.y, camera.position.z - q.z); B.crossVectors(A, N); if (q.long === q.wide || B.lengthSq() < 1e-8) { A.set(0, 1, 0).applyQuaternion(camera.quaternion); B.set(1, 0, 0).applyQuaternion(camera.quaternion); } B.normalize(); N.crossVectors(B, A).normalize(); const k = q.on / q.life; M.makeBasis(B.multiplyScalar(q.wide), A.multiplyScalar(q.long), N).setPosition(q.x, q.y, q.z); mesh.setMatrixAt(n, M); mesh.setColorAt(n, C.setRGB(q.r * k, q.g * k, q.b * k)); n++; }
      mesh.count = n; if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  };
}
