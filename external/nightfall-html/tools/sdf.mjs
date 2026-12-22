// 形を「表面までの距離」で組み立てる部品（敵を作る道具 make_zombie_assets.mjs が使う）。素材は使わない純粋な計算。
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), nz = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = cl(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * h - k * h * (1 - h) }, smax = (a, b, k) => -smin(-a, -b, k)

// ---- 乱れ（値ノイズ・畝・ひび） ----
const H = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t
  return L(L(L(H(i, j, k), H(i + 1, j, k), u), L(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), L(L(H(i, j, k + 1), H(i + 1, j, k + 1), u), L(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w)
}
export const fbm = (p, s, o = 4) => { let a = 0.5, r = 0, n = 0, f = s; for (let i = 0; i < o; i++) { r += a * noise(p[0] * f + i * 17.3, p[1] * f + i * 9.1, p[2] * f - i * 5.7); n += a; a *= 0.5; f *= 2.03 } return r / n }
/** 細い線の模様（血管・ひび）。1 = 線の上 */
export const veins = (p, s, w = 0.09) => { const q = add(p, [fbm(p, s * 0.9, 2) - 0.5, fbm(add(p, [3, 7, 1]), s * 0.9, 2) - 0.5, fbm(add(p, [9, 2, 5]), s * 0.9, 2) - 0.5], 1.1 / s); return 1 - ss(0, w, Math.abs(fbm(q, s, 2) - 0.5)) }
/** 細胞の模様: [一番近い点まで, 2 番目との差] */
export function cells(p, s) { const x = p[0] * s, y = p[1] * s, z = p[2] * s, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9; for (let l = -1; l < 2; l++) for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const X = i + l, Y = j + m, Z = k + n, d = Math.hypot(X + H(X, Y, Z) - x, Y + H(X + 31, Y, Z) - y, Z + H(X, Y + 57, Z) - z); if (d < a) { b = a; a = d } else if (d < b) b = d } return [a, b - a] }

// ---- 基本の形（点 p → 表面までの距離） ----
export const ball = (c, r, s = [1, 1, 1]) => { const m = Math.min(...s) ; return (p) => { const d = [(p[0] - c[0]) / s[0], (p[1] - c[1]) / s[1], (p[2] - c[2]) / s[2]], l = len(d); return (l - r) * (l > 1e-6 ? mix(m, 1 / len([d[0] / l / s[0], d[1] / l / s[1], d[2] / l / s[2]]), 0.85) : m) } }
export const cone = (a, b, r, q) => { const d = sub(b, a), n = dot(d, d) || 1e-9; return (p) => { const w = sub(p, a), t = cl(dot(w, d) / n); return Math.hypot(w[0] - d[0] * t, w[1] - d[1] * t, w[2] - d[2] * t) - mix(r, q, t) } }
/** 点の列を通るなめらかな管。r(t) = 太さ */
export function tube(pts, r, n = 14) {
  const R = typeof r === 'function' ? r : () => r, P = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], N = (pts.length - 1) * n
  for (let i = 0; i <= N; i++) { const s = i / n, k = Math.min(pts.length - 2, Math.floor(s)), t = s - k, [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)]; P.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) }
  const f = (p) => f.near(p)[0]; f.near = (p) => { let m = 9, u = 0; for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], wx = p[0] - a[0], wy = p[1] - a[1], wz = p[2] - a[2], t = cl((wx * dx + wy * dy + wz * dz) / (dx * dx + dy * dy + dz * dz || 1e-9)), s = (i + t) / N, v = Math.hypot(wx - dx * t, wy - dy * t, wz - dz * t) - R(s); if (v < m) { m = v; u = s } } return [m, u] }
  f.pts = P; f.rad = Math.max(...P.map((_, i) => R(i / N))); return f
}
/** 角の丸い箱。R = 回転（列ベクトル 3 本）省略可 */
export const slab = (c, h, r = 0.004, R = null) => (p) => { let d = sub(p, c); if (R) d = [dot(d, R[0]), dot(d, R[1]), dot(d, R[2])]; const q = [Math.abs(d[0]) - h[0] + r, Math.abs(d[1]) - h[1] + r, Math.abs(d[2]) - h[2] + r]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(0, Math.max(...q)) - r }

// ---- 三角形の網 → 距離の升目 ----
export function closest(p, a, b, c) {   // 三角形 abc の上で p に一番近い点の重心座標
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0]
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0] }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w] }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - w, w] } const k = 1 / (va + vb + vc); return [1 - vb * k - vc * k, vb * k, vc * k]
}
export class Grid {
  constructor(lo, hi, h) { this.lo = lo; this.h = h; this.n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 1); this.F = new Float32Array(this.n[0] * this.n[1] * this.n[2]) }
  id(i, j, k) { return (k * this.n[1] + j) * this.n[0] + i }
  at(i, j, k) { return [this.lo[0] + i * this.h, this.lo[1] + j * this.h, this.lo[2] + k * this.h] }
  range(lo, hi) { return [0, 1, 2].map((k) => [Math.max(0, Math.floor((lo[k] - this.lo[k]) / this.h)), Math.min(this.n[k] - 1, Math.ceil((hi[k] - this.lo[k]) / this.h))]) }
  inside(p, m = 0) { return [0, 1, 2].every((k) => p[k] > this.lo[k] + m && p[k] < this.lo[k] + (this.n[k] - 1) * this.h - m) }
  sample(p) {
    const g = [0, 1, 2].map((k) => cl((p[k] - this.lo[k]) / this.h, 0, this.n[k] - 1.001)), [i, j, k] = g.map(Math.floor), [u, v, w] = [g[0] - i, g[1] - j, g[2] - k], F = this.F, a = this.id(i, j, k), Y = this.n[0], Z = Y * this.n[1]
    return mix(mix(mix(F[a], F[a + 1], u), mix(F[a + Y], F[a + Y + 1], u), v), mix(mix(F[a + Z], F[a + Z + 1], u), mix(F[a + Z + Y], F[a + Z + Y + 1], u), v), w)
  }
}
/** 網 {P:[[x,y,z]], tri:[[a,b,c]]} を升目に。open = 布（縁の外は「外」とみなす。内側へは厚みとして埋まる） */
export function splat(mesh, lo, hi, h, { band = 3, open = false } = {}) {
  const g = new Grid(lo, hi, h), B = band * h, { P, tri } = mesh, N = P.map(() => [0, 0, 0]), T = (g.T = new Int32Array(g.F.length).fill(-1)), edge = new Map(); g.F.fill(B); g.mesh = mesh
  for (const t of tri) { const [a, b, c] = t.map((v) => P[v]), n = cross(sub(b, a), sub(c, a)); for (const v of t) N[v] = add(N[v], n); if (open) for (const [x, y] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = Math.min(x, y) + ':' + Math.max(x, y); edge.set(k, (edge.get(k) || 0) + 1) } }
  const rim = new Set(); for (const [k, c] of edge) if (c === 1) k.split(':').forEach((v) => rim.add(+v)); mesh.N = N.map(nz)
  tri.forEach((t, q) => {
    const [a, b, c] = t.map((v) => P[v]), r = g.range([0, 1, 2].map((k) => Math.min(a[k], b[k], c[k]) - B), [0, 1, 2].map((k) => Math.max(a[k], b[k], c[k]) + B))
    for (let k = r[2][0]; k <= r[2][1]; k++) for (let j = r[1][0]; j <= r[1][1]; j++) for (let i = r[0][0]; i <= r[0][1]; i++) {
      const p = g.at(i, j, k), w = closest(p, a, b, c), d = [0, 1, 2].map((s) => p[s] - a[s] * w[0] - b[s] * w[1] - c[s] * w[2]), l = len(d), id = g.id(i, j, k); if (l >= Math.abs(g.F[id])) continue
      const n = [0, 1, 2].map((s) => mesh.N[t[0]][s] * w[0] + mesh.N[t[1]][s] * w[1] + mesh.N[t[2]][s] * w[2]); let out = dot(d, n) >= 0; if (open && !out && t.every((v, s) => rim.has(v) || w[s] < 0.02)) out = true
      g.F[id] = out ? l : -Math.max(l, 1e-6); T[id] = q
    }
  })
  if (!open) fillInside(g, B); return g
}
/** 外から届かない所を「中」にする（中の空洞をなくす） */
export function fillInside(g, B) {
  const [X, Y, Z] = g.n, seen = new Uint8Array(g.F.length), top = (Y - 1) * X, back = X * Y * (Z - 1), st = [top, top + X - 1, back + top, back + top + X - 1]; st.forEach((a) => (seen[a] = 1))   // 上の 4 隅は必ず体の外（下の隅は肩の中のことがある）
  while (st.length) { const a = st.pop(), i = a % X, j = Math.floor(a / X) % Y, k = Math.floor(a / X / Y); for (const [q, ok] of [[a - 1, i > 0], [a + 1, i < X - 1], [a - X, j > 0], [a + X, j < Y - 1], [a - X * Y, k > 0], [a + X * Y, k < Z - 1]]) if (ok && !seen[q] && g.F[q] > 0) { seen[q] = 1; st.push(q) } }
  for (let a = 0; a < g.F.length; a++) if (!seen[a] && g.F[a] > 0) g.F[a] = -Math.min(g.F[a], B)
}
/** 升目の 0 の面をなめらかな三角形にする（surface nets） */
export function nets(g) {
  const { F, n } = g, at = new Int32Array(F.length).fill(-1), P = [], I = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b])
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = C.map((c) => F[g.id(i + c[0], j + c[1], k + c[2])]); let m = 0; for (let a = 0; a < 8; a++) if (v[a] < 0) m |= 1 << a; if (!m || m === 255) continue
    const s = [0, 0, 0]; let c = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let q = 0; q < 3; q++) s[q] += mix(C[a][q], C[b][q], t); c++ } at[g.id(i, j, k)] = P.length; P.push([0, 1, 2].map((q) => g.lo[q] + ([i, j, k][q] + s[q] / c) * g.h))
  }
  const O = [[1, 2], [2, 0], [0, 1]], step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = g.id(i, j, k); for (let x = 0; x < 3; x++) { const A = F[a] < 0, B = F[a + step[x]] < 0; if (A === B) continue; const [u, w] = O[x].map((q) => step[q]), Q = [at[a], at[a - u], at[a - u - w], at[a - w]]; if (Q.some((q) => q < 0)) continue; if (A) I.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]); else I.push(Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]) } }
  return { P, I }
}
