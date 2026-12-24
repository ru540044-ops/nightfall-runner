// 自動運転の道を示す、地面の青い線（1 回の描画。点の数は決まっていて、作り直さない）
import * as THREE from 'three';
import { BEND } from '../world/bend.js';
import { U } from './shared.js';

export function createPathline(scene, n = 64) {
  const pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = []; for (let i = 0; i < n; i++) { uv.set([0, i / (n - 1), 1, i / (n - 1)], i * 4); if (i) { const a = i * 2; idx.push(a - 2, a, a - 1, a - 1, a, a + 1); } }
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3); P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(0x3aa0ff) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vQ; void main() { vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; uniform float uTime; uniform vec3 uC; void main() { float e = smoothstep(0., .16, vQ.x) * smoothstep(1., .84, vQ.x), w = .78 + .22 * sin(vQ.y * 46. - uTime * 5.); gl_FragColor = vec4(uC * (.9 + .5 * w), e * w * .62 * smoothstep(0., .05, vQ.y) * smoothstep(1., .55, vQ.y)); }' });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); const W = {};
  return { mesh: m, hide() { m.visible = false; },
    /** path の from 番目から、先 far m までを描く。y = 高さ、back = うしろ向きの道か */
    show(path, from, y, back, w = 0.62, far = 95) {
      const { X, Z, S, n: N } = path, end = Math.min(path.len, S[from] + (back ? 30 : far)), L = end - S[from]; if (L < 1) { m.visible = false; return; } let j = from; mat.uniforms.uC.value.setHex(back ? 0xffb03a : 0x3aa0ff);
      for (let i = 0; i < n; i++) { const s = S[from] + (L * i) / (n - 1); while (j < N - 2 && S[j + 1] < s) j++; const t = Math.max(0, Math.min(1, (s - S[j]) / Math.max(1e-3, S[j + 1] - S[j]))), x = X[j] + (X[j + 1] - X[j]) * t, z = Z[j] + (Z[j + 1] - Z[j]) * t, a = Math.max(0, j - 1), b = Math.min(N - 1, j + 2), hx = X[b] - X[a], hz = Z[b] - Z[a], l = Math.hypot(hx, hz) || 1, sx = (hz / l) * w, sz = (-hx / l) * w, k = i * 6; for (const s of [1, -1]) { BEND.to(x + sx * s, y, z + sz * s, W); const o = k + (s < 0 ? 3 : 0); pos[o] = W.x; pos[o + 1] = W.y; pos[o + 2] = W.z; } }
      P.needsUpdate = true; m.visible = true;
    },
  };
}
