// 東京タワーとスカイツリー（純ロジック。形だけ）
import { L, curve, rect, round } from './kit.js';

const RED = 0xe0481e, WHITE = 0xf2efe8, TT = 332.6, S2 = Math.SQRT2;
/** 7 等分の、赤と白のしま */
const band = (y) => (Math.floor((y / TT) * 7) % 2 ? WHITE : RED);
const HALF = curve([[0, 40], [30, 29.6], [60, 21.6], [100, 14.4], [145, 9.3], [200, 5.7], [250, 3.6], [256, 3.4]]);
const CORNER = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
/** 東京タワー: 高さ 332.6 m。脚の間 80 m、大展望台 145 m、上の展望台 248 m */
export function tokyoTower(K, near) {
  const { M } = K, F = near ? 1 : 1.5; K.flood(true, 0xffa04a); let y = 0; const Y = [0]; while (y < 250) { y = Math.min(250, y + Math.max(near ? 3.8 : 9, HALF(y) * (near ? 0.6 : 0.95))); Y.push(y); }
  const at = ([p, q], v, k = 1) => [p * HALF(v) * k, v, q * HALF(v) * k];
  for (let i = 1; i < Y.length; i++) {
    const a = Y[i - 1], b = Y[i], c = band((a + b) / 2), w = (0.7 + 2.3 * Math.max(0, 1 - a / 150)) * F, th = (0.22 + 0.5 * Math.max(0, 1 - a / 190)) * F; if (a > 143 && b < 159) continue;
    for (let s = 0; s < 4; s++) {
      const p = CORNER[s], q = CORNER[(s + 1) % 4]; if (near && a < 118) { const g = 1 - 5.2 / HALF(a), h = 1 - 5.2 / HALF(b), P = (v, k, u) => [p[0] * HALF(v) * k, v, p[1] * HALF(v) * u], C = [[1, 1], [g, 1], [g, g], [1, g]], D = [[1, 1], [h, 1], [h, h], [1, h]]; for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; K.bar(P(a, ...C[n]), P(b, ...D[n]), n ? th * 1.3 : w * 0.62, c).bar(P(a, ...C[n]), P(b, ...D[m]), th * 0.6, c).bar(P(b, ...D[n]), P(b, ...D[m]), th * 0.6, c); } } else K.bar(at(p, a), at(p, b), w * 0.8, c);
      if (a < 30) continue; K.bar(at(p, b), at(q, b), th, c).bar(at(p, a), at(q, b), th * 0.8, c).bar(at(q, a), at(p, b), th * 0.8, c);
    }
  }
  // 脚の間のアーチと、はじめの横木
  for (let s = 0; s < 4; s++) { const p = CORNER[s], q = CORNER[(s + 1) % 4], P = [], n = near ? 14 : 7; for (let k = 0; k <= n; k++) { const t = k / n, v = 13 + 21 * Math.sin(t * Math.PI) ** 0.62, h = HALF(v), m = t * 2 - 1, u = HALF(13) / h; P.push([h * ((p[0] + q[0]) / 2 + ((q[0] - p[0]) / 2) * m * (1 + (u - 1) * Math.abs(m) ** 3)), v, h * ((p[1] + q[1]) / 2 + ((q[1] - p[1]) / 2) * m * (1 + (u - 1) * Math.abs(m) ** 3))]); } K.line(P, 1.5 * F, RED); if (near) K.line(P.map(([x, v, z]) => [x * 0.95, v - 2.4, z * 0.95]), 0.7, RED); }
  for (const [p, q] of CORNER) { M.at(p * 37.6, 0, q * 37.6); M.lathe([[6.6, -4], [6.6, 1.6], [4.8, 2.6], [0, 2.7]], 8, 0xa9a69c, L.concrete); } M.at(0, 0, 0);   // 柱の台
  // 大展望台
  const D = [[9.6, 141], [15.8, 145], [15.8, 146.6]], sq = (T, c, l) => M.lathe(T.map(([r, v]) => [r * S2, v]), 4, c, l, { turn: 0.5 }); sq(D, WHITE, L.paint); sq([[15.7, 146.6], [15.7, 149.4]], 0x9fc4d6, L.window); sq([[16.1, 149.4], [16.1, 150.6], [14.6, 151]], WHITE, L.paint); sq([[14.5, 151], [14.5, 153.8]], 0x9fc4d6, L.window); sq([[15, 153.8], [15, 155.2], [13, 156.4], [0, 157]], WHITE, L.paint); sq([[9, 157], [8.8, 159.4]], WHITE, L.paint);
  // 上の展望台と、アンテナ
  M.lathe([[3.4, 244], [7.4, 247.6], [7.4, 248.4]], 12, WHITE, L.paint); M.lathe([[7.3, 248.4], [7.3, 251.2]], 12, 0x9fc4d6, L.window); M.lathe([[7.7, 251.2], [7.7, 252.2], [4, 254], [0, 254.2]], 12, WHITE, L.paint);
  for (const [a, b, w, u] of [[254, 262, 3.4, 3], [262, 285, 2.7, 2.1], [285, 305, 1.9, 1.5], [305, 322, 1.1, 0.8], [322, TT, 0.45, 0.16]]) { const n = near ? Math.ceil((b - a) / 5.5) : 1; for (let k = 0; k < n; k++) { const v = a + ((b - a) * k) / n, e = a + ((b - a) * (k + 1)) / n, g = (t) => (w + ((u - w) * (t - a)) / (b - a)) / S2; M.lathe([[g(v), v], [g(e), e]], 4, band((v + e) / 2), L.flat, { turn: 0.5 }); if (near) M.lathe([[g(e) + 0.34, e - 0.3], [g(e) + 0.34, e]], 4, band((v + e) / 2), L.flat, { turn: 0.5 }); } }
  K.flood(false); for (const v of [100, 200, 290, TT]) for (const [p, q] of v > 280 ? [[0, 0]] : [CORNER[0], CORNER[2]]) { const h = v > 280 ? 0 : HALF(v) + 0.5; M.box(p * h, v + 0.5, q * h, 0.9, 0.9, 0.9, 0xff3a2a, L.neon); }
  // 足もとの建物
  const f = rect(56, 40); K.walls(f, 0, 17.6, 'ribbon', 0xe4e2da, { door: 1 }).roof(f, 17.6, 0x9a9a94); K.block(0, 17.6, 0, 30, 4.6, 22, 0xd6d4cc, L.paint).block(0, 3.9, 20.6, 22, 0.6, 3, RED, L.paint);
}

const STW = 0xdde6ea, TOWER2 = 634, TRI = (a) => { const s = 2.0944, t = ((a % s) + s) % s - s / 2; return Math.min(1.16, 0.62 / Math.cos(t)); };
/** スカイツリー: 高さ 634 m。下は三角、上は丸。展望台 350 m と 450 m */
export function skytree(K, near) {
  const { M } = K, F = near ? 1 : 1.6; K.flood(true, 0x9fd0ff); const R = curve([[0, 40], [60, 34.5], [140, 28], [240, 21.6], [335, 17], [345, 16.6]]), at = (a, y, k = 1) => { const m = Math.min(1, y / 300), r = R(y) * k * (TRI(a) * (1 - m) + m); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const n = near ? 18 : 9, step = near ? 12.4 : 24.8, N = Math.round(334 / step), A = (i) => (i / n) * 6.28319;
  for (let k = 0; k < N; k++) { const a = (334 * k) / N, b = (334 * (k + 1)) / N, w = (0.8 + 1.1 * (1 - a / 334)) * F, th = (0.42 + 0.4 * (1 - a / 334)) * F; for (let i = 0; i < n; i++) { K.bar(at(A(i), a), at(A(i), b), w, STW).bar(at(A(i), b), at(A(i + 1), b), th, STW).bar(at(A(i), a), at(A(i + 1), b), th, STW); if (near) K.bar(at(A(i + 1), a), at(A(i), b), th, STW); } }
  M.lathe([[9.4, 0], [8.6, 120], [7.4, 336]], near ? 14 : 8, 0xb9c6cc, L.metal, { flat: false });   // まん中の柱
  const disk = (T, c, l) => M.lathe(T, near ? 36 : 14, c, l, { flat: false }), G = 0x8fb6c8; disk([[16.4, 332], [25.5, 340], [30.4, 345]], STW, L.metal); disk([[30.6, 345], [32.6, 349.4]], G, L.window); disk([[33, 349.4], [33, 350.6]], STW, L.metal); disk([[32.6, 350.6], [33.6, 354.4]], G, L.window); disk([[34, 354.4], [34, 355.6], [26, 357.4], [12, 358.6]], STW, L.metal); disk([[26, 357.2], [26, 361], [24, 362], [0, 362.6]], 0xc4d0d5, L.metal);
  const U = curve([[358, 13], [400, 10.6], [442, 9.4]]), m = near ? 12 : 6; for (let k = 0; k < (near ? 9 : 4); k++) { const q = near ? 9 : 4, a = 361 + (80 * k) / q, b = 361 + (80 * (k + 1)) / q, P = (i, y) => { const t = (i / m) * 6.28319, r = U(y); return [Math.sin(t) * r, y, Math.cos(t) * r]; }; for (let i = 0; i < m; i++) { K.bar(P(i, a), P(i, b), 0.75 * F, STW).bar(P(i, b), P(i + 1, b), 0.45 * F, STW).bar(P(i, a), P(i + 1, b), 0.42 * F, STW); if (near) K.bar(P(i + 1, a), P(i, b), 0.42, STW); } } M.lathe([[5.4, 358], [5, 444]], 8, 0xb9c6cc, L.metal, { flat: false });
  disk([[9.4, 441], [16.4, 445.4], [18.6, 448]], STW, L.metal); disk([[18.8, 448], [20, 452.6]], G, L.window); disk([[20.4, 452.6], [20.4, 453.8], [15, 455.4]], STW, L.metal); disk([[15, 455], [15, 459], [0, 460]], 0xc4d0d5, L.metal);
  for (const [a, b, w, u] of [[459, 495, 6.6, 6], [495, 545, 3.9, 3.7], [545, 590, 3.1, 2.8], [590, 620, 2.2, 1.7], [620, TOWER2, 1, 0.5]]) { M.lathe([[w, a], [u, b]], near ? 14 : 7, 0xe6ecee, L.metal, { flat: false }); M.lathe([[w + 0.8, b - 1.6], [w + 0.8, b], [0, b + 0.2]], near ? 14 : 7, 0xd2dbdf, L.metal, { flat: false }); if (near) for (let v = a + 6; v < b - 4; v += 6) M.lathe([[w + 0.35, v], [w + 0.35, v + 1.1]], 14, 0xc6d1d6, L.metal, { flat: false }); }
  K.flood(false); for (const [y, r] of [[340, 26], [456, 15.4], [546, 3.8], [TOWER2 + 0.6, 0]]) for (let i = 0; i < (r ? 3 : 1); i++) { const a = i * 2.0944 + 0.4; M.box(Math.sin(a) * r, y, Math.cos(a) * r, 1, 1, 1, 0xff3a2a, L.neon); }
}
/** 当たり判定 [輪, 下, 上] */
export const towerSolids = () => [[rect(56, 40), -4, 17.6], ...CORNER.map(([p, q]) => [rect(7, 7, p * 37.6, q * 37.6), -6, 30]), [rect(31, 31), 141, 146.6]];
export const treeSolids = () => [[round(12, 9.6), 0, 330], ...Array.from({ length: 3 }, (_, i) => { const a = i * 2.0944; return [rect(7, 7, Math.sin(a + 1.0472) * 44, Math.cos(a + 1.0472) * 44), 0, 40]; })];
