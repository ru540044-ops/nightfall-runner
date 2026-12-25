// 本物の街の信号: 近くの交差点に、柱・箱・光る丸をならべる（5 回の描画）。立てる場所は、道の向きと足もとの種類から決める
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BEND } from '../world/bend.js';
import { signalState } from '../life/signals.js';
import { signalPlan } from '../world/real/poles.js';
import { wire } from './shared.js';

const GREEN = [0.12, 1, 0.62], YEL = [1, 0.62, 0.08], RED = [1, 0.09, 0.05], WALK = [0.95, 0.97, 1];
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return tint(g, c); }, tube = (r, h, x, y, z, c, lie = false) => { const g = new THREE.CylinderGeometry(r, r * 1.12, h, 8, 1, true); if (lie) g.rotateZ(Math.PI / 2); g.translate(x, y, z); return tint(g, c); };
const poleOf = (us) => (us ? tube(0.11, 6.4, 0, 3.2, 0, 0x6f7a72) : tube(0.095, 6.2, 0, 3.1, 0, 0xb9bdbb));
/** 長さ 1 m の腕（横にのばして使う）。x = 車道のほう */
const armOf = (us) => (us ? tube(0.05, 1, 0.5, 6.0, 0, 0x6f7a72, true) : mergeGeometries([tube(0.045, 1, 0.5, 5.75, 0, 0xb9bdbb, true), tube(0.035, 1, 0.5, 5.35, 0, 0xb9bdbb, true)]));
const headOf = (us) => { if (us) { const p = [box(0.36, 1.08, 0.26, 0, 0, 0, 0xd8a21c)]; for (const y of [0.36, 0, -0.36]) { p.push(box(0.3, 0.3, 0.02, 0, y, 0.135, 0x15171a), box(0.3, 0.03, 0.2, 0, y + 0.16, 0.22, 0x2a2c2e)); } return mergeGeometries(p); } const p = [box(1.36, 0.46, 0.2, 0, 0, 0, 0xc9cdcb), box(1.3, 0.4, 0.02, 0, 0, 0.105, 0x15171a)]; for (const x of [-0.42, 0, 0.42]) p.push(box(0.34, 0.03, 0.26, x, 0.19, 0.22, 0x9da19f)); return mergeGeometries(p); };
const walkOf = (us) => mergeGeometries([tube(0.055, 2.9, 0, 1.45, 0, us ? 0x3c4440 : 0xb9bdbb), us ? box(0.42, 0.42, 0.22, 0, 2.6, 0.16, 0xd8a21c) : box(0.34, 0.64, 0.2, 0, 2.76, 0.16, 0x4a5652)]);
/** land.streets の表から、信号を立てる */
export function createRealLights(scene, land, { cap = 700, poles = 220, far = 190 } = {}) {
  const us = land.base === 'us', mat = wire(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }), 'sigpole'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), root = new THREE.Group();
  const inst = (g, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; root.add(m); return m; }, A = inst(poleOf(us), poles), L = inst(armOf(us), poles), B = inst(headOf(us), poles), D = inst(walkOf(us), poles * 2), m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.135, 14), new THREE.MeshBasicMaterial({ toneMapped: false, fog: true }), cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.count = 0; m.frustumCulled = false; root.add(m); scene.add(root);
  const stand = (I, x, y, z, yaw, sx) => { const i = I.count; if (i >= I.instanceMatrix.count) return; I.setMatrixAt(i, M.compose(BEND.to(x, y, z, P), Q.setFromAxisAngle(Y, yaw), S.set(sx, 1, 1))); I.count = i + 1; }, lamp = (x, y, z, yaw, c, k, s) => { const i = m.count; if (i >= cap) return; m.setMatrixAt(i, M.compose(BEND.to(x, y, z, P), Q.setFromAxisAngle(Y, yaw), S.set(s, s, 1))); m.setColorAt(i, C.setRGB(c[0] * k, c[1] * k, c[2] * k)); m.count = i + 1; };
  let wait = 0, ax = 1e9, az = 1e9, size = -1, list = { cars: [], walks: [] };
  /** 柱を並べ直す。歩いた時と、街の区画が増えた時 */
  function lay(x, z) { list = signalPlan(land, x, z, far); for (const I of [A, L, B, D]) I.count = 0; for (const q of list.cars) { stand(A, q.x, q.y, q.z, q.yaw, 1); stand(L, q.x, q.y, q.z, q.yaw, q.arm * q.dir); const c = Math.cos(q.yaw), s = Math.sin(q.yaw), u = q.arm * q.dir; q.hx = q.x + c * u; q.hz = q.z - s * u; stand(B, q.hx, q.y + 5.55, q.hz, q.yaw, 1); } for (const q of list.walks) stand(D, q.x, q.y, q.z, q.yaw, 1); for (const I of [A, L, B, D]) I.instanceMatrix.needsUpdate = true; }
  return {
    mesh: root, get list() { return list; },
    update(dt, x, z, time, night, n = 0) {
      wait -= dt; if (wait > 0) return; wait = 0.12; if (Math.hypot(x - ax, z - az) > 24 || n !== size) { ax = x; az = z; size = n; lay(x, z); } m.count = 0; const G = 3.4 + 1.4 * night;
      for (const q of list.cars) { const st = signalState(q.a, q.b, time, q.all)[q.axis ? 'h' : 'v'], k = st === 'g' ? 0 : st === 'y' ? 1 : 2, col = [GREEN, YEL, RED][k], c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (u, y, col2, sc) => lamp(q.hx + c * u + s * 0.16, q.y + 5.55 + y, q.hz - s * u + c * 0.16, q.yaw, col2, G, sc); if (us) { at(0, 0.36 - (2 - k) * 0.36, col, 1); if (st === 'a') at(-0.38, -0.36, GREEN, 0.8); } else { at((k - 1) * 0.42, 0, col, 1); if (st === 'a') at(0.42, -0.42, GREEN, 0.8); } }
      const off = time % 0.8 < 0.4; for (const q of list.walks) { const w = signalState(q.a, q.b, time, q.all)[q.axis ? 'pv' : 'ph']; if (w === 'f' && off) continue; const go = w !== 'r'; lamp(q.x + Math.sin(q.yaw) * 0.28, q.y + (us ? 2.6 : go ? 2.62 : 2.9), q.z + Math.cos(q.yaw) * 0.28, q.yaw, go ? (us ? WALK : GREEN) : us ? YEL : RED, G * 0.8, 0.8); }
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    },
    dispose() { root.removeFromParent(); for (const I of [A, L, B, D, m]) { I.geometry.dispose(); I.dispose(); } mat.dispose(); m.material.dispose(); },
  };
}
