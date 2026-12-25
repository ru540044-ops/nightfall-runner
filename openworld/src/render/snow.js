// 雪: カメラのまわりの箱の中だけに降らせる（1 回の描画）。地面と屋根の白さは surface.js の uSnow
import { U } from './shared.js';
import * as THREE from 'three';

export function createSnow(scene, n = 1500) {
  const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 24; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const u = { uC: { value: new THREE.Vector3() }, uT: { value: 0 }, uK: { value: 0 }, uL: { value: new THREE.Color() }, uPx: { value: 500 } }, size = new THREE.Vector2();
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'uniform vec3 uC; uniform float uT; uniform float uPx; varying float vA; void main() { vec3 b = vec3(24.), q = position; float s = fract(position.x * 3.7); q.y -= uT * (1.1 + s * .9); q.x += uT * .5 + sin(uT * .9 + s * 20.) * .7; q.z += cos(uT * .7 + s * 30.) * .6; q = mod(q - uC, b) + uC - b * .5; vec4 v = viewMatrix * vec4(q, 1.); float d = -v.z; vA = smoothstep(12., 7., d) * smoothstep(.5, 1.6, d); gl_PointSize = d > .3 ? clamp((.05 + .045 * s) * uPx / d, 1.8, 26.) : 0.; gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform vec3 uL; uniform float uK; varying float vA; void main() { float r = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(uL, vA * uK * smoothstep(1., .25, r) * .95); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m);
  m.onBeforeRender = (r, s, c) => { const t = r.getRenderTarget(); u.uPx.value = (t ? t.height : r.getDrawingBufferSize(size).y) * 0.5 * c.projectionMatrix.elements[5]; };
  return { mesh: m, update(cam, time, k, day) { U.uSnow.value = k; m.visible = k > 0.03; if (!m.visible) return; u.uC.value.copy(cam); u.uT.value = time; u.uK.value = Math.min(1, k * 1.3); const v = 0.2 + 0.85 * day; u.uL.value.setRGB(v, v * 1.02, v * 1.06); g.setDrawRange(0, Math.floor(n * Math.min(1, k))); } };
}
