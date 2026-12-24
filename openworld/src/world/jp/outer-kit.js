// 外側の街で使い回す小さな建物と道具（配置だけ。純ロジック）
import { JP_NAMES } from './art.js';
import { noren, turned } from './bits.js';

export const id = (r) => 1 + Math.floor(r() * 9e5);
/** 場所の名前の看板（JP_NAMES の n 番目）。柱 2 本つき。back = 北（-z）から読める */
export function plate(P, n, u, v, w = 6, y = 3.2, back = false) { const [t, s, c] = JP_NAMES[n]; for (const k of [-1, 1]) P.block(0x5a4a3c, u + k * w * 0.42, 0, v - (back ? -0.3 : 0.3), 0.22, y + w * 0.12, 0.22, {}); P.sign(t, s, u, y, v, w, back ? Math.PI : 0, c); }
export const BACKS = [0, 3.4, 4.8, 10];
/** 土地 rect を dir 向きの道具にする { T, W, D } */
export const plotOf = (P, [u0, u1, v0, v1], dir) => { const w = u1 - u0, d = v1 - v0, odd = dir % 2; return { T: turned(P, (u0 + u1) / 2, (v0 + v1) / 2, dir), W: odd ? d : w, D: odd ? w : d }; };
/** 土地の、いちばん広い道に面した向き（0 南・1 東・2 北・3 西） */
export const faceOf = (l) => { const s = [l.s, l.e, l.n, l.w]; return s.indexOf(Math.max(...s)); };
/** 平屋の店（売店・海の家）。正面 = 南、sign = 看板の絵の番号 */
export function hut(P, u, v, w, d, c, sign) {
  P.box(0xb9b2a0, u, 0.1, v + 1, w + 1, 0.2, d + 3, { m: 'concrete' }).block(c, u, 0.1, v - 0.6, w, 3.1, d - 1.6, { m: 'ita' }).box(0xffe2b4, u, 1.6, v + d / 2 - 1.36, w * 0.8, 2, 0.08, { m: 'lit' }).box(0x4a5157, u, 3.5, v, w + 1.6, 0.26, d + 2.2, { m: 'metal', r: [0.07, 0, 0] }); for (const s of [-1, 1]) P.pipe(0x5a4030, 0.1, [u + s * (w / 2), 0, v + d / 2 + 0.6], [u + s * (w / 2), 3.4, v + d / 2 + 0.6], 'plain'); noren(P, u, 3, v + d / 2 + 0.5, w * 0.5, c); P.art('h' + sign, u, 4.4, v + d / 2 - 0.2, 5.6, 1.4).box(0x23272b, u, 4.4, v + d / 2 - 0.32, 5.8, 1.6, 0.16, {}); for (const s of [-1, 1]) P.block(0x8a6a48, u + s * w * 0.28, 0.2, v + d / 2 + 1.6, 1.8, 0.44, 0.5, {});
}
/** 駐車場の白線と車。(u, v) = 列のまん中、n 台分 */
export function stalls(P, u, v, n, r, cars, full = 0.5) { const p = 2.75, x = u - (n * p) / 2; for (let k = 0; k <= n; k++) P.box(0xe8e6de, x + k * p, 0.13, v, 0.1, 0.02, 4.8, {}); for (let k = 0; k < n; k++) if (r() < full) P.car(cars[Math.floor(r() * cars.length)], x + (k + 0.5) * p, v, 'z'); }
/** 建物の壁に、窓の帯を付ける（軽い）。c = 壁の色 */
export function slab(P, u, y, v, w, h, d, c, o = {}) {
  const fl = o.fl || 3.6, n = Math.max(1, Math.round(h / fl)); P.box(c, u, y + h / 2, v, w, h, d, { m: o.m || 'tile', s: 1 }); for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const q = y + k * fl + fl * 0.55; if (w > 5) P.box(0x33454f, u, q, v + s * (d / 2 + 0.03), w - 1.6, fl * 0.46, 0.1, { m: 'glass' }); if (d > 5) P.box(0x33454f, u + s * (w / 2 + 0.03), q, v, 0.1, fl * 0.46, d - 1.6, { m: 'glass' }); } P.box(0x9a9c98, u, y + h + 0.3, v, w + 0.3, 0.7, d + 0.3, { m: 'concrete' }); return P;
}
