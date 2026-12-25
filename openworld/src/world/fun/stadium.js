// 日本の「みなとスタジアム」: 歩いて入れる客席・芝のピッチ・大きな屋根（配置だけ。純ロジック）。PK の遊びは play/fun/pk.js
import { id } from '../jp/outer-kit.js';

/** まん中 (x, z)・ピッチの半分の幅と長さ */
export const STADIUM = { x: 2520, z: 1068.6, hx: 32, hz: 48 };
/** PK: 北のゴール。けるのは、ゴールの線から 11 m */
export const GOAL = { x: STADIUM.x, z: STADIUM.z - STADIUM.hz, w: 7.32, h: 2.44, spot: STADIUM.z - STADIUM.hz + 11 };
const SX = 37, SZ = 52.5, ROWS = 14, D = 0.85, H = 0.3, DOOR = 3.4, WHITE = 0xf4f6f2;
/** 正面（南）の入口の前 */
export const STADIUM_GATE = [STADIUM.x, STADIUM.z + 67.5];

/** 客席 1 段: 横に長い箱。まん中に通路を空ける */
function row(P, k, u, v) {
  const y = H * (k + 1), a = SX + D * k, b = SZ + D * k, c = [0x1f5fae, 0x2a74c4, 0x1f5fae, 0xf0f4f8][k % 4], o = { m: 'plain', s: 1 }, L = b + D - DOOR, W = a - DOOR;
  for (const s of [-1, 1]) for (const h of [-1, 1]) { P.box(c, u + s * (a + D / 2), y / 2, v + h * (DOOR + L / 2), D, y, L, o); P.box(c, u + h * (DOOR + W / 2), y / 2, v + s * (b + D / 2), W, y, D, o); }
}
function pitch(P, u, v) {
  const { hx, hz } = STADIUM; P.floor(0xb06a4a, u, v, SX * 2, SZ * 2, 3, 'road'); for (let k = 0; k < 12; k++) P.box(k % 2 ? 0x4f9a3c : 0x5fae48, u, 0.17, v - hz + (k + 0.5) * (hz / 6), hx * 2 + 4, 0.06, hz / 6, { m: 'lawn' });
  const l = (x, z, w, d) => P.box(WHITE, u + x, 0.215, v + z, w, 0.02, d, {}); for (const s of [-1, 1]) { l(s * hx, 0, 0.14, hz * 2); l(0, s * hz, hx * 2, 0.14); l(0, s * (hz - 16.5), 40.3, 0.14); l(0, s * (hz - 5.5), 18.3, 0.14); for (const q of [-1, 1]) { l(q * 20.15, s * (hz - 8.25), 0.14, 16.5); l(q * 9.15, s * (hz - 2.75), 0.14, 5.5); } l(0, s * (hz - 11), 0.3, 0.3); } l(0, 0, hx * 2, 0.14); for (let k = 0; k < 28; k++) { const a = (k / 28) * 6.2832; P.box(WHITE, u + Math.cos(a) * 9.15, 0.215, v + Math.sin(a) * 9.15, 0.14, 0.02, 2.08, { r: [0, -a, 0] }); }
  for (const s of [-1, 1]) { const z = v + s * hz, b = s * 2; for (const q of [-1, 1]) { P.pipe(WHITE, 0.07, [u + q * 3.66, 0, z], [u + q * 3.66, 2.44, z], 'plain').pipe(0xc8ccd0, 0.03, [u + q * 3.66, 2.44, z], [u + q * 3.66, 0.1, z + b], 'plain'); } P.pipe(WHITE, 0.07, [u - 3.66, 2.44, z], [u + 3.66, 2.44, z], 'plain').pipe(0xc8ccd0, 0.03, [u - 3.66, 0.1, z + b], [u + 3.66, 0.1, z + b], 'plain'); for (let k = 0; k <= 10; k++) P.box(0xe8ecee, u - 3.66 + k * 0.732, 1.27, z + b * 0.5, 0.018, 0.018, 3.1, { r: [s * 0.867, 0, 0] }); for (let k = 1; k < 5; k++) P.box(0xe8ecee, u, 2.44 - k * 0.48, z + b * k * 0.2, 7.3, 0.018, 0.018, {}); }
}
export function stadiumLot(P, [u0, u1, v0, v1], r) {
  const { x: u, z: v } = STADIUM, m = (v0 + v1) / 2; P.floor(0xbab6aa, u, m, u1 - u0, v1 - v0, 2, 'granite'); pitch(P, u, v); for (let k = 0; k < ROWS; k++) row(P, k, u, v);
  const top = ROWS * H, wx = SX + ROWS * D, wz = SZ + ROWS * D;
  // 上の段・柱・屋根（東と西）
  for (const s of [-1, 1]) {
    for (let k = 0; k < 11; k++) P.box([0x1f5fae, 0xe8772a, 0x1f5fae, 0x2a74c4][k % 4], u + s * (wx + 1.6 + k * 0.8), 7.4 + k * 0.52, v, 0.82, 0.54, 118, { m: 'plain' }); P.box(0xd8dade, u + s * (wx + 0.9), 6.9, v, 0.5, 2.2, 118, { m: 'concrete' }).box(0x7ad0ff, u + s * (wx + 0.62), 6.2, v, 0.08, 0.2, 116, { m: 'neon' });
    P.box(0xe6e8ea, u + s * 60.4, 8, v, 0.5, 16, 124, { m: 'metal', s: 1 }).box(0xf6f8fa, u + s * 50, 21.2, v, 24, 0.36, 126, { m: 'gloss', r: [0, 0, s * 0.09] }).box(0xbfe8ff, u + s * 38.4, 20, v, 0.2, 0.3, 124, { m: 'neon' });
    for (let k = -5; k <= 5; k++) { const z = v + k * 12; P.pipe(0xf4f6f8, 0.3, [u + s * 60.8, 0, z], [u + s * 60.8, 26, z], 'plain').pipe(0xc8ced4, 0.09, [u + s * 60.8, 25.8, z], [u + s * 40, 20.4, z], 'plain').box(k % 2 ? 0x1f5fae : 0x2a86d8, u + s * 60.75, 8, z + 6, 0.3, 15.4, 3.2, { m: 'gloss' }); if (k % 2) P.box(0xf8fbff, u + s * 39, 20.5, z, 1, 0.5, 3.4, { m: 'neon' }); }
    P.solid(u + s * 55, 3, v + 32.6, 11, 6, 58.4).solid(u + s * 55, 3, v - 32.6, 11, 6, 58.4);
  }
  // 南北の壁・入口の上の橋・看板・得点板
  for (const s of [-1, 1]) { const z = v + s * (wz + 0.5); for (const h of [-1, 1]) P.box(0xe6e8ea, u + h * 31, 3, z, 55, 6, 0.6, { m: 'metal', s: 1 }).box(0x7ad0ff, u + h * 31, 5.9, z + s * 0.32, 54, 0.16, 0.06, { m: 'neon' }); P.box(0x1a4a8a, u, 7.6, z, 30, 3.6, 0.9, { m: 'gloss' }).art('xs0', u, 7.6, z + s * 0.48, 28.4, 3.45, s > 0 ? 0 : Math.PI).art('xs3', u, 7.6, z - s * 0.48, 28.4, 3.45, s > 0 ? Math.PI : 0).box(0x2a2d31, u - 3.6, 3, z, 0.5, 6, 1.2, { m: 'metal', s: 1 }).box(0x2a2d31, u + 3.6, 3, z, 0.5, 6, 1.2, { m: 'metal', s: 1 }); }
  const z = v - wz - 0.4; for (const q of [-9, 9]) P.pipe(0x5a6066, 0.35, [u + q, 5, z], [u + q, 12, z], 'metal'); P.box(0x14181c, u, 14.6, z, 26, 8, 0.8, { m: 'metal' }).art('xs2', u, 14.6, z + 0.45, 24.6, 3, 0).box(0xffe14a, u, 17.6, z + 0.44, 24, 0.14, 0.06, { m: 'neon' }).box(0xffe14a, u, 11.6, z + 0.44, 24, 0.14, 0.06, { m: 'neon' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = u + a * 57, Z = v + b * 64; P.pipe(0x9aa2a8, 0.4, [X, 0, Z], [X, 34, Z], 'metal').box(0x3a4046, X, 35, Z, 7, 5, 0.5, { m: 'metal', r: [0, a * b * 0.78, 0] }); for (let k = 0; k < 6; k++) P.box(0xf8fbff, X - a * 0.3 - a * ((k % 3) - 1) * 1.4, 34 + Math.floor(k / 3) * 2, Z - b * 0.3 + b * ((k % 3) - 1) * 1.4, 1.3, 1.4, 0.3, { m: 'neon', r: [0, a * b * 0.78, 0] }); }
  for (const a of [-1, 0, 1]) for (const b of [-2, -1, 0, 1, 2]) P.mesh('light', u + a * 26, 0, v + b * 22, { c: 0xf2f6ff, k: 0.85, r: 24 }, 0);   // 夜の照明で、ピッチを明るく
  for (let k = 0; k < 8; k++) { const x = u - 54 + k * 15.4; if (Math.abs(x - u) > 9) P.tree(k % 2 ? 'leaf' : 'sakura', x, v1 - 1.8, 5.5 + r() * 1.5, id(r)); } void top;
}
