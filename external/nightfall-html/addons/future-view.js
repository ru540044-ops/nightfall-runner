// 未来の街の描画（道とビルの光る線・立体の広告・ガラスの壁）。それぞれ 1 回の描画にまとめる。置き場所は future-plan.js が決める。
import { CAP, GROUND, SIGN_TALL, SIGN_WIDE, TINTS } from './future-plan.js';
import { ART, artRect, drawArt } from './future-art.js';
import { farGlow, flatGeo, put, putYaw, rodGeo } from './future-geo.js';

const HALO = 360;
/** 広告: 板の表も裏も、字が正しい向きに見える。走査線が少し流れる */
function signMat(three, tex, U) {
  const m = new three.Basic({ map: tex, transparent: true, depthWrite: false, side: 2 }); m.forceSinglePass = true; m.customProgramCacheKey = () => 'nrFutSign';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nrRect; varying vec4 vR; varying vec2 vL;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvR = nrRect; vL = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; varying vec2 vL; uniform float nrT; uniform float nrGain;')
      .replace('#include <map_fragment>', `vec2 q = vec2(gl_FrontFacing ? vL.x : 1. - vL.x, vL.y); vec4 px = texture2D(map, vR.xy + q * vR.zw);
        float sc = .86 + .14 * sin(q.y * 190. - nrT * 5.); float sweep = smoothstep(.06, 0., abs(fract(nrT * .13 + vR.x * 7.) * 1.6 - .3 - q.y));
        diffuseColor.rgb *= px.rgb * nrGain * sc * (1. + sweep * .5); diffuseColor.a *= px.a;`); farGlow(s);
  }; return m;
}
/** ガラスの壁: 階の帯・縦の桟・ところどころ灯る部屋・3 階ごとの光る線 */
function wallMat(three, U) {
  const m = new three.Std({ color: 0x24394d, roughness: 0.14, metalness: 0.82 }); m.customProgramCacheKey = () => 'nrFutWall';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nrBox; attribute vec3 nrTint; varying vec4 vB; varying vec2 vL; varying vec3 vT;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvB = nrBox; vL = uv; vT = nrTint;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vB; varying vec2 vL; varying vec3 vT; uniform float nrT; uniform float nrNight;
      float nrH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `vec2 P = vL * vB.xy; float sd = floor(vB.z * 997. + .5); float fw = clamp(length(fwidth(P)), .004, 1.); float nx = max(1., floor(vB.x / 1.55)), ny = max(1., floor(vB.y / 1.65)); vec2 G = vL * vec2(nx, ny), C = floor(G), F = fract(G);
        float mul = smoothstep(.045 + fw, .045, min(F.x, 1. - F.x)), band = smoothstep(.07 + fw, .07, min(F.y, 1. - F.y)), far = smoothstep(.9, .25, fw); float frame = max(mul * .7, band) * far;
        float room = nrH(C + sd), on = step(.7, room); diffuseColor.rgb *= mix(.62 + .5 * nrH(C * 3. + sd), 1., 1. - far); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .42, .48), frame * .8);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .5, frame);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float ln = mod(C.y, 3.) < .5 ? smoothstep(.1 + fw * .5, .02, F.y) : 0.; ln = max(ln, smoothstep(.16, .04, P.y)); float run = .72 + .28 * sin(P.x * .5 - nrT * 1.6 + sd); vec3 warm = mix(vec3(1., .78, .5), vec3(.6, .86, 1.), step(.86, room));
        totalEmissiveRadiance += vT * ln * run * (.5 + 1.5 * nrNight) + warm * on * (1. - frame) * (.05 + .62 * nrNight) * (.45 + .55 * F.y);`); farGlow(s);
  }; return m;
}

export function createFutureView({ three, doc, scene }) {
  const U = { nrT: { value: 0 }, nrGain: { value: 1 }, nrNight: { value: 0 } }, group = new three.Group(); scene.add(group); let made = 0, spin = [], N = { lines: 0, signs: 0, walls: 0 };
  const inst = (geo, mat, cap) => { const m = new three.Inst(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; group.add(m); return m; };
  const lineMat = new three.Basic({ color: 0xffffff }); lineMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.yz *= 1. + max(0., distance(cameraPosition, instanceMatrix[3].xyz) - 26.) * .028;'); farGlow(s); };   // 遠い線ほど太くして、細くて消えるのを防ぐ
  lineMat.customProgramCacheKey = () => 'nrFutLine';
  // 道の線のまわりの、にじむ光（Bloom の無い iPhone でも光って見える）
  const haloMat = new three.Basic({ color: 0xffffff, transparent: true, depthWrite: false, blending: 2, fog: false }); haloMat.customProgramCacheKey = () => 'nrFutHalo';
  haloMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; varying float vZ;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvL = uv;').replace('#include <fog_vertex>', 'vZ = -mvPosition.z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; varying float vZ;').replace('#include <opaque_fragment>', 'float hh = 1. - abs(vL.y - .5) * 2.; diffuseColor.a *= hh * hh * smoothstep(0., .06, min(vL.x, 1. - vL.x)) * exp(-vZ * .022);\n#include <opaque_fragment>'); };
  const halo = inst(flatGeo(three), haloMat, HALO); halo.instanceColor = new three.InstAttr(new Float32Array(HALO * 3), 3);
  const lines = inst(rodGeo(three), lineMat, CAP.line); lines.instanceColor = new three.InstAttr(new Float32Array(CAP.line * 3), 3);
  let signs = null, walls = null, tex = null;
  const needSigns = () => {
    if (signs) return signs; const cv = doc.createElement('canvas'); [cv.width, cv.height] = ART; const c = cv.getContext('2d'); if (c) drawArt(c);
    tex = new three.Texture(cv); tex.colorSpace = 'srgb'; tex.anisotropy = 4; tex.needsUpdate = true; const g = flatGeo(three); g.setAttribute('nrRect', new three.InstAttr(new Float32Array(CAP.sign * 4), 4)); signs = inst(g, signMat(three, tex, U), CAP.sign); signs.renderOrder = 3; return signs;
  };
  const needWalls = () => { if (walls) return walls; const g = flatGeo(three); g.setAttribute('nrBox', new three.InstAttr(new Float32Array(CAP.wall * 4), 4)); g.setAttribute('nrTint', new three.InstAttr(new Float32Array(CAP.wall * 3), 3)); return walls = inst(g, wallMat(three, U), CAP.wall); };
  const api = {
    group, get made() { return made; }, counts: () => ({ ...N }),
    build(p) {
      made++; const M = lines.instanceMatrix.array, C = lines.instanceColor.array; N = { lines: p.lines.length, signs: p.signs.length, walls: p.walls.length };
      p.lines.forEach(([x, y, z, a, len, t, c], i) => { if (a === 0) put(M, i, len, 0, 0, 0, t, 0, 0, 0, t, x, y, z); else if (a === 1) put(M, i, 0, len, 0, -t, 0, 0, 0, 0, t, x, y, z); else put(M, i, 0, 0, len, 0, t, 0, -t, 0, 0, x, y, z); C.set(TINTS[c], i * 3); });
      let n = 0; const HM = halo.instanceMatrix.array; for (const [x, y, z, a, len, , c] of p.lines) { if (y > GROUND + 0.2 || n >= HALO) continue; if (a === 0) put(HM, n, len, 0, 0, 0, 0, -1.7, 0, 1, 0, x, GROUND + 0.09, z); else put(HM, n, 0, 0, len, 1.7, 0, 0, 0, 1, 0, x, GROUND + 0.09, z); halo.instanceColor.array.set(TINTS[c], n++ * 3); }
      halo.count = n; halo.instanceMatrix.needsUpdate = halo.instanceColor.needsUpdate = true; lines.count = p.lines.length; lines.instanceMatrix.needsUpdate = lines.instanceColor.needsUpdate = true; spin = [];
      if (p.signs.length || signs) { const s = needSigns(), A = s.instanceMatrix.array, R = s.geometry.getAttribute('nrRect'); p.signs.forEach((q, i) => { putYaw(A, i, q[0], q[1], q[2], q[3], q[4], q[5], 1); R.array.set(artRect(Math.min(q[6], SIGN_WIDE + SIGN_TALL - 1)), i * 4); if (q[7]) spin.push([i, q]); }); s.count = p.signs.length; s.instanceMatrix.needsUpdate = R.needsUpdate = true; }
      if (p.walls.length || walls) { const w = needWalls(), A = w.instanceMatrix.array, B = w.geometry.getAttribute('nrBox'), T = w.geometry.getAttribute('nrTint'); p.walls.forEach(([x, y, z, yaw, ww, hh, seed, c], i) => { putYaw(A, i, x, y, z, yaw, ww, hh, 1); B.array.set([ww, hh, seed, 0], i * 4); T.array.set(TINTS[c], i * 3); }); w.count = p.walls.length; w.instanceMatrix.needsUpdate = B.needsUpdate = T.needsUpdate = true; }
    },
    /** 毎コマ: night 0（昼）〜 1（夜）。昼は控えめ、夜は強く光る */
    update(t, night) {
      U.nrT.value = t % 1000; U.nrNight.value = night; U.nrGain.value = 1.2 + 1.2 * night; const pulse = 0.94 + 0.06 * Math.sin(t * 1.4); lines.material.color.setScalar((0.95 + 1.15 * night) * pulse); haloMat.opacity = (0.1 + 0.42 * night) * pulse;
      if (spin.length) { const A = signs.instanceMatrix.array; for (const [i, q] of spin) putYaw(A, i, q[0], q[1] + Math.sin(t * 0.8 + q[3] * 3) * 0.12, q[2], q[3] + t * 0.22, q[4], q[5], 1); signs.instanceMatrix.needsUpdate = true; }
    },
    dispose() { scene.remove(group); for (const m of [lines, halo, signs, walls]) if (m) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } if (tex) tex.dispose(); },
  };
  return api;
}
