// 里山: 田んぼ・畑とビニールハウス・茶畑・太陽光・ゴルフ場（配置だけ。純ロジック）。1 街区 = 約 137 × 149 m
import { bicycle, pickOf, torii, vending } from './bits.js';
import { farmFine } from './halls.js';
import { plate } from './outer-kit.js';

const RICE = [0x7fa63e, 0x8fb04a, 0x6f9a3a, 0xc9b455, 0xb8b04c], KAYA = 0x6d5a3c, rnd = (r, a, b) => a + r() * (b - a), id = (r) => 1 + Math.floor(r() * 9e5);
/** かやぶきか瓦の農家。庭木・軽トラ・納屋つき */
export function farmhouse(P, u, v, r) {
  const w = 14, d = 9; P.floor(0x9a8c70, u, v + 4, 30, 24, 4, 'jari').solid(u, 1.6, v, w, 3.2, d); P.fine(() => farmFine(P, u, v, w, d, Math.floor(Math.abs(u * 3 + v)))); P.low(() => { P.box(0x5a4030, u, 1.6, v, w, 3.2, d, {}); const h = 7.4, L = Math.hypot(h, d / 2 + 1.4), a = Math.atan2(h, d / 2 + 1.4); for (const s of [-1, 1]) P.box(KAYA, u, 3.2 + h / 2, v + (s * (d / 2 + 1.4)) / 2, w + 2.4, 0.9, L, { r: [s * a, 0, 0] }); });
  P.block(0x6b5644, u + 12, 0, v - 4, 6, 3, 5, { m: 'ita' }).box(0x59656a, u + 12, 3.2, v - 4, 7, 0.24, 6.2, { m: 'metal' }).tree('leaf', u - 11, v - 6, 8 + r() * 4, id(r)).tree(r() < 0.5 ? 'maple' : 'sakura', u - 10, v + 9, 5 + r() * 3, id(r)); P.car(pickOf([0xf0f0ea, 0xe8e6dc, 0x9fb8a8], r), u + 9, v + 8, 'z', { len: 3.4 }); if (r() < 0.6) bicycle(P, u + 4, v + 6, r() * 3); P.bushes(u - 14, u + 14, v + 14, v + 15.5, 8, r);
}
/** 電柱の列 */
const poles = (P, u0, u1, v) => { const n = Math.max(2, Math.round((u1 - u0) / 34)); for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; P.pipe(0x8a8880, 0.15, [u, 0, v], [u, 8.6, v], 'concrete').box(0x6a6a66, u, 7.9, v, 0.12, 0.12, 1.8, {}).solid(u, 3, v, 0.3, 6, 0.3); if (k) for (const s of [-0.8, 0.8]) P.pipe(0x17191c, 0.02, [u - (u1 - u0) / n, 8, v + s], [u, 8, v + s], 'plain'); } };
/** 田んぼ 1 街区: あぜ道で区切った水田・用水路・農家か鎮守の森 */
export function paddies(P, [u0, u1, v0, v1], r) {
  const W = u1 - u0, D = v1 - v0, nx = 3, nz = 4, w = W / nx, d = (D - 5) / nz, home = Math.floor(r() * 12), wood = r() < 0.3 ? (home + 5) % 12 : -1; P.box(0x55707a, (u0 + u1) / 2, 0.1, v1 - 1.5, W, 0.06, 1.5, { m: 'water' }); for (const s of [-1, 1]) P.box(0x9a978c, (u0 + u1) / 2, 0.16, v1 - 1.5 + s * 0.9, W, 0.32, 0.24, { m: 'concrete' });
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const k = i * nz + j, u = u0 + (i + 0.5) * w, v = v0 + (j + 0.5) * d, a = w - 3, b = d - 2.4; if (k === home) { farmhouse(P, u, v - 2, r); continue; } if (k === wood) { grove(P, u, v, a, b, r); continue; }
    const c = pickOf(RICE, r), t = r(); for (const s of [-1, 1]) P.box(0x76824c, u, 0.13, v + s * (b / 2 + 0.4), a + 1.4, 0.26, 0.6, { m: 'kusa' }).box(0x76824c, u + s * (a / 2 + 0.4), 0.13, v, 0.6, 0.26, b, { m: 'kusa' });
    if (t < 0.4) { P.box(0x55707a, u, 0.09, v, a, 0.06, b, { m: 'water' }); for (let q = 0; q < Math.floor(a / 2.2); q++) P.box(c, u - a / 2 + 1.4 + q * 2.2, 0.24, v, 0.16, 0.34, b - 1.6, {}); } else if (t < 0.86) { const n = Math.floor(a / 3.2); for (let q = 0; q < n; q++) P.box(c, u - a / 2 + (q + 0.5) * (a / n), 0.36, v, a / n - 0.35, 0.72, b - 0.8, { m: 'lawn' }); } else { P.floor(0x8a744e, u, v, a, b, 4, 'jari'); for (let q = 0; q < 5; q++) { const x = u - a / 2 + 4 + q * ((a - 8) / 4); P.pipe(0x7a5a3a, 0.05, [x, 0, v - b * 0.3], [x, 1.7, v - b * 0.3], 'plain').pipe(0x7a5a3a, 0.05, [x, 0, v + b * 0.3], [x, 1.7, v + b * 0.3], 'plain').pipe(0x7a5a3a, 0.05, [x, 1.6, v - b * 0.3], [x, 1.6, v + b * 0.3], 'plain').box(0xc9a85a, x, 1.15, v, 0.7, 1.1, b * 0.56, { m: 'kaya' }); } }
    if (r() < 0.16) { const x = u + a * 0.3, z = v + b * 0.2; P.pipe(0x7a5a3a, 0.05, [x, 0, z], [x, 2, z], 'plain').pipe(0x7a5a3a, 0.04, [x - 0.8, 1.4, z], [x + 0.8, 1.4, z], 'plain').box(pickOf([0x3f5f8a, 0xb0382a, 0xd8d0b8], r), x, 1.2, z, 0.7, 0.8, 0.3, {}).box(0xe6d2a4, x, 1.86, z, 0.36, 0.36, 0.36, {}).box(0xc9a85a, x, 2.1, z, 0.9, 0.1, 0.9, {}); }
  }
  poles(P, u0 + 3, u1 - 3, v0 + 1.2); P.weeds(u0, u1, v1 - 4, v1, 26, r); if (r() < 0.4) P.car(0xf0f0ea, u0 + W * 0.4, v1 - 4.6, 'x', { len: 3.4 });
}
/** 鎮守の森: 鳥居と小さなお社 */
function grove(P, u, v, w, d, r) { P.floor(0x59663e, u, v, w, d, 4, 'kusa').floor(0x9a968a, u, v + d * 0.2, 2, d * 0.6, 5, 'stone'); torii(P, u, v + d / 2 - 2, 3, 3.2); P.block(0x7a3a2a, u, 0, v - d * 0.2, 3, 2.6, 2.6, { m: 'ita' }).mesh('gable', u, 2.6, v - d * 0.2, { w: 3, d: 2.6, rise: 1, out: 0.6, c: 0x65776d, wall: 0x7a3a2a }).low(() => P.box(0x3f4a44, u, 3.1, v - d * 0.2, 4.2, 0.9, 3.8, {})); for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.283 + 1.9; P.tree(k % 3 ? 'pine' : 'leaf', u + Math.cos(a) * w * 0.4, v - d * 0.06 + Math.sin(a) * d * 0.36, 10 + r() * 6, id(r)); } }
/** 畑とビニールハウス */
export function farms(P, [u0, u1, v0, v1], r) {
  const W = u1 - u0, D = v1 - v0, mid = (u0 + u1) / 2, GREEN = [0x5f8f3a, 0x86a84a, 0x4f7a34, 0x9ab04e, 0x7a9a5a]; for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const u = u0 + 9 + i * 11, v = v0 + D * (0.25 + j * 0.34), L = D * 0.29; P.pipe(0xe4eae6, 3.3, [u, 0, v - L / 2], [u, 0, v + L / 2], 'paint').solid(u, 1.4, v, 5.8, 2.8, L); for (let k = 0; k <= 6; k++) P.pipe(0xa8b4b4, 3.34, [u, 0, v - L / 2 + (k * L) / 6 - 0.05], [u, 0, v - L / 2 + (k * L) / 6 + 0.05], 'metal'); for (const s of [-1, 1]) P.box(0x8fa8a0, u, 1, v + s * (L / 2 + 0.05), 1.8, 2, 0.1, { m: 'glass' }); }
  const x0 = u0 + 52, w = u1 - x0; for (let j = 0; j < 4; j++) { const v = v0 + (j + 0.5) * (D / 4), b = D / 4 - 4, n = Math.floor(w / 1.9); P.floor(0x7a5f42, (x0 + u1) / 2, v, w - 1, b, 4, 'jari'); const c = pickOf(GREEN, r), e = pickOf(GREEN, r), h = rnd(r, 0.3, 0.9); for (let k = 0; k < n; k++) P.box(k % 2 ? c : e, x0 + 1.2 + k * 1.9, h / 2 + 0.06, v, 0.95, h, b - 1.4, { m: 'lawn' }); }
  farmhouse(P, mid - W * 0.3, v1 - 13, r); poles(P, u0 + 3, u1 - 3, v0 + 1.2); vending(P, u0 + 2, v1 - 1.4, 0, 1); P.box(0xa8885a, u0 + 34, 1.3, v1 - 4, 5, 2.6, 2.4, { m: 'ita', s: 1 }).box(0xd8481e, u0 + 34, 2.9, v1 - 3.6, 6, 0.2, 3.6, {});   // 無人の野菜売り場
  for (let k = 0; k < 6; k++) P.box(pickOf([0xd8301c, 0x7ab04a, 0xf0a030, 0xe8e6d8], r), u0 + 32 + k * 0.8, 1.05, v1 - 2.7, 0.6, 0.3, 0.5, {});
}
/** 茶畑: 丸く刈った茶の木の列と、霜よけの扇風機 */
export function tea(P, [u0, u1, v0, v1], r) {
  const W = u1 - u0, D = v1 - v0, n = Math.floor(D / 2.6); for (let k = 0; k < n; k++) { const v = v0 + 1.6 + k * 2.6; for (let q = 0; q < 3; q++) P.pipe(k % 3 ? 0x4f7a34 : 0x5d8a3c, 0.95, [u0 + 2 + (q * W) / 3, 0.12, v], [u0 - 1.6 + ((q + 1) * W) / 3, 0.12, v], 'lawn'); } for (let q = 0; q < 3; q++) P.solid(u0 + W * (q + 0.5) / 3, 0.4, (v0 + v1) / 2, 0.2, 0.8, 0.2);
  for (let k = 0; k < 7; k++) { const u = u0 + 12 + r() * (W - 24), v = v0 + 12 + r() * (D - 24); P.pipe(0xd8dcdc, 0.08, [u, 0, v], [u, 6.6, v], 'metal').solid(u, 2, v, 0.2, 4, 0.2).box(0xe8ecec, u, 6.6, v, 0.3, 0.3, 0.7, {}).box(0xe8ecec, u + 0.2, 6.6, v + 0.4, 0.1, 1.5, 0.16, { r: [0, 0, 0.5] }).box(0xe8ecec, u + 0.2, 6.6, v + 0.4, 0.1, 0.16, 1.5, { r: [0.5, 0, 0] }); }
  farmhouse(P, u1 - 17, v0 + 14, r); for (let k = 0; k < 4; k++) P.tree('leaf', u0 + 5 + r() * (W - 10), v1 - 3, 7 + r() * 4, id(r));
}
/** 太陽光発電所 */
export function solar(P, [u0, u1, v0, v1], r) {
  const W = u1 - u0, D = v1 - v0, n = Math.floor((D - 12) / 6.4); for (let k = 0; k < n; k++) for (let q = 0; q < 4; q++) { const w = (W - 14) / 4 - 2, u = u0 + 7 + (q + 0.5) * ((W - 14) / 4), v = v0 + 9 + k * 6.4; P.box(0x1c2c4a, u, 1.35, v, w, 0.1, 4, { m: 'glass', r: [0.45, 0, 0] }).solid(u, 1.1, v, w, 1.4, 3); for (const s of [-0.4, 0, 0.4]) P.pipe(0x9aa1a6, 0.06, [u + s * w, 0, v - 1], [u + s * w, 2, v - 1.2], 'metal'); }
  P.fence(u0 + 2, v0 + 2, u1 - 2, v0 + 2, 2).fence(u0 + 2, v1 - 2, u1 - 2, v1 - 2, 2).fence(u0 + 2, v0 + 2, u0 + 2, v1 - 2, 2).fence(u1 - 2, v0 + 2, u1 - 2, v1 - 2, 2).block(0xd8dcdc, u0 + 6, 0, v1 - 6, 4, 2.6, 2.6, { m: 'metal' }).weeds(u0 + 3, u1 - 3, v0 + 3, v1 - 3, 70, r);
}
/** ゴルフ場: 1 ホール */
export function golf(P, [u0, u1, v0, v1], r) {
  const W = u1 - u0, D = v1 - v0, m = (u0 + u1) / 2, z = (v0 + v1) / 2, s = r() < 0.5 ? 1 : -1; P.floor(0x86ad52, m, z, W * 0.46, D - 16, 4, 'lawn').floor(0x9cc25e, m + s * W * 0.06, v0 + 24, 24, 22, 5, 'lawn'); P.pipe(0xf0f0ea, 0.04, [m + s * W * 0.06, 0, v0 + 22], [m + s * W * 0.06, 2.4, v0 + 22], 'plain').box(0xe8301c, m + s * W * 0.06 + 0.4, 2.1, v0 + 22, 0.8, 0.5, 0.04, {});
  for (let k = 0; k < 4; k++) P.floor(0xe0cf9c, m + (k % 2 ? 1 : -1) * W * 0.2, v0 + 20 + k * 26, 9, 7, 6, 'sand'); P.box(0x3f7f88, m - s * W * 0.32, 0.1, z + D * 0.12, 26, 0.05, 34, { m: 'water' }).floor(0xcdbb98, m + s * W * 0.3, z, 2.4, D - 6, 6, 'jari'); for (let k = 0; k < 24; k++) { const q = k % 2 ? 1 : -1; P.tree(k % 3 ? 'pine' : 'leaf', m + q * W * (0.38 + r() * 0.1), v0 + 4 + r() * (D - 8), 8 + r() * 6, id(r)); } P.car(0xf4f2ea, m + s * W * 0.3, z + 20, 'z', { len: 2.6 }); if (r() < 0.4) plate(P, 15, m, v1 - 4, 8);
}
