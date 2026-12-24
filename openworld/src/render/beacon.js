// 行き先の目印: 光の柱と、足元の輪。1 回の描画でまとめて出す
import * as THREE from 'three';
import { BEND } from '../world/bend.js';
import { U } from './shared.js';

export function createBeacon(scene, cap = 8) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); g.translate(0, 0.5, 0); const col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('iC', col);
  const mat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 iC; varying vec2 vH; varying vec4 vC; varying float vD; void main() { vH = vec2(uv.x, position.y); vC = iC; vec4 p = viewMatrix * instanceMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vH; varying vec4 vC; varying float vD; uniform float uTime; void main() { float h = vH.y, a = pow(max(1. - h, 0.), 2.2) * .55 + exp(-h * vC.a * 3.) * .8, w = .75 + .25 * sin(h * vC.a * 2.4 - uTime * 3.); a *= w * smoothstep(1.5, 6., vD); gl_FragColor = vec4(vC.rgb * a, 1.); }' });
  const m = new THREE.InstancedMesh(g, mat, cap), M = new THREE.Matrix4(), W = {}; m.count = 0; m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  return { begin() { m.count = 0; }, /** r 半径、h 高さ */ add(x, y, z, r, h, c) { const i = m.count; if (i >= cap) return; BEND.to(x, y, z, W); m.setMatrixAt(i, M.makeScale(r, h, r).setPosition(W.x, W.y - r * 0.1, W.z)); col.setXYZW(i, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, h); m.count = i + 1; }, end() { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = col.needsUpdate = true; } } };
}
