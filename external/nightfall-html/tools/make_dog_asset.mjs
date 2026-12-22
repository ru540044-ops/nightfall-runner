// 犬（コーカシアン・シェパード風）の形を作る道具。素材は使わず、丸い部品をなめらかにつないだ形（距離の式）から三角形を起こす。
//   使い方: `npm i meshoptimizer` を入れたフォルダから  node <この道具> <出力 assets/dog/dog.json>
// 出力: 位置・法線・重み（脚・膝・しっぽ・頭）・色の割合（濃い毛・薄い毛・つや）・添字
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const { MeshoptSimplifier } = createRequire(path.join(process.cwd(), 'x.js'))('meshoptimizer')
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const smin = (a, b, k) => { const h = cl(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * h - k * h * (1 - h) }
// 太さの変わる棒（a → b、半径 r → q）
const cap = (p, a, b, r, q) => { const d = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => p[k] - a[k]), t = cl((w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return Math.hypot(...w.map((v, k) => v - d[k] * t)) - (r + (q - r) * t) }
const ball = (p, c, r, s = [1, 1, 1]) => (Math.hypot(...p.map((v, k) => (v - c[k]) / s[k])) - r) * Math.min(...s)
const front = (p) => smin(Math.min(cap(p, [0.17, 0.74, 0.4], [0.17, 0.4, 0.4], 0.135, 0.088), cap(p, [0.17, 0.4, 0.4], [0.165, 0.09, 0.42], 0.088, 0.066)), ball(p, [0.168, 0.055, 0.475], 0.08, [1, 0.72, 1.2]), 0.05)
const back = (p) => smin(smin(cap(p, [0.16, 0.74, -0.38], [0.185, 0.46, -0.31], 0.185, 0.105), Math.min(cap(p, [0.185, 0.46, -0.31], [0.18, 0.3, -0.5], 0.1, 0.066), cap(p, [0.18, 0.3, -0.5], [0.178, 0.08, -0.47], 0.066, 0.058)), 0.06), ball(p, [0.178, 0.052, -0.41], 0.076, [1, 0.72, 1.25]), 0.05)
const tail = (p) => Math.min(cap(p, [0, 0.9, -0.58], [0, 1.0, -0.8], 0.085, 0.125), cap(p, [0, 1.0, -0.8], [0, 1.15, -0.92], 0.125, 0.12), cap(p, [0, 1.15, -0.92], [0, 1.3, -0.86], 0.12, 0.05))
const head = (p) => { let d = ball(p, [0, 1.2, 0.8], 0.19, [1.02, 0.95, 1]); d = smin(d, ball(p, [0.1, 1.13, 0.8], 0.125), 0.06); d = smin(d, cap(p, [0, 1.13, 0.9], [0, 1.105, 1.075], 0.108, 0.078), 0.05); return smin(d, cap(p, [0.135, 1.335, 0.74], [0.225, 1.19, 0.755], 0.05, 0.042), 0.025) }
const trunk = (p) => { let d = cap(p, [0, 0.83, 0.32], [0, 0.82, -0.36], 0.315, 0.275); d = smin(d, ball(p, [0, 0.88, 0.45], 0.335, [0.98, 1.05, 0.9]), 0.1); return smin(d, cap(p, [0, 0.95, 0.52], [0, 1.12, 0.72], 0.275, 0.215), 0.1) }
function field(x, y, z) {
  const p = [Math.abs(x), y, z]; let d = smin(trunk(p), head(p), 0.07); d = smin(d, front(p), 0.07); d = smin(d, back(p), 0.08); d = smin(d, tail(p), 0.06)
  const fur = ss(0.35, 0.7, y) * (1 - ss(0.86, 0.95, z)); return d + fur * 0.011 * Math.sin(x * 31 + y * 17) * Math.sin(y * 23 - z * 19 + x * 7) * Math.sin(z * 27 + y * 9)   // 毛の束の凸凹
}
// 表面をなめらかな四角の網にする（surface nets）
const st = 0.024, lo = [-0.52, -0.05, -1.14], n = [44, 64, 100], F = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1)), id = (i, j, k) => (k * (n[1] + 1) + j) * (n[0] + 1) + i
for (let k = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) F[id(i, j, k)] = field(lo[0] + i * st, lo[1] + j * st, lo[2] + k * st)
const at = new Map(), P = [], I = []
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
  let c = 0; const s = [0, 0, 0], v = (a, b, e) => F[id(i + a, j + b, k + e)]
  for (let ax = 0; ax < 3; ax++) for (const u of [0, 1]) for (const w of [0, 1]) { const a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = w; const b = [...a]; b[ax] = 1; const A = v(...a), B = v(...b); if (A < 0 !== B < 0) { const t = A / (A - B); for (let q = 0; q < 3; q++) s[q] += a[q] + (b[q] - a[q]) * t; c++ } }
  if (c) { at.set(id(i, j, k), P.length / 3); P.push(...[i, j, k].map((g, q) => lo[q] + (g + s[q] / c) * st)) }
}
for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) for (let ax = 0; ax < 3; ax++) {
  const g = [i, j, k], h = [...g]; h[ax]++; const A = F[id(...g)], B = F[id(...h)]; if (A < 0 === B < 0) continue
  const o = (u, w) => { const q = [...g]; q[(ax + 1) % 3] -= u; q[(ax + 2) % 3] -= w; return at.get(id(...q)) }, Q = [o(0, 0), o(1, 0), o(1, 1), o(0, 1)]; if (Q.some((q) => q === undefined)) continue; if (A < 0) I.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]); else I.push(Q[0], Q[2], Q[1], Q[0], Q[3], Q[2])
}
await MeshoptSimplifier.ready
const grad = (p) => { const e = 0.012, g = [0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return field(...a) - field(...b) }), l = Math.hypot(...g) || 1; return g.map((v) => v / l) }
const N = []; for (let i = 0; i < P.length; i += 3) N.push(...grad(P.slice(i, i + 3)))
const ix = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I), new Float32Array(P), 3, new Float32Array(N), 3, [0.08, 0.08, 0.08], null, 1900 * 3, 0.05, [])[0]
const V = [], map = new Map(), T = []
const paint = ([x, y, z], nrm) => {   // 色の割合と重み
  const p = [Math.abs(x), y, z], sd = x < 0 ? -1 : 1, lf = 1 - ss(0.02, 0.1, front(p)), lb = 1 - ss(0.02, 0.1, back(p)), fall = 1 - ss(0.5, 0.78, y), knee = 1 - ss(0.3, 0.46, y), W = [z > 0.05 ? sd * lf * fall : 0, z < -0.05 ? sd * lb * fall : 0, knee, ss(-0.56, -0.72, z) * ss(0.8, 0.92, y)]
  const hd = ss(0.52, 0.74, z + (y - 1) * 0.35) * ss(0.86, 1.02, y), ear = 1 - ss(0.01, 0.05, cap(p, [0.135, 1.335, 0.74], [0.225, 1.19, 0.755], 0.05, 0.042)), muz = ss(0.86, 0.98, z) * ss(0.95, 1.02, y), saddle = ss(0.98, 1.12, y) * (1 - ss(0.35, 0.6, z)) * ss(-0.6, -0.4, z) * 0.55
  const eye = (1 - ss(0.035, 0.075, Math.hypot(p[0] - 0.085, y - 1.215, z - 0.965))) * 0.8, dark = cl(Math.max(ear * ss(0.12, 0.16, p[0]), muz, saddle, eye)), light = cl(Math.max((1 - ss(0.1, 0.34, y)) * 0.8, ss(0.3, 0.75, nrm[2]) * (1 - ss(0.95, 1.05, y)) * ss(0.4, 0.6, z), ss(0.3, 0.8, -nrm[1]) * 0.7)) * (1 - dark)
  return { W, hd, col: [dark, light, 0] }
}
for (const i of ix) { if (!map.has(i)) { map.set(i, V.length); const p = P.slice(i * 3, i * 3 + 3), nr = N.slice(i * 3, i * 3 + 3); V.push({ p, n: nr, ...paint(p, nr) }) } T.push(map.get(i)) }
// 目と鼻（小さな玉）
const orb = (c, r, s, col) => { const R = 5, C = 7, b = V.length; for (let a = 0; a <= R; a++) for (let q = 0; q <= C; q++) { const t = (a / R) * Math.PI, f = (q / C) * 2 * Math.PI, d = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; V.push({ p: d.map((v, k) => c[k] + v * r * s[k]), n: d, W: [0, 0, 0, 0], hd: 1, col }) } for (let a = 0; a < R; a++) for (let q = 0; q < C; q++) { const i = b + a * (C + 1) + q, j = i + C + 1; if (a) T.push(i, i + 1, j); if (a < R - 1) T.push(i + 1, j + 1, j) } }
const out = (x, y) => { let z = 1.3; while (z > 0.7 && field(x, y, z) > 0) z -= 0.002; return z }
for (const e of [-1, 1]) orb([e * 0.082, 1.222, out(0.082, 1.222) - 0.006], 0.021, [1, 1, 0.8], [1, 0, 1]); orb([0, 1.135, out(0, 1.135) - 0.004], 0.034, [1.15, 0.85, 0.7], [1, 0, 0.8])
const ext = Math.max(...V.flatMap((v) => v.p.map(Math.abs))), b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), i8 = (a) => Int8Array.from(a, (v) => Math.round(cl(v, -1, 1) * 127))
const D = { n: V.length, tris: T.length / 3, ext: +ext.toFixed(4), piv: { front: [0, 0.72, 0.4], back: [0, 0.72, -0.38], tail: [0, 0.92, -0.56], neck: [0, 0.98, 0.52] }, v: b64(Int16Array.from(V.flatMap((v) => v.p), (v) => Math.round((v / ext) * 32767))), nr: b64(i8(V.flatMap((v) => v.n))), w: b64(i8(V.flatMap((v) => v.W))), k: b64(Uint8Array.from(V.flatMap((v) => [v.hd, ...v.col]), (v) => Math.round(cl(v) * 255))), i: b64(Uint16Array.from(T)) }
fs.writeFileSync(process.argv[2], JSON.stringify(D)); console.log(D.n, 'v', D.tris, 'tris', (JSON.stringify(D).length / 1024).toFixed(0), 'KB')
