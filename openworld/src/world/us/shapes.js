// アメリカの街の細かい形（純ロジック）。M = mesh.js の道具。原点 = 足もとのまん中、正面 = +z。
import { hoop } from '../hoop.js';
import { hillY } from './plan.js';
import { LAND_SHAPES } from './land-shapes.js';
import { noise } from './ridge.js';
import { layerOf } from '../jp/layers.js';

const L = { roof: layerOf('shingle'), side: layerOf('siding'), gloss: layerOf('gloss'), flat: layerOf('flat'), metal: layerOf('metal'), glow: layerOf('glow'), neon: layerOf('neon'), wood: layerOf('ita'), paint: layerOf('paint'), glass: layerOf('window'), chrome: layerOf('chrome') };
/** 切妻屋根（棟は x の向き）。w × d = 壁、rise = 高さ、out = 軒の出、wall = 妻の壁の色、side = 妻の壁の質感 */
export function gableUs(M, { w, d, rise, out = 0.45, c = 0x5a5550, wall = 0xe8e4da, side = 'siding', trim = 0xf2f0ea, layer = 'shingle' }) {
  const W = w / 2 + out, k = rise / (d / 2), D = d / 2 + out, y0 = -out * k, top = rise, l = layerOf(layer), sl = Math.hypot(D, top - y0), t = 0.16;
  for (const q of [-1, 1]) {
    const e = [[-W * q, y0, D * q], [W * q, y0, D * q], [W * q, top, 0], [-W * q, top, 0]]; M.quad(e, [[0, 0], [W * 2, 0], [W * 2, -sl], [0, -sl]], c, l); M.quad([e[1], e[0], e[3], e[2]].map((p) => [p[0], p[1] - t, p[2]]), [[0, 0], [1, 0], [1, 1], [0, 1]], trim, L.flat, 0.7);
    M.quad([[e[0][0], y0 - t, D * q], [e[1][0], y0 - t, D * q], [e[1][0], y0, D * q], [e[0][0], y0, D * q]], [[0, 0], [1, 0], [1, 1], [0, 1]], trim, L.flat);
    for (const s of [-1, 1]) { const x = s * W, a = [x, y0 - t, D * q], b = [x, top - t, 0], g = (p) => [p[0], p[1] + t + 0.03, p[2]], f = s * q > 0 ? [a, b, g(b), g(a)] : [b, a, g(a), g(b)]; M.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], trim, L.flat, 0.94); }
  }
  const h = rise - 0.02, sw = layerOf(side); for (const s of [-1, 1]) { const x = (s * w) / 2, p = [[x, 0, (s * d) / 2], [x, 0, (-s * d) / 2], [x, h, 0], [x, h, 0]]; M.quad(p, [[0, 0], [d, 0], [d / 2, -h], [d / 2, -h]], wall, sw); }
  return M.tube([[-W, top + 0.02, 0], [W, top + 0.02, 0]], 0.09, 5, c, L.flat, { cap: [1, 1] });
}
/** 寄棟屋根。棟の長さは w − d */
export function hipUs(M, { w, d, rise, out = 0.5, c = 0x6a5a4c, trim = 0xf2f0ea, layer = 'shingle' }) {
  const W = w / 2 + out, D = d / 2 + out, r = Math.max(0, W - D), l = layerOf(layer), s1 = Math.hypot(D, rise), t = 0.18;
  for (const q of [-1, 1]) { M.quad([[-W * q, 0, D * q], [W * q, 0, D * q], [r * q, rise, 0], [-r * q, rise, 0]], [[-W, 0], [W, 0], [r, -s1], [-r, -s1]], c, l); M.quad([[W * q, 0, D * q], [W * q, 0, -D * q], [r * q, rise, 0], [r * q, rise, 0]], [[-D, 0], [D, 0], [0, -s1], [0, -s1]], c, l); }
  return M.box(0, -t / 2, 0, W * 2, t, D * 2, trim, L.flat);
}
/** 消火栓 */
export function hydrant(M, { c = 0xc8281c }) { M.lathe([[0.16, 0], [0.16, 0.06], [0.11, 0.08], [0.105, 0.5], [0.14, 0.52], [0.14, 0.57], [0.11, 0.6], [0.09, 0.7], [0.03, 0.75]], 10, c, L.gloss, { flat: false }); for (const s of [-1, 1]) M.tube([[s * 0.08, 0.42, 0], [s * 0.19, 0.42, 0]], 0.055, 8, 0xd8b030, L.gloss); return M.tube([[0, 0.4, 0.08], [0, 0.4, 0.2]], 0.07, 8, 0xd8b030, L.gloss); }
/** 駐車メーター */
export function meter(M) { return M.tube([[0, 0, 0], [0, 1.1, 0]], 0.035, 6, 0x5b6166, L.gloss).box(0, 1.24, 0, 0.17, 0.3, 0.12, 0x3c4246, L.gloss).box(0, 1.29, 0.063, 0.11, 0.1, 0.01, 0x9fc0b0, L.gloss).lathe([[0.085, 1.39], [0.07, 1.45], [0.01, 1.48]], 8, 0x3c4246, L.gloss, { flat: false }); }
/** 青い郵便ポスト（街角）／ 家の前の郵便受け（home） */
export function mailbox(M, { home = 0, c = 0x1f3f7a }) { if (home) return M.box(0, 0.5, 0, 0.1, 1, 0.1, 0x7a6248, L.wood).box(0, 1.08, 0, 0.2, 0.18, 0.46, c, L.gloss).tube([[0, 1.17, -0.23], [0, 1.17, 0.23]], 0.1, 8, c, L.gloss).box(0.12, 1.2, 0.05, 0.02, 0.18, 0.05, 0xc8281c, L.gloss); for (const a of [-0.2, 0.2]) for (const b of [-0.18, 0.18]) M.box(a, 0.08, b, 0.05, 0.16, 0.05, 0x23272b, L.flat); return M.box(0, 0.62, 0, 0.54, 0.95, 0.5, c, L.gloss).tube([[-0.27, 1.08, 0], [0.27, 1.08, 0]], 0.25, 12, c, L.gloss).box(0, 1.1, 0.26, 0.4, 0.05, 0.03, 0xdfe3e6, L.gloss); }
/** ごみ箱（鉄の籠） */
export function basket(M) { M.lathe([[0.24, 0.02], [0.3, 0.8]], 10, 0x2d4a38, L.gloss, { flat: false }).tube([[0, 0.8, 0], [0, 0.84, 0]], 0.32, 10, 0x2d4a38, L.gloss); return M.tube([[0, 0.72, 0], [0, 0.845, 0]], 0.25, 10, 0x15181a, L.flat); }
/** 信号機。支柱から −x へ長さ arm の腕。灯は +z を向いて、たてに 3 つ。歩行者用の箱 2 つつき */
export function signalUs(M, { arm = 4 }) {
  const c = 0x7d8488, y = 5.7, body = 0xd9a520; M.lathe([[0.2, 0], [0.2, 0.25], [0.13, 0.32], [0.09, 6.4]], 10, c, L.gloss, { flat: false }).tube([[0, 5.9, 0], [-arm * 0.5, 6.25, 0], [-arm - 0.3, 6.3, 0]], [0.08, 0.06, 0.045], 8, c, L.gloss);
  const head = (x, yy, z) => { M.box(x, yy, z, 0.36, 1.1, 0.2, body, L.gloss).box(x, yy, z - 0.03, 0.62, 1.36, 0.03, 0x15181a, L.flat); for (let k = -1; k <= 1; k++) { const v = yy - k * 0.36; M.tube([[x, v, z + 0.09], [x, v, z + 0.12]], 0.14, 10, [0x3a1410, 0x3a3010, 0x123a2a][k + 1], L.gloss, { cap: [0, 1] }); for (let q = -1; q <= 1; q++) M.box(x + Math.sin(q * 0.8) * 0.155, v + Math.cos(q * 0.8) * 0.155, z + 0.2, 0.15, 0.015, 0.2, 0x15181a, L.flat, [0, 0, -q * 0.8]); } };
  head(-arm, y, 0); head(0.0, 3.4, 0.2); return M.box(-0.28, 2.6, 0, 0.3, 0.44, 0.24, 0x23272b, L.gloss).box(0, 2.6, -0.28, 0.24, 0.44, 0.3, 0x23272b, L.gloss).box(0, 1.1, 0.13, 0.12, 0.18, 0.06, body, L.gloss);
}
/** 屋上の木の水おけ */
export function tank(M, { r = 1.7, h = 3, leg = 2.6 }) { for (const a of [-1, 1]) for (const b of [-1, 1]) M.box(a * r * 0.62, leg / 2, b * r * 0.62, 0.16, leg, 0.16, 0x4a4238, L.metal); M.box(0, leg, 0, r * 1.9, 0.18, r * 1.9, 0x4a4238, L.metal).lathe([[r, leg + 0.1], [r * 0.96, leg + h]], 14, 0x7a5f45, L.wood); for (const y of [0.4, 1.1, 1.8, 2.5]) M.tube([[0, leg + y, 0], [0, leg + y + 0.05, 0]], r * 1.012, 14, 0x3a3632, L.metal, { cap: [0, 0] }); return M.lathe([[r * 1.08, leg + h - 0.05], [0.02, leg + h + 1.15]], 14, 0x57504a, L.metal, { flat: false }); }
/** 非常階段。正面の壁に付く。n = 階の数、fl = 1 階の高さ、w = 踊り場の幅 */
export function escape(M, { n = 4, fl = 3.3, w = 3.4, c = 0x2c2f31 }) {
  const d = 1.15; for (let k = 0; k < n; k++) { const y = k * fl; M.box(0, y, d / 2, w, 0.06, d, c, L.metal); for (const v of [0.5, 0.95]) M.box(0, y + v, d, w, 0.035, 0.035, c, L.flat).box(-w / 2, y + v, d / 2, 0.035, 0.035, d, c, L.flat).box(w / 2, y + v, d / 2, 0.035, 0.035, d, c, L.flat); for (let i = 0; i <= 4; i++) M.box(-w / 2 + (i * w) / 4, y + 0.48, d, 0.03, 0.96, 0.03, c, L.flat); if (k < n - 1) { const s = k % 2 ? -1 : 1, a = Math.atan2(fl, w * 0.62); for (const z of [0.45, 0.95]) M.box(0, y + fl / 2, z, Math.hypot(fl, w * 0.62), 0.12, 0.03, c, L.flat, [0, 0, s * a]); for (let i = 1; i < 9; i++) M.box(s * w * 0.31 * (i / 4.5 - 1), y + (fl * i) / 9, 0.7, 0.24, 0.03, 0.5, c, L.flat); } }
  for (const x of [-0.2, 0.2]) M.box(w * 0.3 + x, -1.1, d - 0.1, 0.03, 2.2, 0.03, c, L.flat); for (let i = 0; i < 6; i++) M.box(w * 0.3, -2 + i * 0.36, d - 0.1, 0.4, 0.025, 0.025, c, L.flat); return M;
}
/** 大きなサボテン */
export function cactus(M, { h = 4, seed = 1 }) { const c = 0x5a7448, r = 0.18 + h * 0.022, f = (a) => Math.sin(seed * a) * 0.5 + 0.5; M.tube([[0, 0, 0], [0, h * 0.9, 0], [0, h, 0]], [r, r * 0.95, r * 0.3], 9, c, L.flat, { k: [0.8, 1.05, 1.1] }); const n = 1 + Math.floor(f(3.3) * 3); for (let k = 0; k < n; k++) { const a = seed + k * 2.3, y = h * (0.35 + 0.18 * f(k + 5)), l = 0.6 + 0.3 * f(k + 9), x = Math.cos(a), z = Math.sin(a), t = h * (0.24 + 0.16 * f(k + 2)); M.tube([[x * r * 0.6, y, z * r * 0.6], [x * l * 0.8, y + 0.06, z * l * 0.8], [x * l, y + 0.4, z * l], [x * l, y + t, z * l], [x * l, y + t + 0.2, z * l]], [r * 0.62, r * 0.66, r * 0.68, r * 0.62, r * 0.2], 8, c, L.flat, { k: [0.8, 0.85, 0.95, 1.05, 1.1] }); } return M; }
/** 浜のパラソル */
export function parasol(M, { c = 0xd8442e, c2 = 0xf6f0e2, r = 1.3, h = 2.2 }) { M.tube([[0, 0, 0], [0, h, 0]], 0.03, 6, 0xe8e6e0, L.gloss); const n = 12; for (let j = 0; j < n; j++) { const a = (j / n) * 6.28319, b = ((j + 1) / n) * 6.28319, p = (t, q, y) => [Math.sin(t) * q, y, Math.cos(t) * q], k = j % 2 ? c : c2; const f = [p(a, r, h - 0.42), p(b, r, h - 0.42), p(b, 0.01, h), p(a, 0.01, h)]; M.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], k, L.flat).quad([f[1], f[0], f[3], f[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], k, L.flat, 0.6); } return M; }
/** 屋根の上の大きなハンバーガー */
export function bun(M) { const g = L.gloss; return M.lathe([[0.1, 0], [1.7, 0.05], [1.8, 0.3], [1.7, 0.55]], 18, 0xd8943a, g, { flat: false }).lathe([[1.7, 0.55], [1.95, 0.6], [1.95, 0.72], [1.7, 0.78]], 18, 0xf2c81c, g, { flat: false }).lathe([[1.7, 0.78], [1.9, 0.84], [1.88, 1.16], [1.7, 1.2]], 18, 0x5a2a16, g, { flat: false }).lathe([[1.7, 1.2], [2.08, 1.26], [2.02, 1.38], [1.7, 1.44]], 14, 0x5aa03a, g).lathe([[1.7, 1.42], [1.84, 1.56], [1.7, 2.1], [1.2, 2.55], [0.5, 2.76], [0.02, 2.8]], 18, 0xdc9a40, g, { flat: false }); }
/** 丸屋根。てっぺんに小さな塔。ribs = たての筋 */
export function dome(M, { r = 8, h = 9, c = 0xb9a050, ribs = 14, layer = 'metal', cap = 1 }) { const n = 8, l = layerOf(layer), P = []; for (let j = 0; j <= n; j++) { const a = (j / n) * 1.45; P.push([Math.cos(a) * r, Math.sin(a) * h]); } M.lathe(P, 28, c, l, { flat: false }); for (let k = 0; k < ribs; k++) { const a = (k / ribs) * 6.28319; M.tube(P.filter((_, j) => j % 2 === 0).map(([q, y]) => [Math.sin(a) * (q + 0.05), y, Math.cos(a) * (q + 0.05)]), 0.12, 5, c, L.gloss, { cap: [0, 0] }); } if (cap) M.lathe([[1.5, h * 0.985], [1.5, h + 0.4], [1.1, h + 0.5], [1.1, h + 2.6], [1.4, h + 2.7], [0.9, h + 3.6], [0.14, h + 4.4], [0.06, h + 7]], 12, 0xe2dccb, L.gloss, { flat: false }); return M; }
/** 旅客機（機首 = +z、原点 = 車輪の下）。胴体は断面をつないだなめらかな形。gear 0 = 車輪をしまう */
export function jet(M, { c = 0x1f4a8a, c2 = 0xd9a520, gear = 1 }) {
  const y = 4.3, R = 2.05, S = [[20.5, 0.02, -0.5], [20, 0.55, -0.42], [18.8, 1.15, -0.25], [17, 1.68, -0.08], [14.5, 2.0, 0], [11, R, 0], [-7, R, 0], [-11, 1.86, 0.16], [-15, 1.3, 0.62], [-18.5, 0.62, 1.1], [-20.5, 0.16, 1.4]], white = 0xf0f2f2, n = 20;
  M.sheet(n, S.length - 1, (i, j) => { const [z, r, dy] = S[j], a = (i / n) * 6.28319; return [-Math.sin(a) * r, y + dy + Math.cos(a) * r, z, (i / n) * 12, -z]; }, white, L.gloss); M.sheet(n, S.length - 1, (i, j) => { const [z, r, dy] = S[j], a = 2 + (i / n) * 2.283; return [-Math.sin(a) * (r + 0.015), y + dy + Math.cos(a) * (r + 0.015), z, i, -z]; }, 0xb9bec2, L.gloss);
  for (const s of [-1, 1]) { for (let k = 0; k < 34; k++) M.box(s * (R - 0.02), y + 0.55, 13.4 - k * 0.72, 0.08, 0.36, 0.25, 0x1b2630, L.gloss, [0, 0, s * 0.27]); M.box(s * (R + 0.005), y - 0.05, 2.5, 0.05, 0.34, 23, c, L.gloss, [0, 0, -s * 0.02]); for (const z of [14.6, -8.4]) M.box(s * (R - 0.01), y + 0.1, z, 0.08, 1.7, 0.86, 0xdde1e2, L.gloss);
    const foil = (root, tip, th0, th1, col) => { const [x0, y0, z0, c0] = root, [x1, y1, z1, c1] = tip, P = (x, yy, zz, q, t) => [[x, yy, zz + q * 0.5], [x, yy + t, zz + q * 0.18], [x, yy + t * 0.4, zz - q * 0.3], [x, yy, zz - q * 0.5], [x, yy - t * 0.6, zz + q * 0.12]], A = P(x0, y0, z0, c0, th0), B = P(x1, y1, z1, c1, th1); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, f = [A[i], B[i], B[j], A[j]]; M.quad(s > 0 ? f : [f[1], f[0], f[3], f[2]], [[0, 0], [6, 0], [6, 1], [0, 1]], col, L.gloss); } };
    foil([s * 1.6, y - 1.1, 1.5, 7.4], [s * 17.4, y + 0.55, -6.2, 1.9], 0.34, 0.1, 0xd3d7d9); foil([s * 17.4, y + 0.55, -6.2, 1.9], [s * 18.1, y + 2.5, -7.4, 0.9], 0.1, 0.05, c); foil([s * 0.5, y + 1.35, -17.4, 3.4], [s * 6.6, y + 1.9, -20.2, 1.4], 0.16, 0.06, 0xd3d7d9);
    const ex = s * 5.9, ey = y - 1.75, ez = 3.4; M.tube([[ex, ey, ez], [ex, ey, ez - 0.2], [ex, ey, ez - 1.6], [ex, ey, ez - 3], [ex, ey, ez - 3.8]], [1.02, 1.13, 1.12, 0.92, 0.55], 18, c, L.gloss, { cap: [0, 1] }).tube([[ex, ey, ez - 0.35], [ex, ey, ez - 0.3]], 0.98, 18, 0x15191c, L.flat); M.box(ex, y - 0.75, ez - 2.2, 0.26, 1, 2.8, 0xd3d7d9, L.gloss);
    if (gear) for (const z of [-1.1, -2]) M.tube([[s * 2.9 - 0.22, 0.56, z], [s * 2.9 + 0.22, 0.56, z]], 0.56, 14, 0x17181a, L.flat); if (gear) M.tube([[s * 2.9, 0.6, -1.5], [s * 2.6, y - 1.2, -1.5]], 0.15, 8, 0xb9bec2, L.gloss); }
  if (gear) { for (const s of [-1, 1]) M.tube([[s * 0.24 - 0.1, 0.42, 14.6], [s * 0.24 + 0.1, 0.42, 14.6]], 0.42, 12, 0x17181a, L.flat); M.tube([[0, 0.5, 14.6], [0, y - 1.7, 14.4]], 0.11, 8, 0xb9bec2, L.gloss); }
  M.box(0, y + 0.72, 17.95, 2.1, 0.5, 0.9, 0x141b22, L.gloss, [0.5, 0, 0]); const fin = [[0, y + 1.6, -13.6], [0, y + 1.6, -19.8], [0, y + 8, -21.6], [0, y + 8, -19.4]]; for (const s of [-1, 1]) { const f = fin.map((p, i) => [s * (i < 2 ? 0.17 : 0.07), p[1], p[2]]); M.quad(s > 0 ? f : [f[1], f[0], f[3], f[2]], [[0, 0], [6, 0], [6, 6], [0, 6]], c, L.gloss); M.tube([[s * 0.13, y + 5.6, -18.4], [s * 0.17, y + 5.6, -18.4]], 1.05, 16, c2, L.gloss, { cap: [1, 1] }); } M.quad([[-0.17, y + 1.6, -13.6], [0.17, y + 1.6, -13.6], [0.07, y + 8, -19.4], [-0.07, y + 8, -19.4]], [[0, 0], [1, 0], [1, 1], [0, 1]], c, L.gloss).quad([[0.17, y + 1.6, -19.8], [-0.17, y + 1.6, -19.8], [-0.07, y + 8, -21.6], [0.07, y + 8, -21.6]], [[0, 0], [1, 0], [1, 1], [0, 1]], c, L.gloss); return M;
}
/** 山の地面 1 枚（96 × 104 m）。高さと傾きは hillY から */
export function terra(M, { x, z, w, d, n = 16 }) {
  const l = layerOf('scrub'), id = [], e = 1.5; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * w, b = (j / n - 0.5) * d, X = x + a, Z = z + b, y = hillY(X, Z), gx = (hillY(X + e, Z) - hillY(X - e, Z)) / (2 * e), gz = (hillY(X, Z + e) - hillY(X, Z - e)) / (2 * e), q = Math.hypot(gx, 1, gz), dry = noise(X / 34, Z / 34), bush = noise(X / 11 + 50, Z / 11) > 0.62 ? 0.72 : 1, c = mixHex(0xb9a864, dry > 0.5 ? 0x8a8a4c : 0xa08a58, Math.min(1, Math.abs(dry - 0.5) * 2.4 + Math.hypot(gx, gz) * 0.35)); id.push(M.vert(a, y - 0.06, b, -gx / q, 1 / q, -gz / q, X / 6, -Z / 6, c, l, bush * (0.92 + 0.16 * dry))); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = id[j * (n + 1) + i], b = id[j * (n + 1) + i + 1], c = id[(j + 1) * (n + 1) + i + 1], f = id[(j + 1) * (n + 1) + i]; M.tri(a, f, c).tri(a, c, b); } return M;
}
const mixHex = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
export const US_SHAPES = { terra, ...LAND_SHAPES, ugable: gableUs, uhip: hipUs, hydrant, meter, mailbox, basket, usignal: signalUs, tank, escape, cactus, parasol, dome, bun, jet, hoop };
