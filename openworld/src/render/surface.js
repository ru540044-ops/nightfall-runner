// 街の材質: 写真の重ね絵（色・凹凸・粗さ）+ 部屋の見える窓 + 灯り + ぬれた路面。街の建物も道も、全部この 1 つの材質で描く。
import * as THREE from 'three';
import { LAYERS, LAYER_NAMES } from '../world/jp/layers.js';
import { FACADE_MAP, FACADE_PARS, FACADE_VERT } from './facade.js';
import { ROOF_MAP, ROOF_TEST } from './roof-map.js';
import { createShopBoards } from './shop-boards.js';
import { U, wire } from './shared.js';

const N = LAYER_NAMES.length, list = (f) => `float[${N}](${LAYER_NAMES.map((k) => (f(LAYERS[k]) ?? 0).toFixed(3)).join(',')})`;
const VERT = `attribute vec2 aUv; attribute vec4 aCol; varying vec2 vPu; varying vec3 vPt; flat varying float vPl; varying vec3 vWn; varying float vFl;${FACADE_VERT}`;
const FRAG = `uniform highp sampler2DArray uPh; uniform highp sampler2DArray uPn; uniform vec3 uPg[${N}]; uniform float uFlood;
varying vec2 vPu; varying vec3 vPt; flat varying float vPl; varying vec3 vWn; varying float vFl;
const float PBUMP[${N}] = ${list((l) => l.bump)}; const float PROUGH[${N}] = ${list((l) => l.rough ?? 1)}; const float PMETAL[${N}] = ${list((l) => l.metal ?? 0)};
float hh(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }
// 店の棚の商品。g = 棚の上の位置（m）
vec3 goods(vec2 g, float id) {
  float row = floor(g.y / .42), y = g.y - row * .42, blk = floor(g.x / 1.3), w = mix(.085, .24, hh(vec2(row * 3. + blk, id))), col = floor(g.x / w), a = hh(vec2(col + row * 31., id)), b = hh(vec2(blk * 7. + row, id + 2.)), ph = .17 + .16 * hh(vec2(col, row + id)), ix = abs(fract(g.x / w) - .5) * 2., fw = max(fwidth(g.x), fwidth(g.y));
  vec3 hue = .52 + .46 * cos(6.283 * (vec3(0., .33, .67) + b + (a - .5) * .22)), c = mix(vec3(dot(hue, vec3(.33))), hue, .62) * (.5 + .5 * a); c = mix(c, vec3(.9), step(abs(y - ph * .55), ph * .16) * step(ix, .68) * .75); c = mix(vec3(.07, .065, .06), c, step(ix, .9) * step(y, ph + .035)); c = mix(c, vec3(.82, .8, .76), step(y, .035)); return mix(c, vec3(.36, .32, .29), smoothstep(.03, .16, fw));
}
// p = 部屋の番号と、窓の中の位置。d = 目の向き（部屋の大きさを 1 とする）
vec3 roomIn(vec2 p, float face, vec3 d, vec3 size, float shop, out float on, out float veil) {
  vec2 id = floor(p) + face * 17.3; vec2 f = fract(p); d.z = max(d.z, .01);
  float r1 = hh(id), r2 = hh(id + 7.7), r3 = hh(id + 3.1); vec2 s = step(0., d.xy), k = (s - f) / ((s * 2. - 1.) * max(abs(d.xy), vec2(1e-4))); float tz = 1. / d.z, tm = min(min(k.x, k.y), tz); vec3 h = vec3(f, 0.) + d * tm;
  vec3 wall = mix(vec3(.72, .66, .56), vec3(.6, .64, .66), r2), c; float ao = .55 + .45 * smoothstep(0., .25, min(min(h.x, 1. - h.x), min(h.y, 1. - h.y)) + step(tz, tm + 1e-4) * .1);
  if (tm == tz) { c = wall; vec2 g = h.xy; float sh = step(.08, g.x) * step(g.x, .45 + r3 * .3) * step(g.y, .28 + .5 * r1); vec3 obj = mix(vec3(.34, .22, .13), vec3(.75, .72, .66), hh(id + floor(g * vec2(7., 9.)))); c = mix(c, obj * (shop > .5 ? 1.2 : .8), sh * (shop > .5 ? step(.12, fract(g.y * 9.)) : .9)); }
  else if (tm == k.y) c = s.y > .5 ? vec3(.86) : mix(vec3(.4, .28, .18), vec3(.5, .48, .45), r3); else c = wall * .82;
  if (shop > .5) {
    vec3 m = h * size; float t0 = .42 / d.z; vec2 q = (f + d.xy * t0) * size.xy;
    if (shop > 1.5) {
      vec2 b = tm == tz ? m.xy : m.zy; if (tm == k.y) { if (s.y < .5) c = vec3(.74, .71, .66) * (1. - .1 * step(.985, max(fract(m.x / .9), fract(m.z / .9)))); }
      else if (shop < 2.5) { vec2 g = vec2(fract(b.x / .9) - .5, fract((b.y - .5) / .72)), o = vec2(g.x * .9, g.y * .72); c = mix(vec3(.8, .76, .68), vPt, .3) * .85; if (b.y > .5 && b.y < 2.66 && abs(g.x) < .43 && g.y < .93) { float w = hh(floor(vec2(b.x / .9, (b.y - .5) / .72)) + id); c = vec3(1.25, 1.02, .74) * (.7 + .35 * g.y); if ((abs(o.x) < .17 && o.y < .23) || (o.y >= .23 && abs(length(vec2(o.x, o.y - .23)) - .085) < .012)) c = w < .34 ? vec3(.2, .1, .05) : w < .6 ? vec3(.04) : w < .8 ? vec3(.45, .05, .05) : vec3(.66, .5, .3); } }
      else { c = vec3(.82, .8, .75); for (float r = 0.; r < 2.; r++) { float y = b.y - r * 1.15; if (y > .5 && y < 1.36 - .12 * hh(vec2(floor(b.x / .34), r))) { float w = hh(vec2(floor(b.x / .34) + r * 9., id.x)); c = (w < .2 ? vec3(.85, .82, .74) : w < .4 ? vec3(.06, .08, .15) : w < .55 ? vec3(.4, .5, .62) : w < .7 ? vec3(.55, .42, .26) : w < .85 ? vec3(.05) : vec3(.42, .07, .07)) * (.72 + .28 * abs(sin(b.x * 46.))); } if (abs(y - 1.42) < .02) c = vec3(.12); } }
      if (t0 < tm && shop < 2.5) { vec2 o = vec2(q.x - 2.7, q.y - .8); if (abs(o.x) < .4 && o.y < 0.) { c = vec3(.8, .77, .7); ao = .92; } }
    } else if (r2 < .62) { if (tm == tz) c = m.y < 2.15 ? goods(m.xy, r1 * 50.) : wall; else if (tm == k.x) c = m.y < 2.15 ? goods(m.zy, r3 * 50.) : wall; else if (s.y < .5) c = vec3(.62, .6, .56) * (1. - .12 * step(.97, max(fract(m.x / .6), fract(m.z / .6)))); if (t0 < tm && q.y < 1.32 && abs(q.x - 2.7) < 1.9) { c = goods(q, r1 * 90. + 5.); ao = .92; } }
    else { vec3 wood = mix(vec3(.3, .17, .09), vec3(.46, .3, .18), r1); if (tm == tz) c = m.y < 1.05 ? wood * (.8 + .2 * step(.06, fract(m.x / .3))) : abs(fract(m.x / 1.8) - .5) < .22 && abs(m.y - 1.75) < .32 ? mix(vec3(.2, .3, .34), vec3(.7, .5, .3), hh(floor(m.xx / 1.8) + id)) : vec3(.78, .68, .52); else if (tm == k.y && s.y < .5) c = wood * .9 * (.8 + .2 * step(.05, fract(m.x / .18))); float tx = abs(fract(q.x / 1.8) - .5) * 1.8; if (t0 < tm && ((abs(q.y - .73) < .03 && tx < .46) || (q.y < .73 && tx < .035) || (q.y < .92 && abs(tx - .66) < .035) || (abs(q.y - .46) < .025 && abs(tx - .52) < .15))) { c = wood * .7; ao = .9; } if (t0 < tm && length(vec2(tx, (q.y - 2.15) * 1.2)) < .16) { c = vec3(3.2, 2.3, 1.2); ao = 1.; } }
  }
  float lampSpot = smoothstep(.32, .0, length(vec2(h.x - .5, (h.z - .45) * 1.2))) * step(.93, h.y); on = shop > .5 ? 1. : step(r1, .1 + .42 * uNight) ; vec3 lc = r3 < .55 ? vec3(1., .74, .43) : r3 < .85 ? vec3(1., .92, .78) : vec3(.78, .9, 1.);
  veil = 0.; if (shop < .5) { float cur = r2 < .42 ? .5 : r2 < .8 ? .16 : .0; float cl = max(step(f.x, cur), step(1. - cur, f.x)); veil = cl * step(.04, f.y); vec3 cc = mix(vec3(.82, .78, .7), mix(vec3(.55, .62, .6), vec3(.7, .5, .4), r3), r1) * (.8 + .2 * sin(f.x * 150.)); c = mix(c, cc, veil); }
  float inside = 1. - .55 * h.z * (1. - on); return c * ao * (mix(vec3(.2, .23, .27) * (1. - uNight) * inside, lc * (shop > .5 ? 1. : .8), on) + lampSpot * lc * 3. * on);
}
// 窓の中の部屋: 視線が部屋の壁・床・天井のどこに当たるかを計算する。x = 窓の横、y = 高さ
vec3 room(vec3 wp, vec3 n, vec3 v, float shop, out float on, out float veil) {
  vec3 t = normalize(cross(vec3(0., 1., 0.), n)); vec3 size = shop > .5 ? vec3(5.4, 4.5, 5.) : vec3(3.1, 3., 4.2); return roomIn(vec2(dot(wp, t), wp.y) / size.xy, floor(dot(wp, n) * .5 + .25), vec3(dot(v, t), v.y, -dot(v, n)) / size, size, shop, on, veil);
}
${FACADE_PARS}`;
const MAP = `
float pFl = step(127.5, vPl), pL = vPl - 128. * pFl; int pi = int(min(pL, ${N - 1}.)); float pon = step(pL, ${N - 1}.5), pdist = length(vViewPosition); vec3 pWn = normalize(vWn); vec4 pm = vec4(.5, .5, .8, 1.); vec3 pEm = vec3(0.); float pRough = .8, pMetal = 0., pWetK = 0.; vec2 pn = vec2(0.);
if (pL > 75.5) { ${FACADE_MAP} } else if (${ROOF_TEST}) { ${ROOF_MAP} } else if (pon > .5) {
  vec3 pc = texture(uPh, vec3(vPu, float(pi))).rgb * uPg[pi]; vec3 pf = texture(uPh, vec3(vPu * .137 + .31, float(pi))).rgb * uPg[pi]; pc = min(pc, vec3(3.)) * mix(1., clamp(dot(pf, vec3(.333)), .5, 1.6), .45);
  pm = texture(uPn, vec3(vPu, float(pi))); pn = (pm.xy * 2. - 1.) * PBUMP[pi] * (1. - smoothstep(40., 120., pdist)); pRough = clamp(pm.z * PROUGH[pi], .08, 1.); pMetal = PMETAL[pi]; diffuseColor.rgb *= vPt * pc;
  float grime = abs(pWn.y) < .5 ? mix(1., .8 + .2 * smoothstep(0., 2.2, vFogW.y) , .8) * (1. - .16 * vn(vec2(vPu.x * 3.1, vFogW.y * .16)) ) : 1.; diffuseColor.rgb *= grime;
  if (uNight > .01 && uRoom < .5 && (pi == ${LAYER_NAMES.indexOf('road')} || pi == ${LAYER_NAMES.indexOf('roadold')}) && pWn.y > .6) pEm += vec3(1., .7, .4) * (.16 + .5 * smoothstep(.45, .8, vn(vFogW.xz * .045))) * .5 * uNight * smoothstep(80., 190., pdist);   // 遠くの道: 街灯の光の帯
} else {
  diffuseColor.rgb *= vPt; float k = pL - 60.;
  if (k < .5) pRough = .3; else if (k < 1.5) { pEm = vPt * mix(.4, 1.9, uNight); diffuseColor.rgb *= .5; } else if (k < 2.5) pRough = .86;
  else if (k < 3.5 || k > 7.5) {
    float shop = max(0., floor(k - 6.5)), on, veil; vec3 v = normalize(vFogW - cameraPosition); if (abs(pWn.y) < .5) {
      vec3 rc = room(vFogW, pWn, v, shop, on, veil); float fr = pow(1. - clamp(dot(-v, pWn), 0., 1.), 4.); pEm = rc * mix(1., 0., fr * .8) * (shop > .5 ? mix(vec3(.8), vPt * vec3(1.35), uNight) : mix(vec3(1.), vec3(1.15), uNight)); }
    diffuseColor.rgb = vPt * .06; pRough = .05; pn = vec2(vn(vFogW.xy * .55 + vFogW.zz * .5) - .5, vn(vFogW.zy * .55 + 9.) - .5) * .035; }
  else if (k < 4.5) { pEm = vPt * mix(.12, 5.5, uNight); pRough = .4; } else if (k < 5.5) { pEm = vPt * mix(.35, 3.6, uNight); pRough = .4; }
  else if (k < 6.5) { vec2 q = vFogW.xz; float t = uTime; vec2 w1 = vec2(vn(q * .9 + t * .5), vn(q * .9 + 40. - t * .4)) - .5, w2 = vec2(vn(q * 3.1 - t * .9), vn(q * 3.1 + 70. + t * .8)) - .5; pn = (w1 * .34 + w2 * .2) * (1. - smoothstep(60., 400., pdist) * .8); pRough = .06; diffuseColor.rgb *= .5; }
  else { pRough = .16; pMetal = 1.; }
}
if (pWn.y > .6 && uWet > .01 && pL != 66.) { float open = 1.; float pud = pon > .5 ? smoothstep(.52, .66, vn(vFogW.xz * .22) * .7 + vn(vFogW.xz * .9) * .3 + (.5 - pm.z) * .12) : 0.; pWetK = uWet * open; diffuseColor.rgb *= mix(1., .55, pWetK * .9); pRough = mix(pRough, mix(.34, .035, pud), pWetK); pn *= 1. - pud * pWetK * .95;
  if (uRain > .01 && pud > .1 && pdist < 26.) { vec2 rq = vFogW.xz * 2.6, ri = floor(rq); float rr = hh(ri + floor(uTime * 1.3 + hh(ri) * 9.)), rt = fract(uTime * 1.3 + hh(ri) * 9.); vec2 rf = fract(rq) - .5 - (vec2(hh(ri + 5.), rr) - .5) * .5; float rl = length(rf); pn += rf / max(rl, .01) * sin((rl - rt * .5) * 42.) * smoothstep(.09, 0., abs(rl - rt * .5)) * (1. - rt) * .5 * uRain * pud; } }
else if (uWet > .01) { diffuseColor.rgb *= mix(1., .8, uWet * pon); pRough = mix(pRough, pRough * .72, uWet * pon); }
if (uSnow > .01 && uRoom < .5 && pL != 66.) { vec2 q = vFogW.xz; float up = smoothstep(.35, .82, pWn.y), n = vn(q * .55) * .5 + vn(q * 2.1) * .3 + vn(q * 7.3) * .2, road = pi == ${LAYER_NAMES.indexOf('road')} || pi == ${LAYER_NAMES.indexOf('roadold')} ? .52 : 1.; float k = up * smoothstep(.02, .3, uSnow * road * 1.35 - n * .62) * (pon > .5 ? 1. : .92); k = max(k, .22 * uSnow * (1. - up) * smoothstep(.62, .8, vn(vec2(q.x + q.y, vFogW.y) * 1.7)) * pon);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .84, .9) * (.93 + .07 * vn(q * 31.)), k); pEm *= 1. - k; pRough = mix(pRough, .78, k); pMetal *= 1. - k; pn *= 1. - .6 * k; pWetK *= 1. - k; }`;
const NORMAL = `#include <normal_fragment_maps>
{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vPu), s1 = dFdy(vPu); vec3 S = normalize(q0 * s1.y - q1 * s0.y + 1e-9), T = normalize(q1 * s0.x - q0 * s1.x + 1e-9); float dt = sign(s0.x * s1.y - s0.y * s1.x); if (pL > 62.5 || dt == 0.) { S = normalize(cross((viewMatrix * vec4(0., 1., 0., 0.)).xyz, normal) + 1e-5); T = cross(normal, S); dt = 1.; } S *= dt; T *= dt; S = normalize(S - normal * dot(S, normal)); T = normalize(T - normal * dot(T, normal)); normal = normalize(normal + S * pn.x + T * pn.y); }`;

export function createSurface({ base, px = 512 }) {
  let shops = ''; const own = { uSb: { value: null }, uPh: { value: null }, uPn: { value: null }, uPg: { value: Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1)) } };
  const stack = (size, bytes, srgb) => { const t = new THREE.DataArrayTexture(bytes, size, size, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  const flat = (v) => { const t = new THREE.DataArrayTexture(new Uint8Array(N * 4).map((_, i) => v[i % 4]), 1, 1, N); t.needsUpdate = true; return t; }; own.uPh.value = flat([255, 255, 255, 255]); own.uPn.value = flat([128, 128, 210, 255]);
  async function load(tick = () => {}) {
    const info = await (await fetch(base + 'tex/surfaces.json')).json(), cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d', { willReadFrequently: true }), out = {}; let done = 0;
    const get = async (kind, n) => { const b = await (await fetch(`${base}tex/${kind}/${px}/${n}.webp`)).blob(); return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
    for (const kind of ['c', 'n']) { const bytes = new Uint8Array(px * px * 4 * N); await Promise.all(LAYER_NAMES.map(async (n, k) => { const im = await get(kind, n); c.drawImage(im, 0, 0, px, px); bytes.set(c.getImageData(0, 0, px, px).data, k * px * px * 4); im.close(); tick(++done / (2 * N)); })); out[kind] = bytes; }
    own.uPh.value = stack(px, out.c, true); own.uPn.value = stack(px, out.n, false); LAYER_NAMES.forEach((n, i) => own.uPg.value[i].set(...info.info[n].gain));
  }
  const mat = wire(new THREE.MeshStandardMaterial({ color: 0xffffff }), 'surface', { edit(s) {
    Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <uv_vertex>', '#include <uv_vertex>\nvPu = aUv; vPt = pow(aCol.rgb, vec3(2.2)); vPl = floor(aCol.a * 255. + .5); vWn = mat3(modelMatrix) * normal; vFl = 0.; vEx = aExt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n').replace('void main() {', FRAG + '\nvoid main() {').replace('#include <map_fragment>', MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pMetal;').replace('#include <normal_fragment_maps>', NORMAL).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (pWetK > .01 && uNight > .01) { vec3 vd = normalize(vFogW - cameraPosition); vec2 sd = normalize(vd.xz + 1e-4) + pn * 1.6; float fr = mix(.06, 1., pow(1. - clamp(-vd.y, 0., 1.), 3.)); vec3 sm = vec3(0.); for (int i = 0; i < 6; i++) { float q = 1.2 + float(i) * float(i) * .75 + float(i) * 1.1; sm += lampAt(vec3(vFogW.x + sd.x * q, 0., vFogW.z + sd.y * q)); } float mir = 1. - smoothstep(.03, .5, pRough); reflectedLight.indirectSpecular += sm * sm * .5 / (.6 + sm) * (.13 * fr * pWetK * (.12 + 1.3 * mir)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += pEm + diffuseColor.rgb * (pL < 79.5 && dot(vEx.rgb, vec3(1.)) > 1. ? vEx.rgb / 255. : vec3(1., .72, .42)) * pFl * uNight * .8 * (1. - .5 * max(pWn.y, 0.));');
  } });
  const attr = (a, k, n) => new THREE.BufferAttribute(a, k, n);
  return {
    load, material: mat,
    /** 本物の街の、店の名前の絵。base = 'jp' | 'us' */
    shops(base) { if (base === shops) return; shops = base; own.uSb.value?.dispose(); own.uSb.value = createShopBoards(base); },
    geometry(g) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', attr(g.pos, 3)); geo.setAttribute('normal', attr(g.nor, 4, true)); geo.setAttribute('aUv', attr(g.uv, 2)); geo.setAttribute('aCol', attr(g.col, 4, true)); if (g.ext) geo.setAttribute('aExt', attr(g.ext, 4)); geo.setIndex(attr(g.idx, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...g.ball), g.ball[3]); return geo; },
    mesh(g, x, z) { const m = new THREE.Mesh(this.geometry(g), mat); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); return m; },
  };
}
