// 車のライトが道を照らす光: 地面に重ねる光の板（1 回の描画）
import * as THREE from 'three';
import { BEND } from '../world/bend.js';
import { U } from './shared.js';

export function createBeams(scene, cap = 90) {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('iC', col);
  const mat = new THREE.ShaderMaterial({ uniforms: { uAir: U.uAir, uWet: U.uWet }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 iC; varying vec2 vQ; varying vec4 vC; varying float vD; void main() { vQ = vec2(position.x, position.z) * 2.; vC = iC; vec4 p = viewMatrix * instanceMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vD; uniform float uWet; void main() { float a; if (vC.a > .5) { float z = (vQ.y + 1.) * .5, w = mix(.2, .78, z); float p = vQ.x / w + .32, q = vQ.x / w - .32, l = exp(-p * p * 3.2) + exp(-q * q * 3.2); a = l * smoothstep(0., .1, z) * pow(max(1. - z, 0.), 1.5) * 1.5; } else a = pow(max(0., 1. - length(vQ)), 2.); a *= smoothstep(1., .82, abs(vQ.x)); gl_FragColor = vec4(vC.rgb * a * exp(-vD * .012) * (1. - .35 * uWet), 1.); }` });
  const m = new THREE.InstancedMesh(g, mat, cap), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  const put = (x, y, z, yaw, w, l, r, gg, b, head) => { const i = m.count; if (i >= cap) return; const t = BEND.tilt(x, y, z, yaw); m.setMatrixAt(i, M.compose(BEND.to(x, y, z, P), Q.setFromEuler(E.set(t[0], BEND.yaw(x, y, z, yaw), t[1])), S.set(w, 1, l))); col.setXYZW(i, r, gg, b, head); m.count = i + 1; };
  return { mesh: m, begin() { m.count = 0; }, /** 車 1 台分。L = 長さ、k = 夜の強さ */ add(x, y, z, yaw, L, k, brake) { const s = Math.sin(yaw), c = Math.cos(yaw), f = L / 2 + 6.6; put(x + s * f, y + 0.09, z + c * f, yaw, 7.4, 14, 0.5 * k, 0.47 * k, 0.4 * k, 1); const b = L / 2 + 0.9, q = (brake ? 0.5 : 0.14) * k; put(x - s * b, y + 0.09, z - c * b, yaw, 3.2, 2.8, q, q * 0.05, q * 0.03, 0); }, end() { if (m.count) { m.instanceMatrix.needsUpdate = true; col.needsUpdate = true; } } };
}
