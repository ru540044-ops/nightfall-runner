// 日本の石と木の形（純ロジック）。M = jp-mesh.js の道具。原点 = 足もとのまん中、正面 = +z。
import { layerOf } from './jp-layers.js';

const Q = { wall: layerOf('shikkui'), wood: layerOf('ita'), stone: layerOf('mikage'), ishi: layerOf('ishi'), tile: layerOf('kawara'), kaya: layerOf('kaya'), glow: layerOf('glow') };
/** 鳥居。w = 柱の間、h = 高さ。横木は x の向き。rope = しめ縄、plate = 額 */
export function toriiShape(M, { w, h, c = 0xc23a26, rope = 0, plate = 0 }) {
  const r = w * 0.052, sides = w > 7 ? 14 : 9, black = 0x23211f, arc = (a) => 0.055 * w * Math.abs(a) ** 2.6;
  for (const s of [-1, 1]) {
    const lean = (t) => (s * w) / 2 - s * w * 0.03 * t, ps = [0, 0.33, 0.66, 1].map((t) => [lean(t), 0.1 + (h - 0.1) * t, 0]); M.tube(ps, [r * 1.05, r, r * 0.95, r * 0.9], sides, c, Q.wall, { cap: [0, 0], k: [0.74, 0.95, 1, 0.84] });
    M.tube([[lean(0), 0, 0], [lean(0), h * 0.085, 0]], r * 1.24, sides, black, Q.wall, { cap: [0, 1] }).lathe([[r * 2.1, -0.05], [r * 2, 0.1], [r * 1.5, 0.16], [0, 0.17]], 10, 0x8f8d84, Q.stone);
    M.tube([[lean(0.97), h - r * 0.5, 0], [lean(1), h + r * 0.1, 0]], r * 1.22, sides, c, Q.wall, { k: 0.85 });
  }
  const pts = (L, y) => [-1, -0.8, -0.5, 0, 0.5, 0.8, 1].map((a) => [a * L, y + arc(a), 0]);
  M.sweep(pts(w * 0.66, h + r * 0.1), [[-r * 0.95, 0], [-r, r * 1.35], [r, r * 1.35], [r * 0.95, 0]].reverse(), c, Q.wall);   // 島木
  M.sweep(pts(w * 0.735, h + r * 1.45), [[-r * 1.3, 0], [-r * 1.55, r * 0.85], [0, r * 1.45], [r * 1.55, r * 0.85], [r * 1.3, 0]].reverse(), black, Q.wall);   // 笠木
  M.box(0, h * 0.8, 0, w * 1.16, r * 1.8, r * 1.15, c, Q.wall).box(0, h * 0.9, 0, r * 1.9, h * 0.2 - r * 1.2, r * 1.1, c, Q.wall);   // 貫・額束
  for (const s of [-1, 1]) for (const q of [-1, 1]) M.box((s * w) / 2 - s * w * 0.024 + q * r * 1.35, h * 0.8 + r * 1.1, 0, r * 0.9, r * 0.5, r * 1.5, c, Q.wall, [0, 0, -q * 0.18]);
  if (plate) M.box(0, h * 0.905, r * 0.9, w * 0.13, h * 0.17, 0.1, 0x2a2521, Q.wood).box(0, h * 0.905, r * 0.9 + 0.06, w * 0.09, h * 0.13, 0.03, 0xd8a83a, Q.wall);
  if (rope) rice(M, w * 0.94, h * 0.74, r * 1.5, w * 0.022); return M;
}
/** しめ縄（まん中が太くてたれる）と紙の飾り */
export function rice(M, L, y, z, r) {
  const at = (a) => [(a * L) / 2, y - 0.12 * L * (1 - a * a) * 0.5, z], pts = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(at); M.tube(pts, pts.map((_, i) => r * (1 + 1.1 * (1 - Math.abs(i / 4 - 1)))), 8, 0xc9b274, Q.kaya);
  for (const a of [-0.6, -0.2, 0.2, 0.6]) { const p = at(a), s = r * 3; for (let k = 0; k < 3; k++) M.box(p[0] + (k % 2 ? s * 0.4 : 0), p[1] - r * 2 - s * (k + 0.5), z + 0.02, s * 0.8, s, 0.015, 0xf3f1ea, Q.wall, [0.06 * k, 0, k % 2 ? -0.25 : 0.25]); } return M;
}
/** 石灯籠（六角）。s = 大きさ（1 = 高さ 2.1 m）。lit = 火袋の明かり */
export function toroShape(M, { s = 1, c = 0x9d9a90, lit = 1 }) {
  const f = (a) => a.map(([r, y, k]) => [r * s, y * s, k]), n = 6; M.lathe(f([[0.5, -0.05, 0.7], [0.5, 0.12, 0.9], [0.42, 0.14, 1], [0.38, 0.24, 1], [0.22, 0.36, 0.95]]), n, c, Q.stone, { turn: 0.5 });
  M.lathe(f([[0.17, 0.32, 0.85], [0.155, 0.66], [0.2, 0.68], [0.2, 0.76], [0.155, 0.78], [0.165, 1.12, 0.8]]), 10, c, Q.stone, { flat: false }).lathe(f([[0.17, 1.08, 0.6], [0.38, 1.22, 0.75], [0.4, 1.32, 1], [0.27, 1.34, 1]]), n, c, Q.stone, { turn: 0.5 });
  for (let j = 0; j < 6; j++) { const a = ((j + 0.5) / 6) * 6.28319 + 0.5236, x = Math.sin(a), z = Math.cos(a); M.box(x * 0.255 * s, 1.5 * s, z * 0.255 * s, 0.07 * s, 0.34 * s, 0.07 * s, c, Q.stone, [0, a, 0]); }
  M.lathe(f([[0.2, 1.34], [0.2, 1.66]]), n, lit ? 0xffce82 : 0x4a4640, lit ? Q.glow : Q.stone, { turn: 0.5 });
  M.lathe(f([[0.24, 1.64, 0.5], [0.52, 1.68, 0.6], [0.55, 1.75, 0.9], [0.34, 1.83, 1], [0.18, 1.94, 1.02], [0.1, 1.98, 1]]), n, c, Q.stone, { turn: 0.5 });
  for (let j = 0; j < 6; j++) { const a = ((j + 0.5) / 6) * 6.28319, x = Math.sin(a), z = Math.cos(a); M.tube([[x * 0.5 * s, 1.74 * s, z * 0.5 * s], [x * 0.6 * s, 1.82 * s, z * 0.6 * s], [x * 0.575 * s, 1.89 * s, z * 0.575 * s]], [0.05 * s, 0.045 * s, 0.03 * s], 5, c, Q.stone); }
  return M.lathe(f([[0.1, 1.96], [0.115, 2.02], [0.07, 2.05], [0.1, 2.1], [0.09, 2.18], [0.01, 2.28]]), 8, c, Q.stone, { flat: false });
}
/** 石垣の斜面。x の向きに長さ len、上が z = 0、下が z = out へ広がる。上ほど急になる（武者返し） */
export function slope(M, { len, h, out, c = 0x8f8b7e, u0 = 0, l0 = 0, l1 = 0 }) {
  const n = 5, y = (t) => h * t, z = (t) => out * (1 - t) ** 1.55; let run = 0;
  for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, L = Math.hypot(y(b) - y(a), z(a) - z(b)), xa = [-len / 2 - (l0 ? z(a) : 0), len / 2 + (l1 ? z(a) : 0)], xb = [-len / 2 - (l0 ? z(b) : 0), len / 2 + (l1 ? z(b) : 0)]; M.quad([[xa[0], y(a), z(a)], [xa[1], y(a), z(a)], [xb[1], y(b), z(b)], [xb[0], y(b), z(b)]], [[u0 + xa[0], -run], [u0 + xa[1], -run], [u0 + xb[1], -run - L], [u0 + xb[0], -run - L]], c, Q.ishi, [0.72 + a * 0.28, 0.72 + a * 0.28, 0.72 + b * 0.28, 0.72 + b * 0.28]); run += L; }
  return M.box(0, h - 0.11, -0.28, len, 0.24, 0.7, 0xa09c8f, Q.stone);
}
/** 石垣の角の、互いちがいに積んだ大きな石（算木積み）。角 = 原点、斜面は +x と +z へ広がる */
export function corner(M, { h, out, c = 0x9c988b }) {
  const n = Math.max(3, Math.round(h / 0.95)), bh = h / n; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, e = out * (1 - t) ** 1.55, a = k % 2 ? 1.9 : 1, b = k % 2 ? 1 : 1.9, sh = 0.86 + ((k * 37) % 10) * 0.016 + t * 0.06; M.box(e - a / 2 + 0.09, bh * (k + 0.5), e - b / 2 + 0.09, a, bh * 0.97, b, mulC(c, sh), Q.stone, [-0.05, 0, 0.05]); } return M;
}
/** 金のしゃちほこ（棟の端に立つ魚）。頭が下・尾が上。+x の側が外 */
export function shachi(M, { s = 1, c = 0xe2b640 }) {
  const p = [[0.1, 0, 0], [0.02, 0.35, 0], [-0.02, 0.75, 0], [0.08, 1.15, 0], [0.3, 1.45, 0], [0.52, 1.6, 0]].map((q) => q.map((v) => v * s)); M.tube(p, [0.3, 0.36, 0.3, 0.2, 0.12, 0.06].map((v) => v * s), 8, c, Q.wall, { k: [0.7, 0.95, 1.05, 1.1, 1.1, 1.1] });
  const fin = (a, b, d, e) => { const f = [a, b, d, e].map((q) => q.map((v) => v * s)); M.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], c, Q.wall, 1.1).quad([f[1], f[0], f[3], f[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], c, Q.wall, 1.1); };
  fin([0.42, 1.5, 0], [0.72, 1.45, 0.34], [0.95, 1.95, 0.5], [0.5, 1.85, 0.05]); fin([0.42, 1.5, 0], [0.72, 1.45, -0.34], [0.95, 1.95, -0.5], [0.5, 1.85, -0.05]); fin([-0.25, 0.4, 0], [-0.55, 0.62, 0], [-0.42, 1.1, 0], [-0.1, 1.05, 0]);
  for (const q of [-1, 1]) { fin([0.05, 0.4, q * 0.28], [0.2, 0.3, q * 0.6], [0, 0.62, q * 0.66], [-0.05, 0.6, q * 0.28]); M.box(0.3 * s, 0.12 * s, q * 0.16 * s, 0.12 * s, 0.12 * s, 0.1 * s, 0x2a1c10, Q.wall); } return M;
}
const mulC = (c, k) => (Math.min(255, (c >> 16) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
/** 白壁の塀。x の向きに長さ len。瓦の小屋根・腰板・丸い狭間 */
export function hei(M, { len, h = 2.2, c = 0xf1eee4, tile = 0x4a5157, holes = 1, base = 0x4a3526 }) {
  const w = len / 2, p = (x0, x1, y0, y1, z, s, k) => M.quad(s > 0 ? [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]] : [[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], [[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]], c, Q.wall, k); for (const s of [-1, 1]) { p(-w, w, 0.6, h - 0.35, s * 0.2, s, [0.9, 0.9, 1, 1]); p(-w, w, h - 0.35, h, s * 0.2, s, [1, 1, 0.62, 0.62]); }
  M.box(0, 0.3, 0, len, 0.6, 0.46, base, Q.wood).box(0, 0.63, 0, len, 0.07, 0.52, base, Q.wood);
  for (const s of [-1, 1]) { M.sheet(1, 2, (i, j) => { const t = j / 2; return [s * (i ? w : -w), h + 0.1 + 0.42 * (t * 0.75 + 0.25 * t * t), s * 0.62 * (1 - t), (i ? w : -w) + 40, 20 - j * 0.38, 0.88 + t * 0.12]; }, tile, Q.tile); const f = [[-w, h - 0.02, 0.6], [w, h - 0.02, 0.6], [w, h + 0.1, 0.62], [-w, h + 0.1, 0.62]].map(([x, y, z]) => [x * s, y, z * s]); M.quad(f, [[0, 0.3], [len, 0.3], [len, 0.15], [0, 0.15]], tile, Q.tile, 0.7); M.quad([[-w * s, h - 0.02, 0.18 * s], [w * s, h - 0.02, 0.18 * s], [w * s, h - 0.02, 0.6 * s], [-w * s, h - 0.02, 0.6 * s]], [[0, 0], [len, 0], [len, 0.4], [0, 0.4]], base, Q.wood, 0.6); }
  M.tube([[-w, h + 0.58, 0], [w, h + 0.58, 0]], 0.13, 6, tile, Q.tile);
  if (holes) for (let k = 0, n = Math.floor(len / 3.4); k < n; k++) for (const s of [-1, 1]) { const x = -w + (len * (k + 0.5)) / n; if (k % 2) M.box(x, 1.35, s * 0.2, 0.2, 0.46, 0.03, 0x1b1916, Q.wall); else M.tube([[x, 1.35, s * 0.19], [x, 1.35, s * 0.215]], 0.15, k % 4 ? 3 : 10, 0x1b1916, Q.wall, { cap: [0, 1] }); } return M;
}
/** 格子窓。まん中 = 原点、+z 向き。lit = 中の明かり */
export function koshi(M, { w = 1.4, h = 1.5, n = 5, lit = 0, c = 0xf1eee4, frame = 0x4a3526, bar = Q.wall }) {
  M.quad([[-w / 2, -h / 2, 0.02], [w / 2, -h / 2, 0.02], [w / 2, h / 2, 0.02], [-w / 2, h / 2, 0.02]], [[0, 0], [w, 0], [w, -h], [0, -h]], lit ? 0xffc983 : 0x1c1a18, lit ? Q.glow : Q.wall, lit ? [1, 1, 0.8, 0.8] : 1); for (let k = 0; k < n; k++) M.box(-w / 2 + (w * (k + 0.5)) / n, 0, 0.09, (w / n) * 0.42, h, 0.1, c, bar);
  for (const s of [-1, 1]) M.box(0, s * (h / 2 + 0.05), 0.09, w + 0.24, 0.1, 0.18, frame, Q.wood).box(s * (w / 2 + 0.06), 0, 0.09, 0.12, h, 0.18, frame, Q.wood); return M;
}
/** 障子・板戸 1 枚。まん中 = 原点、+z 向き */
export function shoji(M, { w = 1.8, h = 2.4, lit = 1, c = 0x5a4030 }) {
  const y0 = -h / 2, b = h * 0.24; M.quad([[-w / 2, y0 + b, 0.02], [w / 2, y0 + b, 0.02], [w / 2, h / 2, 0.02], [-w / 2, h / 2, 0.02]], [[0, 0], [w, 0], [w, -h], [0, -h]], lit ? 0xffdba6 : 0xe9e2d0, lit ? Q.glow : Q.wall, lit ? [0.8, 0.8, 0.7, 0.7] : 1); M.box(0, y0 + b / 2, 0.03, w, b, 0.05, c, Q.wood);
  for (let k = 1; k < 4; k++) M.box(-w / 2 + (w * k) / 4, y0 + b + (h - b) / 2, 0.045, 0.035, h - b, 0.03, c, Q.wood); for (let k = 1; k < 5; k++) M.box(0, y0 + b + ((h - b) * k) / 5, 0.045, w, 0.035, 0.03, c, Q.wood);
  for (const s of [-1, 1]) M.box((s * w) / 2, 0, 0.05, 0.09, h, 0.08, c, Q.wood).box(0, (s * h) / 2, 0.05, w, 0.09, 0.08, c, Q.wood); return M;
}
/** 釣り鐘 */
export function bell(M, { s = 1, c = 0x5c7a68 }) {
  M.lathe([[0.9, 0, 0.5], [0.97, 0.02, 0.9], [0.95, 0.2, 1], [0.88, 0.24, 0.8], [0.86, 0.8, 1], [0.84, 0.86, 0.75], [0.8, 1.45, 1], [0.7, 1.8, 1], [0.42, 1.98, 1.05], [0.05, 2.04, 1]].map(([r, y, k]) => [r * s, y * s, k]), 20, c, Q.wall, { flat: false }); for (let j = 0; j < 4; j++) { const a = j * 1.5708; M.box(Math.sin(a) * 0.85 * s, 0.85 * s, Math.cos(a) * 0.85 * s, 0.12 * s, 1.2 * s, 0.05 * s, c, Q.wall, [0, a, 0]); for (let q = 0; q < 6; q++) { const b = a + 0.45 + (q % 3) * 0.33; M.box(Math.sin(b) * 0.8 * s, (1.4 + Math.floor(q / 3) * 0.2) * s, Math.cos(b) * 0.8 * s, 0.09 * s, 0.09 * s, 0.09 * s, c, Q.wall, [0, b, 0]); } }
  return M.tube([[-0.22, 2, 0], [-0.16, 2.3, 0], [0, 2.4, 0], [0.16, 2.3, 0], [0.22, 2, 0]].map((p) => p.map((v) => v * s)), 0.07 * s, 6, c, Q.wall).tube([[0, 2.35 * s, 0], [0, 3.6 * s, 0]], 0.04, 5, 0x2b2621, Q.wall);
}
/** 狛犬（台の上に座る）。正面 = +z。open = 口をあけた方 */
export function koma(M, { s = 1, c = 0xa29e92, open = 0 }) {
  const lo = s < 0.8 ? 1 : 0, e = (x, y, z, rx, ry, rz, k = 1) => { const big = rx > 0.2, U = (big ? 10 : 7) - lo * 2, V = (big ? 6 : 4) - lo; return M.sheet(U, V, (i, j) => { const a = (i / U) * 6.28319, b = -1.5708 + (j / V) * 3.14159; return [(x + Math.sin(a) * Math.cos(b) * rx) * s, (y + Math.sin(b) * ry) * s, (z + Math.cos(a) * Math.cos(b) * rz) * s, (i / U) * 1.6, (-j / V) * 0.8, k * (0.72 + 0.28 * (j / V))]; }, c, Q.stone); }, leg = (p, r) => M.tube(p.map((q) => q.map((v) => v * s)), r.map((v) => v * s), 6, c, Q.stone, { k: 0.92 });
  M.box(0, 0.05 * s, 0, 0.72 * s, 0.1 * s, 1.15 * s, c, Q.stone); e(0, 0.42, -0.26, 0.3, 0.32, 0.34); e(0, 0.68, 0.02, 0.27, 0.36, 0.28); e(0, 1.08, 0.2, 0.27, 0.25, 0.26); e(0, 1, 0.42, 0.17, 0.11, 0.14, 0.95); if (open) M.box(0, 0.94 * s, 0.52 * s, 0.22 * s, 0.05 * s, 0.1 * s, 0x2b2824, Q.stone);
  for (const q of [-1, 1]) { leg([[q * 0.17, 0.72, 0.18], [q * 0.18, 0.4, 0.3], [q * 0.18, 0.12, 0.34]], [0.11, 0.085, 0.09]); e(q * 0.18, 0.13, 0.4, 0.1, 0.07, 0.13); e(q * 0.27, 0.3, -0.18, 0.14, 0.22, 0.26); e(q * 0.27, 0.13, 0.06, 0.1, 0.07, 0.15); e(q * 0.22, 1.26, 0.12, 0.08, 0.1, 0.05); e(q * 0.1, 1.13, 0.43, 0.045, 0.045, 0.03, 0.6); for (let k = 0; k < 5; k++) e(q * (0.25 + (k % 2) * 0.03), 1.24 - k * 0.13, 0.08 - (k % 3) * 0.05, 0.1, 0.09, 0.1, 0.95); }
  for (let k = 0; k < 4; k++) e(0, 1.26 - k * 0.15, -0.03 - k * 0.05, 0.13, 0.11, 0.1); return leg([[0, 0.45, -0.5], [0, 0.75, -0.62], [0, 1.02, -0.5], [0, 1.16, -0.4]], [0.1, 0.17, 0.14, 0.03]);
}
/** 宝珠（塔や屋根の先の玉） */
export function jewel(M, { s = 1, c = 0xc8a24a }) { return M.lathe([[0.12, 0], [0.34, 0.16], [0.42, 0.4], [0.3, 0.68], [0.1, 0.9], [0.01, 1.15]].map(([r, y]) => [r * s, y * s]), 10, c, Q.wall, { flat: false }); }
/** 丸い柱（石の土台つき）。h = 高さ */
export function hashira(M, { r = 0.2, h, c = 0xb23422, base = 1 }) { M.tube([[0, 0.05, 0], [0, h, 0]], [r, r * 0.94], 10, c, Q.wall, { cap: [0, 0], k: [0.85, 0.8] }); if (base) M.lathe([[r * 1.9, 0], [r * 1.8, 0.1], [r * 1.2, 0.16]], 8, 0x98968c, Q.stone, { flat: false }); return M; }
/** 軒を支える組み物（斗栱）の列。x の向きに長さ len、間 step。+z へ張り出す */
export function tokyo(M, { len, step = 1.7, c = 0xb23422, s = 1, tip = 0xf0ece0 }) { const n = Math.max(1, Math.round(len / step)); for (let k = 0; k <= n; k++) { const x = -len / 2 + (len * k) / n; for (let q = 0; q < 2; q++) { const y = 0.16 * s + q * 0.3 * s, z = (0.2 + q * 0.32) * s; M.box(x, y, z * 0.6, 0.2 * s, 0.17 * s, z * 1.5 + 0.2, c, Q.wall).box(x, y + 0.03, z, (0.8 + q * 0.2) * s, 0.15 * s, 0.17 * s, c, Q.wall).box(x, y, z * 1.35 + 0.11, 0.2 * s, 0.17 * s, 0.02, tip, Q.wall); } } return M; }
