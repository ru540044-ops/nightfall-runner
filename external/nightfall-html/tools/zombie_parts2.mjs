// 敵の部品（2）: 別人の顔や腕を体に埋める・花のように裂けた頭・肉の糸・ぬめり・かぶと。
import { ball, cone, tube, cl, ss, mix, add, sub, dot, cross, nz, len, noise, fbm, veins, cells } from './sdf.mjs'
import { around, spike, ragged, teeth, rnd } from './zombie_parts.mjs'
import { MATS, hex, lerp } from './zombie_paint.mjs'
const axes = (dir, up = [0, 1, 0]) => { const z = nz(dir), x = nz(cross(up, z)); return [x, cross(z, x), z] }
/** 自分の体の一部（src の点のまわり半径 r）を写して、c に dir 向きで埋める。s = 大きさ */
export function graft(S, { c, dir, up, s = 1, r = 0.11, src, face = false, blend = 0.012, seed = 1 }) {
  const [x, y, z] = axes(dir, up), q = (p) => { const d = sub(p, c); return add(src, [dot(d, x) / s, dot(d, y) / s, dot(d, z) / s]) }, w = (v) => { const d = sub(v, src); return [0, 1, 2].map((k) => c[k] + (x[k] * d[0] + y[k] * d[1] + z[k] * d[2]) * s) }, J = S.J
  const f = (p) => { const b = len(sub(p, c)) - r; return b > 0.03 ? b : Math.max(S.skinD(q(p)) * s, b) }, dark = (v) => (face ? Math.max(...['eyeL', 'eyeR'].map((e) => 1 - ss(0.008, 0.026, len(sub(v, J[e]))))) : 0)
  S.add(f, { box: around(c, r + 0.03), r: blend, mat: 'skin', rig: { at: c }, paint: (p, n, S2, z2) => { const v = q(p), m = MATS.skin(v, n, S2, z2), t = dark(v); return { ...m, c: lerp(m.c.map((k) => k * 0.9), hex(0x14060a), t), g: Math.max(m.g, t * 0.9) } } })
  if (face) { const A = J.tup, m = w([0, (J.tup[1] + J.tlo[1]) / 2, Math.max(A[2], J.tlo[2]) + 0.006]), R = 0.026 * s; S.cut(ball(m, 1, [R * 1.05, R * (0.8 + 0.5 * ((seed * 0.37) % 1)), R]), { box: around(m, 0.09), mat: 'mouth', r: 0.004, lip: 0.003, wet: 0.018, run: 0.12 }); for (const d of [1, -1]) for (let i = -2; i < 3; i++) { const a = w([i * 0.0085, (J.tup[1] + J.tlo[1]) / 2 + d * 0.023, A[2] + 0.004]), b = w([i * 0.0085, (J.tup[1] + J.tlo[1]) / 2 + d * 0.01, A[2] + 0.007]); spike(S, a, b, 0.0042 * s, 0.0025 * s, { mat: 'tooth', r: 0.001, root: a, len: 0.012 * s, only: 'hi', rig: { at: c } }) } }
  return w
}
/** 頭を左右に割る（body.morph 用）。あごは動かさない */
export const splitHead = (open = 0.6) => (p, w, J) => { const k = cl(w[8]) * (1 - cl(w[9] * 1.4)) * ss(J.head[1] - 0.03, J.head[1] + 0.035, p[1]); return k < 0.001 ? p : splitAt(p, J, open * k) }
export const splitAt = (p, J, a) => { const s = p[0] < 0 ? -1 : 1, cy = J.head[1] - 0.035, y = p[1] - cy, x = p[0], c = Math.cos(a), n = Math.sin(a) * s; return [x * c + y * n + s * 0.004, cy + y * c - x * n, p[2]] }
/** 割れた頭の内側: 肉・歯の列・のたうつ舌 */
export function bloom(S, { open = 0.6, J0, n = 11, l = 0.03, r = 0.0075, tongues = 4, seed = 2 } = {}) {
  const J = S.J, R = rnd(seed), cy = J.head[1] + 0.055, cz = J.head[2] + 0.035, k = Math.tan(open) * 0.94, base = J.head[1] - 0.045
  S.cut((p) => { const h = Math.max(0, p[1] - base), g = h * k * (0.93 + 0.14 * noise(p[1] * 70, p[2] * 70, 3)) - 0.004; return Math.max((Math.abs(p[0]) - g) * Math.cos(open), base - p[1], p[1] - base - 0.36) }, { box: [[-0.27, base - 0.03, cz - 0.2], [0.27, base + 0.38, cz + 0.2]], mat: 'flesh', r: 0.004, lip: 0.004, wet: 0.03, run: 0.2, c: [0, base + 0.05, cz + 0.08] })
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = mix(-0.5, 3.5, i / (n - 1)), q0 = [s * 0.001, cy + Math.sin(a) * 0.092, cz + Math.cos(a) * 0.092], q = splitAt(q0, J, open), t = add(q, nz([-s * Math.cos(open), Math.sin(open), 0]), l * (0.65 + R() * 0.7)); spike(S, add(q, sub(q, t), 0.25), t, r, 0.0008, { mat: 'tooth', r: 0.003, root: add(q, sub(q, t), 0.2), len: l * 0.7, rig: { g: 1, w: { head: 1, jaw: 0 } } }) }
  for (let i = 0; i < tongues; i++) { const a = (i / tongues) * 6.28 + 0.5, L = 0.16 + R() * 0.1, x = Math.sin(a) * 0.045, z = Math.cos(a) * 0.05, pts = [[x * 0.2, base - 0.02, cz + z * 0.2], [x * 0.7, base + L * 0.35, cz + z * 0.6 + 0.01], [x * 1.6, base + L * 0.8, cz + z * 1.4 + 0.03], [x * 2.6, base + L * (0.75 + R() * 0.4), cz + z * 2.2 + 0.06]]; S.add(tube(pts, (u) => mix(0.013, 0.003, u)), { mat: 'tongue', r: 0.004, rig: (p) => ({ g: 1, w: { head: 1, jaw: 0 }, dangle: cl((p[1] - base) / 0.25) * 0.55 }) }) }
}
/** 上下に渡る肉の糸・よだれ */
export function strings(S, pts, { mat = 'muscle', r = 0.0028, jaw = 0.5, paint } = {}) { for (const [a, b] of pts) { const m = add(add(a, b).map((v) => v / 2), [0, 0, 0.004]); S.add(tube([a, m, b], (u) => r * (0.55 + 1.6 * (u - 0.5) ** 2 * 2)), { mat, r: 0.003, paint, rig: (p) => ({ g: 1, w: { head: 1 }, jaw: jaw * cl((a[1] - p[1]) / Math.max(0.001, a[1] - b[1])) }) }) } }
/** ぬめり（色つき・半分すける） */
export const slime = (c1, c2) => (p) => { const f = fbm(p, 45, 2), b = cells(p, 60)[0]; return { c: lerp(hex(c1), hex(c2), cl(f * 1.3 - b * 0.4)), g: 1, h: f * 0.3 } }
/** 皮の下で光る模様: 筋の間だけ光る */
export const ember = (p, s = 17) => { const [a, b] = cells(add(p, [fbm(p, 20, 2) * 0.03, fbm(add(p, [3, 1, 2]), 20, 2) * 0.03, 0]), s); return { crack: 1 - ss(0.02, 0.16, b), heat: 1 - ss(0.1, 0.75, a) } }
/** 殻（かぶと・肩当て）: だ円の表面だけ残した板。keep(p) > 0 の所だけ */
export function shell(S, c, r, th, keep, o = {}) { const R = Math.max(...r), f = (p) => { const e = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], l = len(e), d = (l - 1) * Math.min(...r); return Math.max(Math.abs(d) - th, -keep(p)) }; S.add(f, { box: around(c, R + 0.03), mat: 'metal', r: 0.0012, ...o }) }
export { hex, lerp, veins, cells }
