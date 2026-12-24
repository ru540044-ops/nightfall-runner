// 車の形に足す部品（純ロジック）: 丸いライト・羽根・荷台・格子・予備のタイヤ・いす など
import { KIND, wheel } from './body.js';

/** 丸いかたまり。sq が小さいほど四角い */
export function lump(M, x, y, z, rx, ry, rz, c, l, { na = 12, nb = 8, sq = 1 } = {}) { const f = (v) => Math.sign(v) * Math.abs(v) ** sq; return M.sheet(na, nb, (i, j) => { const a = (i / na) * 6.28319, b = (j / nb - 0.5) * 3.14159; return [x + f(Math.cos(a)) * f(Math.cos(b)) * rx, y + f(Math.sin(a)) * f(Math.cos(b)) * ry, z + f(Math.sin(b)) * rz, 0, 0, 0.8 + 0.2 * Math.sin(a)]; }, c, l, false); }
/** 前（dir 1）か後ろ（dir -1）を向いた、丸いライト。わくつき */
export function lampRound(M, x, y, z, r, { c = 0xf4f8ff, l = KIND.head, dir = 1, rim = 0xc8ccd0, d = 0.35, n = 16 } = {}) {
  M.sheet(n, 3, (i, j) => { const a = (i / n) * 6.28319, b = (j / 3) * 1.5708; return [x + Math.cos(a) * r * Math.cos(b), y + Math.sin(a) * r * Math.cos(b), z + dir * Math.sin(b) * r * d, 0, 0, 1]; }, c, l, dir < 0);
  if (rim) M.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 6.28319; return [x + Math.cos(a) * r * 1.06, y + Math.sin(a) * r * 1.06, z]; }), r * 0.13, 5, rim, KIND.chrome);
}
/** 後ろの羽根。w = 半分の幅、c = 前後の長さの半分 */
export function wingOf(M, { y, z, w, c = 0.14, color = 0x0c0d0f, l = KIND.second, bow = 0.03, feet = 0.55, drop = 0.2, fine = true }) {
  M.sheet(fine ? 12 : 4, 6, (i, j) => { const n = fine ? 12 : 4, x = (i / n) * 2 - 1, a = (j / 6) * 6.28319; return [x * w, y - bow * x * x + Math.sin(a) * 0.014 + Math.cos(a) * 0.022, z + Math.cos(a) * c, 0, 0, 1]; }, color, l, true);
  for (const s of [1, -1]) { M.box(s * w, y - bow - 0.05, z, 0.018, 0.13, c * 2.1, color, l); if (fine) M.box(s * w * feet, y - drop / 2 - 0.01, z + 0.02, 0.025, drop, c * 1.1, color, l); }
}
/** たての格子（前の口）。w = 口の広さ（0..1 = 車の幅に対して）、n = 片側の本数（0 = わくだけ） */
export function bars(M, { at, across }, { w = 0.6, v0 = 1.6, v1 = 3.4, n = 7, c = 0xd2d6da, r = 0.008 }) {
  for (let i = -n; n && i <= n; i++) { const u = across((Math.abs(i) / n) * w), s = i < 0 ? -1 : 1; M.tube([at(u, v0, s, 0.014), at(u, (v0 + v1) / 2, s, 0.02), at(u, v1, s, 0.014)], r, 4, c, KIND.chrome); }
  for (const v of [v0, v1]) M.tube(Array.from({ length: 13 }, (_, i) => { const u = (i / 12) * 2 - 1; return at(across(Math.abs(u) * w), v, u < 0 ? -1 : 1, 0.016); }), r * 1.7, 5, c, KIND.chrome); if (!n) for (const s of [1, -1]) M.tube([at(across(w), v0, s, 0.016), at(across(w), v1, s, 0.016)], r * 1.7, 5, c, KIND.chrome);
}
/** 車輪と車輪の間の、すその線 */
export const sideLine = (M, { at, ringOf, o }, y, r = 0.014, c = 0xd2d6da, l = KIND.chrome) => { for (const s of [1, -1]) M.tube(Array.from({ length: 9 }, (_, i) => { const a = o.front - o.R * 1.35, b = o.rear + o.R * 1.35, p = at(ringOf(a + ((b - a) * i) / 8), 1.6, s, 0.016); return [p[0], y, p[2]]; }), r, 5, c, l); };
/** 鼻先の丸みにそった、うすい前の羽根。y = 高さ、w = 前へ出る長さ */
export function lip(M, { at, nose }, { y = 0.12, w = 0.09, c = 0x101113, end = 0.95 } = {}) { const P = (u, o) => { const p = at(Math.abs(u) * nose * end, 0.35, u < 0 ? -1 : 1, 0.012 + o); return [p[0], p[2]]; }; for (const [dy, f] of [[0.014, 1], [0, -1]]) M.sheet(20, 1, (i, j) => { const u = ((i / 20) * 2 - 1) * f, q = P(u, j ? w : -0.05); return [q[0], y + dy, q[1], 0, 0, 0.8]; }, c, KIND.second, false); M.tube(Array.from({ length: 21 }, (_, i) => { const u = (i / 20) * 2 - 1, q = P(u, w); return [q[0], y + 0.007, q[1]]; }), 0.009, 4, c, KIND.second); }
/** 横の空気の口: 前 z0 で低い [下, 上]、後ろ z1 で高い [下, 上] */
export const vent = ({ skin, at, ringOf }, z0, z1, a, b, c = 0x0a0b0c, l = KIND.dark) => { for (const s of [1, -1]) skin(5, 3, (i, j) => { const lo = a[0] + (b[0] - a[0]) * i, hi = a[1] + (b[1] - a[1]) * i; return at(ringOf(z0 + (z1 - z0) * i), lo + (hi - lo) * j, s, 0.011); }, c, l); };
/** 後ろの顔: 荷室のふたの線・下の黒い所・ライトの間の帯 */
export function rearOf(X, { seam = 2, low = 0.9, band = null, bc = 0x0c0d0f, bl = KIND.dark, w = 0.6, emblem = 0xd2d6da } = {}) { const { patch, across, end } = X, q = (u) => end - across(u); if (seam) { patch(end, q(0.9), seam, seam + 0.07, 0x050606, KIND.dark, 0.004, 8, 1); patch(q(0.9), q(0.9) - 0.12, seam, 5.4, 0x050606, KIND.dark, 0.004, 1, 4); } if (low) patch(end, q(0.94), 0.1, low, 0x101214, KIND.matte, 0.008, 8, 2); if (band) patch(end, q(w), band[0], band[1], bc, bl, 0.009, 6, 2); if (emblem) patch(end, q(0.06), 4.5, 4.85, emblem, KIND.chrome, 0.014, 2, 1); }
/** 前か後ろのバンパー（太い筒） */
export function bumper(M, z, y, w, { r = 0.06, c = 0xc8ccd0, l = KIND.chrome, turn = 0.16 } = {}) { const d = Math.sign(z); M.tube([[-w, y, z - d * turn], [-w * 0.86, y, z - d * 0.02], [0, y, z + d * 0.02], [w * 0.86, y, z - d * 0.02], [w, y, z - d * turn]], r, 8, c, l); }
/** 後ろに付けた予備のタイヤ */
export function spare(M, y, z, R, fine) { const n = fine ? 18 : 8, P = [[0.02, R * 0.3], [0.02, R * 0.6], [0.09, R * 0.68], [0.1, R * 0.9], [0.06, R], [-0.1, R]]; M.sheet(n, P.length - 1, (i, j) => { const a = (i / n) * 6.28319; return [Math.cos(a) * P[j][1], y + Math.sin(a) * P[j][1], z - P[j][0], 0, 0, 1]; }, 0x141516, KIND.rubber, true); M.sheet(n, 1, (i, j) => { const a = (i / n) * 6.28319, r = R * 0.6 * (1 - j); return [Math.cos(a) * r, y + Math.sin(a) * r, z - 0.05, 0, 0, 1]; }, 0xb4b8bc, KIND.rim, true); }
/** 屋根の無い車の中: 床・ドアの内側・計器の台・いす・ハンドル・前の窓わく */
export function inside(M, { cab, curve, o, fine }, { seat = 0xa86a3c, dash = 0x1c1d20, rows = 1 } = {}) {
  const [zf, zb, y0] = o.open, [cz0, cz1] = o.cab, W = o.W, side = o.hand || 1, K = KIND, mid = (zf + zb) / 2, len = zf - zb, top = (z) => curve(z);
  M.box(0, y0 + 0.02, mid, W * 1.56, 0.03, len - 0.02, 0x1a1b1d, K.dark); for (const s of [1, -1]) M.box(s * W * 0.785, (y0 + top(mid)) / 2, mid, 0.05, top(mid) - y0 - 0.05, len - 0.06, seat, K.matte); M.box(0, (y0 + top(zf)) / 2, zf - 0.03, W * 1.56, top(zf) - y0, 0.05, dash, K.matte).box(0, (y0 + top(zb)) / 2, zb + 0.03, W * 1.56, top(zb) - y0, 0.05, dash, K.matte);
  const q = fine ? { na: 12, nb: 7, sq: 0.55 } : { na: 5, nb: 3, sq: 0.6 }; lump(M, 0, top(zf) - 0.03, zf - 0.17, W * 0.77, 0.09, 0.2, dash, K.matte, q);
  for (let k = 0; k < rows; k++) for (const s of [1, -1]) { const z = zf - 1.02 - k * 0.8; if (fine) lump(M, s * W * 0.42, y0 + 0.17, z, W * 0.29, 0.1, 0.27, seat, K.matte, q); M.at2(s * W * 0.42, y0 + 0.5, z - 0.3, () => lump(M, 0, 0, 0, W * 0.28, 0.34, 0.085, seat, K.matte, q)); if (fine) lump(M, s * W * 0.42, y0 + 0.9, z - 0.32, 0.13, 0.085, 0.06, seat, K.matte, q); }
  if (fine) { const x = side * W * 0.42, y = top(zf) - 0.01, z = zf - 0.46, R = Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * 6.28319; return [x + Math.cos(a) * 0.175, y + Math.sin(a) * 0.165, z + Math.sin(a) * 0.07]; }); M.tube(R, 0.014, 6, 0x141517, K.matte); M.tube([[x, y, z], [x, y - 0.04, z + 0.2]], 0.024, 6, 0x141517, K.matte); for (const a of [0, 3.14159, -1.5708]) M.tube([[x, y, z], [x + Math.cos(a) * 0.17, y + Math.sin(a) * 0.16, z + Math.sin(a) * 0.068]], 0.012, 5, 0xa8acb0, K.chrome); M.box(0, y0 + 0.2, mid + 0.1, 0.16, 0.24, 0.8, dash, K.matte); }
  // 前の窓わくと、ドアの上のふち
  const A = (s) => Array.from({ length: 7 }, (_, i) => { const p = cab(cz0 - 0.02 + ((cz1 - cz0) * i) / 6, 2, s, 0); return p; }), L = A(1), Q = A(-1), T = [L[6], [L[6][0] * 0.5, L[6][1] + 0.018, L[6][2]], [Q[6][0] * 0.5, Q[6][1] + 0.018, Q[6][2]], Q[6]]; for (const p of [L, Q, T]) M.tube(p, 0.021, fine ? 6 : 4, 0xc8ccd0, K.chrome); if (fine) lump(M, 0, L[6][1] - 0.07, L[6][2] - 0.02, 0.1, 0.03, 0.012, 0x9fb4c0, K.chrome, { na: 8, nb: 4 });
  if (fine) for (const s of [1, -1]) M.tube(Array.from({ length: 9 }, (_, i) => { const z = zf - (len * i) / 8; return [s * W * 0.835, top(z) + 0.006, z]; }), 0.017, 5, 0x17181a, K.matte); if (fine) M.tube([[W * 0.835, top(zb) + 0.006, zb], [0, top(zb) + 0.03, zb - 0.02], [-W * 0.835, top(zb) + 0.006, zb]], 0.02, 5, 0x17181a, K.matte);
  // たたんだ幌
  lump(M, 0, top(zb) + 0.04, zb - 0.2, W * 0.74, 0.075, 0.2, 0x2a2420, K.matte, q);
}
export { wheel };
