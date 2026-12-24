// 血: 飛ぶしぶき（1 回の描画）と、地面・壁のあと・血だまり（1 回の描画）。数は決まっていて、古い物から使い回す。光っては見えない、ふつうの材質
import { BEND } from '../world/bend.js';
import * as THREE from 'three';
import { wire } from './shared.js';

const DROPS = 84, MARKS = 64, UP = new THREE.Vector3(0, 1, 0);
export function createBlood(scene, G) {
  const dm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), wire(new THREE.MeshStandardMaterial({ color: 0x5e0508, roughness: 0.28 }), 'blooddrop'), DROPS), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), iS = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4); geo.setAttribute('iS', iS);
  // iS = [種, 広がり 0..1, 0 しぶき・1 血だまり, こさ 0..1]。角度は使わない（まん中で計算がこわれるため）
  const mm = new THREE.InstancedMesh(geo, wire(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'bloodmark', { edit(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iS; varying vec2 vQ; varying vec4 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz * 2.; vS = iS;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vQ; varying vec4 vS;
float bh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(bh(i), bh(i + vec2(1., 0.)), f.x), mix(bh(i + vec2(0., 1.)), bh(i + 1.), f.x), f.y); }`).replace('#include <map_fragment>', `
float bl = length(vQ), sd = vS.x * 57.; vec2 bd = vQ / max(bl, .001); float edge = bn(bd * 1.7 + sd) * .6 + bn(bd * 4.6 + sd * 1.7) * .4, body;
if (vS.z > .5) body = smoothstep(.0, .05, vS.y * (.55 + .38 * edge) - bl);
else { body = smoothstep(.0, .06, .2 + .26 * edge - bl); vec2 c = floor(vQ * 3.5 + sd), f = fract(vQ * 3.5 + sd) - .5; float h = bh(c + sd), k = (h - .35 - bl * .25) * .5; vec2 o = (vec2(bh(c + 7.1), bh(c + 3.7)) - .5) * .5; body = max(body, smoothstep(.0, .06, k - length(f - o)) * step(bl, .97)); }
diffuseColor.a = body * vS.w; if (diffuseColor.a < .01) discard; float thick = clamp(body * (vS.z > .5 ? 1. - bl * .7 : .55), 0., 1.); diffuseColor.rgb = mix(vec3(.2, .006, .007), vec3(.055, .0015, .002), thick);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.62, .16, thick);');
  } }), MARKS);
  for (const m of [dm, mm]) { m.count = 0; m.frustumCulled = false; m.receiveShadow = true; scene.add(m); } mm.renderOrder = 1;
  const D = Array.from({ length: DROPS }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.03, mark: 0 })), K = Array.from({ length: MARKS }, () => ({ on: 0, age: 0, life: 1, size: 1, grow: 0, pool: 0, seed: 0, m: new THREE.Matrix4() })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), A = new THREE.Vector3(), R = Math.random; let at = 0, mark = 0, dirty = false;
  /** あとを 1 つ。n = 面の向き */
  function put(x, y, z, size, life, pool = 0, n = UP) { const q = K[(mark = (mark + 1) % MARKS)]; q.on = 1; q.age = 0; q.life = life; q.size = size; q.pool = pool; q.grow = pool ? 0.12 : 1; q.seed = R(); BEND.to(x + n.x * 0.012, y + n.y * (0.012 + 0.006 * q.seed), z + n.z * 0.012, P); if (n === UP) BEND.up(x, y, z, A); else { const w = BEND.yaw(x, y, z, Math.atan2(n.x, n.z), true); A.set(Math.sin(w), 0, Math.cos(w)); } q.m.compose(P, Q.setFromUnitVectors(UP, A), S.set(size, 1, size)); dirty = true; }
  const T = {
    on: true,
    /** しぶき。(dx, dz) = 飛ぶ向き、k = 量 0..1 */
    burst(x, y, z, dx, dz, k = 0.4) {
      if (!T.on) return; const l = Math.hypot(dx, dz) || 1, n = Math.round(4 + 22 * k); for (let i = 0; i < n; i++) { const q = D[(at = (at + 1) % DROPS)], v = 0.8 + R() * 3.4 * (0.5 + k); q.on = 1; q.x = x; q.y = y; q.z = z; q.vx = (dx / l) * v + (R() - 0.5) * 1.8; q.vy = 0.4 + R() * 2.2; q.vz = (dz / l) * v + (R() - 0.5) * 1.8; q.s = 0.012 + R() * R() * 0.034; q.mark = R() < 0.4 ? 1 : 0; }
      if (k > 0.25) put(x + (dx / l) * 0.5, G.solids.ground(x, z, y, 0.1), z + (dz / l) * 0.5, 0.5 + k * 0.7, 80);
    },
    /** 弾が抜けた先の壁 */
    wall(x, y, z, dx, dy, dz) {
      if (!T.on) return; const r = 3.4, t = G.solids.ray(x, y, z, x + dx * r, y + dy * r, z + dz * r); if (t > 0.98) return; const hx = x + dx * r * t, hy = y + dy * r * t, hz = z + dz * r * t, sx = Math.sign(dx) || 1, sz = Math.sign(dz) || 1, bx = hx - dx * 0.12, bz = hz - dz * 0.12, wx = G.solids.ray(bx, hy, bz, bx + sx * 0.3, hy, bz) < 0.98; if (hy < 0.4) return; V.set(wx ? -sx : 0, 0, wx ? 0 : -sz); put(hx, hy, hz, 0.7 + R() * 0.5, 80, 0, V);
    },
    /** 倒れた人の下に、ゆっくり広がる */
    pool(x, y, z, size = 1.7) { if (T.on) put(x, G.solids.ground(x, z, y + 0.4, 0.1), z, size * (0.85 + R() * 0.3), 150, 1); },
    clear() { for (const q of K) q.on = 0; for (const q of D) q.on = 0; dirty = true; }, get marks() { return K.reduce((a, q) => a + (q.on ? 1 : 0), 0); },
    update(dt) {
      let n = 0; for (const q of D) { if (!q.on) continue; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const g = G.solids.ground(q.x, q.z, q.y + 0.5, 0.05); if (q.y <= g) { q.on = 0; if (q.mark) put(q.x, g, q.z, 0.1 + q.s * 7, 60); continue; } const v = Math.hypot(q.vx, q.vy, q.vz); if (v > 0.01) Q.setFromUnitVectors(UP, V.set(q.vx / v, q.vy / v, q.vz / v)); else Q.identity(); dm.setMatrixAt(n++, M.compose(BEND.to(q.x, q.y, q.z, P), Q, S.set(q.s, q.s * (1 + v * 0.35), q.s))); }
      if (dm.count || n) { dm.count = n; dm.instanceMatrix.needsUpdate = true; } let c = 0; for (const q of K) { if (!q.on) continue; q.age += dt; if (q.age > q.life) { q.on = 0; dirty = true; continue; } if (q.pool && q.grow < 1) q.grow = Math.min(1, q.grow + dt * (1.15 - q.grow) * 0.14); mm.setMatrixAt(c, q.m); iS.setXYZW(c, q.seed, q.grow, q.pool, Math.min(1, (q.life - q.age) / 12) * 0.96); c++; } if (c || mm.count || dirty) { mm.count = c; mm.instanceMatrix.needsUpdate = iS.needsUpdate = true; dirty = false; }
    },
  };
  return T;
}
