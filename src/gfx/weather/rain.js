import { BufferGeometry, Float32BufferAttribute, LineSegments, ShaderMaterial, AdditiveBlending, Vector3 } from 'three';
import { mulberry } from '../tex/window-layout.js';

// 雨。LineSegments 1 本。位置は頂点シェーダで計算（CPU は uniform を 3 つ更新するだけ）。見た目のみ
const BOX = new Vector3(44, 26, 44), SPEED = 26, LEN = 0.9;
const vert = /* glsl */`
uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform float uSpeed; uniform float uLen;
attribute float aEnd; attribute float aPhase;
varying float vA;
void main() {
  vec3 p = position; p.y -= uTime * uSpeed * (0.85 + aPhase * 0.3);
  p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
  p.y += aEnd * uLen; p.x += aEnd * uLen * 0.12;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vA = (1.0 - aEnd * 0.8) * smoothstep(40.0, 6.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const frag = /* glsl */`
uniform float uWet; varying float vA;
void main() { gl_FragColor = vec4(0.62, 0.72, 0.95, vA * uWet * 0.5); }`;

export class Rain {
  constructor(scene, count) {
    const r = mulberry(3), pos = [], end = [], ph = [];
    for (let i = 0; i < count; i++) {
      const x = r() * BOX.x, y = r() * BOX.y, z = r() * BOX.z, p = r();
      pos.push(x, y, z, x, y, z); end.push(0, 1); ph.push(p, p);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aEnd', new Float32BufferAttribute(end, 1)); g.setAttribute('aPhase', new Float32BufferAttribute(ph, 1));
    this.mat = new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uCam: { value: new Vector3() }, uBox: { value: BOX }, uSpeed: { value: SPEED }, uLen: { value: LEN }, uWet: { value: 0 } } });
    this.mesh = new LineSegments(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2; this.scene = scene; scene.add(this.mesh);
  }
  update(dt, camera, wet) {
    this.mesh.visible = wet > 0.02; if (!this.mesh.visible) return;
    const u = this.mat.uniforms; u.uTime.value += dt; u.uCam.value.copy(camera.position); u.uWet.value = wet;
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.scene.remove(this.mesh); }
}
