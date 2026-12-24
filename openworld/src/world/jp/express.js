// 都市高速 1 号（南北にまっすぐな高架）と出入り口、みなと線の駅（配置だけ。純ロジック）
import { stairs } from './city-kit.js';
import { CX, CZ } from './grid.js';
import { JP_CARS, pickOf, vending } from './bits.js';
import { HWY, INTER, RAMP, endT, rampT } from './wide.js';
import { stalls } from './outer-kit.js';
import { DECK } from './road.js';

const C = 0xb4b2aa, ROAD = 0x55585b, X = HWY.x, T = HWY.top, H = HWY.half, S = { m: 'concrete', s: 1 };
/** 高架の 1 行分（2 マス幅）。street = 北の線を横切る道があるか */
export function hwyRow(P, b, r, street) {
  const v0 = b * CZ, m = v0 + CZ / 2, e0 = endT(v0 + 1), e1 = endT(v0 + CZ - 1); if (street !== 2) P.floor(0x86857d, X, m, 2 * CX - 20, CZ - (street ? 20 : 0), 3, 'concrete'); else P.box(C, X, -2, m, 3.2, 4.4, 2.2, { m: 'concrete' });
  if (e0 < 1 || e1 < 1) { slope(P, v0, (z) => endT(z), X, H * 2, r); return; }
  P.box(ROAD, X, T - 0.06, m, H * 2, 0.14, CZ, { m: 'road' }).box(C, X, T - 0.65, m, H * 2 + 0.4, 1.1, CZ, S).box(C, X, T + 0.45, m, 0.5, 0.95, CZ, S).box(0x8d8f8a, X, T - 1.5, m, 7, 0.8, CZ, { m: 'concrete' });
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { const z = v0 + (k + 0.5) * (CZ / 4); if (!merging(z)) P.box(C, X + s * (H - 0.2), T + 0.5, z, 0.36, 1.05, CZ / 4, S); } P.box(0xe4e2d8, X + s * 0.9, T + 0.03, m, 0.16, 0.03, CZ, {}).box(0xe4e2d8, X + s * 7.9, T + 0.03, m, 0.16, 0.03, CZ, {}); for (const k of [0.25, 0.75]) P.box(0xe4e2d8, X + s * 4.4, T + 0.03, v0 + CZ * k, 0.16, 0.03, 5, {}); }
  P.box(C, X, (T - 1.9) / 2, m, 3.2, T - 1.9, 2.2, S).box(C, X, T - 2, m, 15, 1.3, 2.4, { m: 'concrete' });
  if (b % 2 === 0 && !merging(m)) for (const s of [-1, 1]) P.pipe(0x8d9296, 0.1, [X + s * (H - 0.4), T, m], [X + s * (H - 0.4), T + 9, m], 'metal').box(0xffe2b0, X + s * (H - 1.8), T + 9, m, 1.4, 0.14, 0.4, { m: 'beacon' });
  const B = INTER.find((q) => Math.abs(m - q * CZ) < 13 + 9 * CZ && Math.abs(m - q * CZ) > 13 + 8 * CZ); if (B !== undefined) { const s = m < B * CZ ? 1 : -1; P.pipe(0x7d8488, 0.24, [X + s * (H + 0.3), T - 1, m], [X + s * (H + 0.3), T + 7, m], 'metal').box(0x7d8488, X + s * 4.6, T + 7, m, 9, 0.4, 0.4, { m: 'metal' }).box(0x1f5a3a, X + s * 4.6, T + 6, m - s * 0.3, 7.6, 2.4, 0.16, {}).art('n' + (B < -50 ? 9 : B < 0 ? 7 : 8), X + s * 4.6, T + 6, m - s * 0.42, 7.2, 2, s > 0 ? Math.PI : 0); }
  let side = false; for (const q of INTER) for (const e of [-1, 1]) { const t0 = rampT(q, v0 + (e > 0 ? 0 : CZ)), t1 = rampT(q, v0 + (e > 0 ? CZ : 0)); if (Math.sign(m - q * CZ) !== e || Math.max(t0, t1) <= 0 || Math.min(t0, t1) >= LANE + 0.03) continue; side = true; for (const s of [-1, 1]) slope(P, v0, (z) => rampT(q, z), X + (s * (RAMP[0] + RAMP[1])) / 2, RAMP[1] - RAMP[0], r, s, q); }
  if (!side && !street && r() < 0.5) { stalls(P, X, m + 6, 12, r, JP_CARS, 0.6); if (r() < 0.4) vending(P, X + 20, m, 3, 1); } else if (!side && r() < 0.4) P.weeds(X - 20, X + 20, v0 + 11, v0 + CZ - 2, 12, r);
}
/** 合流の車線の終わり（坂の長さの何倍か）。終わりの手前から、だんだん細くなる */
const LANE = 2.4, THIN = 0.45;
/** 合流の所（横の壁をあける） */
const merging = (z) => INTER.some((q) => { const t = rampT(q, z); return t > 0.98 && t < LANE - 0.06; });
/** 坂道 1 行分。f(z) = 0（地面）〜1（高架の高さ）。1 を超えた所は、合流の平らな板 */
function slope(P, v0, f, x0, w0, r, side = 0) {
  const n = 7, d = CZ / n; for (let k = 0; k < n; k++) { const z = v0 + (k + 0.5) * d, t = f(z); if (t <= -0.02 || t > (side ? LANE : 1.42)) continue; const w = side && t > LANE - THIN ? Math.max(0.3, (w0 * (LANE - t)) / THIN) : w0, x = x0 - (side * (w0 - w)) / 2, y = T * Math.max(0, Math.min(1, t)), g = t > 0 && t < 1 ? (f(z + d / 2) - f(z - d / 2)) * T : 0, a = Math.atan2(g, d), L = d / Math.cos(a) + 0.06, flat = t >= 1; P.box(ROAD, x, y - 0.1, z, w, 0.24, L, { m: 'road', r: flat ? null : [-a, 0, 0] }); if (y > 0.5 && y < 4.4) P.box(C, x, y / 2 - 0.2, z, w - 0.5, y - 0.3, d + 0.02, { m: 'concrete' }); else if (y >= 4.4) P.box(C, x, y - 0.6, z, w + 0.2, 0.8, L, flat ? S : { m: 'concrete', r: [-a, 0, 0] });
    for (const s of [-1, 1]) if (!(flat && s === -side)) P.box(C, x + s * (w / 2 + 0.1), y + 0.35, z, 0.28, 1.1, d + 0.04, { m: 'concrete', s: 1 }); if (y >= 4.4 && k === 3) P.box(C, x, (y - 1) / 2, z, Math.min(3, w * 0.4), y - 1, 1.6, S); }
  void r;
}
/** 料金所の屋根（高架の両端） */
export function tollGates(P) { for (const [b, s] of [[HWY.b0 + 4, 1], [HWY.b1 - 3, -1]]) { const z = b * CZ + s * 14; P.box(0xe8ecec, X, T + 6.2, z, H * 2 + 4, 0.7, 9, { m: 'metal' }).box(0x2f7a52, X, T + 7.2, z, H * 2, 1.3, 0.5, {}); for (const u of [-H - 0.6, 0, H + 0.6]) P.box(0xc9cdce, X + u, T + 3, z, 0.7, 6.4, 0.7, { m: 'metal', s: 1 }); for (const u of [-6.4, -2.6, 2.6, 6.4]) P.box(u < 0 ? 0x4ad07a : 0x3a9af0, X + u, T + 5.4, z - 4.6, 1.8, 0.7, 0.12, { m: 'neon' }).box(u < 0 ? 0x4ad07a : 0x3a9af0, X + u, T + 5.4, z + 4.6, 1.8, 0.7, 0.12, { m: 'neon' }); } }

/** みなと線の駅 [まん中 u, v, 向き 'u' 東西 / 'v' 南北, 名前, 読み, 改札のある側 ±1] */
export const STOPS2 = [[1596, 130, 'v', '東星渡', 'HIGASHI-HOSHIWATARI', 1], [2088, -2691, 'u', 'ひかり台', 'HIKARIDAI', 1], [2232, 1391, 'u', 'みなと新都心', 'MINATO SHINTOSHIN', 1]];
const HALFL = 64;
/** 駅のホームがあるマスか（高架の横の壁をあける） */
export const stopAt = (a, b) => { const u = (a + 0.5) * CX, v = (b + 0.5) * CZ; return STOPS2.some(([x, z, w]) => (w === 'u' ? Math.abs(v - z) < 2 && Math.abs(u - x) < HALFL - 6 : Math.abs(u - x) < 2 && Math.abs(v - z) < HALFL - 6)); };
/** 高架の駅: ホーム 2 本・屋根・階段・エレベーター・改札の建物 */
export function stations2(P) {
  STOPS2.forEach(([U, V, w, name, sub, side], n) => {
    const box = (c, q, y, t, l, h, d, o) => (w === 'u' ? P.box(c, U + q, y, V + t, l, h, d, o) : P.box(c, U + t, y, V + q, d, h, l, o)), at = (q, y, t) => (w === 'u' ? [U + q, y, V + t] : [U + t, y, V + q]), L = HALFL * 2;
    for (const s of [-1, 1]) { box(0xb9bab4, 0, DECK + 0.3, s * 7.5, L, 0.8, 5.4, S); box(0xd9b13a, 0, DECK + 0.72, s * 5.3, L, 0.04, 0.36, {}); box(0xe6e8e6, 0, DECK + 1.6, s * 10, L, 2, 0.16, { m: 'metal', s: 1 }); box(0x5f6b74, 0, DECK + 5.5, s * 7.4, L, 0.24, 6.6, { m: 'metal', s: 1 }); box(0xeef4ff, 0, DECK + 5.25, s * 6.4, L * 0.94, 0.08, 0.3, { m: 'neon' }); for (let k = 0; k < 11; k++) { const q = -HALFL + 6 + k * 11.6; P.pipe(0x6d7b86, 0.16, at(q, DECK + 0.7, s * 8), at(q, DECK + 5.4, s * 8), 'plain'); if (k % 3 === 1) box(0x2f6fae, q + 4, DECK + 0.95, s * 9.2, 2, 0.45, 0.5, {}); } for (let k = 0; k < 5; k++) box(0x9b9c97, -48 + k * 24, DECK / 2 - 0.3, s * 8, 1.2, DECK - 0.4, 1.2, S);
      const [a, , c] = at(HALFL - 3, 0, s * 12.2), [e, , g] = at(HALFL - 7, 0, s * 8.2); P.lift([a, 0, c], [e, DECK + 0.7, g], [name + '駅の前', name + '駅のホーム']); }
    // 階段（改札の側）と、下の駅の建物
    const [x0, , z0] = at(-36, 0, side * 12.4); stairs(P, x0, z0, w === 'u' ? 'x+' : 'z+', 18, (DECK + 0.7) / 18, 0.66, 3.4, 0xa9a69c); const [px, , pz] = at(-22.5, 0, side * 11.6); P.box(0xb9bab4, px, DECK + 0.3, pz, w === 'u' ? 5 : 5, 0.8, w === 'u' ? 5 : 5, S); box(0xe6e2d8, 6, 2.6, side * 13.4, 38, 5.2, 9, { m: 'tile', s: 1 }); box(0xffe8c4, 6, 1.9, side * 17.95, 32, 3.2, 0.1, { m: 'lit' }); box(0x2f7a8a, 6, 4.5, side * 18.4, 36, 0.3, 2.4, {}); const Y = w === 'u' ? (side > 0 ? 0 : Math.PI) : (side * Math.PI) / 2, [sx, , sz] = at(6, 0, side * 18.2); P.box(0x14305a, sx, 6.6, sz, w === 'u' ? 14.4 : 0.3, 4, w === 'u' ? 0.3 : 14.4, {}); P.art('n' + [7, 9, 8][n], sx + Math.sin(Y) * 0.2, 6.6, sz + Math.cos(Y) * 0.2, 14, 3.8, Y);
    const [qx, , qz] = at(6, 0, side * 27); P.floor(0xb3a78f, qx, qz, w === 'u' ? 90 : 17, w === 'u' ? 17 : 90, 4, 'stone'); for (let k = 0; k < 4; k++) { const [tx, , tz] = at(-30 + k * 22, 0, side * 33); P.tree('sakura', tx, tz, 6.5, 6300 + n * 9 + k); const [cx, , cz] = at(-20 + k * 8, 0, side * 28); P.car(k < 2 ? 0x1f4a3a : pickOf(JP_CARS, () => 0.4), cx, cz, w === 'u' ? 'x' : 'z'); } const [vx, , vz] = at(28, 0, side * 18.6); for (let k = 0; k < 3; k++) vending(P, vx + (w === 'u' ? k * 1.2 : 0), vz + (w === 'u' ? 0 : k * 1.2), w === 'u' ? (side > 0 ? 0 : 2) : side > 0 ? 1 : 3, k);
  });
}
