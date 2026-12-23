// 雨すじ: カメラのまわりの箱の中だけに降らせる（1 回の描画）
import * as THREE from 'three';

export function createRain(scene, n = 1400) {
  const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 28, y = Math.random() * 16, z = Math.random() * 28; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1)); const u = { uC: { value: new THREE.Vector3() }, uT: { value: 0 }, uK: { value: 0 }, uL: { value: new THREE.Color(0.6, 0.65, 0.7) } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'attribute float aE; uniform vec3 uC; uniform float uT; varying float vA; void main() { vec3 b = vec3(28., 16., 28.), q = position; q.y -= uT * (13. + fract(position.x * 7.3) * 4.); q.x += uT * 1.4; q = mod(q - uC, b) + uC - b * .5; float d = length(q - cameraPosition); q.y += aE * .42; q.x -= aE * .045; vA = smoothstep(14., 5., d) * smoothstep(.6, 2., d) * (1. - aE * .7); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }', fragmentShader: 'uniform vec3 uL; uniform float uK; varying float vA; void main() { gl_FragColor = vec4(uL, vA * uK * .42); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m);
  return { mesh: m, update(cam, time, rain, day) { m.visible = rain > 0.03; if (!m.visible) return; u.uC.value.copy(cam); u.uT.value = time; u.uK.value = Math.min(1, rain); const v = 0.12 + 0.75 * day; u.uL.value.setRGB(v, v * 1.05, v * 1.12); g.setDrawRange(0, Math.floor(n * Math.min(1, rain)) * 2); } };
}
