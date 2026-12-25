// ニューヨークの高い塔（純ロジック。形だけ）: エンパイア・ステート・ビルの上、クライスラー・ビルの冠、ワン・ワールド・トレード・センター
import { L, rect } from './kit.js';

const LIME = 0xcfc5b2, STEEL = 0xc6cbd0, SPAN = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
/** 角を落とした長方形 */
const cut = (w, d, k) => [-w / 2 + k, -d / 2, w / 2 - k, -d / 2, w / 2, -d / 2 + k, w / 2, d / 2 - k, w / 2 - k, d / 2, -w / 2 + k, d / 2, -w / 2, d / 2 - k, -w / 2, -d / 2 + k];
/** エンパイア: 255 m から上（下はデータの形のまま）。長い辺が x */
export function empire(K, near) {
  const { M } = K; K.flood(true, 0xfff2dc); const T = [[51.8, 37.4, 250, 290, 5], [45.2, 28.8, 290, 310, 4], [43.3, 26.7, 310, 320, 3], [37.2, 20.8, 320, 330, 3]];
  for (const [w, d, a, b, k] of T) { const r = cut(w, d, k); K.walls(r, a, b, 'prewar', LIME, { seed: 31 }).roof(r, b, 0x8f8a80); for (let i = 0; i < (near ? 7 : 3); i++) { const n = near ? 6 : 2, x = -w / 2 + k + ((w - 2 * k) * i) / n; for (const s of [-1, 1]) M.box(x, (a + b) / 2 + 0.6, s * (d / 2 + 0.12), 1.1, b - a + 1.2, 0.5, 0xddd5c4, L.granite); } M.lathe([[0.01, b], [0.02, b]], 4, LIME, L.granite); }
  M.box(0, 331, 0, 34, 0.4, 18, 0x77736a, L.concrete); if (near) for (const s of [-1, 1]) { M.box(0, 321.4, s * 13.2, 43, 2.6, 0.12, 0x8a8f94, L.metal); M.box(s * 21.5, 321.4, 0, 0.12, 2.6, 26.4, 0x8a8f94, L.metal); }
  const n = near ? 20 : 10; M.lathe([[6.6, 330], [6.4, 336], [5.2, 338], [5.0, 366]], n, STEEL, L.metal, { flat: false }); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a); for (const [r, y] of [[8.2, 342], [7.2, 350], [6.3, 358]]) M.at(0, 0, 0, a).box(0, (330 + y) / 2, r / 2 + 1.6, 2.6, y - 330, r - 3.2, LIME, L.granite); M.at(0, 0, 0); K.flood(false); for (const k of [-1, 1]) { const q = a + k * 0.78; M.at(0, 0, 0, q).box(0, 351, 5.05, 1.4, 27, 0.25, 0xfff0c8, L.lamp); } M.at(0, 0, 0); K.flood(true, 0xfff2dc); void s; void c; }
  M.lathe([[5.9, 366], [6.1, 367], [6.1, 368.6]], n, STEEL, L.metal, { flat: false }); M.lathe([[5.7, 368.6], [5.7, 372]], n, 0xbfd4dd, L.window); M.lathe([[6.2, 372], [6.2, 373], [4.6, 375], [4.3, 378], [2.9, 380.4], [1.2, 381.6]], n, STEEL, L.metal, { flat: false });
  for (const [a, b, w, u] of [[381, 394, 1.5, 1.35], [394, 412, 1.15, 1], [412, 430, 0.75, 0.6], [430, 443.2, 0.3, 0.1]]) { M.lathe([[w, a], [u, b]], near ? 10 : 5, 0xaeb4b8, L.metal, { flat: false }); if (near) for (let v = a + 1.5; v < b; v += 3) M.lathe([[w + 0.25, v], [w + 0.25, v + 0.5]], 10, 0x8f969a, L.metal, { flat: false }); }
  K.flood(false); K.ball(0, 443.6, 0, 0.5, 0xff3a2a, L.neon, 0.5, 6).ball(0, 412.4, 1, 0.45, 0xff3a2a, L.neon, 0.45, 6);
}
/** 冠の段 [幅, まっすぐな所の上, 頂の高さ] */
const CROWN = [[22.2, 212, 229], [20, 224, 242], [17, 235, 249], [13.8, 243, 256], [10, 249, 262], [7.9, 256, 267], [5.8, 262, 272]];
/** クライスラー: 199 m から上。アーチを重ねた冠と、とがった先 */
export function chrysler(K, near) {
  const { M } = K, n = near ? 16 : 8; K.flood(true, 0xfff6e6); const r = rect(22.2, 22.2); K.walls(r, 199, 213, 'prewar', 0xe4e2dc, { seed: 5 }).roof(r, 213, 0x9a9a98);
  CROWN.forEach(([w, a, b], k) => {
    const R = w / 2, A = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI; return [Math.cos(t) * R, a + Math.sin(t) ** 0.86 * (b - a)]; }), y0 = k ? CROWN[k - 1][1] - 2 : 206;
    for (let s = 0; s < 2; s++) { M.at(0, 0, 0, (s * Math.PI) / 2); const P = [[R, y0], ...A, [-R, y0]]; M.sheet(P.length - 1, 1, (i, j) => [P[i][0], P[i][1], j ? -R : R, i * 1.4, j * w], STEEL, L.metal); for (const e of [1, -1]) for (let i = 0; i < n; i++) { const p = A[i], q = A[i + 1], z = e * R; M.quad(e > 0 ? [[0, y0, z], [p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], z]] : [[0, y0, z], [q[0], q[1], z], [p[0], p[1], z], [p[0], p[1], z]], [[0, 0], [2, 0], [2, 2], [2, 2]], STEEL, L.metal); } }
    M.at(0, 0, 0); K.flood(false); const nx = CROWN[k + 1], gap = nx ? (b - nx[1] > 0 ? 0.16 : 0.2) : 0.24, m = [9, 9, 8, 7, 5, 5, 3][k]; for (let s = 0; s < 4; s++) { M.at(0, 0, 0, (s * Math.PI) / 2); for (let i = 0; i < m; i++) { const t = ((i + 0.5) / m) * Math.PI, d = (0.36 / m) * Math.PI, H = b - a, P = (u, f) => [Math.cos(u) * R * f, a + Math.sin(u) ** 0.86 * H * f, R + 0.09]; M.quad([P(t - d, 1 - gap * 1.5), P(t, 0.965), P(t + d, 1 - gap * 1.5), P(t + d, 1 - gap * 1.5)], [[0, 0], [1, 0], [1, 1], [1, 1]], 0xfff4dc, L.lamp); } } M.at(0, 0, 0); K.flood(true, 0xfff6e6);
  });
  M.lathe([[2.7, 268], [1.9, 280], [1.1, 296], [0.5, 310], [0.08, 318.9]], near ? 8 : 5, STEEL, L.metal); if (near) for (const [p, q] of SPAN) { K.bar([p * 10.6, 186, q * 10.6], [p * 14.4, 187, q * 14.4], 1.3, STEEL, L.metal, 1.5); K.bar([p * 14.2, 187.2, q * 14.2], [p * 15.4, 186.4, q * 15.4], 0.7, STEEL, L.metal); }
  K.flood(false);
}
/** ワン・ワールド・トレード・センター: 34 m の台の上に、三角の面 8 枚のガラスの塔。先は 541 m */
export function oneWorld(K, near) {
  const { M } = K, h = 32.6, A = 56, B = 417, C = 0x86a0ae, V = [[-h, h], [h, h], [h, -h], [-h, -h]], S = Array.from({ length: 4 }, (_, i) => { const p = V[i], q = V[(i + 1) % 4]; return [(p[0] + q[0]) / 2 * 0.965, (p[1] + q[1]) / 2 * 0.965]; }), P = ([x, z], y) => [x, y, z];
  K.walls(rect(h * 2, h * 2), 0, A, 'fins', 0xc4d2d8, { door: 2, seed: 9 }); for (let i = 0; i < 4; i++) { const p = V[i], q = V[(i + 1) % 4]; K.facet([P(p, A), P(q, A), P(S[i], B)], 'glass', C, { base: A }).facet([P(q, A), P(S[(i + 1) % 4], B), P(S[i], B)], 'glass', C, { base: A }); }
  K.flood(true, 0xdcecff); M.lathe([[31.4, B - 0.4], [31.4, B + 5.4], [30.2, B + 5.4], [30.2, B]], 4, 0xb8c6cc, L.metal, { turn: 0 }); K.roof([S[3], S[2], S[1], S[0]].flat(), B, 0x7a7f82); M.lathe([[20.4, 420], [21.6, 422], [21.6, 424.6], [19.8, 424.6], [19.8, 420]], near ? 32 : 14, 0xc9d2d6, L.metal, { flat: false }).lathe([[17.4, 426.4], [18.6, 428], [18.6, 430.4], [17, 430.4]], near ? 32 : 14, 0xc9d2d6, L.metal, { flat: false }); for (let i = 0; i < 6; i++) { const a = i * 1.0472; K.bar([Math.sin(a) * 19, 422, Math.cos(a) * 19], [Math.sin(a) * 2, 440, Math.cos(a) * 2], 0.7, 0xb0babf, L.metal); }
  for (const [a, b, w, u] of [[417, 445, 3.4, 2.8], [445, 480, 2.6, 2.1], [480, 512, 1.9, 1.4], [512, 541.3, 1.2, 0.3]]) { M.lathe([[w, a], [u, b]], near ? 12 : 6, 0xe2e8ea, L.metal, { flat: false }); if (near) for (let v = a + 4; v < b; v += 4) M.lathe([[w + 0.3, v], [w + 0.3, v + 0.7]], 12, 0xaab4b9, L.metal, { flat: false }); }
  K.flood(false); K.ball(0, 541.6, 0, 0.9, 0xffffff, L.neon, 0.9, 6);
}
