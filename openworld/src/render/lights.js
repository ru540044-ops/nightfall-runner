// 信号の灯り: 光る丸だけを、1 回の描画でまとめて出す（柱と箱は街の形の中にある）
import * as THREE from 'three';
import { BEND } from '../world/bend.js';
import { signalState } from '../life/signals.js';

const POLES = [[1, 1, Math.PI, 'v'], [-1, -1, 0, 'v'], [1, -1, -Math.PI / 2, 'h'], [-1, 1, Math.PI / 2, 'h']], GREEN = [0.12, 1, 0.62], POLES_US = [[-1, 1, Math.PI, 'v'], [1, -1, 0, 'v'], [1, 1, -Math.PI / 2, 'h'], [-1, -1, Math.PI / 2, 'h']], WALK = [0.95, 0.97, 1], YEL = [1, 0.62, 0.08], RED = [1, 0.09, 0.05];
export function createSignalLights(scene, roads, { cap = 900, arm = 0.62, over = 5.4 } = {}) {
  const geo = new THREE.CircleGeometry(0.135, 14), mat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: true }), m = new THREE.InstancedMesh(geo, mat, cap), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.count = 0; m.frustumCulled = false; scene.add(m); let wait = 0, nodes = [], ax = 1e9, az = 1e9;
  const put = (x, y, z, yaw, c, k, s) => { const i = m.count; if (i >= cap) return; m.setMatrixAt(i, M.compose(BEND.to(x, y, z, P), Q.setFromAxisAngle(Y, BEND.yaw(x, y, z, yaw, true)), S.set(s, s, 1))); m.setColorAt(i, C.setRGB(c[0] * k, c[1] * k, c[2] * k)); m.count = i + 1; };
  return {
    mesh: m,
    update(dt, x, z, time, night) {
      wait -= dt; if (wait > 0) return; wait = 0.12; const a = Math.round(x / roads.CX), b = Math.round(z / roads.CZ); if (a !== ax || b !== az) { ax = a; az = b; nodes = []; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const n = roads.node(a + i, b + j); if (n.sig) nodes.push(n); } nodes.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)); }
      m.count = 0; const G = 3.4 + 1.4 * night;
      for (const n of nodes) {
        const s = signalState(n.a, n.b, time, n.all), hw = roads.HALF[n.v], hn = roads.HALF[n.h];
        for (const [sx, sz, yaw, axis] of roads.us ? POLES_US : POLES) {
          const px = n.x + sx * (hw + 0.7), pz = n.z + sz * (hn + 0.7), c = Math.cos(yaw), q = Math.sin(yaw), at = (u, w) => [px + c * u + q * w, pz - q * u + c * w], st = s[axis], k = st === 'g' ? 0 : st === 'y' ? 1 : 2, col = [GREEN, YEL, RED][k];
          if (roads.us) { const A = -((sx !== sz ? hw : hn) * 0.72); for (const [u, y, w] of [[A, 5.7, 0.14], [0, 3.4, 0.34]]) { const [lx, lz] = at(u, w); put(lx, y - (1 - k) * 0.36, lz, yaw, col, G, 1); if (st === 'a') { const [mx, mz] = at(u - 0.36, w); put(mx, y - 0.36, mz, yaw, GREEN, G, 0.8); } } }
          else { const A = (sx === sz ? hw : hn) * arm, [lx, lz] = at(A + (k - 1) * 0.42, 0.14); put(lx, over, lz, yaw, col, G, 1); if (st === 'a') { const [mx, mz] = at(A + 0.42, 0.14); put(mx, over - 0.44, mz, yaw, GREEN, G, 0.8); } }
          for (const [dx, dz, w, f] of [[-sx, 0, s.ph, (-sx * Math.PI) / 2], [0, -sz, s.pv, sz > 0 ? Math.PI : 0]]) { const blink = w === 'f' && time % 0.8 < 0.4; if (w === 'f' && blink) continue; const go = w !== 'r'; put(px + dx * 0.42, roads.us ? 2.6 : go ? 2.62 : 2.9, pz + dz * 0.42, f, go ? (roads.us ? WALK : GREEN) : roads.us ? YEL : RED, G * 0.8, 0.8); }
        }
      }
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
    },
  };
}
