// 地平線までの景色を描く: 山・海・町の地面が 1 回、遠くの建物が 1 回。近くの街ができている所は、表（mask）を見て消す
import * as THREE from 'three';
import { CX, CZ } from '../world/jp/grid.js';
import { FACADE_FAR } from './facade-far.js';
import { wire } from './shared.js';

const SIZE = 128, TW = CX * 8, TD = CZ * 8, HASH = 'float hh(vec2 p) { p = fract(p * vec2(.1031, .1373)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\nfloat vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }\n';
const MASK = `uniform sampler2D uMask; bool loaded(vec2 q) { vec2 t = floor(q / vec2(${TW}., ${TD}.)) + ${SIZE / 2}.; if (any(lessThan(t, vec2(0.))) || any(greaterThan(t, vec2(${SIZE - 1}.)))) return false; return texture2D(uMask, (t + .5) / ${SIZE}.).r > .5; }\n`;
/** 遠くの山が青くかすむ分（低い所の霧とは別） */
const BLUE = `{ vec3 fr = vFogW - cameraPosition; float fd = length(fr); gl_FragColor.rgb = mix(gl_FragColor.rgb, airLight(fr / max(fd, .001)), 1. - exp(-fd * (.000048 + uAir.x * .035))); }`;
const LAND = `
  vec2 q = vLog; vec2 fw = fwidth(q); float fine = 1. - smoothstep(4., 14., max(fw.x, fw.y)); float n0 = vn(q / 90.), n1 = vn(q / 21.), n2 = vn(q / 340. + 7.);
  vec2 cq = q / vec2(12., 13.), cell = floor(cq), ce = abs(fract(cq) - .5); float r1 = hh(cell), r2 = hh(cell + 31.7), in1 = step(max(ce.x, ce.y), .34 + .1 * r2); vec2 st = abs(fract(q / vec2(24., 26.) + .5) - .5) * 24.; vec3 roof = r1 < .42 ? vec3(.1, .105, .115) : r1 < .56 ? vec3(.17, .1, .075) : r1 < .84 ? vec3(.26, .255, .245) : vec3(.085, .1, .14); roof = uUs > .5 ? mix(vec3(.22, .2, .18), vec3(.34, .31, .27), r2) : roof; vec3 yard = mix(vec3(.2, .195, .18), vec3(.08, .11, .05), step(.6, fract(r1 * 7.7))), town = mix(mix(vec3(.1, .105, .11), vec3(.21, .205, .195), smoothstep(.3, .7, vn(q / 46.) * .55 + vn(q / 133. + 3.) * .45)), mix(mix(yard, roof * (.75 + .5 * r2), in1), vec3(.11, .11, .115), step(min(st.x, st.y), 2.6)), fine);
  town = mix(town, vec3(.075, .115, .045), step(.76, n1) * .7);
  vec2 pd = floor(q / vec2(58., 31.)); float pr = hh(pd); vec3 crop = uUs > .5 ? mix(vec3(.34, .27, .13), vec3(.2, .19, .08), pr) : mix(vec3(.13, .19, .05), vec3(.27, .25, .09), pr * pr); crop = mix(mix(vec3(.18, .19, .07), vec3(.3, .25, .13), uUs), crop, fine);
  float leaf = n1 * .6 + hh(floor(q / 7.)) * .4 * fine + .2 * (1. - fine); vec3 wood = mix(vec3(.022, .042, .016), vec3(.062, .1, .032), leaf) * (.8 + .5 * n2); if (uUs > .5) wood = mix(vec3(.034, .052, .02), vec3(.105, .12, .046), leaf);
  float band = sin(vFogW.y * .16 + n0 * 2.4) * .5 + .5; vec3 rock = uUs > .5 ? mix(vec3(.4, .115, .042), vec3(.52, .25, .115), band) * (.8 + .4 * n1) : mix(vec3(.17, .16, .15), vec3(.24, .22, .19), n1);
  if (uUs > .5) rock = mix(rock, vec3(.46, .27, .13), smoothstep(.72, .93, vUp) * .75);
  float s = dot(vKind, vec4(1.)) + 1e-4; vec4 k = vKind / s; vec3 c = town * k.x + crop * k.y + wood * k.z + rock * k.w; c = mix(c, vec3(.2, .19, .18), smoothstep(.9, .72, vUp) * .55 * (1. - uUs)); c = mix(c, vec3(.72, .76, .82), vMore.z * (uUs > .5 ? .55 : 1.)); c = mix(c, vec3(.7, .75, .82), uSnow * .82 * smoothstep(.5, .8, vUp));
  float sea = smoothstep(.45, .6, vMore.x); c = mix(c, vec3(.52, .44, .3), smoothstep(.08, .4, vMore.x) * vMore.y); diffuseColor.rgb = mix(c, vec3(.012, .045, .065), sea);
  // 夜の町の灯り: 近い所は点、遠い所は平均の明るさ
  vec2 g = q / 27., f = fract(g) - .5; float w = max(fw.x, fw.y) / 27., h = hh(floor(g)), dots = step(.45, h) * smoothstep(.16 + w, .05, length(f + (vec2(h, fract(h * 7.3)) - .5) * .5)); vec3 hot = mix(vec3(1., .62, .28), vec3(.85, .92, 1.), step(.86, fract(h * 13.7))); vLit = hot * k.x * (1. - sea) * mix(dots * 1.5, .05, smoothstep(.35, 1.1, w)) * uNight; `;
const TALL = `
  vec3 sz = vSize; float tw = vInfo.z; vec2 fc = abs(vN.y) > .5 ? vec2(0.) : vec2(abs(vN.x) > .5 ? vP.z * sz.z : vP.x * sz.x, vP.y * sz.y); vec2 g = fc / vec2(vKindB > .5 ? 2.6 : 3.4, 3.4), f = abs(fract(g) - .5), fw = fwidth(g); float fine = 1. - smoothstep(.35, .9, max(fw.x, fw.y)), r = fract(tw * 91.7), glass = step(.62, r) * step(.5, vKindB);
  vec3 wall = uUs > .5 ? (r < .25 ? vec3(.33, .17, .12) : r < .5 ? vec3(.42, .37, .3) : vec3(.36, .36, .36)) : (r < .3 ? vec3(.5, .49, .46) : r < .5 ? vec3(.36, .33, .3) : vec3(.42, .43, .44)); vec3 pane = mix(vec3(.05, .07, .085), vec3(.13, .2, .26), glass); float win = abs(vN.y) > .5 ? 0. : mix(.42, step(f.x, .33) * step(f.y, .27), fine);
  vec3 c = mix(wall * (.8 + .4 * fract(tw * 37.)), pane, mix(win, .82, glass)); if (vKindB < .5 && vN.y > .5) c = r < .4 ? vec3(.12, .13, .15) : vec3(.2, .11, .08); if (vKindB > 1.5) c = fract(vFogW.y / 46.) < .5 ? vec3(.55, .07, .03) : vec3(.7, .68, .64); if (vN.y > .5) c = mix(c, vec3(.7, .75, .82), uSnow * .85); diffuseColor.rgb = c; diffuseColor.a = 1.;
  float on = hh(floor(g) + floor(tw * 977.)), lit = mix(.035 + .06 * hh(vInfo.xy * .37), step(.6, on) * step(f.x, .33) * step(f.y, .27), fine) * step(abs(vN.y), .5); vLit = (vKindB > 1.5 ? vec3(1.3, .35, .1) * .5 : vec3(1., .78, .5) * lit * 1.15) * uNight; `;
/** 本物の街の箱: 近くの建物と同じ表（色・窓・飾り）で描く。vTint = 色と、見た目の番号 + 1 */
const REAL = `
  int s = int(vTint.a * 255. + .5) - 1; vec4 D = FDIM[s]; float seed = floor(vInfo.z * 255.), G = min(4.6, vSize.y * .4), fl = max(1., floor((vSize.y - G) / D.y + .4)), fh = (vSize.y - G - .8) / fl; vec3 tint = pow(max(vTint.rgb, 0.), vec3(2.2)); vMix = vec2(.85, 0.);
  if (abs(vN.y) > .5) {
    vec2 m = vP.xz * vSize.xz, e = vSize.xz * .5 - abs(m); vec3 c = mix(vec3(.24, .22, .19), vec3(.5, .46, .39), hh(vec2(seed, 5.))) * (.8 + .3 * vn(m * .13 + seed)); vec2 hc = (vec2(hh(vec2(seed, 1.)), hh(vec2(seed, 2.))) - .5) * vSize.xz * .4, q = abs(m - hc) - vSize.xz * .16;
    c = mix(c, tint * .9 + .03, step(max(q.x, q.y), 0.)); c *= 1. - .3 * step(min(e.x, e.y), 1.); diffuseColor.rgb = mix(c, vec3(.7, .75, .82), uSnow * .85); vLit = vec3(0.);
  } else {
    vec2 p = vec2((abs(vN.x) > .5 ? vP.z * vSize.z : vP.x * vSize.x) / D.x + 40., (vP.y * vSize.y - G) / fh), gx = dFdx(p), gy = dFdy(p), fw = max(sqrt(gx * gx + gy * gy), vec2(1e-4)); float groove, win; vec3 wall = dress(s, p, fw, fl, seed, tint * .95, groove), c, em, v = normalize(vFogW - cameraPosition), n = normalize(vWn2); farWall(s, p, fw, fl, seed, wall, tint, groove, c, em, win);
    float glassy = D.w > 2.5 && D.w < 3.5 ? 1. : 0., fres = pow(1. - clamp(-dot(v, n), 0., 1.), 4.); em += townRef(reflect(v, n), seed, 0.) * win * (.1 + .7 * fres) + c * cityGlow(vP.y * vSize.y); c = mix(c, vec3(.8, .84, .88), fres * .75 * win * glassy); vMix = vec2(mix(.8, mix(.22, .06, glassy), win), win * mix(.5, .82, glassy)); diffuseColor.rgb = c; vLit = em;
  }
  diffuseColor.a = 1.;`;
export function createHorizon(scene) {
  const cells = new Uint8Array(SIZE * SIZE * 4), mask = new THREE.DataTexture(cells, SIZE, SIZE), own = { uMask: { value: mask }, uUs: { value: 0 } }; mask.magFilter = mask.minFilter = THREE.NearestFilter; let made = [];
  const land = wire(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), 'farland', { lamps: false, edit(s) {
    Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKind; attribute vec4 aMore; attribute vec2 aLog; varying vec4 vKind; varying vec4 vMore; varying vec2 vLog; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind; vMore = aMore; vLog = aLog; vUp = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HASH}${MASK}uniform float uUs; uniform float uNight; uniform float uSnow; varying vec4 vKind; varying vec4 vMore; varying vec2 vLog; varying float vUp; vec3 vLit;`).replace('#include <map_fragment>', `if (loaded(vLog)) discard; {${LAND}}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1., .16, smoothstep(.45, .6, vMore.x));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vLit;');
    s.fragmentShader = s.fragmentShader.replace(/}\s*$/, BLUE + '\n}');
  } });
  const tall = wire(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0 }), 'fartall', { lamps: false, edit(s) {
    Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${MASK}attribute vec4 iInfo; attribute vec4 iSize; attribute vec4 iTint; varying vec4 vInfo; varying vec4 vTint; varying vec3 vWn2; varying vec3 vSize; varying vec3 vP; varying vec3 vN; varying float vKindB;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = iInfo; vTint = iTint; vWn2 = mat3(instanceMatrix) * normal; vSize = iSize.xyz; vKindB = iSize.w; vP = position; vN = normal; transformed.xz *= mix(1., iInfo.w, step(.5, position.y)); if (loaded(iInfo.xy)) transformed = vec3(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HASH}uniform float uUs; uniform float uNight; uniform float uSnow; varying vec4 vInfo; varying vec3 vSize; varying vec3 vP; varying vec3 vN; varying float vKindB; varying vec4 vTint; varying vec3 vWn2; vec3 vLit; vec2 vMix;`).replace('void main() {', FACADE_FAR + '\nvoid main() {').replace('#include <map_fragment>', `if (vTint.a > .002) {${REAL}} else { vMix = vec2(.75, 0.); ${TALL}}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMix.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMix.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vLit;'); s.fragmentShader = s.fragmentShader.replace(/}\s*$/, BLUE + '\n}');
  } });
  const add = (m) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; scene.add(m); made.push(m); };
  return {
    clear() { for (const m of made) { scene.remove(m); m.geometry.dispose(); m.dispose?.(); } made = []; cells.fill(0); mask.needsUpdate = true; },
    /** h = buildHorizon の結果 */
    show(h, us) {
      for (const m of made.splice(0)) { scene.remove(m); m.geometry.dispose(); m.dispose?.(); } own.uUs.value = us ? 1 : 0; const g = new THREE.BufferGeometry(), A = (a, k, norm) => new THREE.BufferAttribute(a, k, norm); g.setAttribute('position', A(h.pos, 3)); g.setAttribute('normal', A(h.nor, 4, true)); g.setAttribute('aKind', A(h.kind, 4, true)); g.setAttribute('aMore', A(h.more, 4, true)); g.setAttribute('aLog', A(h.log, 2)); g.setIndex(A(h.idx, 1)); add(new THREE.Mesh(g, land));
      const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, 0.5, 0); const N = h.box.n, inst = (a) => new THREE.InstancedBufferAttribute(a, 4); b.setAttribute('iInfo', inst(h.box.info)); b.setAttribute('iSize', inst(h.box.size)); b.setAttribute('iTint', new THREE.InstancedBufferAttribute(h.box.tint || new Uint8Array(N * 4), 4, true)); const m = new THREE.InstancedMesh(b, tall, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); for (let i = 0; i < N; i++) { const o = i * 4; m.setMatrixAt(i, M.compose(P.set(h.box.at[o], h.box.at[o + 1] - 1.5, h.box.at[o + 2]), Q.setFromAxisAngle(Y, h.box.at[o + 3]), S.set(h.box.size[o], h.box.size[o + 1] + 1.5, h.box.size[o + 2]))); } add(m);
    },
    /** 近くの街ができた・消えた（遠い区画の番号） */
    cover(N, T, on) { const a = N + SIZE / 2, b = T + SIZE / 2; if (a < 0 || b < 0 || a >= SIZE || b >= SIZE) return; const v = on ? 255 : 0, i = (b * SIZE + a) * 4; if (cells[i] === v) return; cells[i] = v; mask.needsUpdate = true; },
  };
}
