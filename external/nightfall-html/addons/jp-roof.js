// 日本の屋根の形（純ロジック）。M = jp-mesh.js の道具。原点 = 軒の高さのまん中。
//  - tileRoof: 反りのある瓦屋根。寄棟・上の階を囲む屋根（腰屋根）・入母屋（まん中から上が三角の妻）
//  - dormer: 千鳥破風（三角の飾り屋根）／ gableRoof: 切妻 ／ thatchRoof: かやぶき
import { layerOf } from './jp-layers.js';

const L = { tile: layerOf('kawara'), wall: layerOf('shikkui'), wood: layerOf('ita'), kaya: layerOf('kaya'), bark: layerOf('kawa') };
const mixN = (a, b, t) => a + (b - a) * t, RUN = [-1, -0.88, -0.7, -0.4, 0, 0.4, 0.7, 0.88, 1];
const disc = (M, x, y, z, nx, nz, r, c, l) => { const n = 6, o = M.vert(x, y, z, nx, 0, nz, 0.03, 0.03, c, l), f = []; for (let j = 0; j <= n; j++) { const a = (j / n) * 6.28319; f.push(M.vert(x + nz * Math.cos(a) * r, y + Math.sin(a) * r, z - nx * Math.cos(a) * r, nx, 0, nz, 0.03 + Math.cos(a) * 0.02, 0.03 + Math.sin(a) * 0.02, c, l, 0.8)); } for (let j = 0; j < n; j++) M.tri(o, f[j], f[j + 1]); };

/** o: { w, d 軒の大きさ, rise 高さ, tw, td 上の口（棟なら td 0）, gable 0..1（入母屋: 三角が始まる所）, sag 反り, lift 隅の上がり, c 瓦の色, under 軒裏の色, wall [w, d] 下の壁, raf 垂木の間, ridge 棟の太さ, gold 金の飾り } */
export function tileRoof(M, o) {
  const { w, d, rise, c = 0x4a5157, sag = 0.42, lift = Math.min(0.9, w * 0.03 + 0.2), under = 0x5b4634, th = 0.34, raf = 0.8 } = o, W = w / 2, D = d / 2, tw = (o.tw ?? Math.max(0, w - d)) / 2, td = (o.td ?? 0) / 2, tg = o.gable || 0, gh = tg ? mixN(W, tw, 1) : 0;
  const cur = (t) => rise * (t * (1 - sag) + sag * t * t), Xt = (t) => (tg ? (t < tg ? mixN(W, gh, t / tg) : gh) : mixN(W, tw, t)), Zt = (t) => mixN(D, td, t), up = (a, t) => lift * Math.abs(a) ** 4 * (1 - t) ** 3;
  // side: 0 = 前後（z）・1 = 左右（x）。s = 向き。a = 横の位置 -1..1、t = 軒 0 → 上 1
  const P = (side, s, a, t, dy = 0) => (side ? [s * Xt(t), cur(t) + up(a, t) + dy, -s * a * Zt(t)] : [s * a * Xt(t), cur(t) + up(a, t) + dy, s * Zt(t)]), nv = 6;
  for (const side of [0, 1]) for (const s of [-1, 1]) {
    const end = side && tg ? tg : 1, slope = Math.hypot(side ? W - Xt(end) : D - Zt(end), cur(end)), half = side ? D : W;
    M.sheet(8, nv, (i, j) => { const t = (j / nv) * end, a = RUN[i], q = P(side, s, a, t); return [...q, a * (side ? Zt(t) : Xt(t)) + 40, 20 - (slope * j) / nv, 0.86 + 0.2 * (j / nv)]; }, c, L.tile);
    // 軒先: 瓦の口（丸い瓦）と、軒の厚み・軒裏・垂木
    const ww = o.wall ? (side ? o.wall[0] : o.wall[1]) / 2 : (side ? W : D) - 1.4, inT = Math.max(0.02, Math.min(0.9, ((side ? W : D) - ww) / Math.max(0.2, (side ? W - Xt(end) : D - Zt(end)) / end))), low = (a, t, y) => { const q = P(side, s, a, t); return [q[0], up(a, t) + cur(t) * 0.45 + y, q[2]]; };
    for (let i = 0; i < 8; i++) { const a = RUN[i], b = RUN[i + 1], p = P(side, s, a, 0), q = P(side, s, b, 0), m = (v, y) => [v[0], v[1] - y, v[2]], u0 = a * half, u1 = b * half; M.quad([m(p, 0.16), m(q, 0.16), q, p], [[u0, 0.3], [u1, 0.3], [u1, 0.1], [u0, 0.1]], c, L.tile, 0.7); M.quad([low(a, 0.03, -th), low(b, 0.03, -th), m(q, 0.16), m(p, 0.16)], [[u0, 0.2], [u1, 0.2], [u1, 0], [u0, 0]], under, L.wall, 0.86); }
    M.sheet(8, 1, (i, j) => { const a = RUN[i], q = low(a, j ? inT : 0.03, -th); return [...q, j * (half * 0.2 + 1.2), a * half, j ? 0.5 : 0.8]; }, under, L.wood, true);
    const n = raf ? Math.max(2, Math.round((half * 2) / raf)) : 0;
    for (let k = 0; k <= n; k++) { const a = -0.985 + (1.97 * k) / n, A = low(a, 0.035, -th - 0.12), B = low(a, inT, -th - 0.12), e = 0.06, g = side ? [0, 0, e] : [e, 0, 0], pl = (v, q, y = 0) => [v[0] + g[0] * q, v[1] + y, v[2] + g[2] * q], len = Math.hypot(A[0] - B[0], A[2] - B[2]), f = side ? -s : s; M.quad([pl(A, f), pl(A, -f), pl(B, -f), pl(B, f)], [[0, 0.1], [0, 0.2], [len, 0.2], [len, 0.1]], under, L.wood, [0.86, 0.86, 0.5, 0.5]); for (const q of [-1, 1]) { const r = [pl(A, q), pl(B, q), pl(B, q, 0.13), pl(A, q, 0.13)]; M.quad(q * f > 0 ? r : [r[1], r[0], r[3], r[2]], [[0, 0.1], [len, 0.1], [len, 0.2], [0, 0.2]], under, L.wood, 0.72); } M.quad([pl(A, -f), pl(A, f), pl(A, f, 0.13), pl(A, -f, 0.13)], [[0, 0.1], [0.1, 0.1], [0.1, 0.2], [0, 0.2]], o.tip ?? under, L.wall, 1); }
    if (o.caps !== 0) { const step = o.caps || 0.42, k = Math.round((half * 2) / step); for (let i = 0; i < k; i++) { const a = -1 + (2 * (i + 0.5)) / k, q = P(side, s, a, 0); disc(M, q[0] + (side ? s * 0.03 : 0), q[1] - 0.03, q[2] + (side ? 0 : s * 0.03), side ? s : 0, side ? 0 : s, 0.12, c, L.tile); } }
  }
  // 隅の棟（下り棟）と、先の鬼瓦
  const hip = tg || 1, seg = 6; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const pts = []; for (let i = 0; i <= seg; i++) { const t = (i / seg) * hip; pts.push([sx * Xt(t), cur(t) + up(1, t) + 0.12, sz * Zt(t)]); } const e = pts[0], f = pts[1], l = Math.hypot(e[0] - f[0], e[2] - f[2]) || 1; pts.unshift([e[0] + ((e[0] - f[0]) / l) * 0.3, e[1] + 0.16, e[2] + ((e[2] - f[2]) / l) * 0.3]); M.tube(pts, pts.map((_, i) => (i ? 0.17 : 0.1)), 6, c, L.tile, { k: 0.92 }); M.box(e[0], e[1] + 0.2, e[2], 0.34, 0.5, 0.34, c, L.tile, [0, 0.785, 0]); }
  if (td > 0.01) return M;
  // 大棟
  const rw = o.ridge || 0.24 + Math.min(0.2, w * 0.008), len = (tg ? gh : tw) + (tg ? 0.1 : 0.35), y = rise, pts = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((a) => [a * len, y + 0.32 * Math.abs(a) ** 4 * rw * 2, 0]);
  M.sweep(pts, [[rw, -0.2], [rw * 0.8, rw * 1.5], [rw * 0.45, rw * 2.2], [-rw * 0.45, rw * 2.2], [-rw * 0.8, rw * 1.5], [-rw, -0.2]].reverse(), c, L.tile, { k: 0.95 });
  for (const s of [-1, 1]) { M.box(s * (len + 0.06), y + rw * 1.3, 0, 0.22, rw * 3.4, rw * 2.7, c, L.tile).box(s * (len + 0.1), y + rw * 3.1, 0, 0.2, rw * 0.9, rw * 1.3, c, L.tile); if (o.gold) M.box(s * (len + 0.19), y + rw * 1.4, 0, 0.05, rw * 1.3, rw * 1.3, 0xd8a83a, L.wall); }
  if (tg) for (const s of [-1, 1]) {   // 妻: 三角の壁・格子・破風板・懸魚
    const x = s * (gh - 0.55), z0 = Zt(tg) - 0.1, y0 = cur(tg), F = (z, yy) => [x, yy, z], hh = rise - y0, col = o.face ?? 0xeae5d8; M.quad(s > 0 ? [F(z0, y0 - 0.1), F(-z0, y0 - 0.1), F(0, rise - 0.12), F(0, rise - 0.12)] : [F(-z0, y0 - 0.1), F(z0, y0 - 0.1), F(0, rise - 0.12), F(0, rise - 0.12)], [[0, 0], [z0 * 2, 0], [z0, -hh], [z0, -hh]], col, L.wall, [0.8, 0.8, 0.6, 0.6]);
    if (hh > 0.9) { const n = Math.max(3, Math.round(z0 / 0.34)); for (let k = -n; k <= n; k++) { const z = (k / (n + 1)) * z0, h = (1 - Math.abs(z) / z0) * hh * 0.82; if (h > 0.2) M.box(x + s * 0.05, y0 + h / 2, z, 0.1, h, 0.09, o.lat ?? 0x4a3526, L.wood); } }
    for (const q of [-1, 1]) { const e = []; for (let i = 0; i <= 5; i++) { const t = mixN(tg, 1, i / 5); e.push([s * (gh + 0.04), cur(t) - 0.2, q * Zt(t)]); } M.sweep(e, [[-0.07, -0.3], [0.07, -0.3], [0.07, 0.16], [-0.07, 0.16]], o.barge ?? 0x5b4634, L.wall, { cap: [1, 0] }); }
    M.box(s * (gh + 0.1), rise - 0.62, 0, 0.12, 0.8, 0.46, o.gold ? 0xd8a83a : (o.barge ?? 0x5b4634), L.wall).box(s * (gh + 0.12), rise - 0.5, 0, 0.12, 0.3, 0.86, o.gold ? 0xd8a83a : (o.barge ?? 0x5b4634), L.wall);
    M.sheet(1, 5, (i, j) => { const t = mixN(tg, 1, j / 5); return [s * (gh - 0.6 + i * 0.6), cur(t) - 0.14, -Zt(t), i, j * 0.4, 0.6]; }, 0x5b4634, L.wood, s > 0).sheet(1, 5, (i, j) => { const t = mixN(tg, 1, j / 5); return [s * (gh - 0.6 + i * 0.6), cur(t) - 0.14, Zt(t), i, j * 0.4, 0.6]; }, 0x5b4634, L.wood, s < 0);
  }
  return M;
}
/** 千鳥破風。正面 = +z。幅 w・高さ h・奥行 dp */
export function dormer(M, { w, h, dp = 2.4, c = 0x4a5157, face = 0xeee9dd, gold = 1 }) {
  const g = (v) => h * ((1 - v) * 0.62 + 0.38 * (1 - v) ** 2), H = w / 2 + 0.35, n = 5;
  for (const q of [-1, 1]) {
    M.sheet(1, n, (i, j) => { const v = 1 - j / n, x = q * H * v; return [x, g(v) + 0.1 * v ** 4 * h, i ? 0.35 : -dp, i * dp, 20 - j * (Math.hypot(H, h) / n), 0.85 + 0.2 * (j / n)]; }, c, L.tile, q < 0);
    const e = []; for (let j = 0; j <= n; j++) { const v = 1 - j / n; e.push([q * H * v, g(v) + 0.1 * v ** 4 * h - 0.14, 0.36]); } M.sweep(e, [[-0.08, -0.26], [0.08, -0.26], [0.08, 0.14], [-0.08, 0.14]], face, L.wall, { cap: [1, 0] });
  }
  M.quad([[-w * 0.46, 0, 0], [w * 0.46, 0, 0], [0, h * 0.94, 0], [0, h * 0.94, 0]], [[0, 0], [w, 0], [w / 2, -h], [w / 2, -h]], face, L.wall, [0.85, 0.85, 0.65, 0.65]);
  const k = Math.round(w / 0.7); for (let i = -k; i <= k; i++) { const x = (i / (k + 1)) * w * 0.42, hh = (1 - Math.abs(x) / (w * 0.46)) * h * 0.62; if (hh > 0.25) M.box(x, hh / 2, 0.04, 0.09, hh, 0.08, 0x3d3128, L.wood); }
  if (gold) M.box(0, h * 0.7, 0.42, w * 0.075, h * 0.2, 0.06, 0xd8a83a, L.wall).box(0, h * 0.76, 0.43, w * 0.14, h * 0.07, 0.06, 0xd8a83a, L.wall);
  M.sweep([[0, h - 0.02, -dp], [0, h - 0.02, 0.2], [0, h + 0.06, 0.46]], [[-0.2, -0.1], [0.2, -0.1], [0.14, 0.3], [-0.14, 0.3]], c, L.tile); M.box(0, h + 0.24, 0.5, 0.44, 0.5, 0.12, c, L.tile); return M;
}
/** 切妻の瓦屋根（棟は x の向き）。w × d = 壁の大きさ、out = 軒の出 */
export function gableRoof(M, { w, d, rise, out = 0.55, c = 0x4a5157, sag = 0.18, wall = 0xe9e4d6, barge = 0x4a3a2e, caps = 0.36 }) {
  const W = w / 2 + out, D = d / 2 + out, g = (v) => rise * ((1 - v) * (1 - sag) + sag * (1 - v) ** 2) * (1 + out / (d / 2)) - (rise * out) / (d / 2) * 0.86, n = 4;
  for (const q of [-1, 1]) {
    const sl = Math.hypot(D, rise); M.sheet(2, n, (i, j) => { const v = 1 - j / n; return [q * (i - 1) * W, g(v), q * D * v, (i - 1) * W + 40, 20 - (sl * j) / n, 0.86 + 0.18 * (j / n)]; }, c, L.tile);
    M.sheet(2, 1, (i, j) => { const v = j ? d / 2 / D : 1; return [q * (i - 1) * W, g(v) - 0.16, q * D * v, j, (i - 1) * W, j ? 0.5 : 0.8]; }, 0x6b5442, L.wood, true); M.quad([[-q * W, g(1) - 0.16, q * D], [q * W, g(1) - 0.16, q * D], [q * W, g(1), q * D], [-q * W, g(1), q * D]], [[0, 0.3], [W * 2, 0.3], [W * 2, 0.12], [0, 0.12]], c, L.tile, 0.7);
    if (caps) { const k = Math.round((W * 2) / caps); for (let i = 0; i < k; i++) disc(M, -W + (2 * W * (i + 0.5)) / k, g(1) - 0.02, q * (D + 0.03), 0, q, 0.09, c, L.tile); }
    for (const s of [-1, 1]) { const e = []; for (let j = 0; j <= n; j++) { const v = 1 - j / n; e.push([s * (W - 0.04), g(v) - 0.12, q * D * v]); } M.sweep(e, [[-0.05, -0.16], [0.05, -0.16], [0.05, 0.1], [-0.05, 0.1]], barge, L.wood, { cap: [1, 0] }).tube(e.map((p) => [p[0], p[1] + 0.16, p[2]]), 0.09, 5, c, L.tile, { cap: [1, 0] }); }
  }
  for (const s of [-1, 1]) { const x = (s * w) / 2, p = [[x, 0, -d / 2], [x, 0, d / 2], [x, g(0) - 0.2, 0], [x, g(0) - 0.2, 0]]; if (s > 0) [p[0], p[1]] = [p[1], p[0]]; M.quad(p, [[0, 0], [d, 0], [d / 2, -rise], [d / 2, -rise]], wall, L.wall, [0.92, 0.92, 0.62, 0.62]); }
  M.sweep([[-W - 0.05, g(0) + 0.05, 0], [-W * 0.7, g(0), 0], [W * 0.7, g(0), 0], [W + 0.05, g(0) + 0.05, 0]], [[0.2, -0.1], [0.16, 0.24], [0.07, 0.36], [-0.07, 0.36], [-0.16, 0.24], [-0.2, -0.1]].reverse(), c, L.tile); for (const s of [-1, 1]) M.box(s * (W + 0.08), g(0) + 0.2, 0, 0.14, 0.62, 0.52, c, L.tile); return M;
}
/** かやぶき屋根（棟は x の向き）。w × d = 壁、rise = 軒から棟まで */
export function thatchRoof(M, { w, d, rise, out = 1, th = 0.75, c = 0x9a8154 }) {
  const N = 40, W = w / 2 + out, D = d / 2 + out, rl = Math.max(0.8, w / 2 - d * 0.34), prof = [[0, -0.02, 0.45], [0.86, -0.1, 0.62], [1, 0.02, 0.78], [1.02, th * 0.45, 0.95], [0.985, th * 0.86, 1.04]]; for (let i = 1; i <= 6; i++) prof.push([-i / 6, 0, 0.96 + i * 0.02]);
  const loop = (hx, hz, r, a) => { const cs = Math.cos(a), sn = Math.sin(a), k = 1 / Math.max(1e-6, (Math.abs(cs) ** r + Math.abs(sn) ** r) ** (1 / r)); return [cs * k * hx, sn * k * hz]; };
  const ring = prof.map(([q, y, k]) => { if (q >= 0) return [mixN(w / 2 - 0.1, W, q), mixN(d / 2 - 0.1, D, q), y, 7, k]; const t = -q, b = t + 0.05 * Math.sin(3.1416 * t); return [mixN(W * 0.985, rl, t), mixN(D * 0.985, 0.3, t), th * 0.86 + (rise - th * 0.5) * b, mixN(7, 3.4, t), k]; });
  let run = 0; const runs = ring.map((q, i) => (i ? (run += Math.hypot(q[1] - ring[i - 1][1], q[2] - ring[i - 1][2])) : 0));
  M.sheet(N, ring.length - 1, (i, j) => { const [hx, hz, y, r, k] = ring[j], a = -(i / N) * 6.28319, [x, z] = loop(hx, hz, r, a), wob = j > 2 && j < ring.length - 1 ? Math.sin(i * 2.1 + j * 1.7) * 0.035 : 0; return [x, y + wob, z, (i / N) * (Math.round((W + D) * 4 / 3) * 3), 30 - runs[j], k * (1 + wob)]; }, c, L.kaya);
  const y = rise + th * 0.3, R = rl + 0.5; M.sweep([[-R, y, 0], [-R * 0.4, y + 0.05, 0], [R * 0.4, y + 0.05, 0], [R, y, 0]], [[0.85, -0.55], [0.42, 0.3], [-0.42, 0.3], [-0.85, -0.55]].reverse(), 0x6e5a3e, L.bark); M.tube([[-R - 0.25, y + 0.42, 0], [R + 0.25, y + 0.42, 0]], 0.13, 7, 0x7a6242, L.bark);
  const n = Math.max(3, Math.round(R / 1.1)); for (let i = 0; i <= n; i++) { const x = -R + 0.4 + ((R * 2 - 0.8) * i) / n; for (const s of [-1, 1]) M.tube([[x, y + 0.85, -s * 0.4], [x, y - 0.55, s * 1.02]], 0.075, 5, 0x6b553a, L.bark); } return M;
}
