// 階級の服を描く: 人の骨に合わせて動かし、マントは走ると後ろへなびく。1 人 1 回の描画
import * as THREE from 'three';
import { measure } from '../admin/body.js';
import { JOINTS, dressOf } from '../admin/dress.js';
import { NB } from '../people/motion.js';
import { wire } from './shared.js';

const VERT = 'attribute vec4 aB; attribute vec4 aM; attribute vec3 aE; uniform mat4 uB[8]; uniform vec4 uSw; uniform vec3 uHang; varying vec3 vC; varying vec4 vM; varying vec3 vE; varying vec3 vRest; mat4 dressAt() { return uB[int(aB.x)] * (1. - aB.z) + uB[int(aB.y)] * aB.z; }\nvec3 flow(vec3 p, bool pos) { float s = aB.w; if (s < .001) return p; float a = -uSw.x * s * (1.15 - .35 * s), c = cos(a), d = sin(a); vec3 q = pos ? p - uHang : p; q.yz = vec2(q.y * c + q.z * d, q.z * c - q.y * d); if (pos) { q += uHang; float w = s * (.012 + .03 * uSw.w); q.z += sin(p.x * 17. + uSw.z * 5.2 - p.y * 7.) * w; q.x += uSw.y * s * s + sin(uSw.z * 2.3 + p.y * 4.) * w * .5; } else q.x -= cos(p.x * 17. + uSw.z * 5.2 - p.y * 7.) * s * (.012 + .03 * uSw.w) * 14. * sign(q.z); return q; }';
const FRAG = 'uniform vec3 uBack; uniform vec3 uTrim; varying vec3 vC; varying vec4 vM; varying vec3 vE; varying vec3 vRest;\nfloat band(float d, float a, float b) { float w = fwidth(d) + 1e-5; return smoothstep(a - w, a + w, d) * (1. - smoothstep(b - w, b + w, d)); }';
// 布: ふちの金糸・ひし形の並び・うすい織り模様。4 番目の数 = 1 マント（裏は裏地の色）・2 飾り帯・3 裏地
const COLOR = `vec3 dc = vC; float dR = vM.x, dK = vM.y, dG = vM.z; if (vM.w > .5) { float e = min(vE.x, vE.y), g; bool back = !gl_FrontFacing && vM.w < 1.5; if (back) dc = uBack; vec2 q = vec2(vE.z, vRest.y);
 if (vM.w > 1.5 && vM.w < 2.5) g = band(e, .006, .0105); else { g = max(band(e, .004, .016), band(e, .031, .034)); float al = vE.x < vE.y ? vRest.y : vE.z; vec2 d = vec2(abs(fract(al / .026) - .5) * .026, abs(e - .0235)); g = max(g, 1. - smoothstep(.0046, .0062, d.x * .62 + d.y)); if (vE.y > 8.5) g = 0.; }
 vec2 t = q / .062; t.x += .5 * mod(floor(t.y), 2.); vec2 f = fract(t) - .5; float leaf = abs(length(f * vec2(1., .72)) - .24), dam = 1. - smoothstep(.03, .06, leaf); dam = max(dam, 1. - smoothstep(.08, .12, length(f))); if (e < .04) dam = 0.; dc *= mix(1., 1.55, dam * .55); dR = mix(dR, .5, dam); dc *= .9 + .1 * sin(q.x * 2600.) * sin(q.y * 2600.) * (1. - smoothstep(.0004, .0012, fwidth(q.x))); dc = mix(dc, uTrim, g); dR = mix(dR, .3, g); dK = g; } diffuseColor.rgb = dc;`;
export function createRegalia(scene) {
  const sets = new Map(), M = new THREE.Matrix4(), E = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), body = new Map();
  function make(c, s) {
    let b = body.get(c.kind); if (!b) body.set(c.kind, (b = measure(s.geo.pos, s.geo.g.j, s.k))); const g = dressOf(c.tier, b), geo = new THREE.BufferGeometry(), A = (n, a, k) => geo.setAttribute(n, new THREE.BufferAttribute(a, k)); A('position', g.pos, 3); A('normal', g.nor, 3); A('aC', g.col, 3); A('aB', g.bone, 4); A('aM', g.mat, 4); A('aE', g.edge, 3); geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
    const U = { uB: { value: Array.from({ length: 8 }, () => new THREE.Matrix4()) }, uSw: { value: new THREE.Vector4() }, uHang: { value: new THREE.Vector3(...g.hang) }, uBack: { value: new THREE.Vector3(...g.back) }, uTrim: { value: new THREE.Vector3(...g.trim) } };
    const mat = wire(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), 'regalia', { edit(o) { Object.assign(o.uniforms, U); o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC;\n' + VERT).replace('#include <beginnormal_vertex>', 'mat4 dm = dressAt(); vec3 objectNormal = mat3(dm) * flow(normal, false);').replace('#include <begin_vertex>', 'vec3 transformed = (dm * vec4(flow(position, true), 1.)).xyz; vC = aC; vM = aM; vE = aE; vRest = position;'); o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', COLOR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = dR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = dK;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = dc * dG;'); } });
    const dep = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); dep.onBeforeCompile = (o) => { Object.assign(o.uniforms, U); o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC;\n' + VERT).replace('#include <begin_vertex>', 'vec3 transformed = (dressAt() * vec4(flow(position, true), 1.)).xyz;'); }; dep.customProgramCacheKey = () => 'regalia-depth';
    const m = new THREE.Mesh(geo, mat); m.customDepthMaterial = dep; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.enable(1); scene.add(m); return { m, g, U, x: c.x, z: c.z, t: 0, v: 0, a: 0.06, side: 0, seen: 0 };
  }
  let tick = 0, last = 0, dt = 0; return {
    sets, begin() { const n = performance.now() / 1000; dt = Math.min(0.05, n - last); last = n; tick++; for (const [k, s] of sets) { if (tick - s.seen > 900) { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); s.m.customDepthMaterial.dispose(); sets.delete(k); } else s.m.visible = false; } },
    /** c = 人、s = 体の種類、r0・r1・w = 動きの 2 こまと混ぜ具合、at = 立っている所の行列 */
    add(c, s, r0, r1, w, at) {
      const key = c.tier + c.kind; let e = sets.get(key); if (!e) sets.set(key, (e = make(c, s))); if (e.seen === tick) return; e.seen = tick; const B = e.U.uB.value, d = s.data;
      for (let i = 0; i < 7; i++) { const a = (r0 * NB + JOINTS[i]) * 12, b = (r1 * NB + JOINTS[i]) * 12, T = E.elements; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) T[k * 4 + r] = d[a + r * 4 + k] * (1 - w) + d[b + r * 4 + k] * w; T[3] = T[7] = T[11] = 0; T[15] = 1; B[i].multiplyMatrices(at, E); }
      v.set(e.g.hang[0], e.g.hang[1], e.g.hang[2]).applyMatrix4(B[0]); q.setFromAxisAngle(Y, c.yaw); B[7].compose(v, q, one).multiply(M.makeTranslation(-e.g.hang[0], -e.g.hang[1], -e.g.hang[2]));
      if (dt > 0) { const vx = (c.x - e.x) / dt, vz = (c.z - e.z) / dt, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), f = Math.min(14, Math.max(-2, vx * sn + vz * cs)), l = Math.max(-4, Math.min(4, vx * cs - vz * sn)), k = Math.min(1, dt * 5); e.v += (f - e.v) * k; e.a += (0.05 + Math.min(1.05, e.v * 0.13) - e.a) * k; e.side += (-l * 0.05 - e.side) * k; e.t += dt * (0.35 + Math.min(1.5, Math.abs(e.v) * 0.24)); } e.x = c.x; e.z = c.z; e.U.uSw.value.set(e.a, e.side, e.t, Math.min(1, Math.abs(e.v) / 5));
      e.m.geometry.setDrawRange(0, c.sit || c.clip === 'down' || c.clip.startsWith('sit') ? e.g.hard : Infinity); e.m.visible = true;
    },
  };
}
