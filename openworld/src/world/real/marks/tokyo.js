// 東京の大きな建物（純ロジック。形だけ）: 東京駅・国会議事堂・東京ドーム・国立競技場・武道館・銀座の時計塔・ハチ公。正面は +z
import { L, rect, round } from './kit.js';

const BRICK = 0xa8543a, BAND = 0xe9e3d6, SLATE = 0x3f454b, COPPER = 0x5f7f70;
/** 角の丸い四角（a × b）の輪。p が大きいほど四角い */
const squircle = (a, b, p, n, k = 1) => Array.from({ length: n * 2 }, (_, i) => { const t = ((i >> 1) / n) * 6.28319, c = Math.cos(t), s = Math.sin(t), r = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p); return i % 2 ? -c * r * b * k : s * r * a * k; });
/** 輪 A から輪 B への面（A が下か外） */
function band(K, A, ya, B, yb, c, l, k = 1) { const n = A.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, y = (v, q) => (typeof v === 'number' ? v : v[q]), w = Math.hypot(A[j * 2] - A[i * 2], A[j * 2 + 1] - A[i * 2 + 1]), h = Math.hypot(B[i * 2] - A[i * 2], B[i * 2 + 1] - A[i * 2 + 1], y(yb, i) - y(ya, i)); K.M.quad([[A[j * 2], y(ya, j), A[j * 2 + 1]], [A[i * 2], y(ya, i), A[i * 2 + 1]], [B[i * 2], y(yb, i), B[i * 2 + 1]], [B[j * 2], y(yb, j), B[j * 2 + 1]]], [[i * w, 0], [i * w + w, 0], [i * w + w, -h], [i * w, -h]], c, l, k); } }
/** レンガの翼 1 つ: 3 階建てに、黒い屋根と白い帯 */
function wing(K, x, z, w, d, near, h = 16.6, rise = 5.2) {
  const r = rect(w, d, x, z); K.walls(r, 0, h, 'tenement', BRICK, { seed: 11 }); for (const [y, t, o] of [[0, 1.2, 0.3], [5.1, 0.55, 0.16], [10.6, 0.4, 0.14], [h - 0.7, 1.1, 0.6]]) K.block(x, y, z, w + o * 2, t, d + o * 2, BAND, L.granite);
  const a = w / 2 + 0.4, b = d / 2 + 0.4, i = 3, y = h + 0.4, T = y + rise, C = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]], E = [[x - a + i, T, z + b - i], [x + a - i, T, z + b - i], [x + a - i, T, z - b + i], [x - a + i, T, z - b + i]]; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, W = k % 2 ? d : w; K.M.quad([C[k], C[j], E[j], E[k]], [[0, 0], [W, 0], [W - i, -rise], [i, -rise]], SLATE, L.shingle); } K.M.quad(E, [[0, 0], [w, 0], [w, d], [0, d]], 0x6f7a78, L.metal);
  if (near) for (let q = 1; q < Math.floor(w / 7); q++) for (const s of [-1, 1]) { const u = x - w / 2 + (q * w) / Math.floor(w / 7), v = z + s * (b - 1.3); K.block(u, y, v, 1.9, 2.3, 1.8, BAND, L.granite); K.M.at(u, y, z + s * (b - 0.36), s > 0 ? 0 : Math.PI); K.lunette(0, 0.3, 0.02, 1.1, 1, 0x3a4a54, L.window, 6); K.M.at(0, 0, 0); }
}
/** 八角のドーム */
function dome(K, x, z, near) {
  const { M } = K; wing(K, x, z, 31, 31, near, 17.4, 2.4); M.at(x, 0, z); const o = { turn: 0.5 }; M.lathe([[13.6, 19], [13.6, 24.4]], 8, BRICK, L.brick, o).lathe([[14.2, 24.4], [14.2, 25.6], [13.4, 25.8]], 8, BAND, L.granite, o).lathe([[13.4, 25.6], [12.9, 28.4], [11.4, 31.4], [8.8, 34], [5.4, 35.8], [3.4, 36.3]], 8, SLATE, L.shingle, o).lathe([[3.6, 36.2], [3.6, 36.9], [2.9, 37], [2.9, 39.4], [3.5, 39.6], [3.4, 40], [2.4, 41.4], [0.9, 42.4], [0.2, 45.4]], 8, 0x8a9a92, L.metal, o);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; M.at(x, 0, z, a); K.lunette(0, 20.2, 12.66, 4.2, 1.6, 0x51626c, L.window, near ? 8 : 4); if (near) { M.box(0, 27, 12.6, 3.4, 3, 1.8, BAND, L.granite); M.at2(0, 0, 0.94, () => K.lunette(0, 26, 12.6, 1.9, 1, 0x3a4a54, L.window, 6)); for (const s of [-1, 1]) M.box(s * 4.9, 21.8, 12.6, 0.8, 5.4, 0.6, BAND, L.granite); } } M.at(0, 0, 0);
  K.lunette(x, 4.6, z + 15.56, 7.4, 6.6, 0x51626c, L.window, near ? 12 : 6); for (const s of [-1, 1]) K.column(x + s * 4.5, 1, z + 15.9, 0.55, 12.4, BAND, L.granite, near ? 10 : 6); K.block(x, 13.6, z + 15.8, 11, 1.2, 1.2, BAND, L.granite); K.block(x, 4, z + 17.4, 12, 0.5, 4, 0x6d7a78, L.metal);
}
export function tokyoStation(K, near) {
  K.flood(true, 0xffd9a8); for (const s of [-1, 1]) { wing(K, s * 47, 0, 64, 22, near); wing(K, s * 121, -1, 24, 20, near, 16.6, 4); dome(K, s * 94, 1.5, near); for (const x of [27, 45]) { wing(K, s * x, 2, 9, 24, near, 18.4, 3.4); } }
  wing(K, 0, 1, 32, 28, near, 19.6, 6); K.block(0, 0, 15.4, 12, 7.4, 1.6, BAND, L.granite); K.block(0, 7.4, 15.4, 13, 0.8, 2.6, BAND, L.granite); K.lunette(0, 0.4, 16.24, 5, 4, 0x51626c, L.window, 8); K.arch(0, 19.4, 14.4, 13, 7, 1.4, 5, 2.4, BRICK, L.brick, near ? 12 : 6); K.block(0, 26.4, 14.4, 14, 0.7, 2, BAND, L.granite); K.flood(false);
}
export const stationSolids = () => [[rect(264, 24, 0, 0), -4, 21], ...[-94, 94].map((x) => [rect(31, 31, x, 1.5), -4, 36])];

const GRAN = 0xd6cab2;
export function diet(K, near) {
  const { M } = K; K.flood(true, 0xffe6c0); const W = (x, z, w, d, h, door = null) => { const r = rect(w, d, x, z); K.walls(r, 1.6, h, 'prewar', GRAN, { seed: 21, door }).roof(r, h, 0x9a958a); K.block(x, h - 0.4, z, w + 1.2, 1, d + 1.2, 0xe2d7c1, L.granite); if (near) K.block(x, h * 0.62, z, w + 0.5, 0.5, d + 0.5, 0xe2d7c1, L.granite); };
  K.block(0, -3, 0, 210, 4.8, 92, 0xb5ab98, L.mikage); for (const s of [-1, 1]) { W(s * 60, 34, 86, 20, 19.4); W(s * 60, -34, 86, 20, 19.4); W(s * 94, 0, 18, 50, 19.4); W(s * 92, 34, 24, 23, 21); W(s * 92, -34, 24, 23, 21); W(s * 56, 0, 34, 34, 21.6); }
  W(0, 0, 38, 90, 24); W(0, 20, 30, 52, 27.6); K.block(0, 1.6, 48, 30, 2.4, 10, 0xb5ab98, L.mikage); for (let i = 0; i < 8; i++) K.block(0, 0, 53.2 + i * 0.5, 26, 3.6 - i * 0.45, 0.52, 0xc4baa6, L.mikage); for (let i = 0; i < 6; i++) K.column(-10.5 + i * 4.2, 4, 47.4, 0.95, 14.6, 0xe0d5bf, L.granite, near ? 14 : 6); K.block(0, 18.6, 47, 27, 3.2, 5, 0xe0d5bf, L.granite); for (let i = 0; i < 5; i++) K.M.box(-8.4 + i * 4.2, 11, 45.2, 2.6, 12, 0.2, 0x3a3f44, L.window);
  const sq = (T, l = L.granite) => M.lathe(T.map(([r, y]) => [r * Math.SQRT2, y]), 4, GRAN, l, { turn: 0.5 }); const r = rect(24, 24); K.walls(r, 24, 41, 'fins', GRAN, { seed: 4 }); sq([[12.6, 40.6], [12.6, 42], [11.4, 42]]); sq([[11.2, 42], [11.2, 46.4], [10.4, 46.6]]); for (let s = 0; s < 4; s++) { M.at(0, 0, 0, (s * Math.PI) / 2); for (let i = 0; i < 6; i++) M.box(-7.5 + i * 3, 33, 12.2, 0.9, 14, 0.7, 0xe2d7c1, L.granite); } M.at(0, 0, 0);
  const n = near ? 11 : 6; for (let i = 0; i < n; i++) { const a = 10.4 - (6.6 * i) / n, h = 10.4 / n; K.block(0, 46.4 + i * h, 0, a * 2, h, a * 2, i % 2 ? 0xd0c4ac : GRAN, L.granite); } for (const p of [-1, 1]) for (const q of [-1, 1]) K.column(p * 2.7, 56.8, q * 2.7, 0.55, 4.6, 0xe0d5bf, L.granite, 8); K.block(0, 56.8, 0, 3.4, 4.6, 3.4, 0x6a6252, L.granite); sq([[3.7, 61.2], [3.7, 62.2], [0.05, 65.45]]); K.flood(false);
}
export const dietSolids = () => [[rect(206, 88), -3, 21], [rect(26, 60, 0, 18), 0, 28], [rect(24, 24), 24, 58]];

export function tokyoDome(K, near) {
  const { M } = K, n = near ? 72 : 32, m = near ? 22 : 9, A = 100, p = 2.9; K.flood(true, 0xf4f8ff); const R = squircle(A, A, p, n), low = squircle(A, A, p, n, 0.965); K.walls(low, -3, 17, 'ribbon', 0xe4e6e4, { door: 1, seed: 3 }); band(K, low, 16.6, R, 18.4, 0xf0f1ee, L.paint); band(K, R, 18.4, R, 21, 0xf0f1ee, L.paint);
  M.sheet(n, m, (i, j) => { const t = (i / n) * 6.28319, c = Math.cos(t), s = Math.sin(t), q = 1 - j / m, r = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p) * A * q, x = s * r, z = -c * r, y = 21 + 35 * (1 - q ** 2.15), u = near ? 0.42 * Math.abs(Math.sin((x * Math.PI) / 8.4) * Math.sin((z * Math.PI) / 8.4)) : 0; return [x, y + u * 2.4 * (1 - q * 0.4), z, x, z, near ? 0.9 + u * 0.26 : 1]; }, 0xf6f6f3, L.flat, true); K.flood(false);
}
export const domeSolids = () => [[squircle(100, 100, 2.9, 24), -4, 21], [squircle(100, 100, 2.9, 20, 0.7), 21, 40]];

export function stadium(K, near) {
  const n = near ? 80 : 32, a = 172, b = 127, q = (k) => squircle(a, b, 2.3, n, k), WOOD = 0xb08d62; K.flood(true, 0xffe2b8);
  K.walls(q(0.93), -3, 33, 'glass', 0x707a7c, { door: 2, seed: 8 }); for (const [y, k] of [[9, 1], [17, 0.985], [25, 0.97], [33, 0.96]]) { band(K, q(0.92), y - 0.6, q(k), y - 0.2, WOOD, L.ita); band(K, q(k), y - 0.2, q(k), y + 1.2, 0xd8d6cc, L.concrete); band(K, q(k), y + 1.2, q(0.92), y + 1.3, y < 30 ? 0x5a7a3c : 0xc8c8c2, y < 30 ? L.flat : L.concrete); }
  if (near) for (let i = 0; i < n; i++) { const p = q(0.955); for (const y of [0, 10.2, 18.2, 26.2]) K.bar([p[i * 2], y, p[i * 2 + 1]], [p[i * 2], y + 6.6, p[i * 2 + 1]], 0.5, WOOD, L.ita, 1); }
  band(K, q(1.0), 36.4, q(0.985), 38, 0xdfe2e0, L.metal); band(K, q(0.985), 38, q(0.76), 47.4, 0xdfe2e0, L.metal); band(K, q(0.76), 47.4, q(0.54), 44.6, 0xb8c8ce, L.metal); band(K, q(0.54), 44.6, q(0.54), 43.8, 0xdfe2e0, L.metal); band(K, q(0.54), 43.8, q(1.0), 35.6, WOOD, L.ita, 0.8); band(K, q(0.9), 34, q(0.72), 21, 0xc4b89e, L.flat); band(K, q(0.72), 20, q(0.52), 4, 0x9fae8a, L.flat); band(K, q(0.52), 4, q(0.5), 1.4, 0x5a5f62, L.concrete); band(K, q(0.5), 1.4, q(0.42), 1.42, 0xa8492f, L.flat); K.M.sheet(1, 1, (i, j) => [(i ? 1 : -1) * 53, 1.5, (j ? -1 : 1) * 34, i * 106, j * 68], 0x4f8a3a, L.flat); band(K, q(0.42), 1.42, q(0.01), 1.42, 0x5f8f48, L.flat); K.flood(false);
}
export const stadiumSolids = () => [[squircle(172, 127, 2.3, 28), -4, 40]];

export function budokan(K, near) {
  const { M } = K, o = { turn: 0.5 }; K.flood(true, 0xffe2b8); K.walls(round(8, 47, 0.5), -3, 13.4, 'hall', 0xe6e4dc, { door: 2, seed: 6 }); if (near) for (let i = 0; i < 8; i++) { M.at(0, 0, 0, (i * Math.PI) / 4); for (let k = -4; k <= 4; k++) M.box(k * 4.2, 6.6, 44.6, 0.8, 13.6, 1.8, 0xe6e4dc, L.concrete); } M.at(0, 0, 0);
  M.lathe([[46, 13], [55.6, 14.4]], 8, 0xd8d2c4, L.concrete, o).lathe([[56.4, 14], [56.6, 15.4], [50, 16.6], [42, 18.9], [34, 22], [26, 25.9], [18, 30.6], [11, 35.6], [5.4, 40.2], [4.4, 40.4]], 8, COPPER, L.kawara, o).lathe([[5.2, 40], [5.2, 41.2], [3, 41.6]], 8, 0x4a5a52, L.metal, o); M.lathe([[1.6, 41], [2.6, 42.2], [2.9, 43.6], [2.3, 45.2], [1, 46.4], [0.1, 48]], near ? 20 : 8, 0xe0b23c, L.metal, { flat: false }); if (near) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4, P = [[56.6, 15.4], [50, 16.9], [42, 19.2], [34, 22.3], [26, 26.2], [18, 30.9], [11, 35.9], [5.4, 40.4]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]); K.line(P, 0.9, 0x44584e, L.metal); } K.flood(false);
}
/** 銀座四丁目の時計塔（建物の上の所） */
export function clockTower(K, near) {
  const { M } = K, c = 0xd8cdb6; K.flood(true, 0xffe2b8); K.block(0, 27, 0, 7.2, 5, 7.2, c, L.granite).block(0, 32, 0, 5.2, 7, 5.2, c, L.granite).block(0, 38.6, 0, 6, 0.8, 6, 0xe6dcc6, L.granite); M.lathe([[4, 39.4], [3.4, 40.6], [1.9, 41.4], [1.9, 43.2], [2.2, 43.4], [0.2, 45.6], [0.1, 48]], 4, 0x6a7a70, L.metal, { turn: 0.5 }); K.flood(false);
  for (let s = 0; s < 4; s++) { M.at(0, 0, 0, (s * Math.PI) / 2); M.at2(0, 35.4, 2.62, () => { M.tube([[0, 0, 0], [0, 0, 0.14]], 2.05, 20, 0x3a3226, L.flat).tube([[0, 0, 0.1], [0, 0, 0.18]], 1.84, 20, 0xfff2d6, L.lamp); if (near) { for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; M.box(Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0.2, 0.13, 0.36, 0.05, 0x1a1a1a, L.flat, [0, 0, -a]); } M.box(0.38, 0.25, 0.22, 0.16, 0.95, 0.05, 0x1a1a1a, L.flat, [0, 0, -1]).box(-0.3, 0.55, 0.24, 0.11, 1.3, 0.05, 0x1a1a1a, L.flat, [0, 0, 0.5]); } }); } M.at(0, 0, 0);
}
/** ハチ公: 石の台の上に、おすわりした犬 */
export function hachiko(K) {
  const { M } = K, B = 0x574c3e, S = 0xa9a49a, l = L.gloss; K.block(0, 0, 0, 2.2, 0.36, 1.9, S, L.mikage).block(0, 0.36, 0, 1.5, 1.24, 1.15, 0xb8b2a6, L.granite); M.box(0, 1.05, 0.585, 0.86, 0.4, 0.03, 0x2e2a26, L.gloss); const at = 1.6;
  const E = (x, y, z, a, b, c, tilt = 0) => { const n = 14; M.sheet(n, n / 2, (i, j) => { const u = (i / n) * 6.28319, v = -Math.PI / 2 + (j / (n / 2)) * Math.PI, X = Math.sin(u) * Math.cos(v) * a, Y = Math.sin(v) * b, Z = Math.cos(u) * Math.cos(v) * c, C = Math.cos(tilt), N = Math.sin(tilt); return [x + X, at + y + Y * C - Z * N, z + Y * N + Z * C, i, j]; }, B, l); };
  E(0, 0.27, -0.22, 0.25, 0.26, 0.31); E(0, 0.46, -0.05, 0.22, 0.42, 0.23, 0.5); E(0, 0.6, 0.09, 0.19, 0.25, 0.17, 0.2); E(0, 0.82, 0.13, 0.14, 0.2, 0.14, 0.15); E(0, 0.97, 0.17, 0.165, 0.15, 0.17); E(0, 0.92, 0.34, 0.082, 0.072, 0.13); E(0, 0.95, 0.46, 0.03, 0.026, 0.026); for (const s of [-1, 1]) { K.bar([s * 0.12, at + 0.55, 0.16], [s * 0.12, at + 0.04, 0.2], 0.11, B, l); E(s * 0.12, 0.4, 0.17, 0.075, 0.2, 0.075); E(s * 0.12, 0.05, 0.25, 0.066, 0.05, 0.1); E(s * 0.22, 0.17, -0.1, 0.1, 0.17, 0.23); E(s * 0.23, 0.05, 0.08, 0.065, 0.05, 0.13); } K.M.tube([[0.1, at + 1.06, 0.13], [0.12, at + 1.23, 0.13]], [0.066, 0.008], 6, B, l).tube([[-0.1, at + 1.07, 0.14], [-0.17, at + 1.13, 0.18], [-0.2, at + 1.04, 0.23]], [0.064, 0.052, 0.01], 6, B, l).tube([[0, at + 0.12, -0.46], [0.16, at + 0.2, -0.56], [0.2, at + 0.36, -0.46]], [0.07, 0.075, 0.03], 8, B, l);
}
