// お風呂の湯気: いつもこちらを向く、うすい板（最大 12 枚）。1 回の描画
import * as THREE from 'three';
import { U } from './shared.js';

const VERT = 'attribute vec4 aS; uniform float uT; uniform float uY; varying vec2 vQ; varying vec3 vK; varying float vH; void main() { float t = fract(uT * .035 + aS.w * .37 + aS.x * .13); vec3 c = aS.xyz + vec3(sin(uT * .21 + aS.w * 9.) * .22, t * .9 - .3, cos(uT * .17 + aS.x) * .2); vec4 v = viewMatrix * vec4(c, 1.); float z = aS.w * (.75 + .45 * t); v.xy += position.xy * z; vH = c.y + position.y * z * .9 - uY; vQ = position.xy; vK = vec3(aS.x * 3.7 + aS.z, sin(t * 3.1416), smoothstep(.5, 1.8, -v.z)); gl_Position = projectionMatrix * v; }';
const FRAG = `uniform float uT; uniform vec3 uL; uniform float uK; varying vec2 vQ; varying vec3 vK; varying float vH;
float hh(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }
void main() { vec2 q = vQ * 3.4 + vK.x; float n = vn(q + vec2(uT * .11, -uT * .24)) * .6 + vn(q * 2.3 + vec2(-uT * .16, -uT * .37)) * .28 + vn(q * 5.1 - uT * .3) * .12, r = length(vQ) * 2.; float a = smoothstep(1., .12, r) * smoothstep(.28, .82, n) * vK.y * vK.z * uK * smoothstep(.0, .75, vH); gl_FragColor = vec4(uL, clamp(a, 0., .6)); }`;
export function createSteam(scene, cap = 12) {
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); const at = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aS', at); g.instanceCount = 0;
  const u = { uT: { value: 0 }, uL: { value: new THREE.Color() }, uK: { value: 0.34 }, uY: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 6; m.layers.set(1); m.visible = false; scene.add(m);
  return {
    mesh: m, get on() { return m.visible; },
    /** list = [x, y, z, 大きさ]…（部屋の左上からの場所）、o = 部屋の場所、k = こさ、y = 湯の面の高さ */
    show(list, o, k = 0.34, y = 0.4) { u.uY.value = o[1] + y; const n = Math.min(cap, list.length); for (let i = 0; i < n; i++) at.setXYZW(i, o[0] + list[i][0], o[1] + list[i][1], o[2] + list[i][2], list[i][3]); at.needsUpdate = true; g.instanceCount = n; u.uK.value = k; m.visible = n > 0; }, hide() { m.visible = false; },
    /** 部屋の明るさに合わせる */
    step(dt, lit) { if (!m.visible) return; u.uT.value = (u.uT.value + dt) % 3600; const s = U.uRoomSky.value; u.uL.value.setRGB(0.3 * lit + s.r * 0.16, 0.25 * lit + s.g * 0.16, 0.19 * lit + s.b * 0.17); },
  };
}
