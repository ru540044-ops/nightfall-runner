// 飛行機の窓から見える雲の海（窓の景色を写す時だけ見える層 2 に置く）
import * as THREE from 'three';
import { SKY_GLSL, U } from './shared.js';

export function createCloudSea(scene) {
  const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uOff: { value: new THREE.Vector2() } }, vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `${SKY_GLSL} varying vec3 vP; uniform vec2 uOff;
float hh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }
float fb(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.; a *= .5; } return s; }
void main() { vec2 q = (vP.xz + uOff) * .0016; float e = .09; vec2 sd = normalize(uSunD.xz + 1e-4); float h = fb(q), k = fb(q + sd * e), lum = clamp(.56 + (h - k) * 3.4 + (h - .45) * 1.1, .12, 1.25), hole = smoothstep(.3, .42, h); vec3 r = vP - cameraPosition; float d = length(r);
  vec3 lit = uSunC * (.05 + .2 * lum * max(uSunD.y * 1.4 + .25, .12)) + airLight(vec3(0., .5, .86)) * (.5 + .5 * lum) + vec3(.012, .017, .03) * uAir.w * (.6 + lum), below = airLight(vec3(0., .2, .9)) * vec3(.3, .42, .62); vec3 c = mix(below, lit, hole); gl_FragColor = vec4(mix(c, airLight(normalize(r)), 1. - exp(-pow(max(d / 5200., 0.), 1.4))), 1.); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2), mat); mesh.layers.set(2); mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
  return { show(on) { mesh.visible = on; }, /** x, z = 窓の目の場所、y = その高さ、off = 進んだ道のり */ at(x, y, z, off) { mesh.position.set(x, y - 420, z); mat.uniforms.uOff.value.set(0, -off); } };
}
