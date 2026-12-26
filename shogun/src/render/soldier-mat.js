// 兵の動き（頂点シェーダー）。兵 1 人ごとの aAnim = [歩きの位相, 歩く強さ, 戦う強さ, 倒れ具合（1 で倒れきり、2 で地面に沈む）]
import * as THREE from 'three';
export const clock = { value: 0 };
const HEAD = `attribute vec4 aRig; attribute vec4 aAnim; attribute vec3 aTeam; uniform float uTime;
void turn(inout vec3 p, inout vec3 n, vec2 at, float a) { float c = cos(a), s = sin(a); p.yz -= at; p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z) + at; n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); }
void pose(inout vec3 p, inout vec3 n) {
  float ph = aAnim.x, wk = aAnim.y, at = aAnim.z, fl = aAnim.w, part = aRig.x;
  if (part == 1.0) turn(p, n, aRig.zw, sin(ph) * 0.75 * wk - at * 0.35);
  else if (part == 2.0) turn(p, n, aRig.zw, -sin(ph) * 0.75 * wk + at * 0.35);
  else if (part == 3.0) { float hit = pow(max(0.0, sin(ph * 0.55)), 4.0); turn(p, n, aRig.zw, at * (1.32 + 0.1 * sin(ph * 0.3)) + wk * 0.18 * (1.0 - at) * (1.0 + sin(ph) * 0.3)); p.z += hit * 0.16 * at; }
  else if (part == 4.0) turn(p, n, aRig.zw, -sin(ph) * 0.35 * wk * (1.0 - at) + at * 0.35);
  else if (part == 5.0) { float w = uTime * 5.0 + aRig.z + ph * 0.1 + p.y * 9.0; p.z += (sin(w - p.x * 16.0) * 0.16 + 0.1 * wk) * p.x; n.x += cos(w - p.x * 16.0) * 0.5; }
  if (at > 0.0 && part != 1.0 && part != 2.0) p.z += 0.03 * at + 0.02 * at * sin(ph * 0.55);
  p.y += abs(sin(ph)) * 0.022 * wk;
  if (fl > 0.0) { float k = min(fl, 1.0); turn(p, n, vec2(0.02, 0.0), (fract(ph * 7.3) > 0.4 ? -1.52 : 1.5) * k * k); p.y -= max(0.0, fl - 1.0) * 0.3; }
}
`;
const patch = (s) => {
  s.uniforms.uTime = clock;
  s.vertexShader = HEAD + s.vertexShader;
};
export function soldierMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 });
  m.onBeforeCompile = (s) => {
    patch(s);
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; vec3 posed = position; pose(posed, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = posed;')
      .replace('#include <color_vertex>', 'vColor = vec4(mix(color, aTeam, aRig.y), 1.0); vColor.rgb *= 0.55 + 0.45 * smoothstep(0.0, 0.25, position.y);');
  };
  return m;
}
/** 影の形も、同じ動きにする */
export function soldierDepth() {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (s) => { patch(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 dn = vec3(0.0, 1.0, 0.0); vec3 transformed = position; pose(transformed, dn);'); };
  return m;
}
