// みなと新都心: 高いビル・タワーマンション・海ぞいの遊歩道・国際展示場と観覧車（配置だけ。純ロジック）
import { JP_CARS, pickOf, turned, vending } from './bits.js';
import { faceOf, id, plotOf, slab, stalls, plate } from './outer-kit.js';
import { mansion, office } from './town.js';
import { glassTower } from '../us/tower.js';

/** 観覧車の中心（回る部分は render/spin.js） */
export const BIG_WHEEL = { x: 2520, y: 24.1, z: 1534 };
const plaza = (P, [u0, u1, v0, v1], r) => { P.floor(0xb7b2a6, (u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0, 3, 'granite'); for (const s of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const u = (u0 + u1) / 2 + s * ((u1 - u0) / 2 - 4 - k * 6), v = (v0 + v1) / 2 + e * ((v1 - v0) / 2 - 3); P.tree('leaf', u, v, 6 + r() * 2, id(r)); P.box(0x8f8c82, u, 0.3, v, 2, 0.5, 2, { m: 'granite' }); } };
/** 1 区画（72 × 78 m）に、高いビル 1〜2 棟。k は街のまん中への近さ 0..1 */
export function bayLot(P, rect, r, l, near, art) {
  plaza(P, rect, r); const { T, W, D } = plotOf(P, rect, faceOf(l)), t = r(); if (t < 0.5) { const n = 16 + Math.floor(r() * 14 + near * 22); glassTower(T, Math.min(W - 18, 44), Math.min(D - 24, 40), n, r, art); }
  else if (t < 0.72) { const n = 12 + Math.floor(r() * 12), w = (W - 14) / 2; for (const s of [-1, 1]) office(turned(P, T.X(s * (w / 2 + 2), 0), T.Z(s * (w / 2 + 2), 0), T.dir), w - 1, Math.min(30, D - 22), n + (s > 0 ? 5 : 0), r, art, {}); }
  else if (t < 0.92) { const S = plotOf(P, rect, 0), n = 18 + Math.floor(r() * 12); mansion(S.T, Math.min(46, S.W - 16), 18, n, r, {}); stalls(P, (rect[0] + rect[1]) / 2, rect[3] - 7, 16, r, JP_CARS, 0.5); } else { P.floor(0x7f9a4c, (rect[0] + rect[1]) / 2, (rect[2] + rect[3]) / 2, W * 0.7, D * 0.6, 4, 'lawn'); for (let k = 0; k < 14; k++) P.tree(k % 2 ? 'leaf' : 'ginkgo', rect[0] + 10 + r() * (rect[1] - rect[0] - 20), rect[2] + 10 + r() * (rect[3] - rect[2] - 20), 7 + r() * 5, id(r)); }
}
/** 海ぞいの遊歩道: 板の道・やし・ベンチ・手すり。南が海 */
export function bayside(P, [u0, u1, v0, v1], r, I) {
  const W = u1 - u0, D = v1 - v0, m = (u0 + u1) / 2, e = v1 - 1; P.floor(0x86a052, m, (v0 + v1) / 2, W, D, 3, 'lawn').floor(0xc9c0ac, m, v0 + 14, W, 10, 4, 'paver').box(0xa07a54, m, 0.1, v1 - 12, W, 0.2, 22, { m: 'ita' }).box(0x9a978c, m, -0.6, v1 + 0.2, W + 20, 1.7, 1.4, { m: 'mikage' }); for (let k = 0; k < Math.floor(W / 6); k++) P.pipe(0xe8eaea, 0.05, [u0 + 3 + k * 6, 0.2, e], [u0 + 3 + k * 6, 1.25, e], 'metal'); for (const y of [0.7, 1.2]) P.pipe(0xe8eaea, 0.045, [u0, y, e], [u1, y, e], 'metal'); P.solid(m, 0.6, e, W + 20, 1.2, 0.16);
  for (let k = 0; k < 9; k++) { const u = u0 + 8 + k * ((W - 16) / 8); P.tree('palm', u, v1 - 25, 8 + r() * 3, id(r)); if (k % 2) P.lamp(u + 4, v1 - 5, 4.4, 0, -1); else P.mesh('scan', u + 3, 0.2, v1 - 8, { id: 'bench', s: [1.3, 1, 1] }, Math.PI); } for (let k = 0; k < 16; k++) P.tree(['sakura', 'leaf', 'ginkgo'][k % 3], u0 + 6 + r() * (W - 12), v0 + 26 + r() * (D - 60), 7 + r() * 4, id(r)); if (I % 3 === 0) { stalls(P, m, v0 + 5, 30, r, JP_CARS, 0.4); for (let k = 0; k < 3; k++) vending(P, m + k * 1.2, v0 + 21, 0, k); }
}
/** 国際展示場「みなとメッセ」（東側の街区は、観覧車の広場） */
export function expo(P, [u0, u1, v0, v1], r, east, art) {
  const W = u1 - u0, D = v1 - v0, m = (u0 + u1) / 2, z = (v0 + v1) / 2; P.floor(0xbdb7a8, m, z, W, D, 3, 'granite'); if (east) { const { x, y, z: c } = BIG_WHEEL; P.box(0xd9d2c0, x, 0.4, c, 18, 0.8, 16, { m: 'concrete', s: 1 }); for (const s of [-1, 1]) for (const a of [-1, 1]) P.pipe(0xf4f0e6, 0.36, [x + a * 9, 0.4, c + s * 4.4], [x, y, c + s * 2.4], 'plain'); hutRow(P, u0, v1 - 14, W, r, art); for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.283; P.tree('palm', x + Math.cos(a) * 34, c + Math.sin(a) * 30, 8 + r() * 2, id(r)); } return; }
  const w = W - 10, d = D * 0.62, f = z - 8 + d / 2, n = 6; slab(P, m, 0, z - 8, w, 15, d, 0xdfe3e4, { m: 'metal', fl: 15 }); for (let k = 0; k < n; k++) { const x = m - w / 2 + (k + 0.5) * (w / n); for (const s of [-1, 1]) P.box(0xf2f4f4, x + (s * w) / n / 4, 18, z - 8, w / n / 2 + 1, 0.5, d + 8, { m: 'metal', r: [0, 0, s * -0.42] }); P.pipe(0xf2f4f4, 0.4, [x, 0, f + 3.4], [x, 19.6, f + 3.4], 'metal'); P.box(0xdcecff, x, 6, f + 0.1, w / n - 2, 11, 0.14, { m: 'lit' }); } P.box(0x23272b, m, 13, f + 0.7, 34, 5, 0.6, {}).art('screen1', m - 8.4, 13, f + 1.04, 15, 4.4).art('screen0', m + 8.4, 13, f + 1.04, 15, 4.4); plate(P, 14, m, v1 - 9, 12, 5);
  for (let k = 0; k < 10; k++) { P.pipe(0xc9cdce, 0.1, [u0 + 12 + k * 12, 0, v1 - 6], [u0 + 12 + k * 12, 10, v1 - 6], 'metal').box([0xd8442e, 0x2f6fae, 0xf2b01c, 0x2f7a52][k % 4], u0 + 13.4 + k * 12, 8.6, v1 - 6, 2.6, 1.7, 0.06, {}); }
}
const hutRow = (P, u0, v, W, r, art) => { for (let k = 0; k < 6; k++) { const u = u0 + 12 + k * ((W - 24) / 5), c = pickOf([0xd8442e, 0x18a0a8, 0xf2b01c, 0xe8a8b8, 0x5a7ab8], r); P.block(c, u, 0, v, 8, 3.4, 5, { m: 'siding' }).box(0xffe2b4, u, 1.7, v - 2.55, 6, 1.7, 0.1, { m: 'lit' }).box(0xf4f0e6, u, 3.7, v - 0.6, 9, 0.3, 6.6, {}); art(P, 'h', u, 4.8, v - 2.5, 5.6, Math.PI); P.box(0x23272b, u, 4.8, v - 2.36, 5.8, 1.6, 0.16, {}); } };
