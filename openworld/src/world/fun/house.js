// 遊び場の建物（純ロジック）。T = 正面が手前（+z）の道具、W = 間口、D = 奥行き。看板は art.js の zn◯
import { FUN } from './sites.js';

export const LOOK = {
  bowl: { wall: 0x23305e, m: 'metal', trim: 0xff4a8a, neon: [0xff4a8a, 0x4ae0ff], h: 17, lit: 0xdfe8ff },
  cinema: { wall: 0x6a1a26, m: 'granite', trim: 0xffc04a, neon: [0xffc04a, 0xffe9b0], h: 16, lit: 0xffe2b0 },
  bat: { wall: 0x2a5a44, m: 'metal', trim: 0xffd21c, neon: [0xffd21c, 0xffffff], h: 9, lit: 0xf4fff4 },
  live: { wall: 0x17171f, m: 'brick', trim: 0x8a5aff, neon: [0x8a5aff, 0xff4ad0], h: 12, lit: 0xc8a8ff },
};
/** 1 階のガラスと、ひさし・大きな看板。w = 幅、f = 壁の面の z。戻り値 = 看板の幅 */
export function funRow(T, id, w, f) {
  const L = LOOK[id], n = FUN[id].n, bays = Math.max(3, Math.round(w / 3.2) | 1), q = w / bays;
  for (let i = 0; i < bays; i++) { const x = -w / 2 + q * (i + 0.5), mid = i === (bays - 1) / 2; T.box(L.lit, x, 1.6, f + 0.03, q - (mid ? 0.4 : 0.6), 3, 0.06, { m: 'lit' }); for (const s of [-1, 1]) T.box(0x1c1f24, x + s * (q / 2 - 0.16), 1.65, f + 0.1, 0.18, 3.3, 0.22, {}); if (mid) for (const s of [-1, 1]) T.box(0xd8dcde, x + s * 0.14, 1.15, f + 0.14, 0.04, 0.9, 0.06, { m: 'chrome' }); else T.art('zp' + ((n + i) % 5), x, 1.75, f + 0.1, 1.25, 1.75, 0); }
  // ひさしと、大きな看板
  T.box(0x1c1f24, 0, 3.5, f + 0.8, w + 0.2, 0.3, 1.7, { m: 'gloss' }).box(L.neon[0], 0, 3.36, f + 1.68, w + 0.2, 0.1, 0.06, { m: 'neon' }).box(L.neon[1], 0, 3.64, f + 1.68, w + 0.2, 0.08, 0.06, { m: 'neon' }); const sw = Math.min(w * 0.94, 15); T.box(0x1c1f24, 0, 4.1 + sw * 0.1, f + 0.12, sw + 0.4, sw * 0.196 + 0.4, 0.3, {}).art('zn' + n, 0, 4.1 + sw * 0.1, f + 0.3, sw, sw * 0.196, 0); return sw;
}
export function funHouse(T, W, D, id) {
  const L = LOOK[id], w = W - 0.8, d = D - 2, f = d / 2 + 0.1, H = L.h;
  T.block(L.wall, 0, 0, -0.2, w, H, d, { m: L.m }).box(0x2a2c30, 0, H + 0.14, -0.2, w + 0.3, 0.28, d + 0.3, { m: 'metal' }).box(0x4c4a47, 0, H + 0.3, -0.2, w - 0.4, 0.06, d - 0.4, { m: 'roadold' });
  const sw = funRow(T, id, w, f);
  const y0 = 4.5 + sw * 0.21; if (H > 11) { for (let k = 0; k < 4; k++) { const y = y0 + 0.6 + k * ((H - y0 - 1.4) / 3); T.box(L.neon[k % 2], 0, y, f + 0.05, w * 0.9, 0.14, 0.08, { m: 'neon' }); } for (const s of [-1, 1]) { T.box(0x1c1f24, s * (w / 2 - 0.45), H * 0.62, f + 0.62, 0.2, H * 0.52, 1.1, {}); for (const e of [-1, 1]) T.box(L.neon[0], s * (w / 2 - 0.45) + e * 0.12, H * 0.62, f + 1.12, 0.05, H * 0.5, 0.08, { m: 'neon' }); } }
  if (id === 'bowl') { const y = H + 0.3, P = [[0.62, 0], [0.9, 0.9], [1.05, 1.9], [0.85, 3], [0.5, 4], [0.46, 4.4], [0.6, 5], [0.5, 5.6], [0, 5.9]]; for (let k = 0; k < P.length - 1; k++) { const [a, h0] = P[k], [b, h1] = P[k + 1]; T.drum(k === 4 || k === 5 ? 0xd8302a : 0xf6f4ee, 0, y + h0, 0, (a + b) / 2, h1 - h0, { m: 'gloss' }); } T.drum(0x2f5ac0, 2.6, y, 1, 1.15, 1.9, { m: 'gloss' }); }
  if (id === 'cinema') { for (let k = 0; k < Math.floor(w / 0.7); k++) T.box(0xffd070, -w / 2 + 0.35 + k * 0.7, 3.98, f + 1.5, 0.16, 0.16, 0.16, { m: 'neon' }); T.box(L.trim, 0, H + 1.7, f - 1, 5, 0.3, 0.3, { m: 'neon' }); for (const s of [-1, 1]) T.box(L.trim, s * 2, H + 1, f - 1, 0.24, 1.6, 0.24, { m: 'neon' }); }
  if (id === 'bat') { const h = 13; for (const s of [-1, 1]) for (const e of [-1, 1]) T.pipe(0x3a8a5a, 0.16, [s * (w / 2 - 0.4), H, -0.2 + e * (d / 2 - 0.4)], [s * (w / 2 - 0.4), H + h, -0.2 + e * (d / 2 - 0.4)], 'metal'); for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) { T.pipe(0x4a9a6a, 0.035, [-w / 2 + 0.4, H + (h * k) / 6, -0.2 + s * (d / 2 - 0.4)], [w / 2 - 0.4, H + (h * k) / 6, -0.2 + s * (d / 2 - 0.4)], 'plain').pipe(0x4a9a6a, 0.035, [s * (w / 2 - 0.4), H + (h * k) / 6, -d / 2 + 0.2], [s * (w / 2 - 0.4), H + (h * k) / 6, d / 2 - 0.6], 'plain'); } for (let k = 1; k < 7; k++) for (const s of [-1, 1]) T.pipe(0x4a9a6a, 0.03, [-w / 2 + (w * k) / 7, H, -0.2 + s * (d / 2 - 0.4)], [-w / 2 + (w * k) / 7, H + h, -0.2 + s * (d / 2 - 0.4)], 'plain'); }
  if (id === 'live') for (const s of [-1, 1]) for (let k = 0; k < 3; k++) T.box(0x101014, s * (w / 2 - 1.6), y0 + 1.2 + k * 1.5, f + 0.3, 1.4, 1.36, 0.5, { m: 'gloss' }).drum(0x3a3a44, s * (w / 2 - 1.6), y0 + 0.95 + k * 1.5, f + 0.5, 0.44, 0.5, { m: 'plain' });
}
