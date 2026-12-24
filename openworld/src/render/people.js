// 人の描画: 種類ごとに 1 回。動きは先に焼いた「骨の絵」から頂点の計算で読むので、何十人いても軽い。
import { BEND } from '../world/bend.js';
import * as THREE from 'three';
import { NB } from '../people/motion.js';
import { bake, solve } from '../people/skeleton.js';
import { capGeo } from './cap.js';
import { maskGeo } from './mask.js';
import { createArms } from './arms.js';
import { createRegalia } from './regalia.js';
import { wire } from './shared.js';
import { FIST, FIST_GLSL } from './fist.js';

const VERT = `attribute vec4 aJ; attribute vec4 aW; attribute float aK; attribute vec4 iA; attribute vec4 iB; attribute vec3 iT; attribute vec3 iL; attribute vec3 iH; uniform sampler2D uBones; varying float vK; flat varying vec3 vT; flat varying vec3 vL; flat varying vec3 vH; flat varying float vSk; flat varying vec3 vBl;
mat4 boneAt(float row, float j) { ivec2 p = ivec2(int(j) * 3, int(row)); vec4 a = texelFetch(uBones, p, 0), b = texelFetch(uBones, p + ivec2(1, 0), 0), c = texelFetch(uBones, p + ivec2(2, 0), 0); return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
mat4 skinAt(float row) { return boneAt(row, aJ.x) * aW.x + boneAt(row, aJ.y) * aW.y + (aW.z > .01 ? boneAt(row, aJ.z) * aW.z + boneAt(row, aJ.w) * aW.w : mat4(0.)); }
mat4 skinNow() { mat4 m = skinAt(iA.x); if (iA.z > .002) m = m * (1. - iA.z) + skinAt(iA.y) * iA.z; return m; }`;
const FRAG = `varying float vK; flat varying vec3 vT; flat varying vec3 vL; flat varying vec3 vH; flat varying float vSk; flat varying vec3 vBl; varying vec3 vP0; uniform vec3 uMean; uniform sampler2D uNor;
float sh(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float sn(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec2 e = vec2(1., 0.); return mix(mix(mix(sh(i), sh(i + e.xyy), f.x), mix(sh(i + e.yxy), sh(i + e.xxy), f.x), f.y), mix(mix(sh(i + e.yyx), sh(i + e.xyx), f.x), mix(sh(i + e.yxx), sh(i + 1.), f.x), f.y), f.z); }`;
export function createPeople(scene, { base, cap = 40, near = 9, mid = 30 } = {}) {
  let info = null, parents = null; const kinds = new Map(), dummy = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), loader = new THREE.TextureLoader(), DEF = [1, 1, 1];
  const read = (buf, k) => { let o = 0; const take = (T, n) => { const a = new T(buf, o, n), b = a.byteLength; o += b + ((4 - (b % 4)) % 4); return a; }; return { v: take(Int16Array, k.n * 3), t: take(Uint16Array, k.n * 2), i: [take(Uint16Array, k.tris[0] * 3), take(Uint16Array, k.tris[1] * 3), take(Uint16Array, k.tris[2] * 3)], nr: take(Int8Array, k.n * 4), j: take(Uint8Array, k.n * 4), w: take(Uint8Array, k.n * 4), k: take(Uint8Array, k.n) }; };
  const boneTex = (data, rows) => { const t = new THREE.DataTexture(data, NB * 3, rows, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  function material(name, k, map, nor, bones, key, hand) {
    const m = wire(new THREE.MeshStandardMaterial({ map, roughness: 0.8, alphaTest: 0.35 }), 'person' + key, { edit(s) {
      s.uniforms.uBones = { value: bones }; s.uniforms.uHand = { value: hand }; s.uniforms.uNor = { value: nor }; s.uniforms.uMean = { value: new THREE.Vector3(k.mean.top, k.mean.bot, k.mean.hair) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP0;\n' + VERT + FIST_GLSL).replace('#include <beginnormal_vertex>', 'vec3 pB = position, nB = normal; if (iA.w > 1.5) fist(pB, nB); mat4 sk = skinNow(); vec3 objectNormal = mat3(sk) * nB;').replace('#include <begin_vertex>', 'vec3 transformed = (sk * vec4(pB, 1.)).xyz; vK = aK * 255.; vP0 = position; vBl = iB.xyz; vT = iT; vL = iL; vH = iH; vSk = iA.w > 1.5 ? iA.w - 2. : iA.w;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', `#include <map_fragment>
        float cls = floor(vK / 60. + .5); { float lu = dot(diffuseColor.rgb, vec3(.3, .59, .11)); if (cls > 1.5 && cls < 2.5 && vT.r >= 0.) diffuseColor.rgb = vT * mix(1., clamp(lu / uMean.x, .25, 2.2), .85); else if (cls > 2.5 && cls < 3.5 && vL.r >= 0.) diffuseColor.rgb = vL * mix(1., clamp(lu / uMean.y, .25, 2.2), .85); else if (cls > .5 && cls < 1.5 && vH.r >= 0.) diffuseColor.rgb = vH * clamp(lu / uMean.z, .3, 2.4); if (cls < .5) diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.), vec3(1.06)) * vSk; }
        if (cls < .5 || cls > 1.5) diffuseColor.a = 1.;
        float stain = 0.; if (vBl.x > .01) { float n = sn(vP0 * 7. + vBl.y * 40.) * .6 + sn(vP0 * 19. + vBl.y * 90.) * .4, d = length((vP0 - vec3((vBl.y - .5) * .16, vBl.z, 0.)) * vec3(1.1, .8, .5)); stain = smoothstep(.0, .09, vBl.x * .2 - d * .72 + (n - .5) * .34) * .94; if (cls < .5) stain *= .8; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .003, .005), stain); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cls < .5 ? .52 : cls < 1.5 ? .48 : cls > 3.5 ? .45 : .86; roughnessFactor = mix(roughnessFactor, .34, stain);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n#ifdef NEAR_N\nif (cls > 1.5 && cls < 3.5) { vec3 nt = texture2D(uNor, vMapUv).xyz * 2. - 1.; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv); vec3 A = normalize(q0 * s1.y - q1 * s0.y + 1e-9), Bt = normalize(q1 * s0.x - q0 * s1.x + 1e-9); float g = sign(s0.x * s1.y - s0.y * s1.x); normal = normalize(normal * nt.z + g * (A * nt.x + Bt * -nt.y) * 1.1); }\n#endif`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (cls < .5) { float wrapL = pow(clamp(dot(normal, (viewMatrix * vec4(uSunD, 0.)).xyz) * .5 + .5, 0., 1.), 2.); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .35, .2) * uSunC * wrapL * .03; }');
    } }); if (key === 'n') m.defines = { ...m.defines, NEAR_N: '' }; return m;
  }
  async function kind(name) {
    if (kinds.has(name)) return kinds.get(name); const slot = { ready: false, meshes: [] }; kinds.set(name, slot); const k = info.kinds[name], [buf, map, nor] = await Promise.all([fetch(`${base}people/${name}.bin`).then((r) => r.arrayBuffer()), loader.loadAsync(`${base}people/${name}.webp`), loader.loadAsync(`${base}people/${name}_n.webp`)]);
    for (const t of [map, nor]) { t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; } map.colorSpace = THREE.SRGBColorSpace; const g = read(buf, k), b = bake(k, parents), bones = boneTex(b.data, b.rows), hand = handOf(g, k), mats = [material(name, k, map, nor, bones, 'n', hand), material(name, k, map, nor, bones, 'f', hand)], pos = new Float32Array(g.v.length); for (let i = 0; i < pos.length; i++) pos[i] = (g.v[i] / 32767) * k.ext;
    Object.assign(slot, { k, hand: hand.w, data: b.data, clips: b.clips, map, nor, geo: { pos, g } }); slot.meshes = g.i.map((ix, l) => mesh(pos, g, ix, mats[l ? 1 : 0], bones, l === 0 ? Math.min(cap, 14) : cap, l)); slot.ready = true; return slot;
  }
  /** 右手首の場所と、手の長さ（にぎる形に使う） */
  function handOf(g, k) { const h = k.piv[12]; let y = 0; for (let i = 0; i < k.n; i++) if (g.j[i * 4] === 12 && g.w[i * 4] > 200) y = Math.min(y, (g.v[i * 3 + 1] / 32767) * k.ext - h[1]); return new THREE.Vector4(h[0], h[1], h[2], -y / 0.199); }
  function mesh(pos, g, ix, mat, bones, n, lod) {
    const geo = new THREE.BufferGeometry(), A = (a, s, norm) => new THREE.BufferAttribute(a, s, norm); geo.setAttribute('position', A(pos, 3)); geo.setAttribute('normal', A(g.nr, 4, true)); geo.setAttribute('uv', A(g.t, 2, true)); geo.setAttribute('aJ', A(g.j, 4)); geo.setAttribute('aW', A(g.w, 4, true)); geo.setAttribute('aK', A(g.k, 1, true)); geo.setIndex(A(ix, 1));
    const inst = {}; for (const [q, s] of [['iA', 4], ['iB', 4], ['iT', 3], ['iL', 3], ['iH', 3]]) geo.setAttribute(q, (inst[q] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s))); const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = lod < 2; m.receiveShadow = true; m.customDepthMaterial = depth(bones); m.layers.enable(1); scene.add(m); return { m, inst, n };
  }
  /** 影も、動いた後の形で落とす */
  function depth(bones) { const d = new THREE.MeshDepthMaterial(); d.onBeforeCompile = (s) => { s.uniforms.uBones = { value: bones }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT.replace(/flat varying [^;]+;/g, '').replace('varying float vK;', '')).replace('#include <begin_vertex>', 'vec3 transformed = (skinNow() * vec4(position, 1.)).xyz;'); }; d.customProgramCacheKey = () => 'person-depth'; return d; }
  // 手に持つスマホ: 焼いた骨の表から、右手の場所を読む
  const phoneGeo = new THREE.BoxGeometry(0.072, 0.15, 0.009), phones = new THREE.InstancedMesh(phoneGeo, wire(new THREE.MeshStandardMaterial({ color: 0x0c0e10, roughness: 0.15, emissive: 0x7fa8d8, emissiveIntensity: 0.5 }), 'phone'), cap); phones.count = 0; phones.frustumCulled = false; scene.add(phones); const HB = new THREE.Matrix4(), HL = new THREE.Matrix4();
  const hold = (s, c, row) => { const i = phones.count; if (i >= cap) return; const o = (row * NB + 12) * 12, d = s.data, h = s.k.piv[12]; HB.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); HL.makeRotationX(0.2).setPosition(h[0] + 0.045, h[1] - 0.085, h[2] + 0.02); phones.setMatrixAt(i, HL.premultiply(HB).premultiply(dummy)); phones.count = i + 1; };
  // 警官の帽子: 頭（4）の骨に合わせる
  const cops = new THREE.InstancedMesh(capGeo(), wire(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 'cap'), 12); cops.count = 0; cops.frustumCulled = false; cops.castShadow = true; cops.layers.enable(1); scene.add(cops);
  const wear = (s, row) => { const i = cops.count; if (i >= 12) return; const o = (row * NB + 4) * 12, d = s.data, h = s.k.piv[4]; HB.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); cops.setMatrixAt(i, HL.makeRotationX(-0.06).setPosition(h[0], h[1] + 0.138, h[2] + 0.016).premultiply(HB).premultiply(dummy)); cops.count = i + 1; cops.instanceMatrix.needsUpdate = true; };
  const masks = new THREE.InstancedMesh(maskGeo(), wire(new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 1, envMapIntensity: 0.35 }), 'mask'), 2); masks.count = 0; masks.frustumCulled = false; masks.layers.enable(1); scene.add(masks);
  const hide = (s, row) => { const i = masks.count; if (i >= 2) return; const o = (row * NB + 4) * 12, d = s.data, h = s.k.piv[4]; HB.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); masks.setMatrixAt(i, HL.makeTranslation(h[0], h[1] + 0.088, h[2] + 0.018).premultiply(HB).premultiply(dummy)); masks.count = i + 1; masks.instanceMatrix.needsUpdate = true; };
  const dress = createRegalia(scene);
  // 荷物: 右手（12）と左手（8）の、指の先の場所
  const HP = [new THREE.Vector3(), new THREE.Vector3()], palm = (s, row, j, out) => { const o = (row * NB + j) * 12, d = s.data, h = s.k.piv[j], x = h[0], y = h[1] - 0.1, z = h[2] + 0.02; return out.set(d[o] * x + d[o + 1] * y + d[o + 2] * z + d[o + 3], d[o + 4] * x + d[o + 5] * y + d[o + 6] * z + d[o + 7], d[o + 8] * x + d[o + 9] * y + d[o + 10] * z + d[o + 11]); };
  // 武器: 右手の骨を、体と同じようになめらかに読む
  const arms = createArms(scene), HA = new THREE.Vector3(), arm = (s, c, prev, r0, r1, w) => { const o = (r0 * NB + 12) * 12, q = (r1 * NB + 12) * 12, d = s.data, h = s.k.piv[12], v = (n) => d[o + n] * (1 - w) + d[q + n] * w; HB.set(v(0), v(1), v(2), v(3), v(4), v(5), v(6), v(7), v(8), v(9), v(10), v(11), 0, 0, 0, 1).premultiply(dummy); arms.put(c, prev, dummy, HB, HA.set(h[0] + 0.03 * s.hand, h[1] - 0.106 * s.hand, h[2] + 0.014).applyMatrix4(HB)); };
  /** 体の向き。raw = もう見える座標になっている。乗っている人・倒れている人は、坂に合わせて傾ける */
  const turn = (c) => { const y = c.y || 0, yaw = c.raw ? c.yaw : BEND.yaw(c.x, y, c.z, c.yaw), slope = !c.raw && (c.ride || c.down > 0) ? BEND.tilt(c.x, y, c.z, c.yaw)[0] : 0; return c.lean || c.pitch || slope ? Q.setFromEuler(E.set((c.pitch || 0) + slope, yaw, c.lean || 0)) : Q.setFromAxisAngle(Y, yaw); };
  return {
    arms, carry: null,
    async load(list) { info = await (await fetch(base + 'people/people.json')).json(); parents = info.bones.map((b) => b[1]); await Promise.all(list.map(kind)); }, kind, kinds, get info() { return info; },
    begin() { dress.begin(); arms.begin(); phones.count = 0; cops.count = 0; masks.count = 0; for (const s of kinds.values()) for (const q of s.meshes) q.m.count = 0; },
    /** c = { kind, x, y, z, yaw, size, clip, t 秒, from 前の動き, fromT, blend 0..1, top, low, hair（色。null = 元の色）, skin 明るさ } */
    add(c, dist = 0, prev = c.from) {
      const s = kinds.get(c.kind); if (!s || !s.ready) return false; let q = s.meshes[dist < near ? 0 : dist < mid ? 1 : 2]; if (q.m.count >= q.n) q = s.meshes[1]; const i = q.m.count; if (i >= q.n) return false; const a = s.clips[c.clip], f = frame(a, c.t); let r0 = f[0], r1 = f[1], w = f[2]; if (prev && c.blend < 1) { const b = frame(s.clips[prev], c.fromT); r1 = w > 0.5 ? r1 : r0; r0 = b[2] > 0.5 ? b[1] : b[0]; w = c.blend; }
      const z = c.size || 1; q.m.setMatrixAt(i, dummy.compose(c.raw ? P.set(c.x, c.y, c.z) : BEND.to(c.x, c.y || 0, c.z, P), turn(c), S.set(z, z, z))); q.inst.iA.setXYZW(i, r0, r1, w, (c.skin || 1) + (c.arm || FIST.has(c.clip) ? 2 : 0)); q.inst.iB.setXYZW(i, c.blood || 0, c.seed || 0.4, s.k.h * 0.72, 0); for (const [n, v] of [['iT', c.top], ['iL', c.low], ['iH', c.hair]]) { if (v) q.inst[n].setXYZ(i, v[0], v[1], v[2]); else q.inst[n].setXYZ(i, -1, 0, 0); } q.m.count = i + 1; if (dist < mid && (c.clip.startsWith('phone') || c.clip.startsWith('film'))) hold(s, c, f[0]); if (c.cap && dist < 60) wear(s, f[2] > 0.5 ? f[1] : f[0]); if (c.tier) { const r = frame(a, c.t), two = prev && c.blend < 1; dress.add(c, s, two ? r0 : r[0], two ? r1 : r[1], two ? w : r[2], dummy); } if (c.arm && dist < mid * 1.5) arm(s, c, prev, r0, r1, w); if (c.mask) hide(s, f[2] > 0.5 ? f[1] : f[0]); if (this.carry && dist < mid * 1.4 && (c.bag >= 0 || c.purse)) { const w1 = f[2] > 0.5 ? f[1] : f[0], [R, L] = HP; palm(s, w1, 12, R); palm(s, w1, 8, L); const a = R.z * 0.5, b = L.z * 0.5; this.carry(c, R.applyMatrix4(dummy), L.applyMatrix4(dummy), c.yaw, a, b); } return true;
    },
    end() { arms.end(); if (phones.count) phones.instanceMatrix.needsUpdate = true; for (const s of kinds.values()) for (const q of s.meshes) if (q.m.count) { q.m.instanceMatrix.needsUpdate = true; for (const a of Object.values(q.inst)) a.needsUpdate = true; } },
    solve, DEF,
  };
}
const F3 = [0, 0, 0]; function frame(a, t) { const u = a.once ? Math.min(0.9999, t / a.sec) * (a.n - 1) : ((t / a.sec) - Math.floor(t / a.sec)) * a.n, i = Math.floor(u); return [a.row + i, a.row + (a.once ? Math.min(a.n - 1, i + 1) : (i + 1) % a.n), u - i]; }
