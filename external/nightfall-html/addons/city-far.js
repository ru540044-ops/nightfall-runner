// 遠くの目印: 新しい場所の大きい物（観覧車・冷却塔・照明塔など）を、街の区画が描かれない距離からも見えるようにする。
// 1 か所 = 描画 1 回。色と陰は頂点に焼き込み、霧で薄くかすんだ影のように見せる。本物の区画が出る距離では、同じ所を消して入れ替わる
import { CX, CZ, GY, PLACES, placeAt } from './city-bounds.js';
import { NEW_SITES } from './site-list.js';

export const REACH = 1300, CAP = 640;   // 見える距離（m）・1 か所の部品の上限
/** 遠くから見える所: 新しい場所の全部と、背の高い建物のある街 */
export const FAR_SPOTS = [...PLACES, ...NEW_SITES.filter((s) => s.opt.far).map((s) => ({ id: s.id, x0: s.i0 * CX - 12, x1: s.i1 * CX + 12, z0: s.j0 * CZ - 13, z1: s.j1 * CZ + 13 }))];
const farAt = (x, z) => placeAt(x, z) || FAR_SPOTS.find((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
const GLOW = new Set(['beacon', 'red']);
const isRoof = (p) => p.t === 'mesh' && (p.kind === 'roof' || p.kind === 'thatch');   // 日本の屋根は、4 面の簡単な形にして見せる
const top = (p) => (p.t === 'mesh' ? p.y + p.o.rise : p.t === 'pipe' ? Math.max(p.a[1], p.b[1]) : p.y + p.h / 2);
const size = (p) => (p.t === 'mesh' ? p.o.w * p.o.d * 2 : p.t === 'pipe' ? Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]) * Math.max(p.r * 2, 0.4) : p.w * p.h + p.h * p.d + p.w * p.d);
/** 場所ごとに、遠くから見える部品だけを選ぶ（大きくて高い物から CAP 個まで） */
export function farParts(list, spots = FAR_SPOTS, find = farAt) {
  const by = new Map(spots.map((p) => [p.id, []]));
  for (const p of list) {
    if (!isRoof(p) && ((p.t !== 'box' && p.t !== 'pipe') || p.fine || (p.low && p.r))) continue; const y = top(p); if (y < 8 || size(p) < (GLOW.has(p.m) ? 0.1 : 1) || p.m === 'glass' || p.m === 'lit' || (p.t === 'pipe' && p.r < 0.09 && y < 14)) continue;
    const at = find(p.x, p.z); if (at) by.get(at.id).push(p);
  }
  for (const [id, a] of by) if (a.length > CAP) by.set(id, a.sort((p, q) => size(q) * top(q) - size(p) * top(p)).slice(0, CAP));
  return by;
}
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgb = (c) => [lin(c >> 16), lin((c >> 8) & 255), lin(c & 255)];
/** 部品の並びを、三角形の配列にする。flood = 夜にライトアップする所。mark = [区画の中心 x, z, 光る物か, 部品の上の高さ] */
export function farMesh(parts, flood = false) {
  const pos = [], col = [], mark = [];
  for (const p of parts) {
    const glow = GLOW.has(p.m) ? 1 : 0, c = rgb(glow && p.m === 'red' ? 0xff5038 : p.t !== 'mesh' ? p.c : p.kind === 'roof' ? 0x3c444b : 0x6d5a3c), cen = [(Math.floor((p.x + 12) / (2 * CX)) * 2 + 0.5) * CX, (Math.floor((p.z + 13) / (2 * CZ)) * 2 + 0.5) * CZ, glow || (flood ? 0.3 : 0), top(p)];
    const quad = (a, b, d, e) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1, s = glow ? 1 : 0.66 + 0.26 * (n[1] / L) - 0.12 * (n[0] / L) - 0.1 * (n[2] / L); for (const q of [a, b, d, a, d, e]) { pos.push(q[0], GY + q[1], q[2]); col.push(c[0] * s, c[1] * s, c[2] * s); mark.push(...cen); } };
    if (p.t === 'mesh') {
      const o = p.o, sw = Math.abs(Math.sin(p.yaw || 0)) > 0.5, e = p.kind === 'thatch' ? 1 : 0, W = o.w + e * 2, D = o.d + e * 2, tw = o.tw ?? Math.max(0, W - D), td = o.td ?? 0, R = [[W, D, 0], [W + (tw - W) * 0.5, D + (td - D) * 0.5, 0.4], [tw, td, 1]].map(([a, b, y]) => [(sw ? b : a) / 2, (sw ? a : b) / 2, p.y + o.rise * y]), at = (q, i, k) => [p.x + R[q][0] * i, R[q][2], p.z + R[q][1] * k];
      for (let q = 0; q < 2; q++) for (const [i, k, j, l] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) quad(at(q, i, k), at(q, j, l), at(q + 1, j, l), at(q + 1, i, k));
    } else if (p.t === 'box') {
      const m = glow ? 1.5 : 0.36, [w, h, d] = [p.w, p.h, p.d].map((v) => Math.max(m, v * 0.97) / 2), [rx, ry, rz] = p.r || [0, 0, 0], [a, b, e, f, g, k] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
      const at = (x, y, z) => { const x1 = x * g - y * k, y1 = x * k + y * g, x2 = x1 * e + z * f, z2 = z * e - x1 * f; return [p.x + x2, p.y + y1 * a - z2 * b, p.z + y1 * b + z2 * a]; };   // three の XYZ 順（x・y・z の順に掛ける）
      const v = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => at(x * w, y * h, z * d));
      for (const [i, j, q, r] of [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3]]) quad(v[i], v[j], v[q], v[r]);
    } else {
      const r = Math.max(p.r * 0.97, p.r >= 0.3 ? 0.6 : 0.26), n = p.r > 1.5 ? 12 : 4, A = p.a, B = p.b, L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, t = [0, 1, 2].map((i) => (B[i] - A[i]) / L), up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = cross(up, t), q = Math.hypot(...u) || 1, U = u.map((x) => x / q), V = cross(t, U);
      const at = (e, k) => { const a = (k / n) * 6.28319, x = Math.cos(a) * r, y = Math.sin(a) * r; return [0, 1, 2].map((i) => e[i] + U[i] * x + V[i] * y); };
      for (let k = 0; k < n; k++) quad(at(A, k), at(A, k + 1), at(B, k + 1), at(B, k)); if (n > 4 && t[1] > 0.9) for (let k = 0; k < n; k += 2) quad(B, at(B, k), at(B, k + 1), at(B, k + 2));
    }
  }
  return { pos: new Float32Array(pos), col: new Float32Array(col), mark: new Float32Array(mark), tris: pos.length / 9 };
}
const VERT = [['#include <common>', '#include <common>\nattribute vec4 nrMark; uniform vec4 nrF; float nrD;'],
  // 遠くのビルの影絵（約 160 m より先）のすぐ手前へ寄せる。見える向きと大きさは変わらない
  ['#include <begin_vertex>', 'vec3 nrCam = -(transpose(mat3(viewMatrix)) * viewMatrix[3].xyz); vec3 nrRel = position - nrCam; nrD = length(nrRel); vec3 transformed = nrCam + nrRel * min(1., (150. + nrD * .006) / nrD);'],
  ['#include <fog_vertex>', '#ifdef USE_FOG\nfloat nrH = min(1. - exp(-nrD * nrD * nrF.x * nrF.x), mix(.34, .7, smoothstep(140., 1100., nrD))); if (nrMark.z > .5) nrH *= .45; else if (nrMark.z > .2) nrH *= .75;\nvFogDepth = sqrt(-log(1. - nrH)) / nrF.x;\n#endif\nvColor.rgb *= nrMark.z > .5 ? vec3(nrF.w) : nrMark.z > .2 ? max(vec3(nrF.z), vec3(.3, .22, .13)) : vec3(nrF.z);\nfloat nrP = distance(nrMark.xy, nrCam.xz); if (nrP < nrF.y || nrMark.w < nrP * .035) gl_Position = vec4(2., 2., 2., 1.);']];
export function createFar({ three, parts, spots = FAR_SPOTS, find = farAt, name = 'nr-far-' }) {
  let mat = null, by = null, slow = 0; const F = { value: null }, made = new Map();
  const near = (p, q) => Math.hypot(Math.max(p.x0 - q.x, 0, q.x - p.x1), Math.max(p.z0 - q.z, 0, q.z - p.z1));
  return {
    made, get mat() { return mat; }, hide() { for (const m of made.values()) m.visible = false; slow = 0; },
    /** 毎フレーム。day = 昼の明るさ 0..1、fog = 霧、root = 地上の物の親、eye = カメラの位置 */
    step(day, fog, root, eye) {
      if (!mat) {
        mat = new three.Basic({ vertexColors: true, fog: true }); F.value = { x: 0.01, y: 0, z: 1, w: 1, isVector4: true, toArray(a, o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.w; return a; } };
        mat.customProgramCacheKey = () => 'nrFar'; mat.onBeforeCompile = (s) => { s.uniforms.nrF = F; for (const [a, b] of VERT) s.vertexShader = s.vertexShader.replace(a, b); };
      }
      F.value.x = Math.max(0.001, fog.density); F.value.y = 91 + 55 * day; F.value.z = 0.05 + 0.75 * day; F.value.w = 1.7 - 0.7 * day;
      if (slow-- > 0) return; slow = 6; by ||= farParts(parts().list, spots, find); const high = eye.y > GY + 130; let one = false;
      for (const [d, p] of spots.map((q) => [near(q, eye), q]).sort((a, b) => a[0] - b[0])) {
        const on = !high && d < REACH; let m = made.get(p.id);
        if (on && !m && !one) { one = true; const q = farMesh(by.get(p.id), p.flood), g = new three.Geometry(); g.setAttribute('position', new three.Attribute(q.pos, 3)); g.setAttribute('color', new three.Attribute(q.col, 3)); g.setAttribute('nrMark', new three.Attribute(q.mark, 4)); m = new three.Mesh(g, mat); m.frustumCulled = false; m.name = name + p.id; made.set(p.id, m); root.add(m); }
        if (m) m.visible = on;
      }
    },
  };
}
