// アメリカのダウンタウン: 石とれんがの高いビル・ガラスの塔・立体駐車場・画面だらけの広場・市庁舎（配置だけ。純ロジック）。正面 = 手前（+z）
import { lobby, office } from '../jp/town.js';
import { LITS, pickOf, roofUs, storefront } from './kit.js';

const STONE = [[0xd8ccb0, 'granite'], [0xb9a78a, 'granite'], [0xa8644a, 'brick'], [0x8f4f3c, 'brick'], [0xc9b79a, 'brick'], [0xdedad0, 'concrete'], [0x9a938a, 'granite'], [0xc7b9a6, 'tile']];
/** 窓の柱と腰壁で組んだ 1 段分（高さ h）。中はガラスの箱 */
function shaft(T, w, d, y, h, c, m, o = {}) {
  const fl = 3.6, n = Math.max(1, Math.round(h / fl)), f = h / n, bay = o.bay || 3, nx = Math.max(2, Math.round(w / bay)), nz = Math.max(2, Math.round(d / bay)), pw = o.pier || 0.95, c2 = o.c2 ?? c;
  T.box(0x2c3a44, 0, y + h / 2, 0, w - 0.7, h, d - 0.7, { m: 'glass' }).solid(0, y + h / 2, 0, w, h, d);
  for (let k = 0; k <= n; k++) T.box(k % 4 ? c2 : c, 0, y + k * f, 0, w - 0.34, k === 0 || k === n ? 1.5 : 1.25, d - 0.34, { m });
  for (let k = 0; k <= nx; k++) for (const s of [-1, 1]) { const e = k === 0 || k === nx ? 1.5 : pw; T.box(c, -w / 2 + e / 2 + (k * (w - e)) / nx, y + h / 2, s * (d / 2 - 0.2), e, h, 0.42, { m }); }
  for (let k = 0; k <= nz; k++) for (const s of [-1, 1]) { const e = k === 0 || k === nz ? 1.5 : pw; T.box(c, s * (w / 2 - 0.2), y + h / 2, -d / 2 + e / 2 + (k * (d - e)) / nz, 0.42, h, e, { m }); }
  T.box(c, 0, y + h + 0.3, 0, w + 0.5, 0.6, d + 0.5, { m }).box(c, 0, y + h - 0.5, 0, w + 0.24, 0.3, d + 0.24, {});
}
/** 段々に細くなる石のビル（1930 年代ふう）。n = 階の数 */
export function decoTower(T, w, d, n, r, art) {
  const [c, m] = pickOf(STONE, r), H = 6 + n * 3.6, tiers = n > 26 ? 4 : n > 14 ? 3 : 2, top = pickOf(['spire', 'pyramid', 'flat'], r), c2 = r() < 0.5 ? c : 0x8a8478; let y = 5.6, W = w, D = d; T.box(c, 0, 2.8, 0, w, 5.6, d, { m, s: 1 }); lobby(T, w, d, c, r, art);
  const cut = [[1], [0.42, 1], [0.34, 0.72, 1], [0.28, 0.6, 0.84, 1]][tiers - 1]; let from = 0;
  for (let k = 0; k < tiers; k++) { const h = (H - 5.6) * (cut[k] - from); from = cut[k]; shaft(T, W, D, y, h, c, m, { c2, pier: k ? 0.8 : 1 }); y += h; if (k < tiers - 1) { W *= 0.76; D *= 0.78; for (const a of [-1, 1]) for (const b of [-1, 1]) T.box(c, a * W * 0.62, y + 0.8, b * D * 0.6, 1.4, 1.6, 1.4, { m }); } }
  T.box(0x4c4a47, 0, y + 0.63, 0, W - 0.4, 0.08, D - 0.4, { m: 'roadold' }); T.box(0xffc070, 0, y + 0.8, 0, W * 0.72, 0.5, D * 0.72, { m: 'neon' }); const q = Math.min(W, D) * 0.66;
  if (top === 'flat') { T.block(c, 0, y + 0.6, 0, q, 4.4, q, { m }); T.pipe(0x8a9094, 0.12, [0, y + 5, 0], [0, y + 14, 0], 'metal').box(0xff3a2a, 0, y + 14, 0, 0.4, 0.4, 0.4, { m: 'red' }); }
  else if (top === 'pyramid') { T.block(c, 0, y + 0.6, 0, q, 5, q, { m }); T.mesh('uhip', 0, y + 5.6, 0, { w: q, d: q - 0.01, rise: q * 1.15, c: 0x6fa08c, layer: 'metal', trim: c }).box(0xff3a2a, 0, y + 6.2 + q * 1.15, 0, 0.4, 0.4, 0.4, { m: 'red' }); }
  else { T.block(c, 0, y + 0.6, 0, q, 3.4, q, { m }).block(c, 0, y + 4, 0, q * 0.66, 3.4, q * 0.66, { m }).block(0xc9cdce, 0, y + 7.4, 0, q * 0.4, 4, q * 0.4, { m: 'metal' }); T.pipe(0xc9cdce, 0.34, [0, y + 11, 0], [0, y + 20, 0], 'metal').pipe(0xc9cdce, 0.12, [0, y + 20, 0], [0, y + 31, 0], 'metal').box(0xff3a2a, 0, y + 31, 0, 0.4, 0.4, 0.4, { m: 'red' }); }
  return y;
}
/** 角ばったガラスの塔: たての線だけのなめらかな壁。上のふちが夜に光る */
export function glassTower(T, w, d, n, r, art) {
  const g = pickOf([0x25404e, 0x2f4a5a, 0x1f2f3c, 0x3a5058, 0x28463f], r), line = pickOf([0xc9d0d2, 0x2b3238, 0x8f9aa0], r), h = 7 + n * 3.8, notch = r() < 0.5; T.box(line, 0, 3, 0, w, 6, d, { m: 'granite' }); lobby(T, w, d, line, r, art);
  const part = (W, D, x, z, y0, H) => { T.box(g, x, y0 + H / 2, z, W, H, D, { m: 'glass' }).solid(x, y0 + H / 2, z, W, H, D); const nx = Math.round(W / 1.6), nz = Math.round(D / 1.6); for (let k = 0; k <= nx; k += 2) for (const s of [-1, 1]) T.box(line, x - W / 2 + (k * W) / nx, y0 + H / 2, z + s * (D / 2 + 0.05), 0.09, H, 0.16, {}); for (let k = 0; k <= nz; k += 2) for (const s of [-1, 1]) T.box(line, x + s * (W / 2 + 0.05), y0 + H / 2, z - D / 2 + (k * D) / nz, 0.16, H, 0.09, {}); for (let k = 0; k <= H / 3.8; k++) T.box(k % 8 === 0 ? line : 0x39444b, x, y0 + k * 3.8, z, W + 0.06, k % 8 === 0 ? 0.6 : 0.2, D + 0.06, {}); T.box(0xdfeaf0, x, y0 + H + 0.2, z, W + 0.2, 0.4, D + 0.2, { m: 'neon' }); };
  if (notch) { part(w - 0.4, d * 0.56, 0, d * 0.21, 6, h - 6); part(w * 0.7, d * 0.42, -w * 0.12, -d * 0.27, 6, (h - 6) * 0.82); } else part(w - 0.4, d - 0.4, 0, 0, 6, h - 6);
  const z = notch ? d * 0.21 : 0; T.block(0x5a6268, 0, h, z, w * 0.5, 4.2, d * 0.3, { m: 'metal' }); T.pipe(0xc9cdce, 0.16, [w * 0.12, h + 4, z], [w * 0.12, h + 20, z], 'metal').box(0xff3a2a, w * 0.12, h + 20, z, 0.4, 0.4, 0.4, { m: 'red' }); return h;
}
/** 高いビル 1 つ。見た目の種類を選ぶ */
export function skyscraper(T, w, d, n, r, art) { const k = r(); return k < 0.5 ? decoTower(T, w, d, n, r, art) : k < 0.8 ? glassTower(T, w, d, n, r, art) : office(T, w, d, n, r, art, {}); }
/** 中くらいのれんがのホテル・オフィス（8〜16 階）。1 階に店 */
export function midrise(T, w, d, n, r, art) {
  const [c, m] = STONE[2 + Math.floor(r() * 4)], h = 5 + n * 3.4; T.box(0xc9bfa8, 0, 2.5, 0, w, 5, d, { m: 'granite', s: 1 }); shaft(T, w, d, 5, h - 5, c, m, { bay: 2.6, pier: 1.35, c2: r() < 0.4 ? 0xd8ccb0 : c }); T.box(0xd8ccb0, 0, 5.1, 0, w + 0.4, 0.5, d + 0.4, {}).box(0xd8ccb0, 0, h + 0.1, 0, w + 1.1, 0.7, d + 1.1, {});
  const s = Math.max(1, Math.round(w / 9)); for (let k = 0; k < s; k++) storefront(T, -w / 2 + ((k + 0.5) * w) / s, w / s - 0.5, d / 2, r, art, { h: 3.4 }); roofUs(T, w, d, h + 0.4, c, r, { m, tank: r() < 0.75 });
  if (r() < 0.5) { const y = h * 0.62; T.box(0x1a1c1f, w / 2 - 0.7, y, d / 2 + 0.9, 0.3, 11, 1.5, {}); for (const e of [-1, 1]) for (const k of [0, 1]) art(T, 'v', w / 2 - 0.7 + e * 0.17, y - 2.6 + k * 5.2, d / 2 + 0.9, 1.26, (e * Math.PI) / 2, k ? 0 : 5 + (n % 5)); } return h;
}
/** 立体駐車場。5 層の床と、止まった車 */
export function garage(T, w, d, r, art) { const n = 5, c = 0xb9b5aa; for (let k = 0; k <= n; k++) { const y = k * 3.1 + (k ? 0 : 0.1); T.box(c, 0, y, 0, w, 0.4, d, { m: 'concrete', s: 1 }); if (k) { for (const s of [-1, 1]) T.box(c, 0, y + 0.55, s * (d / 2 - 0.1), w, 0.9, 0.2, { m: 'concrete', s: 1 }).box(c, s * (w / 2 - 0.1), y + 0.55, 0, 0.2, 0.9, d, { m: 'concrete', s: 1 }); } if (k < n) { for (let q = 0; q <= 4; q++) for (const s of [-1, 0, 1]) T.block(c, -w / 2 + 0.5 + (q * (w - 1)) / 4, y, s * (d / 2 - 0.6), 0.7, 3.1, 0.7, { m: 'concrete' }); T.box(0xf0f4ff, 0, y + 2.8, d * 0.25, w * 0.8, 0.06, 0.2, { m: 'neon' }).box(0xf0f4ff, 0, y + 2.8, -d * 0.25, w * 0.8, 0.06, 0.2, { m: 'neon' }); } } T.box(0x1a4aa0, 0, 4.2, d / 2 + 0.1, w * 0.5, 1.6, 0.2, {}); art(T, 'v', w / 2 - 1.2, 9, d / 2 + 0.3, 1.5, 0, 8); art(T, 'h', 0, 4.2, d / 2 + 0.24, 5); return n * 3.1; }
/** ルナ・スクエアの角のビル: 正面と横に、いくつもの大きな画面と看板 */
export function screenBlock(T, w, d, n, r, art, k) {
  const h = midrise(T, w, d, n, r, art), f = d / 2, frame = (x, y, ww, hh, id, side = 0) => { const X = side ? side * (w / 2 + 0.5) : x, Z = side ? x : f + 0.5; T.box(0x111417, X, y, Z, side ? 0.7 : ww + 0.5, hh + 0.5, side ? ww + 0.5 : 0.7, {}); T.art(id, X + side * 0.38, y, side ? Z : Z + 0.38, ww, hh, side ? (side * Math.PI) / 2 : 0); };
  for (const s of [0, 1, -1]) { const L = s ? d : w, a = L * 0.44; frame(-L * 0.24, 14, a, a, 'screen' + ((k + (s ? 1 : 0)) % 2), s); frame(L * 0.25, 10.4, a, a / 2, 'bb' + ((k * 2 + (s ? 1 : 0)) % 4), s); frame(L * 0.25, 10.8 + a * 0.56, a, a / 2, 'bb' + ((k * 2 + 1 + (s ? 1 : 0)) % 4), s); for (let q = 0; q < 4; q++) frame(-L * 0.36 + q * L * 0.24, 7.1, L * 0.2, L * 0.05, 'h' + ((k * 7 + q * 5 + (s + 1) * 3) % 32), s); if (h > 32) frame(0, 26 + a * 0.2, L * 0.7, L * 0.35, 'bb' + ((k + 2 + (s ? 1 : 0)) % 4), s); }
  return h;
}
/** 市庁舎: 石の階段・柱・丸屋根。w × d の前庭つき */
export function cityHall(T, r) {
  const c = 0xe2dccb, g = { m: 'granite', s: 1 }; T.box(c, 0, 1, -8, 62, 2, 30, g).box(c, 0, 9, -8, 58, 14, 26, g); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) for (const y of [5.4, 11.4]) T.box(0x2c3a44, s * (12 + k * 3), y, 5.03, 1.5, 3.4, 0.1, { m: 'glass' }).box(c, s * (12 + k * 3), y + 2, 5.12, 2, 0.4, 0.3, {}).box(0x2c3a44, s * (12 + k * 3), y, -21.03, 1.5, 3.4, 0.1, { m: 'glass' });
  for (let k = 0; k < 8; k++) { const x = -9.1 + k * 2.6; T.pipe(0xeee8d8, 0.62, [x, 2, 8.6], [x, 14, 8.6], 'granite').solid(x, 8, 8.6, 1, 12, 1).box(c, x, 2.3, 8.6, 1.7, 0.6, 1.7, { m: 'granite' }).box(c, x, 14.2, 8.6, 1.7, 0.6, 1.7, { m: 'granite' }); } T.box(c, 0, 15.4, 5.5, 22, 1.8, 9.6, g).mesh('ugable', 0, 16.3, 5.5, { w: 9.6, d: 21.4, rise: 4.2, c: 0x8f9a94, wall: c, side: 'granite', trim: c, layer: 'metal' }, Math.PI / 2); T.box(0xffe2b4, 0, 5, 5.1, 14, 5.4, 0.1, { m: 'lit' });
  for (let k = 0; k < 10; k++) T.box(c, 0, 1.9 - k * 0.2 - 0.1, 10.6 + k * 0.5, 26, 0.2, 0.9 + 0.1, { m: 'granite' }).solid(0, (1.9 - k * 0.2) / 2, 10.6 + k * 0.5, 26, 1.9 - k * 0.2, 0.9); T.box(c, 0, 16.6, -8, 60, 1.2, 28, g).drum(c, 0, 17, -8, 8.4, 7, { m: 'granite', s: 1 }); for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; T.pipe(0xeee8d8, 0.36, [Math.sin(a) * 9.2, 17.4, -8 + Math.cos(a) * 9.2], [Math.sin(a) * 9.2, 23.4, -8 + Math.cos(a) * 9.2], 'granite'); } T.drum(c, 0, 23.6, -8, 9.9, 1, { m: 'granite' }); T.mesh('dome', 0, 24.6, -8, { r: 8.6, h: 9.4, c: 0xb9a050 }).box(0xffc070, 0, 24.7, -8, 13, 0.3, 13, { m: 'neon' });
  for (const s of [-1, 1]) { T.pipe(0xc9cdce, 0.08, [s * 18, 0, 20], [s * 18, 12, 20], 'metal').box(s < 0 ? 0xb3202a : 0x1f3f7a, s * 18 + 1.4, 10.8, 20, 2.6, 1.6, 0.05, {}); for (let k = 0; k < 4; k++) T.tree('leaf', s * (24 + (k % 2) * 7), 16 + k * 6, 7 + r() * 2, 1 + Math.floor(r() * 9e5)); }
}
/** 噴水のある広場 */
export function plaza(T, w, d, r) { T.floor(0xb7aa98, 0, 0, w, d, 6, 'paver'); T.drum(0xa8a294, 0, 0.1, 0, 7, 0.6, { m: 'granite', s: 1 }); T.box(0x3f7f98, 0, 0.74, 0, 9.4, 0.04, 9.4, { m: 'water' }).drum(0xa8a294, 0, 0.6, 0, 1.1, 2.2, { m: 'granite' }).drum(0xa8a294, 0, 2.6, 0, 2.6, 0.3, { m: 'granite' }); T.pipe(0xe6f2f8, 0.16, [0, 2.9, 0], [0, 4.8, 0], 'plain'); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, R = Math.min(w, d) * 0.4; T.tree(k % 3 ? 'leaf' : 'palm', Math.sin(a) * R, Math.cos(a) * R, 7 + r() * 3, 1 + Math.floor(r() * 9e5)); if (k % 2) T.mesh('scan', Math.sin(a) * R * 0.7, 0.18, Math.cos(a) * R * 0.7, { id: 'bench', s: [1.3, 1, 1] }, a + Math.PI); } for (const s of [-1, 1]) foodTruck(T, s * w * 0.3, d * 0.42, r, s > 0 ? 8 : 2); }
/** 食べ物の屋台トラック。窓は +z 側 */
export function foodTruck(T, x, z, r, sign) { const c = pickOf([0xe8641c, 0x18a0a8, 0xd84a6a, 0xf2b01c], r); T.box(c, x, 1.75, z, 6, 2.4, 2.3, { m: 'gloss', s: 1 }).box(0xeeeeea, x + 3.5, 1.35, z, 1.4, 1.6, 2.2, { m: 'gloss' }).box(0x22303a, x + 4.1, 1.75, z, 0.3, 0.8, 1.9, { m: 'gloss' }).box(LITS[1], x - 0.4, 1.95, z + 1.16, 3.4, 1.2, 0.06, { m: 'lit' }).box(c, x - 0.4, 2.75, z + 1.75, 3.6, 0.06, 1.2, { r: [0.2, 0, 0] }).box(0xd9dcdc, x - 0.4, 1.3, z + 1.36, 3.6, 0.06, 0.45, {}); T.art('h' + sign, x - 0.4, 3.32, z + 1.1, 4, 1).box(0x23272b, x - 0.4, 3.32, z + 1, 4.2, 1.1, 0.12, {}); for (const a of [-2, 2.8]) for (const b of [-0.95, 0.95]) T.pipe(0x17181a, 0.42, [x + a, 0.42, z + b - 0.15], [x + a, 0.42, z + b + 0.15], 'plain'); T.art('menu', x + 2, 1.7, z + 1.18, 0.75, 1); }
