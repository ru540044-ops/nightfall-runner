// 遠くの道を走る車: 箱を 1 回でまとめて描く。走る動きは、頂点の計算だけで付ける（JS は、大きく動いた時に並べ直すだけ）。近くは本物の車に替わる
import * as THREE from 'three';
import { BEND } from '../world/bend.js';
import { CAR, collectCars } from '../world/real/far-cars.js';
import { wire } from './shared.js';

/** 段ごとの [台数の上限, 広さ m, これより近くには出さない m] */
export const FAR_CARS = { low: [260, 420, 96], mid: [1100, 760, 125], high: [3600, 1000, 172], ultra: [7000, 1400, 220] };
const TONE = { us: [[0.24, 0xe2a916], [0.4, 0xd9dbdc], [0.56, 0x16181b], [0.7, 0x7c8288], [0.8, 0x3a3f45], [0.88, 0x2b3c5a], [0.95, 0x7a1f1c], [1, 0x8a7d68]], jp: [[0.34, 0xe6e8e8], [0.52, 0x1a1c1f], [0.7, 0x9aa0a4], [0.8, 0x4a5056], [0.88, 0x25365a], [0.93, 0x7a201c], [1, 0xc2b49a]] };
/** 車の形: 下の箱・上の窓の箱・地面の影。y は 0..1、aPart = 0 車体・1 窓の所・2 影 */
function shape() {
  const pos = [], nor = [], part = [], idx = []; const box = (x, y0, y1, z0, z1, t, p) => { const n = pos.length / 3, tx = x * t, m = (z0 + z1) / 2, a = m + (z0 - m) * t, b = m + (z1 - m) * t; const quad = (v, N) => { const k = pos.length / 3; for (const q of v) { pos.push(...q); nor.push(...N); part.push(p); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }; void n;
    quad([[-tx, y1, b], [tx, y1, b], [tx, y1, a], [-tx, y1, a]], [0, 1, 0]); quad([[-x, y0, z1], [x, y0, z1], [tx, y1, b], [-tx, y1, b]], [0, 0.2, 1]); quad([[x, y0, z0], [-x, y0, z0], [-tx, y1, a], [tx, y1, a]], [0, 0.2, -1]); quad([[x, y0, z1], [x, y0, z0], [tx, y1, a], [tx, y1, b]], [1, 0.1, 0]); quad([[-x, y0, z0], [-x, y0, z1], [-tx, y1, b], [-tx, y1, a]], [-1, 0.1, 0]); };
  box(0.5, 0.14, 0.62, -0.5, 0.5, 1, 0); box(0.46, 0.62, 1, -0.38, 0.24, 0.76, 1); const k = pos.length / 3; for (const [a, b] of [[-0.62, 0.55], [0.62, 0.55], [0.62, -0.55], [-0.62, -0.55]]) { pos.push(a, 0.05, b); nor.push(0, 1, 0); part.push(2); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.setIndex(idx); return g;
}
export function createFarCars(scene, tier) {
  const [cap, R, gap] = FAR_CARS[tier.id] || FAR_CARS.mid, g = shape(), data = new Float32Array(cap * CAR), buf = new THREE.InstancedInterleavedBuffer(data, CAR), tint = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), own = { uEye: { value: new THREE.Vector4(0, 0, gap, R) }, uClock: { value: 0 } }; g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(buf, 4, 8)); g.setAttribute('iTint', tint); g.instanceCount = 0;
  const mat = wire(new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'farcars', { edit(s) {
    Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec3 iTint; attribute float aPart; uniform vec4 uEye; uniform float uClock; flat varying vec3 vTi; varying vec3 vQ; flat varying float vPart; flat varying float vKi;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(iB.y, 0., -iB.x) * normal.x + vec3(0., 1., 0.) * normal.y + vec3(iB.x, 0., iB.y) * normal.z);')
      .replace('#include <begin_vertex>', `float fk = fract(iC.x + (iB.w > 0. ? uClock * iB.w / iA.w : 0.)), fs = fk * iA.w; vec3 fo = iA.xyz + vec3(iB.x * fs, iB.z * fs, iB.y * fs), dm = iC.y > .5 ? vec3(2.35, 2.9, 7.6 + 3. * fract(iC.z * 7.)) : vec3(1.84, 1.5, 4.5), pq = position; vQ = position; vPart = aPart; vTi = iTint; vKi = iC.y;
        if (iC.y > .5 && aPart > .5 && aPart < 1.5) pq = vec3(position.x * 1.32, position.y, position.z > 0. ? .49 : -.49); float fd = distance(fo.xz, uEye.xy), sc = smoothstep(uEye.z, uEye.z + 14., fd) * (1. - smoothstep(uEye.w * .92, uEye.w, fd)) * (iB.w > 0. ? smoothstep(0., .04, fk) * (1. - smoothstep(.96, 1., fk)) : 1.); pq *= dm * sc; vec3 transformed = sc < .01 ? vec3(0., -99., 0.) : fo + vec3(iB.y, 0., -iB.x) * pq.x + vec3(iB.x, iB.z, iB.y) * pq.z + vec3(0., pq.y, 0.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec3 vTi; varying vec3 vQ; flat varying float vPart; flat varying float vKi;').replace('#include <map_fragment>', 'bool glass = vPart > .5 && vPart < 1.5 && vKi < .5 && vQ.y < .97; diffuseColor.rgb = vPart > 1.5 ? vec3(.022, .022, .024) : glass ? vec3(.02, .025, .03) : vTi * (vQ.y < .26 ? .35 : 1.);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPart > 1.5 ? .95 : glass ? .08 : .3;')
      .replace('#include <emissivemap_fragment>', 'if (vPart < .5 && abs(vQ.z) > .495 && vQ.y > .3 && vQ.y < .52 && abs(vQ.x) > .24) totalEmissiveRadiance += (vQ.z > 0. ? vec3(1., .93, .8) * 9. : vec3(1., .05, .03) * 4.) * uNight;');
  } });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; scene.add(mesh); let x = 1e9, z = 0, net = null; const c = new THREE.Color();
  return {
    mesh,
    /** e = 目、land = 今の街、on = 外にいるか。150 m 動くか、街が変わった時だけ、並べ直す */
    update(e, land, on, t) {
      const N = on && land.real ? land.streets?.N : null; mesh.visible = !!N; if (!N) return; own.uEye.value.x = e.x; own.uEye.value.y = e.z; own.uClock.value = t % 3600; if (N === net && Math.hypot(e.x - x, e.z - z) < 150) return; net = N; x = e.x; z = e.z; const us = land.base === 'us', { n } = collectCars(N, x, z, R + 60, cap, { high: BEND.high, us }, data), P = TONE[us ? 'us' : 'jp'];
      for (let i = 0; i < n; i++) { const k = data[i * CAR + 10], box = data[i * CAR + 9]; c.setHex(box && k > 0.24 ? 0xdcdedd : P.find((q) => k <= q[0])[1]); tint.setXYZ(i, c.r, c.g, c.b); } g.instanceCount = n; buf.needsUpdate = true; tint.needsUpdate = true;
    },
  };
}
