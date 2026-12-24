// 山手の豪邸街: 石垣と門・車庫・池と松の庭。ガラスと木の現代の家と、かわら屋根の和風の屋敷（配置だけ。純ロジック）。正面 = 手前（+z）
import { pickOf, turned } from './bits.js';
import { faceOf, id } from './outer-kit.js';

/** 豪邸街の街区（wide.js の FIXED と同じ） */
export const VILLA = [[13, -5], [14, -5], [13, -4], [14, -4]];
const WOOD = 0x8a5f3c, DK = 0x24282b, WARM = 0xffd9a0, CAR = [0x101214, 0xf4f5f5, 0x9a1420, 0x1c2f52, 0x5a5e62, 0xd8b04a], GX = 0.16;
/** かわら屋根（world/jp/roof.js の形）。a × b = 下の壁、out = 軒の出。g = 入母屋 */
const tiled = (a, b, out, rise, c, g) => ({ w: a + out * 2, d: b + out * 2, wall: [a, b], rise, tw: a * 0.7, c, raf: 1.1, caps: 0.6, under: 0x5b4634, ...(g ? { gable: 0.45 } : {}) });
/** 門と車庫の位置（正面のへいの上。W = 土地の幅） */
export const gateX = (W) => -W * GX;
/** 土地を、道ぞいに 2 軒に分ける [{ u, v, dir, W, D }] */
export function split([u0, u1, v0, v1], l) {
  const dir = faceOf(l), odd = dir % 2, L = odd ? v1 - v0 : u1 - u0, D = odd ? u1 - u0 : v1 - v0, n = L > 44 ? 2 : 1, W = L / n; return Array.from({ length: n }, (_, k) => { const m = (odd ? v0 : u0) + (k + 0.5) * W; return { u: odd ? (u0 + u1) / 2 : m, v: odd ? m : (v0 + v1) / 2, dir, W, D }; });
}
/** 石垣 + 白い塀 + かわら（和風）、または 石の塀（現代） */
function wall(T, x, z, len, along, wa, rf) {
  const b = (c, y, h, t, m) => (along ? T.block(c, x, y, z, len, h, t, { m }) : T.block(c, x, y, z, t, h, len, { m })); b(0x8f8c82, 0, wa ? 0.7 : 0.5, 0.6, 'ishi'); if (wa) { b(0xf0ebdd, 0.7, 1.35, 0.3, 'shikkui'); b(rf, 2.05, 0.14, 0.8, 'kawara'); b(rf, 2.19, 0.14, 0.3, 'kawara'); } else { b(0xb9b4a8, 0.5, 1.6, 0.36, 'granite'); b(DK, 2.1, 0.08, 0.44, 'gloss'); }
}
function gate(T, W, D, wa, rf, r) {
  const g = D / 2 - 0.4, x = gateX(W), c = W / 2 - 5.4; for (const [a, b] of [[-W / 2, x - 1.9], [x + 1.9, c - 3.4], [c + 3.4, W / 2]]) if (b - a > 0.4) wall(T, (a + b) / 2, g, b - a, true, wa, rf); for (const s of [-1, 1]) wall(T, s * (W / 2 - 0.3), -0.2, D - 1.2, false, wa, rf); wall(T, 0, -D / 2 + 0.4, W, true, wa, rf);
  for (const s of [-1, 1]) T.block(wa ? 0x5a4030 : 0xb9b4a8, x + s * 1.75, 0, g, 0.42, wa ? 2.9 : 2.6, 0.5, { m: wa ? 'ita' : 'granite' }).box(WARM, x + s * 1.75, wa ? 2.1 : 1.9, g + 0.3, 0.2, 0.34, 0.12, { m: 'beacon' }); T.box(wa ? 0x5a4030 : DK, x, 1.2, g, 3.1, 2.2, 0.1, { m: wa ? 'ita' : 'metal' }); for (let k = 0; k < 9; k++) T.box(wa ? 0x3f2c20 : 0x4a5056, x - 1.36 + k * 0.34, 1.2, g + 0.07, 0.05, 2.2, 0.05, {}); T.solid(x, 1.2, g, 3.1, 2.4, 0.3);
  if (wa) T.box(0x4a3426, x, 3, g, 4.6, 0.24, 0.4, { m: 'ita' }).mesh('roof', x, 3.2, g, tiled(4.6, 1.6, 0.6, 1.1, rf)); else T.box(0xe9e6de, x, 2.75, g, 5, 0.22, 1.7, { m: 'shikkui' }).box(0xffe2b0, x, 2.62, g + 0.6, 4.4, 0.04, 0.08, { m: 'neon' }); T.box(0xf4f2ea, x + 2.5, 1.5, g + 0.24, 0.5, 0.26, 0.05, { m: 'marble' }).box(DK, x + 2.5, 1.1, g + 0.24, 0.24, 0.36, 0.05, { m: 'gloss' });
  // 車庫（道に面したシャッター 2 枚）と、前に止まった車
  T.block(wa ? 0xf0ebdd : 0xc9c4b8, c, 0, g - 3.1, 6.8, 3, 6.6, { m: wa ? 'shikkui' : 'granite' }).box(wa ? rf : 0xe9e6de, c, 3.12, g - 3.1, 7.4, 0.26, 7.2, { m: wa ? 'kawara' : 'shikkui' }); for (const s of [-1, 1]) T.box(0x6f757a, c + s * 1.62, 1.25, g + 0.24, 2.9, 2.4, 0.1, { m: 'shutter' }); T.box(WARM, c, 2.75, g + 0.3, 5.6, 0.06, 0.08, { m: 'neon' }); if (r() < 0.6) T.car(pickOf(CAR, r), x + 6.6, g - 6.4, 'x', { len: 4.6 }); return { g, x, c };
}
const lantern = (T, x, z) => { T.box(0x8f8d84, x, 0.55, z, 0.32, 1.1, 0.32, { m: 'mikage' }).box(0x7d7b72, x, 1.36, z, 0.9, 0.16, 0.9, { m: 'mikage' }).box(0xffdf9a, x, 1.12, z, 0.36, 0.3, 0.36, { m: 'lit' }).box(0x7d7b72, x, 0.95, z, 0.6, 0.08, 0.6, { m: 'mikage' }); };
/** 池・石・灯籠・松 */
function pond(T, x, z, r) { T.box(0x3f7f84, x, 0.16, z, 7, 0.03, 4, { m: 'water' }).box(0x3f7f84, x + 2.6, 0.165, z + 1.8, 4, 0.03, 2.6, { m: 'water' }); for (let k = 0; k < 15; k++) { const a = (k / 15) * 6.283, q = 0.5 + r() * 0.7; T.box(0x8a877c, x + 1 + Math.cos(a) * 4.7, q * 0.25, z + 0.7 + Math.sin(a) * 3.2, q, q * 0.7, q * 0.9, { m: 'ishi', r: [0, a, 0.1] }); } T.box(0xb03a28, x, 0.62, z, 1.3, 0.1, 4.8, { m: 'ita' }); for (const s of [-1, 1]) T.pipe(0xb03a28, 0.05, [x + s * 0.6, 1.2, z - 2.4], [x + s * 0.6, 1.2, z + 2.4], 'plain'); lantern(T, x - 4.6, z + 2.6); }
/** 和風の屋敷: 大きな入母屋ふうの屋根が 3 つ重なる */
function yashiki(T, W, D, rf, r) {
  const z = -D * 0.13, w = Math.min(21, W - 11), d = 10.5, f = z + d / 2, wd = 0x5d4331; T.block(0x8d8a80, 0, 0, z, w + 1.2, 0.5, d + 1.2, { m: 'mikage' }).block(0xf0ebdd, 0, 0.5, z, w, 3, d, { m: 'shikkui' }).mesh('roof', 0, 3.72, z, tiled(w, d, 1.4, 3.4, rf, 1)).block(0xf0ebdd, -w * 0.08, 4.4, z - 0.6, w * 0.62, 2.7, d * 0.62, { m: 'shikkui' }).mesh('roof', -w * 0.08, 7.3, z - 0.6, tiled(w * 0.62, d * 0.62, 1.2, 3, rf, 1));
  const n = 9; for (let k = 0; k <= n; k++) T.box(wd, -w / 2 + (w * k) / n, 2, f + 0.05, 0.2, 3, 0.16, { m: 'ita' }); for (let k = 0; k < n; k++) { const x = -w / 2 + ((k + 0.5) * w) / n, on = r() < 0.5; if (k === 3) { T.box(0x6b4c38, x, 1.65, f + 0.08, w / n - 0.3, 2.3, 0.08, { m: 'ita' }); continue; } T.box(on ? 0xffe6b8 : 0xe9e6da, x, 1.7, f + 0.06, w / n - 0.24, 2.1, 0.06, { m: on ? 'lit' : 'plain' }).box(wd, x, 1.7, f + 0.1, 0.05, 2.1, 0.04, {}).box(wd, x, 1.35, f + 0.1, w / n - 0.24, 0.05, 0.04, {}).box(wd, x, 2.1, f + 0.1, w / n - 0.24, 0.05, 0.04, {}); }
  T.box(0x9a744c, 0, 0.55, f + 0.8, w, 0.12, 1.5, { m: 'ita', s: 1 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const on = r() < 0.4; T.box(wd, -w * 0.08 + (k - 1) * w * 0.19, 5.8, z - 0.6 + s * (d * 0.31 + 0.03), 2.5, 1.5, 0.08, { m: 'ita' }).box(on ? WARM : 0x33454f, -w * 0.08 + (k - 1) * w * 0.19, 5.8, z - 0.6 + s * (d * 0.31 + 0.08), 2.2, 1.2, 0.06, { m: on ? 'lit' : 'glass' }); }
  const e = -w / 2 + (3.5 * w) / n; T.mesh('roof', e, 3.25, f + 2, tiled(4, 3, 0.6, 1.5, rf, 1)); for (const s of [-1, 1]) T.box(wd, e + s * 1.7, 1.55, f + 3.1, 0.22, 3, 0.22, { m: 'ita' }); return { f, e };
}
/** ガラスとコンクリートと木の、3 段に重なった家 */
function glass(T, W, D, r) {
  const z = -D * 0.12, w = Math.min(22, W - 9), d = 11, f = z + d / 2, c = pickOf([0xf6f5f1, 0xe6e3dc, 0xdedbd2], r), s = r() < 0.5 ? 1 : -1; T.block(0xa9a69c, 0, 0, z, w + 3, 0.5, d + 3, { m: 'granite' }).box(c, -s * w * 0.32, 2.25, z, w * 0.36, 3.5, d, { m: 'shikkui', s: 1 }).box(WARM, s * w * 0.18, 2.25, z, w * 0.62, 3.3, d - 1, { m: 'lit' }).solid(s * w * 0.18, 2.25, z, w * 0.62, 3.5, d - 1); for (let k = 0; k <= 7; k++) for (const e of [-1, 1]) T.box(DK, s * w * (-0.13 + k * 0.0886), 2.25, z + e * (d / 2 - 0.45), 0.1, 3.3, 0.14, {});
  T.box(c, 0, 4.25, z, w + 2.6, 0.5, d + 2.8, { m: 'shikkui', s: 1 }).box(WOOD, 0, 3.98, z, w + 2.4, 0.05, d + 2.6, { m: 'ita' }).box(c, s * w * 0.1, 6, z - 0.8, w * 0.74, 3.1, d * 0.74, { m: 'shikkui', s: 1 }).box(0x2c3a42, s * w * 0.1, 6, z - 0.8 + d * 0.37 + 0.05, w * 0.64, 2.3, 0.1, { m: 'glass' }).box(0x2c3a42, s * w * 0.1, 6, z - 0.8 - d * 0.37 - 0.05, w * 0.64, 2.3, 0.1, { m: 'glass' }); for (let k = 0; k < 3; k++) if (r() < 0.6) T.box(WARM, s * w * (0.1 + (k - 1) * 0.2), 6, z - 0.8 + d * 0.37 + 0.09, w * 0.18, 2.2, 0.06, { m: 'lit' });
  T.box(c, s * w * 0.1, 7.75, z - 0.6, w * 0.84, 0.4, d * 0.9, { m: 'shikkui', s: 1 }).box(WOOD, -s * w * 0.32, 2.25, f + 0.06, w * 0.3, 3.2, 0.1, { m: 'ita' }).box(DK, -s * w * 0.32, 1.75, f + 0.13, 1.5, 2.5, 0.08, {}).box(0xb8cdd4, -s * w * 0.3, 5, f + 1.1, w * 0.36, 1, 0.05, { m: 'glass' }).box(0xffe2b0, 0, 3.97, f + 1.2, w + 2, 0.05, 0.1, { m: 'neon' }); for (let k = 0; k < 12; k++) T.box(WOOD, s * (w * 0.47 + 0.02), 5.9, z - 3.6 + k * 0.5, 0.1, 3, 0.16, {});
  const px = s * w * 0.18, pz = f + 6; T.box(0xd8d2c4, px, 0.17, pz, 14, 0.08, 7.4, { m: 'granite' }).box(0x2f9fc0, px, 0.225, pz, 11.4, 0.03, 4.6, { m: 'water' }); for (let k = 0; k < 3; k++) T.box(0xf4f4f0, px - 3.4 + k * 3.2, 0.5, pz - 3, 0.75, 0.12, 1.9, { r: [0.1, 0, 0] }); return { f, e: -s * w * 0.32 };
}
/** 1 軒 */
function mansion(T, W, D, r) {
  const wa = r() < 0.5, rf = pickOf([0x3b4147, 0x4a4f54, 0x34404a], r); T.box(wa ? 0x8f9468 : 0x7fa04a, 0, 0.06, 0, W - 0.8, 0.12, D - 0.8, { m: wa ? 'jari' : 'lawn' }); const G = gate(T, W, D, wa, rf, r), H = wa ? yashiki(T, W, D, rf, r) : glass(T, W, D, r), len = G.g - H.f - 1.6; for (let k = 0; k < Math.floor(len / 1.3); k++) { const t = (k + 0.5) / Math.floor(len / 1.3), x = G.x + (H.e - G.x) * (1 - t); T.box(0xb9b5a8, x, 0.14, H.f + 1.6 + t * len, wa ? 1 : 2, 0.08, 0.9, { m: wa ? 'ishi' : 'granite' }); }
  if (wa) pond(T, W * 0.12, H.f + 8.5, r); for (const [x, z, h] of [[-W / 2 + 3, G.g - 4, 5], [-W / 2 + 3.4, G.g - 11, 6.4], [W / 2 - 3, H.f + 3, 5.4], [W / 2 - 3.4, -D / 2 + 5, 7], [-W / 2 + 3, -D / 2 + 5, 7.4], [0, -D / 2 + 3.6, 6]]) T.tree(wa ? (r() < 0.7 ? 'pine' : 'maple') : r() < 0.5 ? 'maple' : 'leaf', x, z, h + r() * 1.6, id(r)); T.bushes(-W / 2 + 4, G.g - 7, 3, 5, 7, r).bushes(W * 0.28, H.f + 2, 7, 1.2, 7, r); if (!wa) lantern(T, G.x + 2.6, G.g - 3);
}
export function villaLot(P, rect, r, l) { for (const q of split(rect, l)) mansion(turned(P, q.u, q.v, q.dir), q.W - 0.6, q.D, r); }
