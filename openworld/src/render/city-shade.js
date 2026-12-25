// 街全体の長い影を、どの材質にも落とす。近く（影の絵が届く所）は細かい影、その先は world/shade.js の升目の影に、なめらかに替わる
import * as THREE from 'three';
import { CELL, CELLS, TOP, createShade } from '../world/shade.js';

const none = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); none.needsUpdate = true;
/** uCsR = 升目の左上 x, z・1 ÷ 広さ・使うか、uCsD = 太陽の向き x, z・影の絵が届く距離 */
export const SHADE_U = { uCs: { value: none }, uCsR: { value: new THREE.Vector4(0, 0, 1, 0) }, uCsD: { value: new THREE.Vector4(0, 0, 100, 0) } };
export const SHADE_GLSL = `
uniform sampler2D uCs; uniform vec4 uCsR; uniform vec4 uCsD;
float cityShade(vec3 p, vec3 n) {
  if (uCsR.w < .5) return 1.; float far = smoothstep(.7, .95, distance(p, cameraPosition) / uCsD.z); if (far < .01) return 1.; vec2 q = (p.xz + n.xz * 7. + uCsD.xy * 6. - uCsR.xy) * uCsR.z, e = min(q, 1. - q); if (min(e.x, e.y) < 0.) return 1.;
  return 1. - far * smoothstep(0., .03, min(e.x, e.y)) * smoothstep(1.5, 5., texture2D(uCs, q).r * ${TOP}. - p.y);
}
`;
/** 日ざし（拡散と、てり返し）にだけ掛ける */
export const SHADE_USE = '{ vec3 sn = normalize((vec4(normal, 0.) * viewMatrix).xyz); float cs = cityShade(vFogW, sn); reflectedLight.directDiffuse *= cs; reflectedLight.directSpecular *= cs; }\n';
export function createCityShade(reach) {
  const S = createShade(), tex = new THREE.DataTexture(S.out, CELLS, CELLS, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.unpackAlignment = 1; let box = null, sun = null, next = null, mid = [0, 0], fresh = true; const R = SHADE_U.uCsR.value, D = SHADE_U.uCsD.value, SPAN = CELLS * CELL; D.z = reach;
  const off = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  return {
    /** 街の建物の箱の表。null = 影の地図を使わない */
    show(b) { box = b; sun = null; fresh = true; R.w = 0; },
    /** L = daylight() の結果、x z = 見ている場所 */
    update(L, x, z) {
      if (!box) return; if (L.el < 0.02 || L.day < 0.05) { R.w = 0; sun = null; return; }
      if (!S.busy) { const moved = fresh || Math.hypot(x - mid[0], z - mid[1]) > 260; if (!moved && sun && off(sun, L.sun) < 0.014) return; next = [...L.sun]; if (moved) mid = [x, z]; S.start(box, mid[0], mid[1], next, !moved); fresh = false; }
      if (S.step(!sun || off(sun, next) > 0.2 ? 1e6 : 40)) { sun = next; tex.needsUpdate = true; SHADE_U.uCs.value = tex; const h = Math.hypot(sun[0], sun[2]) || 1; R.set(S.origin[0], S.origin[1], 1 / SPAN, 1); D.x = sun[0] / h; D.y = sun[2] / h; }
    },
  };
}
