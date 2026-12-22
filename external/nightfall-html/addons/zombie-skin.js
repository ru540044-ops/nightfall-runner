// 敵の表面。1 枚の絵（色 + 種類）と 1 枚の凹凸（向き + つや）から、濡れた肉・布・光る目を描き分ける。
import { patchLimbs } from './limb-shader.js';
import { ZOMBIE_RIG } from './zombie-rig.js';

const VARY = 'varying vec3 vT; varying vec3 vC; varying vec3 vE;\n';
const COLOR = `float nrA = diffuseColor.a, nrCl = smoothstep(.33, .42, nrA) * (1. - smoothstep(.62, .8, nrA)), nrGl = 1. - smoothstep(.16, .3, nrA), nrGo = smoothstep(.12, .8, vGore); diffuseColor.a = 1.;
  vec3 nrC = diffuseColor.rgb; diffuseColor.rgb = nrC * mix(vT, vC, nrCl); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .012, .01), nrGo);\n`;
/** nrNm = 凹凸の絵。R,G = 面の向き、B = つや（0 = 乾いた布、1 = 濡れた肉） */
const ROUGH = 'vec4 nrNm = texture2D(normalMap, vNormalMapUv); float roughnessFactor = mix(mix(.95, .2, nrNm.b), .18, nrGo);';
const BUMP = 'vec3 nrMn = vec3(nrNm.xy * 2. - 1., 0.); nrMn.z = sqrt(max(.05, 1. - dot(nrMn.xy, nrMn.xy))); nrMn.xy *= normalScale * (1. - nrGo); normal = normalize(tbn * nrMn);';
const GLOW = `#include <emissivemap_fragment>
  float nrF = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.); totalEmissiveRadiance += vE * nrGl * (1. - nrGo) * (.25 + dot(nrC, vec3(.33))) + vec3(.30, .46, .95) * nrRim * .3 * pow(nrF, 3.4) + diffuseColor.rgb * (uFill * (.35 + .65 * (1. - nrF)) + vec3(.5, .1, .06) * nrF * nrNm.b * .12);`;

export function zombieMaterial(kit, tex, nrm, U, rim, fill) {   // fill = 日陰でも形が見えるように、見ている側から当てる弱い光
  const mat = new kit.Std({ map: tex, normalMap: nrm, roughness: 1, metalness: 0 }); Object.assign(U, { nrRim: rim, uFill: fill });
  patchLimbs(mat, { attrs: ZOMBIE_RIG.attrs + 'attribute vec3 iT; attribute vec3 iC; attribute vec3 iE;', pose: ZOMBIE_RIG.pose }, U, { vary: VARY, varyMain: ' vT = iT; vC = iC; vE = iE;\n', fragHead: 'uniform float nrRim; uniform float uFill; varying float vGore;\n', frag: COLOR, key: 'zombie' });
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', ROUGH).replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', GLOW); };
  return mat;
}
