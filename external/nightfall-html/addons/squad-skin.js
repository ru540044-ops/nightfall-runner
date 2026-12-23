// 兵隊の装備と旗の材質。鉄のきず・布のしみ・革のしぼは、絵を使わずシェーダーの中で作る（画像のファイルを増やさない）。
import { GEAR_RIG, SOLDIER_RIG, patchLimbs, depthMaterial } from './limb-shader.js';
import { PEOPLE_VARY } from './people-asset.js';

const NOISE = `float nrH3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nrV3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(nrH3(i), nrH3(i + vec3(1,0,0)), f.x), mix(nrH3(i + vec3(0,1,0)), nrH3(i + vec3(1,1,0)), f.x), f.y), mix(mix(nrH3(i + vec3(0,0,1)), nrH3(i + vec3(1,0,1)), f.x), mix(nrH3(i + vec3(0,1,1)), nrH3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
/** 装備（鎧・かぶと・武器）。頂点の色 = 材質の色、iC = 隊の色と金の飾り */
export function gearSkin(kit, U) {
  const mat = new kit.Std({ roughness: 1, metalness: 1, side: 2 });
  patchLimbs(mat, { attrs: GEAR_RIG.attrs + 'attribute vec4 aC;', pose: GEAR_RIG.pose }, U, {
    vary: 'varying vec4 vGc; varying vec2 vGk; varying vec4 vGi; varying vec3 vGp;\n', varyMain: ' vGc = aC; vGk = aK.zw; vGi = iC; vGp = position;\n', fragHead: NOISE, key: 'gear',
    frag: 'float nrA = nrV3(vGp * 34.), nrB = nrV3(vGp * 150.), nrM = vGc.a; vec3 nrC = mix(vGc.rgb, vGi.rgb * vGc.r, vGk.y); nrC = mix(nrC, vec3(.8, .52, .17) * (dot(nrC, vec3(.33)) * 1.3 + .25), step(5., vGi.w) * nrM * .85); diffuseColor.rgb = nrC * mix(vec3(.84), vec3(1.08), nrA) * mix(.92, 1.06, nrB);\n',
    swaps: [
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vGk.x + (nrA - .5) * .22 + (nrB - .5) * .14, .14, 1.);'],
      ['#include <metalnessmap_fragment>', 'float metalnessFactor = nrM * (1. - .3 * smoothstep(.62, .86, nrA));'],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (vec3(nrV3(vGp * 90.), nrV3(vGp * 90. + 7.), nrV3(vGp * 90. + 13.)) - .5) * mix(.26, .07, nrM));'],
    ],
  });
  return { mat, depth: depthMaterial(kit, GEAR_RIG, U, 'gear') };
}
/** 体の色: 肌と髪はそのまま、上着 = 隊の色、ズボン = 暗い布、くつ = 革の長ぐつ */
const SOLDIER_FRAG = `{ float nrK = vK * 255.; vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .59, .11));
  if (nrK < 30.) diffuseColor.rgb = min(vec3(1.), c * 1.06); else if (nrK < 90.) diffuseColor.rgb = mix(c, vHc * clamp(l / uMean.z, .25, 2.4), .85);
  else if (nrK < 150.) diffuseColor.rgb = vTc * clamp(.35 + .6 * l / uMean.x, .3, 1.5); else if (nrK < 210.) diffuseColor.rgb = vBc * clamp(.3 + .7 * l / uMean.y, .3, 1.7); else diffuseColor.rgb = vec3(.05, .031, .02) * (.5 + 1.6 * l); }\n`;
/** 近くの兵の体（住人の絵をそのまま使い、腕だけ構えの通りに曲げる） */
export function bodySkin(kit, A, U) {
  const mat = new kit.Std({ map: A.map, roughness: 0.82, metalness: 0, alphaTest: 0.38, side: 2 }); patchLimbs(mat, { attrs: SOLDIER_RIG.attrs + 'attribute vec3 iT; attribute vec3 iB; attribute vec3 iH;', pose: SOLDIER_RIG.pose }, U, { ...PEOPLE_VARY, frag: SOLDIER_FRAG, key: 'soldier' });
  return { mat, depth: depthMaterial(kit, SOLDIER_RIG, U, 'soldier') };
}
// 旗: aF = [ゆれる強さ, 布 1 / さお 0]
const FLAG = { attrs: 'attribute vec2 aF; attribute vec3 iF; uniform float uClock;', pose: 'void nrPose(inout vec3 p, inout vec3 n){ float t = uClock * 2.6 + instanceMatrix[3].x * 1.7, w = aF.x; p.z -= w * (.07 + .05 * sin(t + p.x * 5. + p.y * 3.)); p.x += w * .025 * sin(t * .7 + p.y * 4.); n = normalize(n + vec3(w * .5 * cos(t + p.x * 5.), 0., 0.)); }' };
export function flagSkin(kit, U, doc) {
  const c = doc.createElement('canvas'); c.width = 96; c.height = 144; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 96, 144); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 4; g.strokeRect(6, 6, 84, 150);
  g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 11 : 29; g.lineTo(48 + Math.sin(a) * r, 56 - Math.cos(a) * r); } g.closePath(); g.fill(); g.fillRect(44, 92, 8, 26); g.fillRect(34, 98, 28, 6);
  const t = new kit.Texture(c); t.needsUpdate = true; const mat = new kit.Std({ roughness: 0.9, metalness: 0, side: 2 });
  patchLimbs(mat, FLAG, { ...U, uMark: { value: t } }, { vary: 'varying vec3 vFc; varying vec2 vFu; varying float vFk;\n', varyMain: ' vFc = iF; vFu = uv; vFk = aF.y;\n', fragHead: 'uniform sampler2D uMark;\n', key: 'flag', frag: 'diffuseColor.rgb = vFk > .5 ? mix(vFc, vec3(.62, .55, .4), texture2D(uMark, vFu).r) * (.8 + .3 * vFu.y) : vec3(.15, .08, .035);\n' });
  return mat;
}
