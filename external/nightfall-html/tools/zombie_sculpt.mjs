// 敵の彫刻台。体と服の「距離の升目」に、足す（内臓・骨・触手）・えぐる（傷・口）を順に重ね、形と素材を答える。
import { cl, ss, mix, sub, add, dot, len, nz, splat, Grid, fillInside, nets, closest, noise, fbm, smin, smax } from './sdf.mjs'
const boxOf = (f, r) => { if (!f.pts) throw new Error('範囲（box）のない部品です: 全身を計算してしまうので box を渡してください'); return (f.pts ? [[0, 1, 2].map((k) => Math.min(...f.pts.map((p) => p[k])) - f.rad - r), [0, 1, 2].map((k) => Math.max(...f.pts.map((p) => p[k])) + f.rad + r)] : null) }
export class Sculpt {
  constructor(body, { h = 0.0062, head = 0.0036, tear = null, lo, hi } = {}) {
    this.b = body; this.J = body.J; this.ops = []; this.wounds = []; this.tear = tear; const H = body.h
    this.lo = lo || [-0.75, -0.04, -0.5]; this.hi = hi || [0.75, H + 0.25, 0.75]; this.h = h; this.G = splat(body.skin, this.lo, this.hi, h)
    const c = this.J.head, r = 0.155 * (body.headScale || 1); this.HG = splat(body.skin, [c[0] - r * 0.9, c[1] - 0.12, c[2] - r * 1.1], [c[0] + r * 0.9, c[1] + r * 1.35, c[2] + r * 1.15], head)
    this.C = body.cloth.map((q) => ({ ...q, g: splat(q.mesh, this.lo, this.hi, h, { band: 5, open: true }) })); this.y0 = this.HG.lo[1]
  }
  skinD(p) { if (this.HG.inside(p, 0.006)) { const t = ss(this.y0 + 0.006, this.y0 + 0.04, p[1]); if (t >= 1) return this.HG.sample(p); return mix(this.G.sample(p), this.HG.sample(p), t) } return this.G.sample(p) }
  /** 足す。r = なじませる幅、mat = 素材、rig = 動き、paint = 色の上書き、box = 計算する範囲 */
  add(f, o = {}) { this.ops.push({ kind: 1, f, r: 0.004, mat: 'flesh', ...o, box: o.box || boxOf(f, (o.r ?? 0.004) + 0.03) }); return this }
  /** えぐる。lip = ふちの盛り上がり */
  cut(f, o = {}) { const q = { kind: 0, f, r: 0.006, mat: 'flesh', lip: 0.004, ...o, box: o.box || boxOf(f, 0.05) }; this.ops.push(q); if (o.bleed !== 0) this.wounds.push(q); return this }
  /** 形を押し引きする（しわ・骨の浮き）。f(p) = 表面を外へ出す量 */
  bump(f, box = null) { this.ops.push({ kind: 2, f, box }); return this }
  /** p の距離。info を渡すと、そこの素材・傷の深さも入れる */
  d(p, info = null, low = false) {
    let s = this.skinD(p), mat = 'skin', op = null, ci = -1
    this.C.forEach((c, i) => { let d = c.g.sample(p); if (this.tear) { const t = this.tear(p, c, this); if (t !== undefined) d = Math.max(d, t) } if (d < s + (mat === 'skin' ? 0.0015 : 0)) { mat = 'cloth'; ci = i } s = Math.min(s, d) })
    for (const o of this.near(p, low)) {
      const v = o.f(p); if (o.kind === 2) { s -= v; continue }
      if (o.kind) { if (v < s) { mat = o.mat; op = o } s = smin(s, v, o.r) } else { if (o.lip) s -= o.lip * Math.exp(-((v / 0.011) ** 2)); if (-v > s) { mat = o.mat; op = o } s = smax(s, -v, o.r) }
    }
    if (info) { info.mat = mat; info.op = op; info.ci = ci } return s
  }
  /** p のまわり 3cm の升に関わる部品だけ（部品が増えたら作り直す） */
  near(p, low) {
    if (this.nOps !== this.ops.length) { this.nOps = this.ops.length; this.idx = [new Map(), new Map()] } const c = 0.03, i = Math.floor(p[0] / c), j = Math.floor(p[1] / c), k = Math.floor(p[2] / c), key = (i + 100) * 40000 + (j + 100) * 200 + k + 100, m = this.idx[low ? 1 : 0]; let l = m.get(key)
    if (!l) m.set(key, (l = this.ops.filter(({ box: b, only }) => only !== (low ? 'hi' : 'low') && (!b || (b[0][0] < (i + 1) * c && b[1][0] > i * c && b[0][1] < (j + 1) * c && b[1][1] > j * c && b[0][2] < (k + 1) * c && b[1][2] > k * c))))); return l
  }
  /** 軽い体だけに入れる「ふた」（奥の細かい物は、ふたの上の絵になる） */
  plug(f, box) { this.ops.push({ kind: 1, f, r: 0.004, mat: 'mouth', only: 'low', box }); return this }
  grad(p, e = 0.0016) { const g = [0, 0, 0]; for (const [x, y, z] of [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]]) { const d = this.d([p[0] + x * e, p[1] + y * e, p[2] + z * e]); g[0] += x * d; g[1] += y * d; g[2] += z * d } return nz(g) }
  /** 体の表面の点を探す（点 a から向き v へ進み、外から当たった所） */
  hit(a, v, far = 0.5) { const n = nz(v); let t = far; const q = (k) => add(a, n, k); while (t > -far && this.skinD(q(t)) > 0) t -= Math.max(0.0015, Math.min(0.01, this.skinD(q(t)) * 0.8)); return q(t) }
  /** 升目で計算して三角形を起こす。頭は細かい升目（つなぎ目は首で少し重ねる）。戻り値 [体, 頭] */
  mesh() {
    const cutY = this.J.neck[1] + (this.neckCut ?? 0.012), body = this.region(this.lo, this.hi, this.h, 2, (p) => p[1] < cutY + 0.008 || !this.inHead(p)), H = this.HG, m = 0.012
    const head = this.headless ? null : this.region(this.headLo || H.lo.map((v, k) => (k === 1 ? cutY - 0.02 : v - m)), this.headHi || H.at(...H.n.map((v) => v - 1)).map((v) => v + m), this.hh || 0.0036, 1, (p) => p[1] > cutY - 0.004); return [body, head].filter(Boolean)
  }
  inHead(p) { const H = this.HG, lo = this.headLo || H.lo, hi = this.headHi || H.at(...H.n.map((v) => v - 1)); return [0, 2].every((k) => p[k] > lo[k] - 0.01 && p[k] < hi[k] + 0.01) && p[1] < hi[1] + 0.01 }
  hot(p) { const g = this.G, q = [0, 1, 2].map((k) => Math.round((p[k] - g.lo[k]) / g.h)), a = g.id(...q); return g.T[a] >= 0 || this.C.some((c) => c.g.T[a] >= 0) || this.near(p, true).length > 0 }
  region(lo, hi, h, soft, keep) {
    const g = new Grid(lo, hi, h), F = g.F; for (let k = 0; k < g.n[2]; k += 1) for (let j = 0; j < g.n[1]; j++) for (let i = 0; i < g.n[0]; i++) { const p = g.at(i, j, k), a = g.id(i, j, k), s = this.G.sample(p); F[a] = this.hot(p) ? this.d(p, null, true) || 1e-6 : s }
    blur(g, soft); fillInside(g, 0.02); const q = keepBig(nets(g)), I = []; for (let i = 0; i < q.I.length; i += 3) { const t = [q.I[i], q.I[i + 1], q.I[i + 2]]; if (t.every((v) => keep(q.P[v]))) I.push(...t) } return { P: q.P, I }
  }
  /** 傷までの距離と、傷のどれだけ下にいるか（血のたれ） */
  blood(p) { let b = 0; for (const w of this.wounds) { const v = w.f(p), a = w.c || (w.c = center(w)), dy = a[1] - p[1], near = 1 - ss(0, w.wet ?? 0.05, v), dx = Math.hypot(p[0] - a[0], p[2] - a[2]), run = dy > 0 ? (1 - ss(0.02, w.run ?? 0.42, dy)) * (1 - ss(0.03, 0.13, dx)) * ss(0.47, 0.6, fbm([p[0], p[1] * 0.09, p[2]], 70, 3)) : 0; b = Math.max(b, near, run) } return b }
}
/** 升目を少しならす（軽い体の三角形が細切れにならないように。細かい形は絵に焼き込む） */
function blur(g, n) { const [X, Y, Z] = g.n; for (let r = 0; r < n; r++) for (const s of [1, X, X * Y]) { const F = g.F, o = F.slice(); for (let i = s; i < F.length - s; i++) if (Math.abs(o[i]) < 0.02) F[i] = (o[i - s] + 2 * o[i] + o[i + s]) / 4 } }
const center = (w) => (w.f.pts ? w.f.pts[w.f.pts.length >> 1] : w.box ? add(w.box[0], w.box[1]).map((v) => v / 2) : [0, 0, 0])
function keepBig({ P, I }) {   // 小さな浮いたかけらを捨てる
  const par = new Int32Array(P.length).map((_, i) => i), root = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a }; for (let i = 0; i < I.length; i += 3) { const a = root(I[i]); par[root(I[i + 1])] = a; par[root(I[i + 2])] = a }
  const n = new Map(); for (let i = 0; i < I.length; i += 3) { const r = root(I[i]); n.set(r, (n.get(r) || 0) + 1) } const J = []; for (let i = 0; i < I.length; i += 3) if (n.get(root(I[i])) > 160) J.push(I[i], I[i + 1], I[i + 2]); return { P, I: J }
}
/** 升目が覚えている三角形の近くから、p に一番近い点の UV と三角形を返す */
export function surfaceUV(g, p) {
  const { P, tri, tu } = g.mesh, b = [0, 1, 2].map((k) => Math.floor(cl((p[k] - g.lo[k]) / g.h, 0, g.n[k] - 2))), seen = new Set(); let best = 9, uv = null, T = -1, w = null
  for (let c = 0; c < 8; c++) { const q = g.T[g.id(b[0] + (c & 1), b[1] + ((c >> 1) & 1), b[2] + (c >> 2))]; if (!(q >= 0) || seen.has(q)) continue; seen.add(q); const t = tri[q], [A, B, C] = t.map((v) => P[v]), W = closest(p, A, B, C), d = len([0, 1, 2].map((s) => p[s] - A[s] * W[0] - B[s] * W[1] - C[s] * W[2])); if (d < best) { best = d; T = q; w = W; uv = [0, 1].map((k) => tu[q][0][k] * W[0] + tu[q][1][k] * W[1] + tu[q][2][k] * W[2]) } }
  return T < 0 ? null : { uv, T, w, d: best }
}
export { fbm, dot, sub }
