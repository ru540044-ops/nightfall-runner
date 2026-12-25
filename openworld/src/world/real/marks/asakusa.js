// 浅草寺（雷門・宝蔵門・本堂・五重塔）と、明治神宮の大鳥居（純ロジック。形だけ）。正面は +z
import { hallFine, sorin, towerFine } from '../../jp/halls.js';
import { L, rect } from './kit.js';

const RED = 0xc23a22, WOOD = 0x4a3526, WHITE = 0xece6d6, TILE = 0x5f6a70, STONE = 0x9b978b, K0 = { m: 'shikkui' };
/** ちょうちんに書く字。1 画 = [x0, y0, x1, y1]（-0.5..0.5、上が正） */
const KAMINARI = [[-0.34, 0.92, 0.34, 0.92], [-0.46, 0.74, 0.46, 0.74], [-0.46, 0.74, -0.46, 0.56], [0.46, 0.74, 0.46, 0.56], [0, 0.92, 0, 0.44], [-0.3, 0.62, -0.13, 0.62], [0.13, 0.62, 0.3, 0.62], [-0.3, 0.49, -0.13, 0.49], [0.13, 0.49, 0.3, 0.49], [-0.34, 0.34, 0.34, 0.34], [-0.34, 0.34, -0.34, -0.08], [0.34, 0.34, 0.34, -0.08], [-0.34, 0.13, 0.34, 0.13], [-0.34, -0.08, 0.34, -0.08], [0, 0.34, 0, -0.08]];
const MON = [-1, 1].flatMap((s) => [[s * 0.42, 0.92, s * 0.42, 0], [s * 0.42, 0.92, s * 0.08, 0.92], [s * 0.08, 0.92, s * 0.08, 0.54], [s * 0.42, 0.73, s * 0.08, 0.73], [s * 0.42, 0.54, s * 0.08, 0.54]]);
/** 大ちょうちん: まん中 (x, y, z)、高さ h、半径 r */
function lantern(K, x, y, z, h, r, near, chars = []) {
  const { M } = K, n = near ? 24 : 10, P = []; const N = near ? 16 : 4; for (let i = 0; i <= N; i++) { const t = i / N, v = t * 2 - 1; P.push([r * (0.62 + 0.38 * (1 - Math.abs(v) ** 2.6) ** 0.5) * (near && i % 2 ? 1.012 : 1), (v * h) / 2]); }
  K.flood(true, 0xff7a4a); M.at(x, y, z).lathe(P, n, 0xd0331f, L.flat, { flat: false }); K.flood(false); for (const s of [-1, 1]) M.lathe([[r * 0.66, s * h * 0.5 - 0.02], [r * 0.7, s * h * 0.5 + 0.02], [r * 0.7, s * h * 0.5 + s * h * 0.07]].sort((a, b) => a[1] - b[1]), n, 0x17181a, L.gloss, { flat: false }).lathe([[r * 0.72, s * h * 0.535 - 0.05], [r * 0.72, s * h * 0.535 + 0.05]], n, 0xd8a840, L.metal, { flat: false }); M.at(0, 0, 0);
  if (near) chars.forEach((C, k) => { const e = h * 0.33, oy = y + (k ? -e * 1.02 : e * 0.12), F = 1.72 / r; for (const [a, b, c, d] of C) { const Q = []; for (let i = 0; i <= 3; i++) { const t = i / 3, u = (a + (c - a) * t) * r * 0.62 * F, v = oy + (b + (d - b) * t) * e, w = Math.max(-1, Math.min(1, ((v - y) / h) * 2)), R = r * (0.62 + 0.38 * (1 - Math.abs(w) ** 2.6) ** 0.5) + 0.03, g = u / R; for (const s of [1, -1]) (Q[s > 0 ? 0 : 1] ||= []).push([x + Math.sin(g) * R * s, v, z + Math.cos(g) * R * s]); } for (const q of Q) K.line(q, 0.13 * r * 0.62, 0x141414, L.flat); } });
}
/** 遠くから見る、寄せ棟の屋根と箱 */
function plain(K, w, d, y0, y1, W, D, rise, c = RED) { K.block(0, y0, 0, w, y1 - y0, d, WHITE, L.shikkui).block(0, y1 - 0.8, 0, w + 0.4, 0.8, d + 0.4, c, L.flat); for (const q of [-0.5, -0.17, 0.17, 0.5]) for (const s of [-1, 1]) K.block(q * w, y0, (s * d) / 2, 0.7, y1 - y0, 0.5, c, L.flat); roof(K, y1, W, D, rise); }
function roof(K, y, W, D, rise) { const long = W > D, r = Math.abs(W - D) / 2 + Math.min(W, D) * 0.16, a = W / 2, b = D / 2, T = y + rise, e = long ? [[-r, T, 0], [r, T, 0]] : [[0, T, -r], [0, T, r]], C = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], q = (p) => K.M.quad(p, p.map((v) => [v[0] + v[2], -v[1] * 1.4]), TILE, L.kawara); if (long) { q([C[0], C[1], e[1], e[0]]); q([C[2], C[3], e[0], e[1]]); q([C[1], C[2], e[1], e[1]]); q([C[3], C[0], e[0], e[0]]); } else { q([C[1], C[2], e[0], e[1]]); q([C[3], C[0], e[1], e[0]]); q([C[0], C[1], e[1], e[1]]); q([C[2], C[3], e[0], e[0]]); } K.M.quad([C[3], C[2], C[1], C[0]], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x8f3326, L.flat); }
/** 門の柱と、左右の部屋（仁王のいる所）。w 幅、d 奥行き、h 柱の高さ、open まん中の通り道の幅 */
function posts(P, w, d, h, open) {
  P.box(STONE, 0, 0.16, 0, w + 1.6, 0.32, d + 1.8, { m: 'mikage' }); const X = [-w / 2, -open / 2, open / 2, w / 2]; for (const x of X) for (const z of [-d / 2, 0, d / 2]) P.mesh('hashira', x, 0.32, z, { r: 0.36, h, c: RED });
  for (const s of [-1, 1]) { const x = (s * (w + open)) / 4, b = (w - open) / 2 - 0.7; P.box(WHITE, x, h * 0.5, 0, b, h * 0.9, 0.2, { m: 'shikkui' }).box(0x5a1f16, x, h * 0.42, d / 2 - 0.5, b, h * 0.72, 0.06, { m: 'flat' }).box(0x5a1f16, x, h * 0.42, -d / 2 + 0.5, b, h * 0.72, 0.06, { m: 'flat' }); for (const e of [-1, 1]) for (let k = 0; k < 9; k++) P.box(RED, x - b / 2 + (b * (k + 0.5)) / 9, h * 0.44, e * (d / 2 - 0.42), 0.11, h * 0.76, 0.11, K0); for (const e of [-1, 1]) P.box(WHITE, x + (s * b) / 2, h * 0.5, (e * d) / 4, 0.2, h * 0.9, d / 2 - 0.8, { m: 'shikkui' }); }
  for (const y of [h * 0.86, h + 0.1]) for (const s of [-1, 0, 1]) P.box(RED, 0, y, (s * d) / 2, w + 1.1, 0.42, 0.34, K0); for (const x of X) P.box(RED, x, h + 0.1, 0, 0.34, 0.42, d + 1.1, K0);
}
const kumi = (P, w, d, y, s = 1) => { for (const e of [1, -1]) { P.mesh('tokyo', 0, y, (e * d) / 2, { len: w, step: 1.5, c: RED, s }, e > 0 ? 0 : Math.PI); P.mesh('tokyo', (e * w) / 2, y, 0, { len: d, step: 1.5, c: RED, s }, (e * Math.PI) / 2); } };
export function kaminarimon(K, near) {
  K.flood(true, 0xffc890); if (!near) { for (const x of [-5, 5]) K.block(x, 0, 0, 3.8, 6, 5.4, 0x9a3322, L.flat); K.block(0, 5.4, 0, 12.6, 1.8, 6.4, RED, L.flat); roof(K, 7.2, 17.6, 12.2, 4.4); return lantern(K, 0, 3.7, 0, 3.9, 1.65, false); }
  K.parts((P) => { posts(P, 11.4, 5.2, 5.7, 4.4); P.box(WHITE, 0, 6.8, 0, 11.4, 1.6, 5, K0); kumi(P, 11.6, 5.3, 6.15); P.mesh('roof', 0, 7.7, 0, { w: 17.6, d: 12.2, wall: [11.4, 5.2], rise: 3.9, tw: 12.4, gable: 0.62, c: TILE, under: 0x8f3326, tip: 0xf0ece0, gold: 1, barge: 0x9b2f22 }); P.box(0x7a1f14, 0, 5.05, 2.75, 3.2, 0.9, 0.14, { m: 'flat' }).box(0xd8a840, 0, 5.05, 2.83, 2.7, 0.56, 0.04, { m: 'metal' }); });
  lantern(K, 0, 3.05, 0, 3.7, 1.6, true, [KAMINARI, MON]); K.block(0, 5, 0, 0.16, 1.2, 0.16, 0x17181a);
  for (const s of [-1, 1]) for (const e of [-1, 1]) lantern(K, s * 6.7, 4.4, e * 2.9, 1.1, 0.36, false); K.flood(false);
}
/** 宝蔵門: 2 階建ての門 */
export function hozomon(K, near) {
  K.flood(true, 0xffc890); if (!near) { for (const x of [-8, 8]) K.block(x, 0, 0, 6, 8.6, 8, 0x9a3322, L.flat); K.block(0, 8, 0, 22.4, 1.4, 9.4, RED, L.flat).block(0, 9.4, 0, 20.4, 4.4, 7.6, WHITE, L.shikkui); roof(K, 13.8, 31, 18.6, 8); lantern(K, 0, 5.6, 0, 3.6, 1.4, false); return K.flood(false); }
  K.parts((P) => {
    posts(P, 21, 8, 8.2, 9); kumi(P, 21.2, 8.2, 8.5); P.box(WOOD, 0, 9.9, 0, 24.4, 0.3, 11.2, { m: 'ita' }); for (const e of [-1, 1]) { P.box(RED, 0, 10.9, e * 5.4, 24, 0.14, 0.14, K0).box(RED, 0, 10.5, e * 5.4, 24, 0.1, 0.1, K0).box(RED, e * 11.9, 10.9, 0, 0.14, 0.14, 10.8, K0); for (let k = 0; k <= 12; k++) P.box(RED, -12 + k * 2, 10.5, e * 5.4, 0.14, 1, 0.14, K0); }
    P.box(WHITE, 0, 12.2, 0, 19.6, 4.4, 7.2, K0); for (let k = 0; k <= 7; k++) for (const e of [-1, 1]) P.mesh('hashira', -9.8 + k * 2.8, 10, e * 3.62, { r: 0.24, h: 4, c: RED }); for (let k = 0; k < 7; k++) for (const e of [1, -1]) P.mesh('shoji', -8.4 + k * 2.8, 11.8, e * 3.66, { w: 2.2, h: 2.4, lit: k === 3 ? 1 : 0, c: WOOD }, e > 0 ? 0 : Math.PI);
    kumi(P, 19.8, 7.4, 14); P.mesh('roof', 0, 15.2, 0, { w: 31, d: 18.6, wall: [19.8, 7.4], rise: 6.6, tw: 17, gable: 0.45, c: TILE, under: 0x8f3326, tip: 0xf0ece0, gold: 1, barge: 0x9b2f22 });
  }); lantern(K, 0, 5.6, 0, 3.7, 1.36, true); K.flood(false);
}
/** 本堂: 高い段の上の、大きな屋根 */
export function hondo(K, near) {
  K.flood(true, 0xffc890); K.block(0, -2, 0, 47, 5, 43, 0xb0aca0, L.mikage); for (let k = 0; k < 9; k++) K.block(0, 0, 21.4 + (9 - k) * 0.42, 26, 0.33 * (k + 1), 0.44, 0xb8b4a8, L.mikage); for (const s of [-1, 1]) for (const e of [-1, 1]) { K.block(e * 18.3, 3.7, s * 21, 9.8, 0.16, 0.16, RED); for (let k = 0; k <= 5; k++) K.block(e * 13.4 + (e * k * 9.8) / 5, 3, s * 21, 0.2, 0.86, 0.2, RED); }
  if (near) K.parts((P) => hallFine(P, 0, 3, 0, 39, 34, 8.6, { rise: 9.4, porch: 1, roof: 0x3f464b })); else { plain(K, 39, 34, 3.6, 12.6, 46, 41, 14); K.block(0, 26, 0, 20, 1.6, 1.4, 0x4a5258); } lantern(K, 0, 6.9, 19.9, 4, 1.6, near); K.flood(false);
}
/** 五重塔 */
export function pagoda(K, near) {
  K.flood(true, 0xffc890); K.block(0, -1, 0, 17, 6, 17, 0xc9c2b2, L.mikage); let y = 5; for (let k = 0; k < 5; k++) { const w = 10.4 - k * 1.05, h = 5.6 - k * 0.24, n = w - 1.05; if (near) { const y0 = y; K.parts((P) => towerFine(P, 0, y0, 0, w, h, 3.1 - k * 0.12, n, k === 4)); } else { K.block(0, y, 0, w, h, w, k % 2 ? 0xd8c8b4 : 0xdccdb8, L.shikkui).block(0, y + h - 1.1, 0, w + 0.5, 1.1, w + 0.5, RED).block(0, y + 0.4, 0, w + 1.6, 0.5, w + 1.6, RED); roof(K, y + h, w + 6, w + 6, k === 4 ? 4 : 2.6); } y += h + 1.75; }
  if (near) { const y0 = y + 1.6; K.parts((P) => sorin(P, 0, y0, 0)); K.parts((P) => { P.pipe(0x8a9478, 0.16, [0, y0 + 8, 0], [0, y0 + 11, 0], 'metal'); }); } else K.bar([0, y, 0], [0, y + 12, 0], 0.7, 0x8a9478, L.metal); K.flood(false);
}
/** 明治神宮の大鳥居（木） */
export function bigTorii(K, near) {
  const { M } = K, c = 0x6f5138, n = near ? 16 : 8; K.flood(true, 0xffc890); for (const s of [-1, 1]) { M.at(s * 4.8, 0, 0).lathe([[0.9, 0], [0.9, 0.3], [0.62, 0.32], [0.56, 9.3]], n, c, L.paint, { flat: false }); } M.at(0, 0, 0); K.block(0, 7.2, 0, 11.6, 0.86, 0.42, c, L.ita).block(0, 8.06, 0, 0.7, 1.1, 0.36, c, L.ita).block(0, 8.1, 0.24, 0.9, 0.9, 0.1, 0xd8a840, L.metal);
  const curveTop = (h, w, d, a, up) => M.sweep(Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [t * w, h + up * Math.abs(t) ** 2.6, 0]; }), [[-d / 2, 0], [d / 2, 0], [d / 2 + 0.1, a], [-d / 2 - 0.1, a]], c, L.ita); curveTop(9.2, 7.7, 0.62, 0.52, 0.36); curveTop(9.72, 8.6, 0.86, 0.62, 0.46); K.flood(false);
}
export const gateSolids = (w, d, open, h) => () => [...[-1, 1].map((s) => [rect((w - open) / 2, d, (s * (w + open)) / 4), -2, h]), [rect(w + 3, d + 3), h, h + 6]];
