// 日本の町 4 か所の飾り。位置は集落の中心から。当たり判定は site-list3.js の keep が受け持つ（同じ位置に置く）
import { boat } from './city-kit.js';
import { chochin, noren, toro, torii, turned, vending } from './jp-bits.js';
import { tiled } from './jp-castle.js';

const SW = 0x5a4030, SH = 0xece6d6;
/** 町の入口 4 つに、門か鳥居。hw・hd = 町の半分の広さ */
function gates(P, hw, hd, kind) {
  for (const s of [-1, 1]) {
    if (kind === 'torii') { torii(P, 0, s * (hd + 1.4), 6.4, 6, 'x'); torii(P, s * (hw + 1.4), 0, 6.4, 6, 'z'); continue; }
    for (const q of [-1, 1]) { P.pipe(SW, 0.22, [q * 3.6, 0, s * (hd + 1)], [q * 3.6, 5, s * (hd + 1)], 'ita').pipe(SW, 0.22, [s * (hw + 1), 0, q * 3.6], [s * (hw + 1), 5, q * 3.6], 'ita'); chochin(P, q * 3, 3.7, s * (hd + 1), 0xe8482a, 1.7); chochin(P, s * (hw + 1), 3.7, q * 3, 0xe8482a, 1.7); }
    P.box(SW, 0, 4.7, s * (hd + 1), 9, 0.4, 0.4, { m: 'ita' }).box(0x3f464b, 0, 5.2, s * (hd + 1), 9.6, 0.3, 1.8, { m: 'kawara' }).box(SW, s * (hw + 1), 4.7, 0, 0.4, 0.4, 9, { m: 'ita' }).box(0x3f464b, s * (hw + 1), 5.2, 0, 1.8, 0.3, 9.6, { m: 'kawara' });
  }
}
/** 広場を囲む、ちょうちんの列 */
function lanterns(P, r, y = 4.4) { for (const s of [-1, 1]) { for (const q of [-1, 1]) P.pipe(SW, 0.09, [q * r, 0, s * r], [q * r, y + 0.4, s * r], 'ita'); for (let k = 0; k <= 10; k++) { const t = -1 + k / 5, d = y - Math.cos((t * Math.PI) / 2) * 0.7; chochin(P, t * r, d, s * r, k % 2 ? 0xe8482a : 0xf0d8a0, 0.8); if (k && k < 10) chochin(P, s * r, d, t * r, k % 2 ? 0xf0d8a0 : 0xe8482a, 0.8); } P.pipe(0x17191c, 0.02, [-r, y + 0.2, s * r], [0, y - 0.45, s * r], 'plain').pipe(0x17191c, 0.02, [0, y - 0.45, s * r], [r, y + 0.2, s * r], 'plain'); } }
/** 屋台の長屋（のれん・灯り）。w = 間口 */
function stallsRow(P, x, z, w, dir, c) { const T = turned(P, x, z, dir), n = Math.round(w / 4); T.box(SW, 0, 1.7, -0.4, w, 3.4, 4, { m: 'ita' }).box(0x3f464b, 0, 3.6, 0.2, w + 1, 0.24, 6, { r: [0.12, 0, 0], m: 'kawara' }); for (let k = 0; k < n; k++) { const u = -w / 2 + (w * (k + 0.5)) / n; T.box(0xd89a50, u, 1.6, 1.64, w / n - 0.5, 2, 0.06, { m: 'lit' }).box(0x7a5a3a, u, 0.95, 2.2, w / n - 0.4, 0.14, 0.9, {}); noren(T, u, 3, 2.3, w / n - 0.9, c[k % c.length]); T.art && T.box(0xd8381e, u + w / n / 2 - 0.2, 2.7, 2.5, 0.3, 0.44, 0.3, { m: 'neon' }); } }

export const STYLES_JP = {
  jpkaya(P, rnd) {
    gates(P, 48, 52, 'torii'); lanterns(P, 14);
    // 物見の蔵・足湯・大きな桜
    P.box(SH, 30, 2.4, -34, 9, 4.8, 7, { m: 'shikkui' }).box(SW, 30, 0.6, -34, 9.1, 1.2, 7.1, { m: 'ita' }); P.mesh('thatch', 30, 4.7, -34, { w: 9, d: 7, rise: 5, out: 1 }).low(() => { for (const s of [-1, 1]) P.box(0x6d5a3c, 30, 6.4, -34 + s * 2.3, 11, 0.6, 6.2, { r: [s * 0.72, 0, 0] }); P.box(0x54452e, 30, 8.3, -34, 11.4, 0.5, 1.2, {}); });
    P.box(0x8b877a, -31, 0.3, 33, 7, 0.6, 5, { m: 'stone' }).box(0x5fa3a8, -31, 0.62, 33, 6, 0.06, 4, { m: 'water' }); for (const s of [-1, 1]) for (const q of [-1, 1]) P.pipe(SW, 0.12, [-31 + s * 3.8, 0, 33 + q * 2.8], [-31 + s * 3.8, 3, 33 + q * 2.8], 'ita'); P.mesh('gable', -31, 3, 33, { w: 7.8, d: 5.8, rise: 1.7, c: 0x6d747a }).low(() => P.box(0x6d5a3c, -31, 3.3, 33, 9, 0.5, 7, {})); for (let k = 0; k < 5; k++) P.box(0xf0f0ea, -33 + k, 1.6 + k * 0.5, 33 + (k % 2) * 0.6, 0.9 + k * 0.2, 0.4, 0.9, { m: 'beacon' });
    P.tree('sakura', 33, 32, 11, 7101).tree('maple', -36, -36, 9, 7102); for (let k = 0; k < 8; k++) toro(P, (k % 2 ? 1 : -1) * 3.4, (k >> 1) * 7 + 20 - (k >> 2) * 62, 0.9); P.weeds(-44, 44, -48, 48, 90, rnd);
  },
  jpyoko(P) {
    gates(P, 48, 52, 'gate'); lanterns(P, 14, 4.8); const c = [0xb5382a, 0x24406a, 0x2f5a3a, 0xd0902a]; stallsRow(P, 30, 33, 16, 2, c); stallsRow(P, -30, 33, 16, 2, c); stallsRow(P, 30, -34, 16, 0, c);
    for (let k = 0; k < 3; k++) vending(P, -38.4 + k * 1.3, -44, 0, k); P.box(SW, -38, 1, -36, 1.4, 2, 1, { m: 'ita' }).box(0xc83a2a, -38, 2.1, -36, 1.8, 0.2, 1.4, {}); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { P.pipe(0x17191c, 0.02, [s * 2.7, 4.2, -46 + k * 15], [s * 2.7, 4.2, -31 + k * 15], 'plain'); chochin(P, s * 2.7, 3.8, -46 + k * 14, k % 2 ? 0xe8482a : 0xf0d8a0, 1); }
  },
  jpport(P, rnd) {
    gates(P, 48, 52, 'gate'); lanterns(P, 14); boat(P, 30, 32, 11, 3.4, 0x2f5f8a, 1);
    for (let r = 0; r < 2; r++) { const z = 30.8 + r * 2.6; for (let k = 0; k <= 4; k++) P.pipe(SW, 0.06, [-37 + k * 3, 0, z], [-37 + k * 3, 2.3, z], 'ita'); P.pipe(0xa08a5e, 0.03, [-37, 2.2, z], [-25, 2.2, z], 'plain'); for (let k = 0; k < 26; k++) P.box(k % 3 ? 0xb9c2c6 : 0xc79f72, -36.8 + k * 0.46, 1.88, z, 0.1, 0.46, 0.05, { m: 'metal', r: [0, rnd(), 0.1] }); }
    P.box(0x6f8a96, 32, 2, -34, 9, 4, 6, {}).box(0x3f464b, 32, 4.2, -34, 10, 0.3, 7, { m: 'kawara' }).box(0xd89a50, 32, 1.6, -30.96, 5, 2.4, 0.06, { m: 'lit' }); for (let k = 0; k < 10; k++) P.drum([0xc8642c, 0xd8b13a, 0x2f6fae][k % 3], 24.6 - (k % 5) * 0.9, k > 4 ? 0.6 : 0, -36, 0.4, 0.6); vending(P, 26, -30, 0, 2); vending(P, 24.8, -30, 0, 0);
  },
  jptera(P) {
    gates(P, 48, 52, 'gate'); lanterns(P, 14);
    P.box(SH, 31, 2, 33, 7, 4, 7, { m: 'shikkui' }).box(0xb23422, 31, 0.5, 33, 7.2, 1, 7.2, {}); tiled(P, 31, 4, 33, 7, 7, 2, 1.5, 0x3f464b); P.box(0xffd89a, 31, 1.9, 29.44, 2.6, 2.4, 0.08, { m: 'lit' });   // お堂
    stallsRow(P, -32, 33, 9, 2, [0x6a3f6a, 0xb5382a]); P.box(0x8b877a, -31, 0.3, -34, 9, 0.6, 6, { m: 'stone' }).box(0x3f7f86, -31, 0.62, -34, 8, 0.06, 5, { m: 'water' }).box(0xb23422, -31, 1.1, -34, 1.8, 0.16, 7.4, {}); P.tree('maple', 33, -34, 10, 7201); for (const s of [-1, 1]) for (let k = 0; k < 8; k++) toro(P, s * 3.3, -46 + k * 4 + (k > 3 ? 60 : 0), 0.9);
  },
};
