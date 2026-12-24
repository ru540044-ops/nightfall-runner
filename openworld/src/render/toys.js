// 遊びの道具: 何個も置いて、毎こま動かせる小物（ボウリングのピン・玉・ダーツの矢・バットなど）。形ごとに 1 度だけ作って使い回す
import { BEND } from '../world/bend.js';
import { pack } from '../world/chunk.js';
import { createKit } from '../world/home/kit.js';
import { createMesher } from '../world/jp/mesh.js';
import * as THREE from 'three';

/** 光のすじ（すける） */
const BEAM = { beam0: 0xff7ad8, beam1: 0x7ae4ff, laser: 0xff2a18, torch: 0xffe9b8 }, CLEAR = { laser: 0.9, torch: 0.1 };
/** 懐中電灯の光: 遠くと、ふちほど薄い */
const TORCH = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vZ; varying float vF; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalMatrix * normal; float l = length(n) * length(p.xyz); vF = l > 0. ? abs(dot(n, p.xyz)) / l : 0.; vZ = position.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vZ; varying float vF; void main() { float k = clamp(1. - vZ, 0., 1.); gl_FragColor = vec4(vec3(1., .86, .62) * (.05 + .5 * k * k) * vF * vF, 1.); }' };
export function createToys(scene, surface) {
  const geo = new Map(), pool = new Map(); let shapes = {}, tick = 0;
  const make = (name) => { const M = createMesher(0, 0); shapes[name](createKit(M, M, { wood: 0x6a4830, dark: 0x1c1f24 }, () => 0.5)); const m = surface.mesh(pack(M), 0, 0); m.matrixAutoUpdate = true; m.frustumCulled = false; m.castShadow = true; m.name = name; m.layers.enable(1); m.rotation.order = 'YXZ'; if (BEAM[name]) { m.material = name === 'torch' ? new THREE.ShaderMaterial(TORCH) : new THREE.MeshBasicMaterial({ color: BEAM[name], transparent: true, opacity: CLEAR[name] || 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.castShadow = false; } return m; };
  const T = {
    /** 使う形の表 { 名前: (K) => 形 } */
    use(list) { shapes = { ...shapes, ...list }; },
    begin() { tick++; },
    /** key = 1 つずつの名前。同じ形は、元の形を使い回す */
    put(key, name, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {   /* s = 大きさ、または [横, 高さ, 奥行き] */ let e = pool.get(key); if (!e || e.name !== name) { if (e) scene.remove(e.m); if (!geo.has(name)) geo.set(name, make(name)); const b = geo.get(name), m = e?.name === name ? e.m : b.clone(); m.matrixAutoUpdate = true; m.layers.mask = b.layers.mask; m.frustumCulled = false; scene.add(m); pool.set(key, (e = { name, m, t: 0 })); } e.t = tick; e.m.visible = true; BEND.to(x, y, z, e.m.position); e.m.rotation.set(rx, BEND.yaw(x, y, z, ry), rz); if (s.length) e.m.scale.set(s[0], s[1], s[2]); else e.m.scale.setScalar(s); },
    /** 今回置かなかった物をかくす */
    end() { for (const e of pool.values()) if (e.t !== tick) e.m.visible = false; },
    clear() { for (const e of pool.values()) scene.remove(e.m); pool.clear(); for (const b of geo.values()) { b.geometry.dispose(); if (BEAM[b.name]) b.material.dispose(); } geo.clear(); }, get count() { let n = 0; for (const e of pool.values()) if (e.m.visible) n++; return n; },
  }; return T;
}
