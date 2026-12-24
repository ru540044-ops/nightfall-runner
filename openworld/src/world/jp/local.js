// 田んぼのローカル線: 線路・踏切・小さな駅（配置だけ。純ロジック）。街区の列 J = -2 の中を、東西にまっすぐ走る
import { pickOf } from './bits.js';
import { CX } from './grid.js';
import { HALF, streetV } from './plan.js';

export const LOCAL = { i0: -26, i1: -12, j: -2, z: -226, y: 0.34 };
export const LOCAL_X = [LOCAL.i0 * 6 * CX + 20, (LOCAL.i1 + 1) * 6 * CX - 16];
/** 線路のある街区か */
export const onLocal = (I, J) => J === LOCAL.j && I >= LOCAL.i0 && I <= LOCAL.i1;
/** 踏切の表 [{ x, w 道の広さ, half 道の半分の幅 }] */
export const crossings = () => { const out = []; for (let I = LOCAL.i0 + 1; I <= LOCAL.i1; I++) { const w = streetV(I * 6, LOCAL.j * 6 + 5); if (w && w < 3) out.push({ x: I * 6 * CX, z: LOCAL.z, w, half: HALF[w] }); } return out; };
/** 駅 [x, 名前] */
export const HALTS = [[LOCAL_X[0] + 26, '山ノ辺駅'], [LOCAL_X[1] - 26, '西星渡駅']];
const YB = 0xf2c81c, BK = 0x1b1d20, ST = 0xc8ccce;
/** 踏切の柱・×の印・警報の灯り・箱・注意の看板。s = -1 北から来る車の側、1 南から */
function post(P, c, s) {
  const { x, z, half } = c, px = x - s * (half + 0.75), pz = z + s * 3.6, f = s > 0 ? 0 : Math.PI, d = s * 0.1; for (let k = 0; k < 6; k++) P.box(k % 2 ? YB : BK, px, 0.35 + k * 0.6, pz, 0.13, 0.6, 0.13, { m: 'gloss' }); P.solid(px, 1.6, pz, 0.3, 3.2, 0.3);
  for (const q of [-1, 1]) for (let k = 0; k < 5; k++) { const t = (k - 2) * 0.24; P.box(k % 2 ? YB : BK, px + t * 0.86, 3.5 + q * t * 0.62, pz + d, 0.25, 0.15, 0.03, { r: [0, 0, q * 0.62], m: 'gloss' }); } P.box(BK, px, 2.62, pz + d, 0.98, 0.42, 0.05, { m: 'gloss' }); for (const q of [-1, 1]) P.box(0x4a1410, px + q * 0.28, 2.62, pz + d * 1.6, 0.24, 0.24, 0.08, { m: 'gloss' }).box(BK, px + q * 0.28, 2.79, pz + d * 2.2, 0.3, 0.05, 0.22, {});
  P.box(ST, px - s * 0.9, 0.75, pz, 0.7, 1.4, 0.5, { m: 'metal', s: 1 }).box(BK, px, 3.98, pz, 0.24, 0.26, 0.24, { m: 'gloss' }).box(ST, px, 0.95, pz + s * 0.02, 0.34, 0.5, 0.4, { m: 'metal' }); P.box(0xf4f2ea, x + s * 0.02 - s * half / 2, 0.075, z + s * 5.4, half - 0.3, 0.02, 0.4, {});
  const qx = x - s * (half + 0.6), qz = z + s * 17; P.pipe(0x9aa1a6, 0.035, [qx, 0, qz], [qx, 2.9, qz], 'metal').art('xk8', qx, 2.5, qz + d * 0.6, 0.82, 0.82, f).solid(qx, 1.2, qz, 0.12, 2.4, 0.12);
}
/** 小さな無人駅 */
function halt(P, x, z) {
  P.block(0xa9a69c, x, 0, z + 3.5, 42, 1.0, 3.4, { m: 'concrete' }).box(0xf2c81c, x, 1.02, z + 2.4, 42, 0.02, 0.3, {}).box(0xf4f2ea, x, 1.02, z + 1.92, 42, 0.02, 0.12, {}); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) P.box(0xa9a69c, x + s * (21.2 + k * 0.4), 0.86 - k * 0.24, z + 3.5, 0.4, 0.2, 3.2, { m: 'concrete' }).solid(x + s * (21.2 + k * 0.4), (0.96 - k * 0.24) / 2, z + 3.5, 0.4, 0.96 - k * 0.24, 3.2);
  for (const u of [-3.4, 3.4]) P.pipe(0x6a4a30, 0.09, [x + u, 1, z + 4.7], [x + u, 3.4, z + 4.7], 'ita').pipe(0x6a4a30, 0.09, [x + u, 1, z + 3], [x + u, 3.2, z + 3], 'ita'); P.box(0x6a4a30, x, 1.95, z + 4.85, 7, 1.9, 0.1, { m: 'ita', s: 1 }).box(0x59656a, x, 3.42, z + 3.7, 8, 0.12, 3.2, { m: 'kawara', r: [0.08, 0, 0] }).box(0x8a5f3c, x, 1.45, z + 4.4, 5, 0.08, 0.5, { m: 'ita' }).box(0xffe6b8, x, 3.2, z + 3.6, 1.2, 0.06, 0.14, { m: 'neon' });
  for (const u of [-9, 9]) { P.pipe(0x9aa1a6, 0.05, [x + u - 0.9, 1, z + 4.4], [x + u - 0.9, 2.9, z + 4.4], 'metal').pipe(0x9aa1a6, 0.05, [x + u + 0.9, 1, z + 4.4], [x + u + 0.9, 2.9, z + 4.4], 'metal').box(0xf6f4ec, x + u, 2.4, z + 4.4, 2, 0.95, 0.06, { m: 'gloss' }).box(0x2f7a5c, x + u, 2.05, z + 4.36, 2, 0.16, 0.06, { m: 'gloss' }); P.lamp(x + u * 1.6, z + 4.9, 4.4, 0, -1); }
}
/** 街区 I の線路。rest(四角) = 残りの土地を、もとの田畑で作る */
export function localLot(P, [u0, u1, v0, v1], r, I, rest) {
  const z = LOCAL.z, x0 = I * 6 * CX, x1 = x0 + 6 * CX, a = Math.max(x0, LOCAL_X[0] - 6), b = Math.min(x1, LOCAL_X[1] + 6), wl = HALF[streetV(I * 6, LOCAL.j * 6 + 5)], wr = HALF[streetV(I * 6 + 6, LOCAL.j * 6 + 5)], p = Math.max(a, x0 + (wl ? wl + 0.4 : 0)), q = Math.min(b, x1 - (wr ? wr + 0.4 : 0)), m = (p + q) / 2;
  P.box(0x7a746a, m, 0.09, z, q - p, 0.18, 3.6, { m: 'jari' }).box(0x7f8a4c, m, 0.05, z, q - p, 0.1, 7.6, { m: 'kusa' }); const n = Math.floor((q - p) / 1.3); for (let k = 0; k < n; k++) P.box(0x5a4636, p + (k + 0.5) * ((q - p) / n), 0.2, z, 0.24, 0.12, 2, { m: 'ita' });
  for (const s of [-0.53, 0.53]) P.box(0x8f7f6e, (a + b) / 2, 0.3, z + s, b - a, 0.1, 0.07, { m: 'metal' }); if (I > LOCAL.i0 && wl) { const c = { x: x0, z, half: wl }; P.box(0x6a6258, x0, 0.19, z, wl * 2 + 0.6, 0.3, 0.92, { m: 'ita' }); for (const s of [-1, 1]) { P.box(0x6a6258, x0, 0.15, z + s * 1.15, wl * 2 + 0.6, 0.24, 1.1, { m: 'ita' }).box(0x55585b, x0, 0.08, z + s * 2.1, wl * 2 + 0.6, 0.14, 0.9, { m: 'street', r: [s * 0.13, 0, 0] }); post(P, c, s); } }
  // 北の細長い田んぼと、線路ぞいの柵・ひまわりの土手
  const h = z - 5.4 - v0, k = 3, w = (u1 - u0) / k; for (let i = 0; i < k; i++) { const u = u0 + (i + 0.5) * w, c = pickOf([0x8fb04a, 0xb7a84a, 0xa3b858], r); P.box(0x76824c, u, 0.13, v0 + 0.5, w - 1, 0.26, 0.6, { m: 'kusa' }).box(0x55707a, u, 0.09, v0 + h / 2, w - 3, 0.06, h - 3, { m: 'water' }); for (let t = 0; t < Math.floor(w / 3.2); t++) P.box(c, u - w / 2 + 2.4 + t * 3.2, 0.3, v0 + h / 2, 0.5, 0.46, h - 4, { m: 'lawn' }); } for (let t = Math.ceil((u0 + 4) / 9) * 9; t < u1 - 4; t += 9) P.pipe(0x6a5a48, 0.05, [t, 0, z + 4.9], [t, 0.95, z + 4.9], 'ita'); P.pipe(0x6a5a48, 0.03, [u0 + 4, 0.85, z + 4.9], [u1 - 4, 0.85, z + 4.9], 'plain');
  for (const [x] of HALTS) if (x > x0 && x < x1) halt(P, x, z); if (I === LOCAL.i0 || I === LOCAL.i1) { const e = I === LOCAL.i0 ? LOCAL_X[0] - 5 : LOCAL_X[1] + 5; P.block(YB, e, 0, z, 0.5, 1.2, 2.6, { m: 'gloss' }).box(0xc8281c, e, 0.8, z, 0.56, 0.3, 2.62, { m: 'gloss' }); }
  if (I % 3 === 0) P.tree('sakura', u0 + 46, z + 8.4, 7.5, 50 + Math.abs(I)); rest([u0, u1, z + 11, v1]);
}
