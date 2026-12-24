// 砂漠: 砂・サボテン・岩山・トレーラーハウス・風車・一本道の店・まわりの山（配置だけ。純ロジック）
import { pickOf, plot } from './kit.js';
import { gas } from './strip.js';
import { BD, BW, HALF, hillY, lotOf } from './plan.js';

/** 風車の立つ所（街区の土地の中の割合）。羽根は render/spin.js が回す */
export const MILLS = [[0.28, 0.3], [0.72, 0.7]];
const ROCK = [0xb5714a, 0xa8643f, 0xc08a5f, 0x9a5f42];
/** 砂の地面と、草・サボテン・石 */
export function sand(P, [x0, x1, z0, z1], r, n = 1) {
  P.box(0xc8a274, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, { m: 'desert' }); const at = () => [x0 + 3 + r() * (x1 - x0 - 6), z0 + 3 + r() * (z1 - z0 - 6)];
  for (let k = 0; k < 9 * n; k++) { const [x, z] = at(); P.mesh('cactus', x, 0, z, { h: 2.4 + r() * 3.4, seed: Math.floor(r() * 50) }, r() * 6).solid(x, 1.5, z, 0.5, 3, 0.5); } for (let k = 0; k < 16 * n; k++) { const [x, z] = at(), s = 0.5 + r() * r() * 2.4; P.mesh('rock', x, -0.1, z, { w: s * 1.6, h: s, d: s * 1.3, seed: r() * 6, c: pickOf(ROCK, r) }, r() * 6); if (s > 1.2) P.solid(x, s * 0.4, z, s, s * 0.8, s); } P.weeds(x0 + 2, x1 - 2, z0 + 2, z1 - 2, 40 * n, r); for (let k = 0; k < 6; k++) { const [x, z] = at(); P.bushes(x - 1, x + 1, z - 1, z + 1, 1, r); }
}
/** 平たい頂の岩山 */
export function mesa(P, x, z, w, d, h, r) { let y = 0, s = 1; const n = 4; for (let k = 0; k < n; k++) { const hh = h / n; P.box(ROCK[k % 4], x + (r() - 0.5) * w * 0.05, y + hh / 2, z + (r() - 0.5) * d * 0.05, w * s, hh + 0.4, d * s, { m: 'mikage', s: 1, r: [0, r() * 0.12, 0] }); y += hh; s *= 0.86; } for (let k = 0; k < 10; k++) { const a = r() * 6.28, q = 3 + r() * 7; P.mesh('rock', x + Math.cos(a) * w * 0.54, -0.5, z + Math.sin(a) * d * 0.54, { w: q * 1.4, h: q, d: q * 1.2, seed: r() * 6, c: ROCK[k % 4] }, a); } }
export function trailers(P, rect, r) { sand(P, rect, r, 0.5); const { T } = plot(P, rect, 0); for (let k = 0; k < 5; k++) { const x = -30 + (k % 3) * 28, z = -18 + Math.floor(k / 3) * 32, c = pickOf([0xe6e4da, 0xbfd8d0, 0xe8d0a8], r); T.box(c, x, 2, z, 12, 2.7, 3.4, { m: 'metal', s: 1 }).box(0x8f9aa0, x, 0.45, z, 12, 0.5, 3.2, {}).box(pickOf([0x1f8a8a, 0xc8402e, 0xd8a02c], r), x, 2, z + 1.72, 12, 0.5, 0.06, {}).box(0x6a7076, x, 3.45, z, 12.4, 0.2, 3.8, { m: 'metal' }); for (const a of [-3.6, 3.4]) T.box(0x33454f, x + a, 2.3, z + 1.74, 1.6, 0.9, 0.08, { m: 'glass' }); T.box(0x6b4a34, x, 1.8, z + 1.74, 0.85, 1.9, 0.08, {}).box(0xb08e68, x, 0.4, z + 2.6, 3, 0.8, 1.7, { m: 'ita', s: 1 }).box(0xc8402e, x, 3.3, z + 3.2, 4.4, 0.06, 2.8, { r: [0.16, 0, 0] }); if (r() < 0.7) T.car(pickOf([0x8a6a4a, 0x7a1a1e, 0xc8ccce], r), x + 8, z + 1, 'z', { len: 5 }); } }
export function wind(P, rect, r) { sand(P, rect, r, 0.7); const [x0, x1, z0, z1] = rect; for (const [a, b] of MILLS) { const x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * b; P.pipe(0xeef0f0, 1.1, [x, 0, z], [x, 24, z], 'plain').pipe(0xeef0f0, 0.8, [x, 24, z], [x, 48, z], 'plain').box(0xeef0f0, x - 1, 48.6, z, 6, 2, 2, { m: 'gloss' }).solid(x, 12, z, 2, 24, 2); } }
/** 一本道ぞいの給油所と、大きな看板 */
export function route(P, rect, r) { sand(P, rect, r, 0.4); const [x0, x1, z0, z1] = rect, q = plot(P, [x0 + 8, x1 - 8, z0 + 24, z1 - 4], 2); gas(q.T, q.W, q.D, r, { small: 1 }); }
/** 山の街区: 地面 1 枚と、まばらな木・岩 */
export function slope(P, i, j, r, n = 12) { const x = (i + 0.5) * BW, z = (j + 0.5) * BD; P.mesh('terra', x, 0, z, { x, z, w: BW, d: BD }); const e = [lotOf(i - 1, j).e, lotOf(i + 1, j).w, lotOf(i, j - 1).s, lotOf(i, j + 1).n].map((w) => (w ? HALF[w] + 1.6 : 0)), road = (a, b) => a < i * BW + e[0] || a > (i + 1) * BW - e[1] || b < j * BD + e[2] || b > (j + 1) * BD - e[3];   // となりの道にはみ出す所には置かない
  for (let k = 0; k < n; k++) { const a = x + (r() - 0.5) * BW, b = z + (r() - 0.5) * BD, y = hillY(a, b), t = r(); if (t < 0.7) { const h = 3 + r() * 5, id = 1 + Math.floor(r() * 9e5); if (!road(a, b)) P.tree(t < 0.4 ? 'leaf' : 'pine', a, b, h, id, y - 0.1); } else { const q = 1 + r() * 2.6; P.mesh('rock', a, y - 0.3, b, { w: q * 1.5, h: q, d: q * 1.2, seed: r() * 6, c: 0xa8987a }, r() * 6); } } }
/** まわりの山なみ */
export function edgeUs(P, i, j, r) { const x = (i + 0.5) * BW, z = (j + 0.5) * BD; if (i >= 13 && j > -14 && j < 13) { P.box(0xc8a274, x, -0.2, z, BW, 0.44, BD, { m: 'desert' }); mesa(P, x + 10, z + (r() - 0.5) * 30, 50 + r() * 30, 50 + r() * 30, 26 + r() * 34, r); return; } slope(P, i, j, r, 7); }
