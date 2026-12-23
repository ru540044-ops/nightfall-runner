// 日本の看板の描画: 近くの看板だけを、1 回の描画でまとめて出す。夜は光り、昼は塗り看板の明るさにする。
import { JP_ART, drawJpArt, jpRect } from './jp-art.js';
export const SIGN_CAP = 1400, SIGN_REACH = 210;
/** 看板 1 枚の行列を out[i*16..] に書く。sign = [絵, x, y, z, 幅, 高さ, 向き, 寝かせるか] */
export function signMatrix(out, i, [, x, y, z, w, h, yaw, flat]) { const o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw); out.fill(0, o, o + 16); out[o] = w * c; out[o + 2] = -w * s; if (flat) { out[o + 4] = -h * s; out[o + 6] = -h * c; out[o + 9] = 1; } else { out[o + 5] = h; out[o + 8] = s; out[o + 10] = c; } out[o + 12] = x; out[o + 13] = y; out[o + 14] = z; out[o + 15] = 1; }
/** 近い順に cap 枚まで選ぶ */
export function nearSigns(lists, eye, reach = SIGN_REACH, cap = SIGN_CAP) { const all = []; for (const l of lists) for (const s of l) { const d = Math.hypot(s[1] - eye.x, s[3] - eye.z); if (d < reach) all.push([d, s]); } if (all.length > cap) all.sort((a, b) => a[0] - b[0]).length = cap; return all.map((q) => q[1]); }
/** 街の看板の絵。ほかの絵の 1 枚を使う時は sheet を渡す: { size, draw, rect, cap, name, dim = 上から何割までが光るか } */
const TOWN_SHEET = { size: JP_ART, draw: drawJpArt, rect: jpRect, cap: SIGN_CAP, name: 'nr-jp-signs', dim: 0 };
export function createJpSigns({ three, doc, sheet = TOWN_SHEET }) {
  let mesh = null, rect = null; const U = { nrN: { value: 0 } };
  function build(scene) {
    const cv = doc.createElement('canvas'); cv.width = cv.height = sheet.size; const c = cv.getContext('2d'); if (c) sheet.draw(c); const tex = new three.Texture(cv); tex.colorSpace = 'srgb'; tex.anisotropy = 4; tex.needsUpdate = true;
    const g = new three.Geometry(); g.setAttribute('position', new three.Attribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setAttribute('normal', new three.Attribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setAttribute('uv', new three.Attribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
    rect = new three.InstAttr(new Float32Array(sheet.cap * 4), 4); g.setAttribute('nrRect', rect); const m = new three.Std({ map: tex, roughness: 0.55, alphaTest: 0.4, emissive: 0xffffff, emissiveIntensity: 1 }); m.customProgramCacheKey = () => 'nrJpSign' + sheet.dim;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nrRect; varying float vFlat;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = nrRect.xy + uv * nrRect.zw; vFlat = step(.5, abs(instanceMatrix[1].z) + abs(instanceMatrix[1].x));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nrN; varying float vFlat;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * mix(mix(.1, 1.35, nrN), 0., vFlat);' + (sheet.dim ? `if (vMapUv.y < ${(1 - sheet.dim).toFixed(3)}) totalEmissiveRadiance = diffuseColor.rgb * .16 * nrN;` : '')); };
    mesh = new three.Inst(g, m, sheet.cap); mesh.count = 0; mesh.frustumCulled = false; mesh.name = sheet.name; scene.add(mesh);
  }
  return {
    get count() { return mesh ? mesh.count : 0; }, show(v) { if (mesh) mesh.visible = v; }, night(n) { U.nrN.value = n; },
    set(scene, list) { if (!mesh) build(scene); const M = mesh.instanceMatrix.array; list.forEach((s, i) => { signMatrix(M, i, s); rect.array.set(sheet.rect(s[0]), i * 4); }); mesh.count = list.length; mesh.instanceMatrix.needsUpdate = rect.needsUpdate = true; },
  };
}
