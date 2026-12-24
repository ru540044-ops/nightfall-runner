// 湯けむり温泉: 旅館・みやげ物屋・足湯・湯畑（配置だけ。純ロジック）
import { FOOT_SIGN, INN_SIGN } from './art.js';
import { chochin, noren, pickOf, toro, turned } from './bits.js';
import { faceOf, id, plotOf, plate } from './outer-kit.js';
import { shopHouse } from './house.js';

const KAWARA = [0x4a5157, 0x3f4a44, 0x5a4a42];
/** 木の旅館 n 階。間口 w・奥行 d、正面 +z。inn = 宿の種類（play/ryokan.js が、入口の名前の板を見つけて中に入れる） */
function ryokan(T, x, z, w, d, n, r, sign, inn) {
  const c = pickOf([0x6b4630, 0x7a5236, 0x5a4030], r), k = pickOf(KAWARA, r), f = z + d / 2; T.block(0x98958a, x, 0, z, w + 0.6, 0.5, d + 0.6, { m: 'ishi' }); for (let i = 0; i < n; i++) { const y = 0.5 + i * 3.3, s = 1 - i * 0.05; T.box(c, x, y + 1.65, z, w * s, 3.3, d * s, { m: 'ita', s: 1 }).box(0xefe8d6, x, y + 2.7, z, w * s + 0.08, 0.9, d * s + 0.08, { m: 'shikkui' }); const p = Math.floor(w / 3.2); for (let q = 0; q < p; q++) { const u = x - (w * s) / 2 + (q + 0.5) * ((w * s) / p); T.box(r() < 0.6 ? 0xffdca0 : 0xf4e6c4, u, y + 1.4, z + (d * s) / 2 + 0.05, 2.1, 1.9, 0.08, { m: 'lit' }).box(0x3a2a20, u, y + 1.4, z + (d * s) / 2 + 0.1, 0.08, 1.9, 0.04, {}).box(0x3a4a50, u, y + 1.5, z - (d * s) / 2 - 0.05, 1.8, 1.3, 0.08, { m: 'glass' }); }
    if (i) { T.box(c, x, y + 0.05, z + (d * s) / 2 + 0.6, w * s + 0.6, 0.14, 1.3, {}).box(c, x, y + 0.95, z + (d * s) / 2 + 1.2, w * s + 0.6, 0.1, 0.1, {}); for (let q = 0; q <= 8; q++) T.box(c, x - (w * s) / 2 + (q * w * s) / 8, y + 0.5, z + (d * s) / 2 + 1.2, 0.08, 0.9, 0.08, {}); } T.box(k, x, y + 3.3, z + (d * s) / 2 + 0.8, w * s + 1.6, 0.16, 1.9, { m: 'kawara', r: [0.24, 0, 0] }); for (let q = 0; q < 5; q++) if (!i) chochinAt(T, x - w * 0.4 + q * w * 0.2, 2.9, f + 1.5); }
  const y = 0.5 + n * 3.3, s = 1 - (n - 1) * 0.05; T.mesh('gable', x, y, z, { w: w * s, d: d * s, rise: d * 0.3, out: 1, c: k, wall: 0xefe8d6 }).low(() => { for (const q of [-1, 1]) T.box(k, x, y + d * 0.15, z + q * d * 0.27, w + 2, 0.3, d * 0.64, { r: [q * 0.54, 0, 0] }); }); noren(T, x, 2.7, f + 0.4, 4, pickOf([0x24406a, 0x7a1a14, 0x2f5a3a], r)); T.box(0x5a3a26, x, 4.4, f + 1.5, 5, 0.3, 3, {}).mesh('gable', x, 4.5, f + 1.4, { w: 5, d: 3, rise: 1, out: 0.5, c: k, wall: 0xefe8d6 }); T.box(0x2a1c14, x, 3.78, f + 2.94, 3.5, 1.06, 0.12, {}).art('n' + (INN_SIGN + inn), x, 3.78, f + 3.02, 3.3, 0.92); T.box(0x2a1c14, x + 4.6, 3, f + 0.3, 1.2, 3.8, 0.16, {}).art('v' + sign, x + 4.6, 3, f + 0.4, 0.9, 3.6);
}
const chochinAt = (T, x, y, z) => T.box(0xff9a4a, x, y, z, 0.34, 0.46, 0.34, { m: 'neon' });
/** 1 区画（72 × 78 m） */
export function onsenLot(P, R, r, l, art, center) {
  const [u0, u1, v0, v1] = R, m = (u0 + u1) / 2, z = (v0 + v1) / 2; P.floor(0x9a9486, m, z, u1 - u0, v1 - v0, 3, 'ishidatami'); if (center) return void yubatake(P, R, r); const { T, W, D } = plotOf(P, R, faceOf(l)), f = D / 2;
  { const n = 3 + Math.floor(r() * 2); ryokan(T, -W * 0.22, f - 14, W * 0.4, 14, n, r, 9, n - 3); } if (r() < 0.55) ryokan(T, W * 0.25, f - 13, W * 0.36, 13, 2 + Math.floor(r() * 2), r, 12, 2); else for (let k = 0; k < 3; k++) { const x = W * 0.12 + k * 9.4; shopHouse(turned(P, T.X(x, f - 8), T.Z(x, f - 8), T.dir), 8.6, 14, r, art); }
  // 裏の庭と露天風呂
  T.floor(0x6b7a42, 0, -D * 0.2, W - 2, D * 0.5, 4, 'kusa').box(0x7fb0b0, -W * 0.18, 0.22, -D * 0.22, 9, 0.1, 6, { m: 'water' }); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; T.mesh('rock', -W * 0.18 + Math.cos(a) * 5.6, 0, -D * 0.22 + Math.sin(a) * 4, { w: 1.7, h: 0.8, d: 1.4, seed: k, c: 0x7d7a70 }, a); } T.block(0x8a6a48, -W * 0.18, 0, -D * 0.22 - 6, 14, 2.2, 0.16, { m: 'ita' }); for (let k = 0; k < 7; k++) T.tree(k % 3 ? 'maple' : 'pine', -W * 0.42 + r() * W * 0.84, -D * 0.44 + r() * D * 0.2, 6 + r() * 5, id(r)); for (const s of [-1, 1]) toro(P, T.X(s * 5, f - 3), T.Z(s * 5, f - 3), 0.9);
}
/** 湯畑: お湯の流れる木の樋と、石の柵・足湯 */
function yubatake(P, [u0, u1, v0, v1], r) {
  plate(P, 11, (u0 + u1) / 2, v1 - 4, 9, 3.6);
  const m = (u0 + u1) / 2, z = (v0 + v1) / 2; P.box(0x8fc0b0, m, 0.2, z, 34, 0.1, 26, { m: 'water' }).floor(0xc8c0a0, m, z, 36, 28, 4, 'ishi'); for (let k = 0; k < 7; k++) P.box(0x6b4630, m - 13.5 + k * 4.5, 0.9, z - 2, 2.2, 0.5, 19, { m: 'ita' }).box(0xa8d8c8, m - 13.5 + k * 4.5, 1.16, z - 2, 1.6, 0.05, 19, { m: 'water' }); for (const s of [-1, 1]) { P.box(0x98958a, m, 0.55, z + s * 14, 37, 1.1, 0.6, { m: 'ishi', s: 1 }).box(0x98958a, m + s * 18, 0.55, z, 0.6, 1.1, 28, { m: 'ishi', s: 1 }); for (let k = 0; k < 7; k++) chochin(P, m - 16 + k * 5.4, 3, z + s * 15, 0xffd8a0, 1); P.pipe(0x2b2f33, 0.02, [m - 17, 3.4, z + s * 15], [m + 17, 3.4, z + s * 15], 'plain'); for (const q of [-17.4, 17.4]) P.pipe(0x5a4030, 0.1, [m + q, 0, z + s * 15], [m + q, 3.6, z + s * 15], 'plain'); }
  P.box(0x7fb0b0, m, 0.44, v1 - 9, 14, 0.08, 1.6, { m: 'water' }).box(0x8a6a48, m, 0.24, v1 - 9, 15.4, 0.44, 3.4, { m: 'ita', s: 1 }); for (const s of [-1, 1]) for (const q of [-1, 1]) P.pipe(0x5a4030, 0.14, [m + s * 7.4, 0, v1 - 9 + q * 2.4], [m + s * 7.4, 3, v1 - 9 + q * 2.4], 'plain'); P.box(0x2a1c14, m, 2.62, v1 - 6.5, 3.1, 0.94, 0.12, {}).art('n' + FOOT_SIGN, m, 2.62, v1 - 6.42, 2.9, 0.8); P.mesh('gable', m, 3, v1 - 9, { w: 15.4, d: 5.4, rise: 1.5, out: 0.6, c: 0x4a5157, wall: 0x8a6a48 }).low(() => P.box(0x4a5157, m, 3.6, v1 - 9, 17, 1.2, 6.6, {})); for (let k = 0; k < 8; k++) P.tree(k % 2 ? 'maple' : 'sakura', u0 + 5 + (k % 4) * ((u1 - u0 - 10) / 3), k < 4 ? v0 + 4 : v1 - 3, 5 + r() * 3, id(r));
}
