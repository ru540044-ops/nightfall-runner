// 頂点を 1 つの入れ物に書きためる道具（純ロジック）。区画 1 つ分の建物を 1 回の描画にまとめるために使う。
// 位置は at() で決めた置き場所からの m。質感の貼り方は実寸（LAYERS の size）。色は「仕上がりの平均の色」。
import { LAYERS, LAYER_NAMES, layerOf } from './layers.js';

const SIZES = LAYER_NAMES.map((n) => LAYERS[n].size), sizeOf = (l) => SIZES[l] || [1, 1];
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };

import { FLOOD } from './layers.js';
export { FLOOD };
/** ox, oz = 区画の中心（位置はここからの差で持つ） */
export function createMesher(ox = 0, oz = 0) {
  let cap = 6000, icap = 18000, n = 0, m = 0, pos = new Float32Array(cap * 3), nor = new Int8Array(cap * 4), uvs = new Float32Array(cap * 2), col = new Uint8Array(cap * 4), idx = new Uint32Array(icap);
  let X = 0, Y = 0, Z = 0, C = 1, S = 0, up = 0;
  const grow = (a, k) => { const b = new a.constructor(k); b.set(a); return b; };
  const M = {
    get verts() { return n; }, get tris() { return m / 3; },
    /** 置き場所と向き（yaw: 0 = 正面が +z、π/2 = +x） */
    at(x, y, z, yaw = 0) { X = x - ox; Y = y; Z = z - oz; C = Math.cos(yaw); S = Math.sin(yaw); return M; },
    /** これから作る物を、夜のライトアップで照らすか（質感の番号に 32 を足して覚える） */
    flood(on) { up = on ? FLOOD : 0; return M; },
    /** 今の置き場所から (x, y, z) ずらして f を作る */
    at2(x, y, z, f) { const o = [X, Y, Z]; X += x * C + z * S; Y += y; Z += z * C - x * S; f(); [X, Y, Z] = o; return M; },
    /** 頂点 1 つ。u, v は「枚」の数（実寸 ÷ size）、c 色、l 質感の番号、k 明るさ（0..1.2） */
    vert(x, y, z, nx, ny, nz, u, v, c, l, k = 1) {
      if (n === cap) { cap *= 2; pos = grow(pos, cap * 3); nor = grow(nor, cap * 4); uvs = grow(uvs, cap * 2); col = grow(col, cap * 4); }
      const p = n * 3, q = n * 4; pos[p] = X + x * C + z * S; pos[p + 1] = Y + y; pos[p + 2] = Z - x * S + z * C;
      nor[q] = Math.round((nx * C + nz * S) * 127); nor[q + 1] = Math.round(ny * 127); nor[q + 2] = Math.round((nz * C - nx * S) * 127); uvs[n * 2] = u; uvs[n * 2 + 1] = v;
      col[q] = Math.min(255, (c >> 16) * k); col[q + 1] = Math.min(255, ((c >> 8) & 255) * k); col[q + 2] = Math.min(255, (c & 255) * k); col[q + 3] = l + up; return n++;
    },
    tri(a, b, c) { if (m + 3 > icap) { icap *= 2; idx = grow(idx, icap); } idx[m] = a; idx[m + 1] = b; idx[m + 2] = c; m += 3; return M; },
    /** 平らな 4 角形（a → b → c → d は、表から見て左回り）。uv は各点 [m, m]。k = 明るさ（1 つか、4 点分） */
    quad(p, uv, c, l, k = 1) {
      const N = v3.norm(v3.cross(v3.sub(p[1], p[0]), v3.sub(p[3], p[0]))), Q = v3.len(N) > 0.5 ? N : v3.norm(v3.cross(v3.sub(p[2], p[1]), v3.sub(p[3], p[1]))), [su, sv] = sizeOf(l), i = p.map((q, j) => M.vert(q[0], q[1], q[2], Q[0], Q[1], Q[2], uv[j][0] / su, uv[j][1] / sv, c, l, Array.isArray(k) ? k[j] : k));
      return M.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]);
    },
    /** なめらかな面。f(i, j) → [x, y, z, u, v, 明るさ]（i: 0..nu, j: 0..nv）。flip = 裏返す */
    sheet(nu, nv, f, c, l, flip = false) {
      const [su, sv] = sizeOf(l), P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i, j)); const at = (i, j) => P[j * (nu + 1) + i], base = n;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i, j), a = v3.sub(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j)), b = v3.sub(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1))); let N = v3.cross(a, b); if (v3.len(N) < 1e-9) N = [0, flip ? -1 : 1, 0]; N = v3.norm(N); const s = flip ? -1 : 1; M.vert(q[0], q[1], q[2], N[0] * s, N[1] * s, N[2] * s, q[3] / su, q[4] / sv, c, l, q[5] ?? 1); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; if (flip) M.tri(a, d, e).tri(a, e, b); else M.tri(a, b, e).tri(a, e, d); }
      return M;
    },
    /** 箱（中心）。skip = 描かない面（1 +x・2 −x・4 上・8 下・16 +z・32 −z の和）。r = 回転 [x, y, z]。まっすぐな箱は、となりの箱と絵がつながる。shade = [下, 上] の明るさ */
    box(x, y, z, w, h, d, c, l, r = null, shade = null, skip = 0) {
      const e = [w / 2, h / 2, d / 2], L = LAYERS[LAYER_NAMES[l]], g = L && L.grain, R = r && rot(r), wx = r ? 0 : x + (X + ox), wz = r ? 0 : z + (Z + oz), wy = r ? 0 : y + Y;
      for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        if (skip & (1 << (ax * 2 + (s < 0 ? 1 : 0)))) continue;
        if (ax === 1 && s < 0 && !r && y - h / 2 < 0.05 && Y <= 0.1) continue;   // 地面に着いた底
        const cor = ax === 0 ? [[s, -1, s], [s, -1, -s], [s, 1, -s], [s, 1, s]] : ax === 1 ? [[-1, s, s], [1, s, s], [1, s, -s], [-1, s, -s]] : [[-s, -1, s], [s, -1, s], [s, 1, s], [-s, 1, s]];
        const U = ax === 0 ? d : w, V = ax === 1 ? d : h, turn = g && V > U, cross = turn ? U : V, plank = g ? sizeOf(l)[1] / g : 0, thin = g && cross < plank * 0.96, off = thin ? (Math.floor(Math.abs(x * 7.3 + z * 3.1 + ax)) % g + 0.5) * plank : 0;
        const p = cor.map((q) => { const v = [q[0] * e[0], q[1] * e[1], q[2] * e[2]], t = R ? R(v) : v; return [x + t[0], y + t[1], z + t[2]]; });
        const uv = cor.map((q) => { let a = ax === 0 ? wz - s * q[2] * e[2] * -1 : wx + q[0] * e[0], b = ax === 1 ? wz + q[2] * e[2] : -(wy + q[1] * e[1]); if (ax === 0) a = -s * (wz + q[2] * e[2]); if (ax === 2) a = s * (wx + q[0] * e[0]); if (turn) [a, b] = [b, a]; if (thin) b = off + (turn ? (ax === 0 ? q[2] * e[2] : q[0] * e[0]) : ax === 1 ? q[2] * e[2] : q[1] * e[1]); return [a, b]; });
        const mod = uv[0].map((v, i) => Math.floor(v / sizeOf(l)[i]) * sizeOf(l)[i]);
        M.quad(p, uv.map((q) => [q[0] - mod[0], q[1] - mod[1]]), c, l, shade ? cor.map((q) => (q[1] < 0 ? shade[0] : shade[1])) : 1);
      }
      return M;
    },
    /** 管。pts = 通り道、r = 半径（数か、点ごとの配列）、cap = 端をふさぐ [始め, 終わり] */
    tube(pts, r, sides, c, l, { cap = [1, 1], k = 1 } = {}) {
      const g = LAYERS[LAYER_NAMES[l]] && LAYERS[LAYER_NAMES[l]].grain, rad = (i) => (Array.isArray(r) ? r[i] : r), base = n, [su, sv] = sizeOf(l); let run = 0, U = null; const rings = [];
      pts.forEach((p, i) => {
        const t = v3.norm(v3.sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); if (i) run += v3.len(v3.sub(p, pts[i - 1]));
        if (!U) U = v3.norm(v3.cross(Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], t)); else U = v3.norm(v3.sub(U, t.map((q) => q * (U[0] * t[0] + U[1] * t[1] + U[2] * t[2])))); const V = v3.cross(t, U), R = rad(i); rings.push([t, U, V]);
        for (let j = 0; j <= sides; j++) { const a = (j / sides) * 6.28319, d = [0, 1, 2].map((q) => U[q] * Math.cos(a) + V[q] * Math.sin(a)), w = (j / sides) * Math.max(0.3, 6.28 * rad(0)); M.vert(p[0] + d[0] * R, p[1] + d[1] * R, p[2] + d[2] * R, d[0], d[1], d[2], (g ? run : w) / su, (g ? 0.04 + (w % 0.22) : -run) / sv, c, l, Array.isArray(k) ? k[i] : k); }
      });
      for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, b = a + 1, d = a + sides + 1; M.tri(a, b, d + 1).tri(a, d + 1, d); }
      for (const e of [0, 1]) if (cap[e]) { const i = e ? pts.length - 1 : 0, p = pts[i], [t, A, B] = rings[i], s = e ? 1 : -1, R = rad(i), o = M.vert(p[0], p[1], p[2], t[0] * s, t[1] * s, t[2] * s, 0.5, 0.5, c, l), first = n; for (let j = 0; j <= sides; j++) { const a = (j / sides) * 6.28319, d = [0, 1, 2].map((q) => A[q] * Math.cos(a) + B[q] * Math.sin(a)); M.vert(p[0] + d[0] * R, p[1] + d[1] * R, p[2] + d[2] * R, t[0] * s, t[1] * s, t[2] * s, 0.5 + (Math.cos(a) * R) / su, 0.5 + (Math.sin(a) * R) / sv, c, l); } for (let j = 0; j < sides; j++) if (e) M.tri(o, first + j, first + j + 1); else M.tri(o, first + j + 1, first + j); }
      return M;
    },
    /** 断面 prof [[横, 上], …]（左回り・凸）を、通り道 pts に沿って伸ばす。面ごとに平ら。c は面ごとの配列でもよい */
    sweep(pts, prof, c, l, { cap = [1, 1], k = 1 } = {}) {
      const q = prof.length, F = pts.map((p, i) => { const t = v3.norm(v3.sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), s = v3.norm(v3.cross([0, 1, 0], t)), u = v3.cross(t, s); return prof.map(([a, b]) => [p[0] + s[0] * a + u[0] * b, p[1] + s[1] * a + u[1] * b, p[2] + s[2] * a + u[2] * b]); });
      let run = 0; for (let i = 0; i < pts.length - 1; i++) { const L = v3.len(v3.sub(pts[i + 1], pts[i])); let around = 0; for (let j = 0; j < q; j++) { const e = (j + 1) % q, w = Math.hypot(prof[e][0] - prof[j][0], prof[e][1] - prof[j][1]); M.quad([F[i][j], F[i][e], F[i + 1][e], F[i + 1][j]], [[run, around], [run, around + w], [run + L, around + w], [run + L, around]], Array.isArray(c) ? c[j] : c, l, k); around += w; } run += L; }
      for (const e of [0, 1]) if (cap[e]) { const R = F[e ? pts.length - 1 : 0], cc = Array.isArray(c) ? c[0] : c; for (let j = 1; j < q - 1; j++) { const a = R[0], b = e ? R[j] : R[j + 1], d = e ? R[j + 1] : R[j], uv = (i) => [prof[i][0], -prof[i][1]]; M.quad([a, b, d, d], [uv(0), uv(e ? j : j + 1), uv(e ? j + 1 : j), uv(e ? j + 1 : j)], cc, l, k); } }
      return M;
    },
    /** ろくろ。prof [[半径, 高さ, 明るさ?], …]（下から上）。flat = 角ばった n 角形 */
    lathe(prof, sides, c, l, { flat = true, turn = 0, k = 1 } = {}) {
      const A = (j) => ((j + turn) / sides) * 6.28319; let run = 0;
      for (let i = 0; i < prof.length - 1; i++) {
        const [r0, y0, k0 = 1] = prof[i], [r1, y1, k1 = 1] = prof[i + 1], L = Math.hypot(r1 - r0, y1 - y0); if (L < 1e-6) continue;
        if (flat) for (let j = 0; j < sides; j++) { const a = A(j), b = A(j + 1), w0 = 2 * r0 * Math.sin(Math.PI / sides), w1 = 2 * r1 * Math.sin(Math.PI / sides), P = (r, y, t) => [Math.sin(t) * r, y, Math.cos(t) * r]; M.quad([P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a)], [[j * 0.37 - w0 / 2, -run], [j * 0.37 + w0 / 2, -run], [j * 0.37 + w1 / 2, -run - L], [j * 0.37 - w1 / 2, -run - L]], c, l, [k0 * k, k0 * k, k1 * k, k1 * k]); }
        else { const R = Math.max(r0, r1); M.sheet(sides, 1, (q, j) => { const r = j ? r1 : r0, t = A(q); return [Math.sin(t) * r, j ? y1 : y0, Math.cos(t) * r, (q / sides) * 6.28 * R, -run - (j ? L : 0), (j ? k1 : k0) * k]; }, c, l); }
        run += L;
      }
      return M;
    },
    /** できあがり。大きさは使った分だけ */
    done() { return { pos: pos.slice(0, n * 3), nor: nor.slice(0, n * 4), uv: uvs.slice(0, n * 2), col: col.slice(0, n * 4), idx: n > 65535 ? idx.slice(0, m) : Uint16Array.from(idx.subarray(0, m)), verts: n, tris: m / 3 }; },
  };
  return M;
}
/** three の XYZ 順の回転 */
export function rot([rx, ry, rz]) {
  const [a, b, e, f, g, k] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return ([x, y, z]) => { const x1 = x * g - y * k, y1 = x * k + y * g, x2 = x1 * e + z * f, z2 = z * e - x1 * f; return [x2, y1 * a - z2 * b, y1 * b + z2 * a]; };
}
export { layerOf, v3 };
