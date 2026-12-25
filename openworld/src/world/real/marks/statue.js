// 自由の女神（純ロジック。形だけ）: 石の台の上に、緑青の像。台の上が y = 47、たいまつの先が 93 m。正面は +z
import { fill } from '../poly.js';
import { L, curve } from './kit.js';

const SKIN = 0x9cc4b4, DARK = 0x6f9f8f, STONE = 0xc9b48e, TOP = 47, N = (v) => { const l = Math.hypot(...v) || 1; return v.map((k) => k / l); };
/** 体の太さ [高さ, 横の半径, 前後の半径, ひだの深さ] */
const RX = curve([[0, 6.3], [2, 5.7], [8, 5.2], [14, 4.8], [19, 4.35], [23, 4.35], [26.4, 4.5], [28.2, 3.2], [29.4, 1.6]]), RZ = curve([[0, 5.9], [2, 5.3], [8, 4.7], [14, 4.2], [19, 3.7], [23, 3.4], [26.4, 2.7], [28.2, 2.2], [29.4, 1.5]]), FOLD = curve([[0, 0.1], [10, 0.085], [19, 0.05], [25, 0.035], [29.4, 0.01]]);
export function liberty(K, near) {
  const { M } = K, sides = near ? 56 : 20; K.flood(true, 0xfff0d8);
  // 星の形のとりで（11 の角）と、台
  const star = (R, r) => Array.from({ length: 44 }, (_, i) => { const k = i >> 1, a = (k / 22) * 6.28319, q = k % 2 ? r : R; return i % 2 ? -Math.cos(a) * q : Math.sin(a) * q; }), P0 = star(50, 36.5), P1 = star(48.8, 35.6); for (let i = 0; i < 22; i++) { const j = (i + 1) % 22, w = Math.hypot(P0[j * 2] - P0[i * 2], P0[j * 2 + 1] - P0[i * 2 + 1]), F = (p, a, q, b) => M.quad([[p[j * 2], a, p[j * 2 + 1]], [p[i * 2], a, p[i * 2 + 1]], [q[i * 2], b, q[i * 2 + 1]], [q[j * 2], b, q[j * 2 + 1]]], [[0, -a], [w, -a], [w, -b], [0, -b]], 0xa8a295, L.mikage); F(P0, -4, P1, 9); F(P1, 9, star(49.6, 36.2), 9.2); F(star(49.6, 36.2), 9.2, star(49.4, 36), 10); } K.S.top(fill([star(49.4, 36)]), 10, 0x8f9a72, L.mikage);
  for (const [w, a, b] of [[27.4, 10, 14.4], [21, 14.4, 18.4]]) K.block(0, a, 0, w, b - a, w, STONE, L.mikage);
  const sq = (T, c = STONE, l = L.mikage) => M.lathe(T.map(([r, y]) => [r * Math.SQRT2, y]), 4, c, l, { turn: 0.5 }); sq([[9.8, 18.4], [9.6, 25.4], [10.2, 25.8], [10.2, 26.8], [8.6, 27], [7.7, 40.6], [8.9, 41.4], [8.9, 42.6], [7.9, 42.8], [7.9, 45.6], [8.7, 46], [8.7, TOP], [0, TOP]]);
  for (let s = 0; s < 4; s++) { const a = (s * Math.PI) / 2; M.at(0, 0, 0, a); for (const x of [-4.4, -1.5, 1.5, 4.4]) { M.box(x, 33.6, 7.95, 0.9, 11, 0.8, STONE, L.mikage); if (x < 4) M.box(x + 1.46, 34, 8.02, 1.7, 9, 0.12, 0x3a3226, L.flat); } if (near) for (let i = -4; i <= 4; i++) M.box(i * 1.9, 20.6, 9.86, 1.15, 1.15, 0.3, 0xa8946c, L.mikage); } M.at(0, TOP, 0);
  // 衣: 右ひざを少し前へ。ひだは下ほど深い
  const H = near ? 34 : 14, body = (i, j) => { const y = (29.4 * j) / H, a = (i / sides) * 6.28319, s = Math.sin(a), c = Math.cos(a), d = FOLD(y), f = 1 + d * Math.sin(a * 11 + y * 0.12 + Math.sin(a * 2) * 1.4) + d * 0.6 * Math.sin(a * 19 - y * 0.2), knee = Math.exp(-(((y - 10) / 5) ** 2)) * Math.max(0, Math.cos(a + 0.45)) ** 6 * 1.1, k = 0.78 + 0.32 * (f - 1 + d * 1.6) / (d * 3.2 + 1e-3); return [s * (RX(y) * f + knee), y, c * (RZ(y) * f + knee), i * 0.6, -y, Math.max(0.62, Math.min(1.12, k))]; }; M.sheet(sides, H, body, SKIN, L.flat);
  // 肩からななめに掛けた布
  M.sheet(near ? 20 : 8, near ? 26 : 10, (i, j) => { const u = i / (near ? 20 : 8), v = j / (near ? 26 : 10), a = -1.9 + u * 3.7, y = 27.2 - v * (7 + 9 * u) - 1.2 * Math.sin(u * 3.1), g = 1.07 + 0.022 * Math.sin(v * 17 + u * 9) + 0.045 * v; return [Math.sin(a) * RX(y) * g, y, Math.cos(a) * RZ(y) * g, u * 9, v * 12, 0.92 + 0.12 * Math.sin(v * 17 + u * 9)]; }, SKIN, L.flat, true);
  // 右腕とたいまつ（上げた手）
  const n = near ? 14 : 7, tube = (P, r, c = SKIN) => M.tube(P, r, n, c, L.flat, { cap: [1, 1] }); tube([[-2.6, 25.4, 0.1], [-4.6, 28, 0.2], [-5.4, 31.4, 0.4], [-5.3, 33.4, 0.6]], [2.3, 2.1, 1.75, 1.5]); tube([[-5.3, 32.6, 0.6], [-5.1, 35.4, 0.9], [-4.8, 38.4, 1.1]], [0.98, 0.86, 0.66]); K.M.at(-4.8, TOP + 39, 1.1); K.M.lathe([[0.2, -1.4], [0.62, -0.6], [0.7, 0.4], [0.5, 1.2]], n, SKIN, L.flat, { flat: false });
  K.M.lathe([[0.18, -2.6], [0.34, -1.6], [0.36, 0.6], [0.7, 1.3], [1.75, 1.9], [1.75, 2.15]], n, DARK, L.flat, { flat: false }); K.M.lathe([[1.7, 2.15], [1.7, 2.9], [1.56, 2.9]], n, SKIN, L.flat, { flat: false }); K.M.lathe([[0.9, 2.1], [0.95, 3.2], [0.2, 3.3]], n, DARK, L.flat, { flat: false });
  K.flood(false); K.M.sheet(near ? 14 : 7, near ? 8 : 4, (i, j) => { const N0 = near ? 14 : 7, N1 = near ? 8 : 4, v = j / N1, a = (i / N0) * 6.28319, r = Math.sin(Math.min(1, v * 1.12 + 0.18) * 3.0) * 1.16 * (1 + 0.14 * Math.sin(a * 5 + v * 5)); return [Math.sin(a) * Math.max(0.02, r), 3.2 + v * 3.8, Math.cos(a) * Math.max(0.02, r), i, j]; }, 0xf2c34a, L.lamp); K.flood(true, 0xfff0d8);
  // 左腕と、板
  M.at(0, TOP, 0); tube([[2.6, 25.2, 0.1], [4.7, 22.6, 0.2], [5.4, 19.8, 0.8]], [2.2, 2, 1.7]); tube([[5.4, 20, 0.7], [5.3, 20, 2.6], [4.7, 20.4, 4]], [1.7, 1.2, 0.62]); const R = [-0.24, 0.5, -0.1]; M.box(5.3, 23.2, 3.5, 4.1, 7.2, 0.62, SKIN, L.flat, R); if (near) M.box(5.42, 23.24, 3.76, 3.5, 6.5, 0.3, DARK, L.flat, R);
  // 首・頭・髪・冠
  M.lathe([[1.62, 28.6], [1.28, 29.8], [1.3, 31]], n, SKIN, L.flat, { flat: false }); const hn = near ? 20 : 10; M.sheet(hn, hn / 2, (i, j) => { const a = (i / hn) * 6.28319, t = -Math.PI / 2 + (j / (hn / 2)) * Math.PI, c = Math.cos(t), y = Math.sin(t), jaw = y < 0 ? 1 - 0.2 * y * y : 1; return [Math.sin(a) * c * 1.86 * jaw, 32.6 + y * 2.75, Math.cos(a) * c * 2.12 * jaw + (y < -0.3 ? 0.18 : 0), i, j]; }, SKIN, L.flat);
  if (near) { M.box(0, 32.3, 2.2, 0.46, 1.25, 0.62, SKIN, L.flat, [-0.16, 0, 0]).box(0, 31.15, 2.02, 0.9, 0.2, 0.24, DARK, L.flat).box(0, 30.92, 2, 0.76, 0.18, 0.22, SKIN, L.flat); for (const s of [-1, 1]) M.box(s * 0.72, 32.72, 1.92, 0.62, 0.22, 0.16, DARK, L.flat).box(s * 0.74, 33.08, 1.98, 0.86, 0.16, 0.24, SKIN, L.flat); }
  M.sheet(hn, 6, (i, j) => { const a = 1.0 + (i / hn) * 4.28, t = -0.55 + (j / 6) * 2.0, c = Math.cos(t), w = 1 + 0.05 * Math.sin(i * 2.4 + j); return [Math.sin(a) * c * 2.14 * w, 32.7 + Math.sin(t) * 2.95, Math.cos(a) * c * 2.4 * w, i, j, 0.9 + 0.12 * Math.sin(i * 2.4)]; }, SKIN, L.flat); K.ball(0, TOP + 32.2, -2.6, 1.05, SKIN, L.flat); M.at(0, TOP, 0);
  M.lathe([[2.3, 33.9], [2.72, 34.1], [2.6, 35.1], [2.2, 35.2]], hn, SKIN, L.flat, { flat: false }); K.flood(false); if (near) M.lathe([[2.68, 34.3], [2.66, 34.85]], hn, 0xffe2a0, L.lamp, { flat: false }); K.flood(true, 0xfff0d8);
  for (let i = 0; i < 7; i++) { const a = -1.35 + (i / 6) * 2.7, d = N([Math.sin(a), 0.62, Math.cos(a) * 0.55]), o = [Math.sin(a) * 2.4, 35, Math.cos(a) * 1.5], e = o.map((v, k) => v + d[k] * 3.7); M.tube([o, e], [0.42, 0.06], 5, SKIN, L.flat, { cap: [0, 0] }); }
  M.at(0, 0, 0); K.flood(false);
}
