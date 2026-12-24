// 山の森・峠の見はらし台・浜・海（配置だけ。純ロジック）
import { CX, CZ } from './grid.js';
import { boat, stairs } from './city-kit.js';
import { hut, id, plate } from './outer-kit.js';
import { JP_CARS, pickOf, torii, vending } from './bits.js';
import { TOP } from './pass-line.js';
import { RIVER_A } from './wide.js';

/** 森のマス。道に面した所は、ガードレールと反射板 */
export function wood(P, [u0, u1, v0, v1], l, a, b, r) {
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2, W = u1 - u0, D = v1 - v0, road = l.w || l.e || l.n || l.s; if (a >= TOP.a0 && a <= TOP.a1 && b >= TOP.b0 && b <= TOP.b1) return;
  P.floor([0x4f6b3a, 0x587040, 0x4a6438][Math.floor(r() * 3)], u, v, W, D, 2, 'kusa'); const n = road ? 4 : 5, q0 = r(), k0 = q0 < 0.66 ? 'pine' : q0 < 0.7 ? 'maple' : 'leaf'; for (let k = 0; k < n; k++) P.tree(r() < 0.72 ? k0 : 'leaf', u0 + 2.5 + r() * (W - 5), v0 + 2.5 + r() * (D - 5), 9 + r() * 8, id(r)); P.bushes(u0 + 1, u1 - 1, v0 + 1, v1 - 1, road ? 7 : 4, r); if (r() < 0.3) P.mesh('rock', u + (r() - 0.5) * W * 0.7, 0, v + (r() - 0.5) * D * 0.7, { w: 2 + r() * 3, h: 1.4 + r() * 2, d: 2 + r() * 2, seed: r() * 99, c: 0x7d7a70 }, r() * 6);
  const rail = (x, z, w, d) => { P.box(0xe6e8e6, x, 0.72, z, w, 0.32, d, { m: 'metal' }).solid(x, 0.5, z, Math.max(w, 0.2), 1, Math.max(d, 0.2)); const n = 6; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5; P.box(0xb8bcbc, x + t * w * (w > d ? 1 : 0), 0.4, z + t * d * (d > w ? 1 : 0), 0.12, 0.8, 0.12, {}); } }, gap = (q) => (q ? 3 : 0);
  if (l.w > 1) rail(u0 + 0.2, v, 0.1, D - gap(l.n) - gap(l.s)); if (l.e > 1) rail(u1 - 0.2, v, 0.1, D - gap(l.n) - gap(l.s)); if (l.n > 1) rail(u, v0 + 0.2, W - gap(l.w) - gap(l.e), 0.1); if (l.s > 1) rail(u, v1 - 0.2, W - gap(l.w) - gap(l.e), 0.1);
  if (l.w && l.n && r() < 0.8) { P.pipe(0xe86a1c, 0.05, [u0 + 1, 0, v0 + 1], [u0 + 1, 2.6, v0 + 1], 'plain').box(0xe86a1c, u0 + 1, 2.8, v0 + 1, 0.9, 0.9, 0.08, { r: [0, 0.8, 0] }).box(0xcfe0e6, u0 + 0.97, 2.8, v0 + 0.96, 0.74, 0.74, 0.08, { m: 'gloss', r: [0, 0.8, 0] }); }
}
/** 天狗峠の見はらし台: 駐車場・売店・展望の台・天狗の鳥居 */
export function passTop(P, r) {
  const u0 = TOP.a0 * CX + 6, u1 = (TOP.a1 + 1) * CX - 6, v0 = TOP.b0 * CZ + 6, v1 = (TOP.b1 + 1) * CZ - 6, m = (u0 + u1) / 2, z = (v0 + v1) / 2, W = u1 - u0; P.floor(0x6a6b6a, m, z, W, v1 - v0, 3, 'road');
  for (let k = 0; k <= 18; k++) P.box(0xe8e6de, m - 25 + k * 2.8, 0.13, z + 12, 0.1, 0.02, 4.8, {}); for (let k = 0; k < 18; k++) if (r() < 0.4) P.car(pickOf(JP_CARS, r), m - 23.6 + k * 2.8, z + 12, 'z'); hut(P, m - 22, z - 18, 20, 9, 0x8a5a3a, 1); hut(P, m + 4, z - 20, 14, 8, 0x4f6b5a, 6); for (let k = 0; k < 4; k++) vending(P, m - 9 + k * 1.2, z - 14, 0, k);
  const x = m + 32, h = 4.2; P.box(0x8a6a48, x, h, z - 12, 13, 0.3, 13, { m: 'ita', s: 1 }); for (const s of [-1, 1]) { for (const q of [-1, 1]) P.pipe(0x5a4030, 0.28, [x + s * 5.6, 0, z - 12 + q * 5.6], [x + s * 5.6, h, z - 12 + q * 5.6], 'plain'); P.box(0x5a4030, x + s * 6.4, h + 1.1, z - 12, 0.12, 0.12, 13, {}).solid(x + s * 6.4, h + 0.6, z - 12, 0.14, 1.2, 13).box(0x5a4030, x, h + 1.1, z - 18.4, 13, 0.12, 0.12, {}).solid(x, h + 0.6, z - 18.4, 13, 1.2, 0.14); } stairs(P, x, z + 1.6, 'z-', 12, h / 12 + 0.012, 0.58, 3, 0x8a6a48);
  for (const s of [-1, 1]) P.pipe(0x3a4046, 0.09, [x + s * 3, h + 0.1, z - 17], [x + s * 3, h + 1.2, z - 17], 'metal').box(0x3f6f86, x + s * 3, h + 1.4, z - 17, 0.3, 0.3, 0.7, { m: 'metal' }); P.sign('天狗峠', 'TENGU PASS 201m', m - 2, 3.4, z + 1, 6, 0, '#5a2a1a'); for (const s of [-2.4, 2.4]) P.pipe(0x5a4030, 0.12, [m - 2 + s, 0, z + 0.8], [m - 2 + s, 4.2, z + 0.8], 'plain');
  torii(P, m + 14, z - 28, 4.2, 4.4); for (let k = 0; k < 10; k++) P.tree(k % 3 ? 'pine' : 'maple', u0 + 4 + r() * (W - 8), k % 2 ? v0 + 3 + r() * 4 : v1 - 3, 8 + r() * 5, id(r));
}
/** さくら川の始まり: 小さなダムと、流れ落ちる水 */
export function dam(P) { const u = RIVER_A * CX, z = 32 * CZ, W = 36; P.box(0x9a978c, u - 1.6, 1.6, z, 4, 10.4, W, { m: 'concrete', s: 1 }).box(0x8d8a80, u - 1.6, 7, z, 5, 0.5, W + 2, { m: 'concrete', s: 1 }); for (const s of [-1, 0, 1]) P.box(0xb8d8e0, u + 0.5, 1.8, z + s * 9, 0.16, 8.6, 5, { m: 'water' }).box(0x4a7a86, u - 1.6, 8.6, z + s * 9, 1, 2.8, 5.4, { m: 'metal' }); for (const s of [-1, 1]) P.box(0x8d9296, u + 0.8, 7.8, z, 0.08, 0.08, W, {}).block(0xd8d4c8, u - 2, 7.2, z + s * 16, 4, 3, 4, { m: 'concrete' }); P.box(0x3f7480, u - 28, 5.4, z, 48, 0.06, W, { m: 'water' }).box(0x7d7a70, u - 28, 2.6, z - W / 2 - 1, 52, 5.6, 2, { m: 'ishi', s: 1 }).box(0x7d7a70, u - 28, 2.6, z + W / 2 + 1, 52, 5.6, 2, { m: 'ishi', s: 1 }).box(0x7d7a70, u - 53, 2.6, z, 2, 5.6, W + 4, { m: 'ishi', s: 1 }); }
/** 白浜ビーチ 1 街区: 松林・海の家・砂浜・パラソル。南が海 */
export function beachJp(P, [u0, u1, v0, v1], r, I) {
  const W = u1 - u0, D = v1 - v0, m = (u0 + u1) / 2, s0 = v0 + D * 0.42; P.floor(0x71804e, m, (v0 + s0) / 2, W, s0 - v0, 3, 'kusa'); const n = 5; for (let k = 0; k < n; k++) { const d = (v1 + 10 - s0) / n, v = s0 + (k + 0.5) * d, y = [0.05, 0.05, 0.05, 0.05, -0.02][k]; P.box([0xe2d2a6, 0xe2d2a6, 0xdccb9c, 0xcdb98a, 0xb8a478][k], m, y - 0.2, v, W, 0.4, d + 0.4, { m: 'sand', r: k > 3 ? [0.012, 0, 0] : null }); }
  for (let k = 0; k < 22; k++) P.tree('pine', u0 + 4 + r() * (W - 8), v0 + 5 + r() * (s0 - v0 - 30), 7 + r() * 6, id(r)); const C = [0x2f7fae, 0xd8442e, 0xf2b01c, 0x3f9a7a]; for (let k = 0; k < 3; k++) hut(P, u0 + W * (0.2 + k * 0.3), s0 - 5, 15, 8, C[(k + I + 30) % 4], [9, 16, 4, 20, 0, 25][(k + I + 30) % 6]);
  for (let k = 0; k < 16; k++) { const u = u0 + 6 + r() * (W - 12), v = s0 + 8 + r() * (D * 0.3), c = pickOf(C, r); P.mesh('parasol', u, 0, v, { c, r: 1.3 }).box(pickOf([0xf4f0e6, 0x2f7fae, 0xe8641c], r), u + 1, 0.09, v + 0.5, 0.9, 0.05, 1.9, {}); if (r() < 0.4) P.box(0x2f6fae, u - 0.8, 0.24, v + 0.9, 0.5, 0.36, 0.34, {}); }
  P.pipe(0xe8e6e0, 0.12, [m - 1.6, 0, s0 + 22], [m - 1.6, 3.4, s0 + 22], 'plain').pipe(0xe8e6e0, 0.12, [m + 1.6, 0, s0 + 22], [m + 1.6, 3.4, s0 + 22], 'plain').box(0xd8442e, m, 3.4, s0 + 22, 4, 0.2, 2.6, { m: 'ita' }).box(0xf4f0e6, m, 4.6, s0 + 22, 3.8, 0.14, 3, {}); for (let k = 0; k < 9; k++) P.car(pickOf(JP_CARS, r), u0 + 10 + k * 3, v0 + 5, 'z'); plate(P, 12, m + 24, v0 + 6, 8, 3.2, true); if (((I % 3) + 3) % 3 === 0) { torii(P, m + 30, v1 - 6, 6, 7); }
}
/** 海のマス。水面は港と同じ高さ。沖に、ときどき船と岩 */
export function sea(P, a, b, r) {
  const u = a * CX + CX / 2, v = b * CZ + CZ / 2, port = b === 56 && a >= 2 && a <= 59; P.box(0x5f6a5c, u, -3, v, CX, 0.6, CZ, { m: 'sand' }).box(0x1f5c78, u, 0.05, v - (port ? 9 : 0), CX, 0.12, CZ + (port ? 18 : 0), { m: 'water' }); const k = r(); if (k < 0.012) boat(P, u, v, 11 + r() * 4, 3.4, pickOf([0xe9e9e2, 0x2f5f8a, 0x3f7a5a], r), 0xd9d6cc); else if (k < 0.03) for (let q = 0; q < 3; q++) P.mesh('rock', u + (r() - 0.5) * 14, -0.6, v + (r() - 0.5) * 14, { w: 3 + r() * 4, h: 1.6 + r() * 2.4, d: 3 + r() * 3, seed: r() * 99, c: 0x6d6a62 }, r() * 6); else if (k < 0.05) P.pipe(0xe8641c, 0.4, [u, 0, v], [u, 0.7, v], 'plain');
}
