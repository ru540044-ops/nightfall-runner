// 日本の町なかの建物: 雑居ビル・オフィスの塔・マンション・大画面のビル（配置だけ。純ロジック）。どれも正面 = 手前（+z）
import { aircon, chochin, noren, pickOf } from './bits.js';

const SKIN = [0xd9d6cc, 0xb9a98c, 0x7c5a48, 0x8f9296, 0x565b61, 0x9fb0a4, 0x6d7c8c, 0xc7a79c, 0xe8e6e0, 0x4a4440], JP_LITS = [0xffe2b4, 0xffd08a, 0xdcecff, 0xfff0cc];
/** 屋上の物: 手すり壁・階段の小屋・水の入れ物・室外機・アンテナ */
export function roofTop(T, w, d, y, c, r, sign) {
  for (const s of [-1, 1]) T.box(c, 0, y + 0.45, s * (d / 2 - 0.12), w, 0.9, 0.24, { s: 1 }).box(c, s * (w / 2 - 0.12), y + 0.45, 0, 0.24, 0.9, d, { s: 1 });
  const x = (w / 2 - 2.2) * (r() < 0.5 ? -1 : 1), z = -d / 2 + 2.2; T.block(0xa9a69c, x, y, z, 2.8, 2.5, 2.8).box(0x5a6066, x, y + 1.05, z + 1.42, 0.9, 1.9, 0.06, {});
  if (r() < 0.6) { T.drum(0xc9c4b4, x, y + 3.3, z, 1.05, 1.9, { m: 'plain' }); for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) T.pipe(0x6d7276, 0.06, [x + a, y + 2.5, z + b], [x + a, y + 3.4, z + b]); T.box(0x8d897c, x, y + 5.25, z, 1.7, 0.1, 1.7, {}); }
  for (let k = 0; k < 3; k++) T.block(0xc9cbc8, -x * 0.7 + (k - 1) * 1.5, y, -d / 2 + 2, 1.2, 1.3, 1, {}).box(0x3a3f44, -x * 0.7 + (k - 1) * 1.5, y + 1.32, -d / 2 + 2, 0.8, 0.04, 0.8, {});
  T.pipe(0x9aa1a6, 0.05, [w / 2 - 0.8, y, d / 2 - 0.8], [w / 2 - 0.8, y + 4.4, d / 2 - 0.8]); for (let k = 0; k < 3; k++) T.pipe(0x9aa1a6, 0.02, [w / 2 - 1.5, y + 3 + k * 0.5, d / 2 - 0.8], [w / 2 - 0.1, y + 3 + k * 0.5, d / 2 - 0.8]);
  if (sign) { const h = Math.min(5, w * 0.42), ww = Math.min(w - 0.8, h * 2.1); T.box(0x2b2f33, 0, y + 1.7 + h / 2, d / 2 - 1, ww + 0.4, h + 0.4, 0.3, {}); for (const s of [-1, 0, 1]) T.pipe(0x4a4e52, 0.09, [s * ww * 0.42, y, d / 2 - 1.3], [s * ww * 0.42, y + 1.5 + h, d / 2 - 1.3]).pipe(0x4a4e52, 0.06, [s * ww * 0.42, y, d / 2 - 3.4], [s * ww * 0.42, y + h, d / 2 - 1.3]); T.art(sign, 0, y + 1.7 + h / 2, d / 2 - 0.83, ww, h); }
}
/** 1 階の店。kind: 0 食べ物屋（のれん・ちょうちん）・1 明るい店・2 シャッター・3 階段の入口だけ */
function shopFront(T, w, f, r, art) {
  const kind = Math.floor(r() * 4), col = pickOf([0xb5382a, 0x24406a, 0x1f6b52, 0xc8842a, 0x5a2f6a], r), W = w - 0.7; T.box(0x24282c, 0, 1.55, f + 0.02, W, 2.9, 0.08, {});
  if (kind === 0) { T.box(0x6b4a34, 0, 1.55, f + 0.06, W, 2.9, 0.06, {}).box(JP_LITS[1], -W * 0.18, 1.5, f + 0.1, W * 0.5, 2, 0.04, { m: 'lit' }); for (let k = 0; k < 7; k++) T.box(0x4a3224, -W * 0.43 + (k * W * 0.5) / 6, 1.5, f + 0.14, 0.07, 2, 0.05, {}); noren(T, W * 0.28, 2.45, f + 0.22, Math.min(2.4, W * 0.36), col); for (let k = 0; k < 4; k++) T.box(0xff5030, -W * 0.42 + k * 0.62, 2.72, f + 0.5, 0.36, 0.5, 0.36, { m: 'neon' }); T.block(0x5a4030, -W * 0.3, 0, f + 0.7, 1.6, 0.42, 0.4, {}); }
  else if (kind === 1) { T.box(JP_LITS[2], 0, 1.5, f + 0.07, W * 0.94, 2.5, 0.04, { m: 'lit' }); for (let k = 0; k <= 4; k++) T.box(0xd9dcdc, -W * 0.47 + (k * W * 0.94) / 4, 1.5, f + 0.12, 0.09, 2.5, 0.07, {}); for (let k = 0; k < 5; k++) T.box(pickOf([0xd8583a, 0xe6b52e, 0x2f8f9a, 0xf0ece2, 0x8a4a9a], r), -W * 0.38 + k * W * 0.19, 0.75, f + 0.1, W * 0.13, 0.9, 0.05, {}); T.box(col, 0, 2.95, f + 0.7, W, 0.12, 1.5, { r: [0.2, 0, 0] }); }
  else if (kind === 2) { T.box(0x9aa0a2, -W * 0.12, 1.45, f + 0.07, W * 0.7, 2.7, 0.05, { m: 'metal' }); for (let k = 0; k < 9; k++) T.box(0x7a8082, -W * 0.12, 0.3 + k * 0.3, f + 0.11, W * 0.7, 0.05, 0.03, {}); T.box(JP_LITS[0], W * 0.36, 1.35, f + 0.08, W * 0.2, 2.3, 0.05, { m: 'lit' }); }
  else { T.box(JP_LITS[0], -W * 0.3, 1.4, f + 0.07, W * 0.3, 2.4, 0.05, { m: 'lit' }).box(0x3a4a54, W * 0.18, 1.5, f + 0.07, W * 0.56, 2.4, 0.05, { m: 'glass' }).block(0x2f7a52, W * 0.18, 0, f + 0.6, 0.6, 1.1, 0.5, {}); }
  art(T, 'h', 0, 3.42, f + 0.16, Math.min(W, 6.8)); T.box(0x2b2f33, 0, 3.42, f + 0.08, W + 0.1, Math.min(W, 6.8) / 4 + 0.16, 0.12, {});
}
/** 雑居ビル。w × d の細いビル。階ごとの看板と、横に突き出た長い看板 */
export function zakkyo(T, w, d, n, r, art, o = {}) {
  const c = pickOf(SKIN, r), h = 4.1 + (n - 1) * 3.3, f = d / 2, side = r() < 0.5 ? -1 : 1, W = w - 0.8, style = Math.floor(r() * 3), dark = r() < 0.5 ? 0x3a4046 : 0xcfccc2;
  T.box(c, 0, h / 2, 0, w, h, d, { m: style === 1 ? 'concrete' : 'shikkui', s: 1 }); shopFront(T, w, f, r, art);
  for (let k = 1; k < n; k++) {
    const y = 4.1 + (k - 1) * 3.3, on = r() < 0.42, m = on ? 'lit' : 'glass', g = on ? pickOf(JP_LITS, r) : 0x33454f;
    if (style === 0) { T.box(g, 0, y + 1.7, f + 0.04, W, 1.75, 0.1, { m }); for (let q = 0; q <= 4; q++) T.box(dark, -W / 2 + (q * W) / 4, y + 1.7, f + 0.1, 0.1, 1.75, 0.06, {}); }
    else if (style === 1) for (let q = 0; q < 3; q++) { const u = r() < 0.4; T.box(u ? pickOf(JP_LITS, r) : 0x33454f, -W / 3 + (q * W) / 3, y + 1.7, f + 0.04, W / 3 - 0.7, 1.7, 0.1, { m: u ? 'lit' : 'glass' }).box(0xd8d6cc, -W / 3 + (q * W) / 3, y + 0.78, f + 0.1, W / 3 - 0.5, 0.1, 0.2, {}); }
    else { T.box(g, -side * W * 0.12, y + 1.7, f + 0.04, W * 0.7, 2, 0.1, { m }).box(dark, 0, y + 0.1, f + 0.2, w, 0.2, 0.44, {}).box(dark, -side * W * 0.12, y + 1.7, f + 0.1, 0.08, 2, 0.05, {}); }
    if (r() < 0.34) { art(T, 'h', -side * W * 0.1, y + 1.45, f + 0.2, Math.min(W * 0.72, 4.6)); }
    if (r() < 0.6) aircon(T, side * (w / 2 - 0.7), y + 0.5, f + 0.26);
    for (const s of [-1, 1]) if (r() < 0.7) { const u = r() < 0.2, z = (r() - 0.5) * (d - 4); T.box(u ? JP_LITS[0] : 0x3a4a54, s * (w / 2 + 0.03), y + 1.7, z, 0.08, 1.2, 1.5, { m: u ? 'lit' : 'glass' }); if (r() < 0.5) T.box(0xd9d9d2, s * (w / 2 + 0.2), y + 0.8, z + 1.5, 0.34, 0.6, 0.8, {}); }
  }
  // 袖看板: 正面の角から前へ突き出す
  if (n > 3) { const x = side * (w / 2 - 0.5), L = Math.min(3, Math.floor((h - 5.4) / 4.9)); if (L > 0) { T.box(0x24282c, x, 5.2 + (L * 4.9) / 2, f + 0.95, 0.34, L * 4.9 + 0.3, 1.5, {}); for (let k = 0; k < L; k++) for (const s of [-1, 1]) art(T, 'v', x + s * 0.19, 7.65 + k * 4.9, f + 0.95, 1.2, (s * Math.PI) / 2, side + k); for (let k = 0; k <= L; k++) T.box(0x4a4e52, x, 5.2 + k * 4.9, f + 0.2, 0.1, 0.1, 0.7, {}); } }
  T.pipe(0x8d8f8a, 0.07, [-side * (w / 2 - 0.2), 3.9, f + 0.12], [-side * (w / 2 - 0.2), h, f + 0.12]); if (o.ladder) T.ladder(0, -f, 0, -1, h);
  roofTop(T, w, d, h, c, r, r() < 0.4 ? 'big' : null); return h;
}
const hashOf = (w, n) => (Math.round(w * 10) + n) % 3 > 0;
/** ビルの 1 階: 正面と両横を、柱のならぶガラスの店にする。上に看板と、細いひさし */
export function lobby(T, w, d, line, r, art) {
  const f = d / 2, W = w - 1.2, D = d - 2.4, n = Math.max(3, Math.round(W / 3.2)), q = Math.max(2, Math.round(D / 3.2)), trim = 0x2b3036, tone = JP_LITS[2];
  T.box(tone, 0, 2.15, f + 0.05, W, 3.5, 0.1, { m: 'lit' }).box(trim, 0, 0.2, f + 0.08, W, 0.4, 0.14, {}).box(trim, 0, 3.98, f + 0.12, W + 0.2, 0.16, 0.24, {}).box(line, 0, 4.36, f + 0.8, w * 0.94, 0.2, 1.7, {}).box(0xfff0d8, 0, 4.24, f + 0.8, w * 0.86, 0.04, 0.14, { m: 'glow' }); for (let k = 0; k <= n; k++) T.box(trim, -W / 2 + (k * W) / n, 2.1, f + 0.12, k % 2 ? 0.08 : 0.16, 3.8, 0.12, {}); T.box(0xaeb4b6, 0, 1.25, f + 0.14, 2.2, 2.4, 0.06, { m: 'metal' }).box(tone, 0, 1.25, f + 0.16, 1.9, 2.3, 0.06, { m: 'lit' }).box(trim, 0, 1.25, f + 0.2, 0.05, 2.3, 0.04, {});
  for (const s of [-1, 1]) { const x = s * (w / 2 + 0.05); T.box(tone, x, 2.15, 0, 0.1, 3.5, D, { m: 'lit' }).box(trim, x + s * 0.03, 0.2, 0, 0.14, 0.4, D, {}).box(trim, x + s * 0.06, 3.98, 0, 0.24, 0.16, D + 0.2, {}); for (let k = 0; k <= q; k++) T.box(trim, x + s * 0.06, 2.1, -D / 2 + (k * D) / q, 0.12, 3.8, k % 2 ? 0.08 : 0.16, {}); art(T, 'h', x + s * 0.12, 5.02, (r() - 0.5) * D * 0.3, Math.min(5.2, D * 0.6), (s * Math.PI) / 2); T.box(0x2b2f33, x + s * 0.02, 5.02, 0, 0.1, 1.5, D * 0.98, {}); }
  T.box(tone, 0, 2.15, -f - 0.05, W * 0.8, 3.5, 0.1, { m: 'lit' }).box(trim, 0, 0.2, -f - 0.08, W * 0.8, 0.4, 0.14, {}).box(trim, 0, 3.98, -f - 0.1, W * 0.82, 0.16, 0.2, {}); for (let k = 0; k <= n; k++) T.box(trim, W * 0.8 * (k / n - 0.5), 2.1, -f - 0.1, 0.1, 3.8, 0.1, {}); art(T, 'h', w * 0.2, 5.02, -f - 0.1, Math.min(4.8, w * 0.4), Math.PI);
  T.box(0x2b2f33, 0, 5.12, f + 0.05, W, 1.3, 0.1, {}); const m = w > 16 ? 2 : 1; for (let k = 0; k < m; k++) art(T, 'h', m > 1 ? (k - 0.5) * w * 0.46 : 0, 5.12, f + 0.16, Math.min(4.8, w * 0.42));
}
/** オフィスの塔: ガラスの壁と、階の線 */
export function office(T, w, d, n, r, art, o = {}) {
  const g = pickOf([0x2c4252, 0x35505c, 0x2a3646, 0x44545c], r), line = pickOf([0xd8dad8, 0x9aa3a8, 0x3a4046, 0xc9b99a], r), h = 6.4 + n * 3.5, f = d / 2;
  T.box(g, 0, h / 2 + 3, 0, w - 0.4, h - 6, d - 0.4, { m: 'glass' }).solid(0, h / 2, 0, w, h, d).box(line, 0, 3, 0, w, 6, d, { m: hashOf(w, n) ? 'granite' : 'concrete' }); lobby(T, w, d, line, r, art);
  for (let k = 0; k <= n; k++) { const y = 6.2 + k * 3.5; T.box(line, 0, y, 0, w + 0.1, k % 6 === 0 ? 0.7 : 0.3, d + 0.1, {}); if (k === n) continue; for (const s of [-1, 1]) { if (r() < 0.62) T.box(pickOf(JP_LITS, r), (r() - 0.5) * w * 0.4, y + 1.9, s * (f - 0.16), w * (0.2 + r() * 0.36), 2.3, 0.1, { m: 'lit' }); if (r() < 0.62) T.box(pickOf(JP_LITS, r), s * (w / 2 - 0.16), y + 1.9, (r() - 0.5) * d * 0.4, 0.1, 2.3, d * (0.2 + r() * 0.36), { m: 'lit' }); } }
  const nx = Math.round(w / 2.6), nz = Math.round(d / 2.6); for (let k = 0; k <= nx; k++) for (const s of [-1, 1]) T.box(line, -w / 2 + (k * w) / nx, h / 2 + 3, s * (f - 0.1), 0.14, h - 6, 0.16, {}); for (let k = 0; k <= nz; k++) for (const s of [-1, 1]) T.box(line, s * (w / 2 - 0.1), h / 2 + 3, -f + (k * d) / nz, 0.16, h - 6, 0.14, {});
  if (o.ladder) T.ladder(0, -f, 0, -1, h); for (const a of [-1, 1]) for (const b of [-1, 1]) T.box(0xff5038, a * (w / 2 - 0.4), h + 1.2, b * (f - 0.4), 0.3, 0.3, 0.3, { m: 'red' }); art(T, 'h', 0, h - 2.2, f + 0.2, Math.min(w * 0.8, 9)); roofTop(T, w, d, h, line, r, null); return h;
}
/** マンション: 南（正面）にベランダ、裏に廊下 */
export function mansion(T, w, d, n, r, o = {}) {
  const c = pickOf([0xd8cfbc, 0xb98f74, 0xc9c6be, 0x9aa19a, 0xa77a62, 0xe2ddd0], r), c2 = r() < 0.5 ? 0xe9e6de : 0x8a4f3c, h = 3.4 + (n - 1) * 3, D = d - 3.4, z = -0.2, f = z + D / 2, b = z - D / 2, bay = Math.max(2, Math.round(w / 5.4)), p = w / bay, glassy = r() < 0.4;
  T.box(c, 0, h / 2, z, w, h, D, { s: 1, m: 'shikkui' }); T.box(0x6b5a48, 0, 1.5, f + 0.05, w * 0.92, 2.6, 0.1, {}).box(JP_LITS[0], 0, 1.4, f + 0.1, 3, 2.3, 0.06, { m: 'lit' }).box(c2, 0, 2.9, f + 0.8, 4.4, 0.2, 1.6, {}); for (const s of [-1, 1]) T.box(0x5f7d3f, s * w * 0.32, 0.4, f + 0.9, w * 0.26, 0.8, 0.7, {});
  for (let k = 1; k < n; k++) {
    const y = 0.4 + k * 3; T.box(c2, 0, y, f + 0.75, w, 0.18, 1.5, { s: 1 }).box(glassy ? 0x9ab4ba : c2, 0, y + 0.62, f + 1.45, w, 1.05, 0.09, { m: glassy ? 'glass' : 'plain', s: 1 }).box(0xc9cbc8, 0, y + 1.2, f + 1.45, w, 0.07, 0.12, {}); T.box(c2, 0, y, b - 0.6, w, 0.16, 1.2, { s: 1 }).box(c, 0, y + 0.6, b - 1.15, w, 1.05, 0.1, { s: 1 });
    for (let q = 0; q < bay; q++) { const x = -w / 2 + p * (q + 0.5), on = r() < 0.3; T.box(on ? pickOf(JP_LITS, r) : 0x33454f, x, y + 1.25, f + 0.04, p * 0.66, 2.05, 0.08, { m: on ? 'lit' : 'glass' }).box(0xd6d6d0, x, y + 1.25, f + 0.1, 0.08, 2.05, 0.05, {}).box(c2, -w / 2 + p * q, y + 1.4, f + 0.75, 0.1, 2.6, 1.4, {}); if (r() < 0.5) aircon(T, x + p * 0.36, y + 0.4, f + 0.4); if (r() < 0.36) for (let t = 0; t < 3; t++) T.box(pickOf([0xf2f0ea, 0x8fb0d0, 0xd88a8a, 0xe8d08a, 0x6a7a9a], r), x - 0.8 + t * 0.7, y + 1.5, f + 1.2, 0.56, 0.8, 0.03, {}); T.box(0x5a6b6e, x, y + 1.05, b - 0.04, 0.9, 1.95, 0.07, {}); if (r() < 0.8) T.box(0xffe8c0, x + 0.8, y + 2.1, b - 0.08, 0.2, 0.2, 0.12, { m: 'lit' }); }
  }
  T.box(c2, w / 2 + 0.05, h / 2 + 0.6, b - 0.5, 2.2, h + 1.2, 2.6, { s: 1, m: 'shikkui' }); if (o.ladder) T.ladder(-w / 2, z, -1, 0, h); roofTop(T, w, D, h, c, r, null); return h;
}
/** 大交差点の角のビル: 壁いっぱいの大きな画面 */
export function screenTower(T, w, d, n, r, art, k) {
  const h = office(T, w, d, n, r, art, { ladder: 1 }), f = d / 2; T.box(0x14171a, 0, 15, f + 0.4, w * 0.92, 13, 0.7, {}).art('screen' + (k % 2), 0, 15, f + 0.78, w * 0.86, 12.2); T.box(0x14171a, w / 2 + 0.4, 13, 0, 0.7, 9.4, d * 0.8, {}).art('screen' + ((k + 1) % 2), w / 2 + 0.78, 13, 0, d * 0.74, 8.8, Math.PI / 2); T.box(0x14171a, -w / 2 - 0.4, 13, 0, 0.7, 9.4, d * 0.8, {}).art('big', -w / 2 - 0.78, 13, 0, d * 0.74, 8.8, -Math.PI / 2); return h;
}
/** のんべえ横丁: 向かい合う小さな飲み屋。w = 間口の並びの長さ */
export function izakaya(T, w, d, r, art) {
  const n = Math.max(2, Math.round(w / 3.6)), p = w / n; for (let k = 0; k < n; k++) {
    const x = -w / 2 + p * (k + 0.5), h = 4.6 + r() * 1.6, c = pickOf([0x6b4a34, 0x5a4a3a, 0x8a7a60, 0x4a3a30, 0x7a5a42], r), f = d / 2, col = pickOf([0xb5382a, 0x24406a, 0x2f5a3a, 0x8a2f2a], r); T.block(c, x, 0, 0, p - 0.08, h, d, { m: 'ita' });
    T.box(0x3a2a20, x, 1.35, f + 0.03, p - 0.4, 2.4, 0.06, {}).box(k % 2 ? 0xc98a48 : 0x8a5c34, x, 1.4, f + 0.07, p - 0.8, 1.7, 0.04, { m: 'lit' }); for (let q = 0; q < 6; q++) T.box(0x4a3224, x - (p - 0.8) / 2 + (q * (p - 0.8)) / 5, 1.4, f + 0.11, 0.06, 1.7, 0.04, {}); noren(T, x, 2.35, f + 0.3, p * 0.56, col); T.box(0x4a4038, x, 2.8, f + 0.5, p - 0.1, 0.1, 1.2, { r: [0.24, 0, 0] });
    T.box(0xd8381e, x + (k % 2 ? 1 : -1) * p * 0.36, 2.25, f + 0.66, 0.3, 0.44, 0.3, { m: 'neon' }); art(T, 'h', x, 3.4, f + 0.12, p * 0.84); if (r() < 0.7) art(T, 'v', x + p * 0.42, 3.9, f + 0.6, 0.5, r() < 0.5 ? Math.PI / 2 : -Math.PI / 2, k); T.box(0x3f4448, x, h + 0.08, 0, p + 0.1, 0.16, d + 0.5, { m: 'metal' }); aircon(T, x - p * 0.2, h + 0.5, -d / 4); if (r() < 0.6) T.box(0xb9762e, x + p * 0.3, 0.3, f + 0.6, 0.5, 0.6, 0.4, {}).box(0x3a6a4a, x + p * 0.3, 0.7, f + 0.6, 0.12, 0.3, 0.12, {});
  }
}
export { chochin };
