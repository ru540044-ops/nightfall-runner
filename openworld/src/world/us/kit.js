// アメリカの建物で使い回す道具（配置だけ。純ロジック）。T = 正面が手前（+z）の道具
import { pickOf, turned } from '../jp/bits.js';

export const LITS = [0xffe2b4, 0xffd08a, 0xdcecff, 0xfff0cc], DARK = 0x33454f, AWN = [0xb3202a, 0x1f5a3a, 0x24406a, 0xc8741c, 0x5a2f4a, 0x23272b], US_CARS = [0xeef0f0, 0x15171a, 0x8a9094, 0x7a1a1e, 0x1c2f52, 0xc8ccce, 0x4a5560, 0xb0a48c];
/** 土地 [x0, x1, z0, z1] を dir 向きの道具にする。W = 間口、D = 奥行き */
export function plot(P, [x0, x1, z0, z1], dir) { const w = x1 - x0, d = z1 - z0, odd = dir % 2; return { T: turned(P, (x0 + x1) / 2, (z0 + z1) / 2, dir), W: odd ? d : w, D: odd ? w : d }; }
/** 看板を選んで貼る関数。set = 使う横長の番号 */
export const artist = (r, set = null) => (T, kind, x, y, z, w, yaw = 0, n = null) => { if (kind === 'h') T.art('h' + (set ? pickOf(set, r) : Math.floor(r() * 32)), x, y, z, w, w / 4, yaw); else if (kind === 'v') T.art('v' + (n === null ? Math.floor(r() * 16) : Math.abs(n) % 16), x, y, z, w, w * 4, yaw); };
/** 板の付いた大きな名前。id = art.js の b0〜。長さ w に合わせて高さが決まる（k = 幅 ÷ 高さ） */
export function board(P, id, x, y, z, w, yaw = 0, k = 8, c = 0x23282c) { const s = Math.sin(yaw), q = Math.cos(yaw), h = w / k; P.box(c, x, y, z, Math.abs(q) * (w + 0.3) + Math.abs(s) * 0.24, h + 0.3, Math.abs(s) * (w + 0.3) + Math.abs(q) * 0.24, { m: 'metal' }).art(id, x + s * 0.15, y, z + q * 0.15, w, h, yaw); }
/** 土地の、いちばん広い道に面した向き（0 南・1 東・2 北・3 西） */
export const faceOf = (l) => { const s = [l.s, l.e, l.n, l.w]; return s.indexOf(Math.max(...s)); };
/** 屋上: 手すり壁・階段の小屋・室外機・水おけ */
export function roofUs(T, w, d, y, c, r, o = {}) {
  T.box(0x4c4a47, 0, y + 0.04, 0, w - 0.5, 0.08, d - 0.5, { m: 'roadold' }); for (const s of [-1, 1]) T.box(c, 0, y + 0.45, s * (d / 2 - 0.16), w, 0.9, 0.32, { s: 1, m: o.m || 'plain' }).box(c, s * (w / 2 - 0.16), y + 0.45, 0, 0.32, 0.9, d - 0.64, { s: 1, m: o.m || 'plain' });
  if (w > 7 && d > 7) { const q = r() < 0.5 ? 1 : -1; T.block(0x8a7a6a, q * (w / 2 - 2.4), y, -d / 2 + 2.6, 2.6, 2.6, 3.2, { m: o.m || 'plain' }).box(0x4a4f52, q * (w / 2 - 2.4), y + 1.05, -d / 2 + 4.23, 0.95, 2, 0.06, {}); const n = Math.min(5, Math.floor((w * d) / 90) + 1); for (let k = 0; k < n; k++) { const x = -q * (w / 2 - 2.2 - k * 2.6), z = -d * 0.12 + (k % 2) * 2.6; if (Math.abs(x) > w / 2 - 1.4) continue; T.block(0xb9bcba, x, y, z, 1.7, 1.25, 1.5, { m: 'metal' }).drum(0x2a2d30, x, y + 1.25, z, 0.52, 0.1, { m: 'plain' }); } if (o.tank ?? r() < 0.4) T.mesh('tank', q * w * 0.2, y, d * 0.12, { r: 1.5 + r() * 0.4, h: 2.8 + r() * 0.6, leg: 2.2 + r() }); }
}
/** 通りに面した店。w = 間口、f = 壁の面の z、h = 高さ。ガラス・戸・日よけ・看板 */
export function storefront(T, x, w, f, r, art, o = {}) {
  const c = o.c ?? pickOf(AWN, r), H = o.h || 3.5, base = pickOf([0x2b3036, 0x3a2a20, 0x1f3a30, 0x4a1f1f, 0x6b6a62], r), W = w - 0.5, on = pickOf(LITS, r), door = (r() < 0.5 ? 1 : -1) * W * 0.32, k = r();
  T.box(base, x, H / 2, f + 0.03, w, H, 0.1, {}).box(on, x, 1.72, f + 0.1, W, 2.3, 0.06, { m: 'lit' }).box(base, x, 0.29, f + 0.12, W, 0.58, 0.14, {}); const n = Math.max(2, Math.round(W / 1.8)); for (let q = 0; q <= n; q++) T.box(base, x - W / 2 + (q * W) / n, 1.7, f + 0.15, 0.1, 2.5, 0.1, {});
  T.box(base, x + door, 1.15, f + 0.16, 1.25, 2.3, 0.08, {}).box(on, x + door, 1.25, f + 0.19, 0.95, 1.9, 0.06, { m: 'lit' }).box(0xd8c890, x + door + 0.36, 1.1, f + 0.25, 0.04, 0.4, 0.05, {});
  if (k < 0.6) { T.box(c, x, H - 0.42, f + 0.72, W, 0.07, 1.35, { r: [0.42, 0, 0] }).box(c, x, H - 0.82, f + 1.33, W, 0.26, 0.04, {}); if (k < 0.3) for (let q = 0; q < W / 0.9; q += 2) T.box(0xf4f0e4, x - W / 2 + 0.45 + q * 0.9, H - 0.395, f + 0.72, 0.45, 0.07, 1.35, { r: [0.42, 0, 0] }); }
  const s = Math.min(W * 0.92, 6.4); T.box(base, x, H + 0.5, f + 0.08, w, 1.25, 0.16, {}).box(0xd9d4c4, x, H + 1.16, f + 0.14, w + 0.1, 0.12, 0.34, {}); art(T, 'h', x, H + 0.5, f + 0.19, Math.min(s, 4.6)); if (r() < 0.22) { const q = x + W * 0.42 * (r() < 0.5 ? 1 : -1); T.box(0x1c1f22, q, H + 2.9, f + 0.75, 0.2, 3.5, 1.05, {}); for (const e of [-1, 1]) art(T, 'v', q + e * 0.12, H + 2.9, f + 0.75, 0.84, (e * Math.PI) / 2, Math.floor(r() * 16)); }
}
/** 上げ下げ窓。枠・まん中の横木・石の台と上飾り */
export function sash(T, x, y, z, w, h, trim, stone, o = {}) { T.box(DARK, x, y, z + 0.02, w, h, 0.08, { m: 'glass' }).box(trim, x, y, z + 0.075, w, 0.07, 0.05, {}); if (stone !== null) T.box(stone, x, y - h / 2 - 0.08, z + 0.08, w + 0.3, 0.16, 0.24, {}).box(stone, x, y + h / 2 + 0.13, z + 0.05, w + 0.36, 0.26, 0.14, {}); if (o.ac) T.box(0xd4d4cc, x, y - h * 0.32, z + 0.24, w * 0.7, 0.42, 0.42, {}); }
/** 駐車場の白線と車。n 台を x の向きに並べる。z = 車の後ろの線 */
export function stalls(T, x0, n, z, r, o = {}) { const p = 2.75; for (let k = 0; k <= n; k++) T.box(0xe6e4da, x0 + k * p, 0.165, z, 0.1, 0.02, 4.8, {}); for (let k = 0; k < n; k++) if (r() < (o.full ?? 0.5)) T.car(pickOf(US_CARS, r), x0 + (k + 0.5) * p, z, 'z', { len: r() < 0.25 ? 5 : 4.6 }); }
/** 背の高い看板の柱 */
export function pylon(T, x, z, h, w, id, o = {}) { const hh = o.hh ?? w / 4, c = o.c ?? 0x3a4046; for (const s of o.two ? [-1, 1] : [0]) T.pipe(c, 0.16, [x + s * w * 0.36, 0, z], [x + s * w * 0.36, h, z], 'metal'); T.solid(x, h / 2, z, 0.4, h, 0.4).box(0x1c1f22, x, h - hh / 2, z, w + 0.3, hh + 0.3, 0.42, {}); for (const s of [0, 1]) T.art(id, x, h - hh / 2, z + (s ? -0.23 : 0.23), w, hh, s ? Math.PI : 0); }
/** 道ばたの大看板（鉄の柱に載った広告） */
export function billboard(T, x, z, y, w, id, yaw = 0) { const s = Math.abs(Math.sin(yaw)) > 0.5, W = s ? 0.5 : w + 0.5, D = s ? w + 0.5 : 0.5, h = w / 2, c = Math.cos(yaw), q = Math.sin(yaw); T.pipe(0x4a5056, 0.34, [x, 0, z], [x, y, z], 'metal').solid(x, y / 2, z, 0.7, y, 0.7).box(0x2b2f33, x, y + h / 2, z, W, h + 0.4, D, {}).box(0x4a5056, x + q * 0.8, y - 0.2, z + c * 0.8, s ? 1.2 : w, 0.08, s ? w : 1.2, { m: 'metal' }); T.art(id, x + q * 0.28, y + h / 2, z + c * 0.28, w, h, yaw).art('bb' + ((+id[2] + 1) % 2), x - q * 0.28, y + h / 2, z - c * 0.28, w, h, yaw + Math.PI); }
export { pickOf };
