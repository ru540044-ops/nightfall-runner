// 覆面の形: 目の所だけ開いた、黒い毛糸の帽子。原点 = 頭のまん中、正面 = +z
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function maskGeo() {
  const part = (p0, pl, t0, tl, w = 22, h = 10) => new THREE.SphereGeometry(1, w, h, p0, pl, t0, tl), T = Math.PI, eye = 1.25, up = 1.28, low = 1.66, front = T / 2;   // 球の phi = π/2 が +z
  const g = mergeGeometries([part(0, T * 2, 0, up), part(0, T * 2, low, 2.62 - low), part(front + eye / 2, T * 2 - eye, up, low - up, 18, 3)]); g.deleteAttribute('uv');
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = y < -0.45 ? 1 - (-0.45 - y) * 0.3 : 1, jaw = y < -0.1 && z > 0 ? Math.min(1, (-0.1 - y) * 3) * 0.02 : 0; p.setXYZ(i, p.getX(i) * 0.092 * k, y * (y < 0 ? 0.166 : 0.137), z * (z < 0 ? 0.118 : 0.111 + jaw) * k); } g.computeVertexNormals(); return g;
}
