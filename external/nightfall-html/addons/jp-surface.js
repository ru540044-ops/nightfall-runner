// 日本の建物の材質: 写真 10 枚を 1 つの重ね絵（配列テクスチャ）にして、区画の建物をまとめて 1 回で描く。
// 絵は、日本に初めて行った時に読み込む。届くまでは、色だけで描く。凹凸は、絵と一緒に入れた高さから作る（近い所だけ）
import { LAYERS, LAYER_NAMES } from './jp-layers.js';

const SURF_VERT = [['#include <common>', '#include <common>\nattribute vec2 nrUv; attribute vec4 nrCol; varying vec2 vPu; varying vec3 vPt; flat varying float vPl; varying float vPf; uniform float uPhF;'],
  ['#include <uv_vertex>', '#include <uv_vertex>\nvPu = nrUv; vPt = pow(nrCol.rgb, vec3(2.2)); vPl = floor(nrCol.a * 255. + .5); { float fl = step(31.5, vPl); vPl -= 32. * fl; vPf = fl * uPhF * (1. - .5 * max(normal.y, 0.)); }'],
  // 夜のライトアップ: 下から暖かい光が当たる。霧も薄くして、遠くから見えるようにする
  ['#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth *= 1. - .68 * min(1., vPf * 1.4);\n#endif']];
const SURF_FRAG = [['#include <common>', '#include <common>\nuniform highp sampler2DArray uPh; uniform vec3 uPhG[10]; uniform float uPhR[10]; uniform float uPhD[10]; uniform float uPhE; varying vec2 vPu; varying vec3 vPt; flat varying float vPl; varying float vPf;'],
  ['#include <map_fragment>', `vec2 pdx = dFdx(vPu), pdy = dFdy(vPu); int pi = int(min(vPl, 9.)); float pl = float(pi), pon = step(vPl, 9.5); vec4 ph = texture(uPh, vec3(vPu, pl));
  vec3 pbase = min(ph.rgb * uPhG[pi], vec3(3.)); vec3 pfar = texture(uPh, vec3(vPu * .137 + .31, pl)).rgb * uPhG[pi]; pbase *= mix(1., clamp(dot(pfar, vec3(.333)), .55, 1.5), .42);
  diffuseColor.rgb *= vPt * mix(vec3(1.), pbase, pon);`],
  ['#include <roughnessmap_fragment>', 'float roughnessFactor = pon > .5 ? clamp(uPhR[pi] + (.5 - ph.a) * .16, .2, 1.) : vPl < 13.5 ? .24 : .85;'],
  ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 sx = -dFdx(vViewPosition), sy = -dFdy(vViewPosition); float pd = uPhD[pi] * pon * (1. - smoothstep(30., 75., vViewPosition.z));
    if (pd > .0005) { vec2 dh = vec2(textureGrad(uPh, vec3(vPu + pdx, pl), pdx, pdy).a - ph.a, textureGrad(uPh, vec3(vPu + pdy, pl), pdx, pdy).a - ph.a) * pd; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dh.x * r1 + dh.y * r2), nn = abs(det) * normal - g; float nl = dot(nn, nn); if (nl > 1e-16) normal = nn / sqrt(nl); } }`],
  ['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vPl > 13.5 && vPl < 14.5) totalEmissiveRadiance += vPt * uPhE;\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1., .74, .44) * vPf * .85;']];
const surfLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

/** 頂点の入れ物。ゲームの Attribute は数を Float32 に直してしまうので、その親（そのままの型で持つ物）を使う */
export const plainAttr = (three) => (three.InstAttr ? Object.getPrototypeOf(three.InstAttr) : three.Attribute);
/** 遠い区画（まん中まで 78 m より先）と影では、小さい物を描かない。g.main = 小さい物を除いた番号の数 */
export function nearOnly(m, g, cx, cz) {
  const all = g.idx.length, main = g.main ?? all; if (main === all) return m; m.onBeforeRender = (r, s, cam) => { const e = cam.matrixWorld.elements; m.geometry.setDrawRange(0, Math.hypot(e[12] - cx, e[14] - cz) > 78 ? main : all); }; m.onBeforeShadow = () => m.geometry.setDrawRange(0, main); return m;
}
export function createSurface({ three, doc, data }) {
  const n = LAYER_NAMES.length, U = { uPh: { value: null }, uPhG: { value: new Float32Array(n * 3).fill(1) }, uPhR: { value: LAYER_NAMES.map((k) => LAYERS[k].rough) }, uPhD: { value: LAYER_NAMES.map((k) => LAYERS[k].bump * 1.5) }, uPhE: { value: 0.4 }, uPhF: { value: 0 } }; let mat = null, state = 'none';
  const stack = (size, bytes, mips) => { const t = new three.Texture({ data: bytes, width: size, height: size, depth: n }); t.isDataArrayTexture = true; t.layerUpdates = new Set(); t.wrapS = t.wrapT = 1000; t.wrapR = 1001; t.flipY = false; t.unpackAlignment = 1; t.generateMipmaps = mips; t.minFilter = mips ? 1008 : 1003; t.magFilter = mips ? 1006 : 1003; t.anisotropy = 4; t.colorSpace = 'srgb'; t.needsUpdate = true; return t; };
  const image = (b64) => new Promise((ok, no) => { const i = new doc.defaultView.Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('絵を読めません')); i.src = 'data:image/webp;base64,' + b64; });
  async function load() {
    if (state !== 'none' || !data || !doc) return; state = 'loading';
    try {
      const S = data.size, out = new Uint8Array(S * S * 4 * n), gain = new Float32Array(n * 3), c = doc.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
      for (let k = 0; k < n; k++) {
        const at = data.names.indexOf(LAYER_NAMES[k]), [a, h] = await Promise.all([image(data.color[at]), image(data.height[at])]); x.drawImage(a, 0, 0, S, S); const p = x.getImageData(0, 0, S, S).data, o = k * S * S * 4, sum = [0, 0, 0]; out.set(p, o); x.drawImage(h, 0, 0, S, S); const q = x.getImageData(0, 0, S, S).data;
        for (let i = 0; i < S * S; i++) out[o + i * 4 + 3] = q[i * 4]; let m = 0; for (let i = 0; i < S * S; i += 7) { for (let j = 0; j < 3; j++) sum[j] += surfLin(p[i * 4 + j]); m++; } for (let j = 0; j < 3; j++) gain[k * 3 + j] = m / Math.max(1e-4, sum[j]);
      }
      const old = U.uPh.value; U.uPh.value = stack(S, out, true); U.uPhG.value = gain; if (old) old.dispose(); state = 'ready';
    } catch (e) { state = 'failed'; console.warn('[日本] 質感を読み込めませんでした', e); }
  }
  function material() {
    if (mat) return mat; U.uPh.value ||= stack(1, new Uint8Array(4 * n).fill(255).map((v, i) => (i % 4 === 3 ? 128 : v)), false); mat = new three.Std({ color: 0xffffff, roughness: 0.9 });
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); for (const [a, b] of SURF_VERT) s.vertexShader = s.vertexShader.replace(a, b); for (const [a, b] of SURF_FRAG) s.fragmentShader = s.fragmentShader.replace(a, b); }; mat.customProgramCacheKey = () => 'nr-jp-photo'; return mat;
  }
  return {
    load, get state() { return state; }, night(k) { U.uPhE.value = 0.25 + 1.35 * k; U.uPhF.value = k; },
    /** 頂点（jp-mesh.js の done()）→ 画面に出す物 */
    mesh(g, cx, cz) {
      const geo = new three.Geometry(), Attr = plainAttr(three), att = (a, k, norm) => new Attr(a, k, norm); geo.setAttribute('position', att(g.pos, 3)); geo.setAttribute('normal', att(g.nor, 4, true)); geo.setAttribute('nrUv', att(g.uv, 2)); geo.setAttribute('nrCol', att(g.col, 4, true)); geo.setIndex(att(g.idx, 1)); geo.computeBoundingSphere();
      const m = new three.Mesh(geo, material()); m.position.set(cx, 0, cz); m.name = 'nr-jp-fine'; m.castShadow = m.receiveShadow = true; m.dispose = () => geo.dispose(); return nearOnly(m, g, cx, cz);
    },
  };
}
