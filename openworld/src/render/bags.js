// 手に持つ紙袋とかばん。紙袋は、店ごとの色と印で、まとめて 1 回で描く。かばんは主人公の分だけ
import * as THREE from 'three';
import { pack } from '../world/chunk.js';
import { createKit } from '../world/home/kit.js';
import { createMesher } from '../world/jp/mesh.js';
import { BRANDS } from '../world/shop/brands.js';
import { mark } from '../world/shop/art.js';
import { GOODS3D } from '../world/shop/fixtures.js';
import { wire } from './shared.js';

const L = Object.values(BRANDS), W = 0.27, H = 0.33, D = 0.115, UPTO = 0.15, col = (c) => new THREE.Color(c);
/** 印と名前を白で描いた絵（4 × 2 ます） */
function stamp() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 512); c.textAlign = 'center'; c.textBaseline = 'middle';
  L.forEach((b, n) => { const x = (n % 4) * 256 + 128, y = Math.floor(n / 4) * 256; mark(c, n, x, y + 100, n === 6 ? 78 : 58, '#fff'); if (n === 6) return; c.fillStyle = '#fff'; c.font = b.rank === 'lux' ? '500 25px "Didot","Bodoni 72",Georgia,serif' : '600 27px "Helvetica Neue",Arial,sans-serif'; c.fillText(b.en, x, y + 204, 236); }); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
/** 持ち手の先が原点。aP = 0 紙・1 ひも・2 中の薄紙 */
function shape() {
  const pos = [], part = [], idx = [], quad = (a, b, c, d, p) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); part.push(p, p, p, p); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }, w = W / 2, d = D / 2, t = -UPTO, b = -UPTO - H, f = 0.016;
  quad([-w, b, d], [w, b, d], [w, t, d * 0.82], [-w, t, d * 0.82], 0); quad([w, b, -d], [-w, b, -d], [-w, t, -d * 0.82], [w, t, -d * 0.82], 0); for (const s of [1, -1]) { quad([s * w, b, s * d], [s * (w - 0.003), b, 0], [s * (w - f), t, 0], [s * w, t, s * d * 0.82], 0); quad([s * (w - 0.003), b, 0], [s * w, b, -s * d], [s * w, t, -s * d * 0.82], [s * (w - f), t, 0], 0); } quad([-w, b, -d], [w, b, -d], [w, b, d], [-w, b, d], 0); quad([-w + f, t - 0.02, d * 0.8], [w - f, t - 0.02, d * 0.8], [w - f, t - 0.035, -d * 0.8], [-w + f, t - 0.035, -d * 0.8], 2);
  for (const s of [1, -1]) { const z = (k) => s * d * 0.82 * (1 - k), P = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); P.push([-Math.cos(a) * 0.062, t - 0.02 + Math.sin(a) ** 0.7 * (UPTO + 0.02), z(Math.sin(a) ** 0.7)]); } for (let i = 0; i < 8; i++) { const [p, q] = [P[i], P[i + 1]], e = 0.0042, nx = q[1] - p[1], ny = -(q[0] - p[0]), l = Math.hypot(nx, ny) || 1, X = (nx / l) * e, Y = (ny / l) * e; quad([p[0] - X, p[1] - Y, p[2] + 0.002], [q[0] - X, q[1] - Y, q[2] + 0.002], [q[0] + X, q[1] + Y, q[2] + 0.002], [p[0] + X, p[1] + Y, p[2] + 0.002], 1); quad([p[0] + X, p[1] + Y, p[2] - 0.002], [q[0] + X, q[1] + Y, q[2] - 0.002], [q[0] - X, q[1] - Y, q[2] - 0.002], [p[0] - X, p[1] - Y, p[2] - 0.002], 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(part, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function createBags(scene, surface, cap = 48) {
  const g = shape(), iN = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); g.setAttribute('iN', iN); const tex = stamp(), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  const mat = wire(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), 'bags', { edit(s) {
    Object.assign(s.uniforms, { uMark: { value: tex }, uPap: { value: L.map((b) => col(b.bag[0])) }, uInk: { value: L.map((b) => col(b.bag[1])) }, uCord: { value: L.map((b) => col(b.bag[2])) }, uGlo: { value: L.map((b) => [0.82, 0.34, 0.95][b.bag[3]]) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iN; attribute float aP; flat varying int vN; varying float vP; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN = int(iN + .5); vP = aP; vO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMark; uniform vec3 uPap[${L.length}]; uniform vec3 uInk[${L.length}]; uniform vec3 uCord[${L.length}]; uniform float uGlo[${L.length}]; flat varying int vN; varying float vP; varying vec3 vO; float inkK = 0.;`).replace('#include <map_fragment>', `if (vP > 1.5) diffuseColor.rgb = mix(vec3(.93, .92, .9), uPap[vN], .15); else if (vP > .5) diffuseColor.rgb = uCord[vN]; else { diffuseColor.rgb = uPap[vN]; vec2 q = vec2(vO.x * (vO.z > 0. ? 1. : -1.), vO.y + ${(UPTO + H * 0.48).toFixed(3)}) / .2 + .5; if (abs(vO.z) > ${(D * 0.38).toFixed(3)} && q.x > .01 && q.x < .99 && q.y > .01 && q.y < .99) { vec2 u = vec2((float(vN % 4) + q.x) / 4., 1. - (float(vN / 4) + 1. - q.y) / 2.); inkK = texture2D(uMark, u).r; diffuseColor.rgb = mix(diffuseColor.rgb, uInk[vN], inkK); } diffuseColor.rgb *= 1. - .16 * smoothstep(.012, 0., abs(vO.y + ${(UPTO + 0.045).toFixed(3)}) - .001) * step(abs(vO.y + ${(UPTO + 0.045).toFixed(3)}), .0025); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vP > .5 ? .55 : mix(uGlo[vN], .3, inkK * step(uGlo[vN], .5));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = inkK * step(uGlo[vN], .5) * .5;');
  } });
  const mesh = new THREE.InstancedMesh(g, mat, cap); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.layers.enable(1); scene.add(mesh); let purse = null, now = '';
  return {
    begin() { mesh.count = 0; if (purse) purse.visible = false; },
    /** p = 手の場所、swing = 前後のゆれ */
    add(p, yaw, n, swing = 0) { const i = mesh.count; if (i >= cap) return; mesh.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(swing, yaw + 1.5708, 0)), S)); iN.array[i] = n; mesh.count = i + 1; },
    /** 主人公のかばん。b = [形, 色, 大きさ] */
    purse(id, b, p, yaw, swing) {
      if (id !== now) { if (purse) { scene.remove(purse); purse.geometry.dispose(); } now = id; const M2 = createMesher(), K = createKit(M2, M2, {}, () => 0.5), z = b[2]; GOODS3D[b[0]](K, 0, b[0] === 'boston' ? -0.41 : -0.45 * z, 0, b[1], b[0] === 'boston' ? undefined : z); purse = surface.mesh(pack(M2), 0, 0); purse.layers.enable(1); purse.frustumCulled = false; scene.add(purse); }
      purse.visible = true; purse.matrix.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(swing, yaw + 1.5708, 0)), S); purse.matrixWorldNeedsUpdate = true;
    },
    end() { if (mesh.count) mesh.instanceMatrix.needsUpdate = iN.needsUpdate = true; },
  };
}
