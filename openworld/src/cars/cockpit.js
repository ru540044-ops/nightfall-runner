// 運転席から見える車の中（純ロジック）。正面 = +z、地面 = 0。side = 運転席の側（-1 右ハンドル = 日本・1 左ハンドル = アメリカ）
import { curve } from './body.js';

const LOOK = { sports: [0x17181b, 0x8a1f22, 0xb0262a], suv: [0x26282c, 0x6a4a32, 0x7a5a40], van: [0x3a3c40, 0x5a5d62, 0x6a6d72], kei: [0x4a4642, 0xb8a890, 0xc8b8a0], pickup: [0x2a2622, 0x5a3a24, 0x7a4e30], taxi: [0x2a2c30, 0x33363b, 0xf0efe8] }, look = (k) => LOOK[k] || [0x1f2125, 0x2c2f35, 0x3a3e45];
/** 目の場所 [右左, 高さ, 前後]（車のまん中から） */
export function eyeOf(o, side) { const z = Math.min(o.cab[1] - 0.24, o.cab[0] - 1.02), y = Math.min(o.H - 0.24, curve(o.belt, z) + 0.46); return [side * o.W * 0.42, y, z]; }
/** ハンドルの場所と傾き */
export function wheelOf(o, side) { const e = eyeOf(o, side); return [e[0], e[1] - 0.37, e[2] + 0.52, -0.42]; }
export function steering(K) {
  const p = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 6.28319; p.push([Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0]); } K.t(p, 0.0155, 0x17181a, 'flat', 8); K.s(0, -0.055, -0.012, 0.15, 0.11, 0.05, 0x1d1f22, 0.024, 'flat').b(0, -0.012, -0.039, 0.036, 0.024, 0.004, 0xc8ccd0, 'chrome');
  for (const a of [0, Math.PI, -Math.PI / 2]) K.t([[Math.cos(a) * 0.05, Math.sin(a) * 0.04, -0.005], [Math.cos(a) * 0.178, Math.sin(a) * 0.178, 0]], 0.0135, a < 0 ? 0xa8acb0 : 0x26282c, a < 0 ? 'chrome' : 'flat', 6); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) K.b(s * 0.098, 0.012 - k * 0.017, -0.022, 0.02, 0.01, 0.006, 0x8a9096, 'flat');
}
export function cockpit(K, o, kind, side) {
  const [dash, trim, seat] = look(kind), [ex, ey, ez] = eyeOf(o, side), [cz0, cz1, cz2] = o.cab, base = (z) => curve(o.belt, z), W = o.W * 0.88, top = Math.min(base(cz0) + 0.05, ey - 0.25), zb = ez + 0.66, len = cz0 - zb + 0.12, floor = (o.sill || 0.2) + 0.12, RW = W - (o.tumble || 0.16) * (o.H - base(0)) * 0.95 * 0.94;
  // 計器の台: 上・前の丸み・下の足もと
  K.s(0, top - 0.16, zb + len / 2, W * 1.98, 0.17, len, dash, 0.05, 'cloth').s(0, top - 0.33, zb + 0.1, W * 1.94, 0.2, 0.24, trim, 0.05, 'cloth').b(0, top - 0.172, zb - 0.018, W * 1.8, 0.012, 0.02, 0xb8bcc0, 'chrome').b(0, floor, cz0 + 0.02, W * 1.9, top - floor, 0.05, 0x121315).b(0, floor - 0.02, (cz0 + cz2) / 2, W * 1.9, 0.04, cz0 - cz2, 0x17181a, 'wool');
  // 計器: 速さと回転の丸い 2 つ・ひさし
  K.s(ex, top - 0.02, zb + 0.1, 0.4, 0.085, 0.24, dash, 0.036, 'cloth').b(ex, top - 0.105, zb + 0.004, 0.34, 0.115, 0.01, 0x07090b, 'gloss'); for (const s of [-1, 1]) { const x = ex + s * 0.083, y = top - 0.047, z = zb - 0.003, R = []; for (let i = 0; i <= 16; i++) { const a = 3.93 - (i / 16) * 4.71; R.push([x - Math.cos(a) * 0.043, y + Math.sin(a) * 0.043, z]); } K.t(R, 0.0016, s < 0 ? 0x9fdcff : 0xffffff, 'glow', 4); for (let i = 0; i <= 8; i++) { const a = 3.93 - (i / 8) * 4.71; K.b(x - Math.cos(a) * 0.036, y + Math.sin(a) * 0.036 - 0.003, z, 0.002, 0.006, 0.002, 0xdfe6ec, 'glow', [0, 0, 1.5708 - a]); } K.t([[x, y, z - 0.002], [x + s * 0.02, y + 0.026, z - 0.002]], 0.0014, 0xff5a3a, 'glow', 4); } K.b(ex, top - 0.066, zb - 0.003, 0.05, 0.036, 0.002, 0x2f6fa0, 'glow');
  // まん中の画面・エアコン・送風口
  K.s(0, top - 0.115, zb - 0.015, 0.27, 0.165, 0.03, 0x0c0d0f, 0.012, 'gloss').b(0, top - 0.103, zb - 0.033, 0.248, 0.14, 0.003, 0x1c3a4c, 'glow').b(-0.03, top - 0.09, zb - 0.036, 0.012, 0.1, 0.002, 0xe8eef2, 'glow').b(0.03, top - 0.05, zb - 0.036, 0.15, 0.01, 0.002, 0xe8eef2, 'glow').b(0.06, top - 0.09, zb - 0.036, 0.09, 0.03, 0.002, 0x3f8f5a, 'glow').s(-0.03, top - 0.052, zb - 0.036, 0.018, 0.018, 0.004, 0x4aa0ff, 0.002, 'glow');
  for (const x of [-W * 0.86, W * 0.86, side * -0.27]) { K.b(x, top - 0.1, zb - 0.022, 0.13, 0.06, 0.012, 0x0c0d0f, 'gloss'); for (let k = 0; k < 4; k++) K.b(x, top - 0.093 + k * 0.014, zb - 0.03, 0.12, 0.004, 0.012, 0x8a8e93, 'chrome', [0.4, 0, 0]); } for (let k = 0; k < 3; k++) K.t([[(k - 1) * 0.075, top - 0.24, zb - 0.02], [(k - 1) * 0.075, top - 0.24, zb - 0.045]], 0.02, 0xa8acb0, 'chrome', 14);
  // まん中の台・変速レバー・飲み物・いす
  K.s(0, floor, ez + 0.16, 0.22, top - floor - 0.27, 0.86, trim, 0.04, 'cloth').t([[0, top - 0.3, ez + 0.36], [0, top - 0.17, ez + 0.33]], 0.008, 0xb0b4b8, 'chrome', 8).s(0, top - 0.185, ez + 0.328, 0.046, 0.06, 0.05, 0x17181a, 0.02, 'gloss').l(-side * 0.05, top - 0.285, ez + 0.14, [[0.03, 0], [0.036, 0.1], [0.036, 0.104], [0, 0.104]], 0xf4f0e8, 'flat', 16).l(-side * 0.05, top - 0.23, ez + 0.14, [[0.0355, 0], [0.037, 0.03]], 0x7a4a2a, 'flat', 16);
  const seatAt = (x, z, w, own) => { K.s(x, floor + 0.12, z + 0.06, w, 0.16, 0.5, seat, 0.06, 'cloth'); if (!own) K.s(x, floor + 0.24, z - 0.26, w, ey - floor - 0.42, 0.16, seat, 0.065, 'cloth').s(x, ey - 0.12, z - 0.29, Math.min(0.28, w), 0.19, 0.11, seat, 0.05, 'cloth').s(x, floor + 0.3, z - 0.17, w * 0.5, ey - floor - 0.55, 0.04, trim, 0.02, 'cloth'); }; seatAt(ex, ez, W * 0.78, true); seatAt(-ex, ez, W * 0.78, false); if (cz2 < ez - 0.75 && !o.quarter && kind !== 'truck') seatAt(0, Math.max(cz2 + 0.12, ez - 1.0), W * 1.8, false);
  // ドアの内側・ひじかけ・窓のふち
  for (const s of [-1, 1]) { const z0 = cz0 - 0.1, z1 = Math.max(cz2, ez - 1.1), m = (z0 + z1) / 2, d = z0 - z1; K.b(s * (W + 0.03), floor, m, 0.05, base(m) - floor - 0.015, d, trim, 'cloth').s(s * (W - 0.005), base(m) - 0.05, m, 0.075, 0.05, d, dash, 0.024, 'cloth').s(s * (W - 0.035), base(m) - 0.27, ez + 0.1, 0.09, 0.06, 0.46, dash, 0.026, 'cloth').b(s * (W - 0.01), base(m) - 0.15, ez + 0.38, 0.03, 0.022, 0.12, 0xb8bcc0, 'chrome');
    // 前の柱・屋根のふち・後ろの柱
    const A = [s * (W + 0.01), base(cz0) + 0.02, cz0 - 0.08], B = [s * RW, o.H - 0.055, cz1 - 0.02]; K.t([A, [A[0] * 0.5 + B[0] * 0.5 + s * 0.02, A[1] * 0.46 + B[1] * 0.54 + 0.03, A[2] * 0.5 + B[2] * 0.5], B], 0.026, 0x55565a, 'flat', 8).t([B, [s * RW, o.H - 0.05, cz2]], 0.03, 0x8a8a88, 'flat', 8); const pz = Math.min(o.pillar ?? 9, ez - 0.32); K.t([[s * (W + 0.01), base(pz), pz], [s * RW, o.H - 0.05, pz - 0.06]], 0.042, 0x55565a, 'flat', 8);
    K.s(s * RW * 0.5, o.H - 0.066, cz1 - 0.1, RW * 0.74, 0.02, 0.16, 0xc8c4bc, 0.009, 'cloth'); }
  // 屋根の内側・室内灯・ルームミラー
  K.b(0, o.H - 0.045, (cz1 + cz2) / 2 - 0.02, RW * 2, 0.02, cz1 - cz2, 0xc4c0b8, 'cloth').s(0, o.H - 0.062, cz1 - 0.06, RW * 2, 0.03, 0.08, 0xb8b4ac, 0.014, 'cloth').s(0, o.H - 0.075, cz1 - 0.28, 0.16, 0.02, 0.1, 0xe8e4d8, 0.009, 'flat').t([[0, o.H - 0.06, cz1 - 0.02], [0, o.H - 0.1, cz1 - 0.02]], 0.01, 0x17181a, 'flat', 6).s(0, o.H - 0.165, cz1 - 0.03, 0.25, 0.07, 0.03, 0x121315, 0.014, 'gloss').b(0, o.H - 0.158, cz1 - 0.047, 0.232, 0.056, 0.002, 0x93a4ae, 'chrome');
}
