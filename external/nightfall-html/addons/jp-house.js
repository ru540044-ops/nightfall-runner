// 日本の家: 今どきの家・かわら屋根の家・2 階建てアパート・店つきの家（配置だけ。純ロジック）
// どれも「正面 = 手前（+z）」で作る。W × D = 土地の広さ、T = turned() の道具、r = 乱数
import { JP_CARS, aircon, bicycle, kawara, noren, pickOf } from './jp-bits.js';

const JP_WALLS = [0xe6e0d2, 0xd8cdb8, 0xc4c2bc, 0xb5a892, 0x9a8f84, 0xdedfdd, 0x8d979c, 0xcbb79e], ROOF = [0x3b4147, 0x54382e, 0x2f4658, 0x474b45, 0x6a4034], JP_WOOD = 0x5d4331, BLOCK = 0xa5a29a;
const S = { s: 1 }, KB = { m: 'shikkui' }, IT = { m: 'ita' }, JP_LIT = 0xffd9a0;
/** 窓（枠つき）。face: 'f' 正面・'b' 裏・'l' 左・'r' 右 */
export function pane(T, face, x, y, z, w, h, r, lit = 0.16, frame = 0xd6d6d0) {
  const side = face === 'l' || face === 'r', s = face === 'f' || face === 'r' ? 1 : -1, on = r() < lit, D = (a, b) => (side ? [b, a] : [a, b]), put = (c, y0, a, hh, t, off, o) => { const [p, q] = D(a, t); T.box(c, x + (side ? s * off : 0), y0, z + (side ? 0 : s * off), p, hh, q, o); };
  put(frame, y, w + 0.16, h + 0.16, 0.08, 0.02, {}); put(on ? JP_LIT : 0x34474f, y, w, h, 0.08, 0.05, { m: on ? 'lit' : 'glass' }); const [p, q] = D(0.06, 0.1); T.box(frame, x + (side ? s * 0.07 : 0), y, z + (side ? 0 : s * 0.07), p, h, q, {}); return T;
}
/** ブロック塀と門。gate = [中心 x, 幅]。左右の塀は隣と共有なので、左だけ立てる */
function fence(T, W, D, gate, h, c, r) {
  const z = D / 2 - 0.1, run = (a, b) => { if (b - a > 0.4) { T.block(c, (a + b) / 2, 0, z, b - a, h, 0.16, KB); T.box(0x8b8880, (a + b) / 2, h + 0.03, z, b - a + 0.04, 0.08, 0.24, {}); } }; run(-W / 2, gate[0] - gate[1] / 2); run(gate[0] + gate[1] / 2, W / 2);
  T.block(c, -W / 2 + 0.08, 0, -0.1, 0.16, h, D - 0.3, KB); for (const s of [-1, 1]) T.block(c, gate[0] + (s * gate[1]) / 2, 0, z, 0.34, h + 0.3, 0.34, KB); T.box(0xffe2ae, gate[0] - gate[1] / 2, h + 0.42, z, 0.18, 0.24, 0.18, { m: r() < 0.4 ? 'beacon' : 'lit' });
}
function yardBits(T, W, D, x, r) { T.bushes(x, D / 2 - 1.1, 3.4, 0.9, 3, r); if (r() < 0.45) T.tree(pickOf(['pine', 'leaf', 'maple', 'sakura'], r), x, D / 2 - 1.9, 3.4 + r() * 1.6, 1 + Math.floor(r() * 9e5)); for (let k = 0; k < 3; k++) { const a = x - 1.4 + k * 0.5; T.box(0x9a5a3a, a, 0.14, D / 2 - 2.8, 0.28, 0.28, 0.28, {}).box(0x5f7d3f, a, 0.4, D / 2 - 2.8, 0.34, 0.3, 0.34, {}); } }

/** 今どきの 2 階建て。カーポートと車 */
export function modern(T, W, D, r) {
  const c = pickOf(JP_WALLS, r), c2 = r() < 0.5 ? pickOf([0x6b4a38, 0x4a5058, 0x8a6a4c], r) : c, rf = pickOf(ROOF, r), w = Math.min(9.6, W - 6.6), d = Math.min(6.8, D - 2.4), x = -W / 2 + w / 2 + 1.1, z = -D / 2 + d / 2 + 0.7, f = z + d / 2, ux = x + 0.5, uw = w - 1;
  T.block(0x8d8a82, x, 0, z, w + 0.1, 0.4, d + 0.1, { m: 'mikage' }).block(c, x, 0.4, z, w, 2.7, d, KB).block(c2, ux, 3.1, z - 0.2, uw, 2.7, d - 0.4, c2 === 0x6b4a38 || c2 === 0x8a6a4c ? IT : KB); T.box(rf, x, 3.14, z, w + 0.5, 0.14, d + 0.6, {});
  if (r() < 0.6) kawara(T, ux, 5.8, z - 0.2, uw, d - 0.4, 1.5, rf, c2, 5); else { T.box(rf, ux, 5.95, z - 0.2, uw + 0.9, 0.24, d + 0.5, { s: 1, r: null }); for (let k = 0; k < 4; k++) T.box(0x1f3550, ux - uw / 2 + 1.3 + k * 1.7, 6.14, z - 0.4, 1.56, 0.06, 2.6, { m: 'glass', r: [0.06, 0, 0] }); }
  pane(T, 'f', x - w / 4, 1.55, f, 2.6, 2, r, 0.22); T.box(0x5a3b2a, x + w / 4 + 0.6, 1.5, f + 0.04, 1, 2.1, 0.1, {}).box(0xc9a24a, x + w / 4 + 0.95, 1.5, f + 0.1, 0.05, 0.3, 0.05, {}).box(rf, x + w / 4 + 0.6, 2.85, f + 0.6, 2, 0.12, 1.3, {}).box(0xffe8c0, x + w / 4 - 0.2, 2.2, f + 0.1, 0.16, 0.24, 0.14, { m: 'lit' }).block(0x9a968c, x + w / 4 + 0.6, 0, f + 0.6, 1.6, 0.2, 1.1);
  const bz = f - 0.2 + 0.55; T.box(0xd9d6cc, ux - uw / 5, 3.22, bz, uw * 0.56, 0.14, 1.1, { s: 1 }).box(c, ux - uw / 5, 3.75, bz + 0.5, uw * 0.56, 0.95, 0.1, { s: 1 }); for (const s of [-1, 1]) T.box(c, ux - uw / 5 + s * uw * 0.28, 3.75, bz, 0.1, 0.95, 1.1, {}); if (r() < 0.6) { T.pipe(0xb9bcbd, 0.025, [ux - uw / 5 - uw * 0.24, 4.9, bz + 0.2], [ux - uw / 5 + uw * 0.24, 4.9, bz + 0.2]); for (let k = 0; k < 4; k++) T.box(pickOf([0xf2f0ea, 0x8fb0d0, 0xd88a8a, 0xf2e2a8], r), ux - uw / 5 - uw * 0.18 + k * uw * 0.12, 4.5, bz + 0.2, 0.5, 0.76, 0.03, {}); }
  pane(T, 'f', ux - uw / 5, 4.5, f - 0.4, 2.2, 1.7, r, 0.2); pane(T, 'f', ux + uw / 3.2, 4.6, f - 0.4, 1.2, 1.1, r, 0.2); pane(T, 'l', x - w / 2, 1.8, z, 1.1, 1, r); pane(T, 'r', ux + uw / 2, 4.6, z - 0.4, 1.4, 1.1, r); pane(T, 'b', x, 1.9, z - d / 2, 1.6, 0.8, r); aircon(T, x - w / 2 + 0.7, 0.36, f + 0.3); T.pipe(0xc9c6bc, 0.05, [x + w / 2 - 0.1, 0.4, f + 0.06], [x + w / 2 - 0.1, 5.7, f - 0.1]);
  const cx = W / 2 - 1.9; T.floor(0xb0ada4, cx, 0.4, 3.4, D - 0.9, 3, 'concrete'); for (const [a, b] of [[-1.5, 2.6], [1.5, 2.6], [-1.5, -2.6], [1.5, -2.6]]) T.pipe(0x4a4e52, 0.06, [cx + a, 0, b], [cx + a, 2.5, b]); T.box(0x8fa6ad, cx, 2.56, 0, 3.4, 0.08, 6, { m: 'glass', s: 1 }); if (r() < 0.62) T.car(pickOf(JP_CARS, r), cx, 0, 'z', { len: 3.7 });
  fence(T, W, D, [cx, 3.5], 1.2, pickOf([BLOCK, 0xd9d2c2, 0x8f8a80], r), r); yardBits(T, W, D, -W / 2 + 3, r); bicycle(T, cx - 2.3, D / 2 - 1.6, pickOf([0x2f6fae, 0xc23a2e, 0x3a3f44], r));
}
/** かわら屋根の古い家。縁側・障子・松のある庭 */
export function oldHouse(T, W, D, r) {
  const rf = pickOf([0x3b4147, 0x4a4f54, 0x54443a], r), c = pickOf([0xe6dfcc, 0xcdbb98, 0xd9cfb8], r), w = Math.min(11, W - 4.4), d = Math.min(6.4, D - 2.9), x = W / 2 - w / 2 - 0.9, z = -D / 2 + d / 2 + 0.6, f = z + d / 2, two = r() < 0.6;
  T.block(0x7d7a70, x, 0, z, w + 0.2, 0.45, d + 0.2, { m: 'mikage' }).block(c, x, 0.45, z, w, 2.6, d, KB); T.box(JP_WOOD, x, 0.95, f + 0.02, w, 1, 0.07, IT); for (let k = 0; k <= 5; k++) T.box(JP_WOOD, x - w / 2 + (w / 5) * k, 1.75, f + 0.04, 0.16, 2.6, 0.12, IT); T.box(JP_WOOD, x, 2.55, f + 0.05, w, 0.14, 0.1, IT);
  for (let k = 0; k < 3; k++) { const a = x - w / 2 + (w / 5) * (k + 0.5), on = r() < 0.3; T.box(on ? 0xffe6b8 : 0xe9e6da, a, 1.55, f + 0.06, w / 5 - 0.2, 1.8, 0.05, { m: on ? 'lit' : 'plain' }); for (let q = 1; q < 3; q++) T.box(JP_WOOD, a, 0.65 + q * 0.6, f + 0.1, w / 5 - 0.2, 0.05, 0.04, IT); T.box(JP_WOOD, a, 1.55, f + 0.1, 0.05, 1.8, 0.04, IT); } T.box(0x8a6a48, x - w / 5, 0.5, f + 0.5, w * 0.58, 0.1, 0.9, { s: 1, m: 'ita' });
  const e = x + w / 2 - w / 5; T.box(0x6b4c38, e, 1.5, f + 0.06, w / 3.4, 2.05, 0.06, {}); for (let q = -3; q <= 3; q++) T.box(0x4a3426, e + (q * w) / 24, 1.5, f + 0.11, 0.05, 2, 0.05, {}); T.box(0xffe8c0, e, 2.72, f + 0.5, 0.3, 0.34, 0.3, { m: 'lit' });
  for (const [a, b, ww, dd, q] of [[0, 1, w + 1.8, 1.5, [0.42, 0, 0]], [0, -1, w + 1.8, 1.5, [-0.42, 0, 0]]]) T.box(rf, x + a, 3.12, z + b * (d / 2 + 0.35), ww, 0.14, dd, { r: q, m: 'kawara' }); for (let k = 0; k <= 9; k++) T.box(rf, x - w / 2 - 0.9 + ((w + 1.8) / 9) * k, 3.22, f + 0.35, 0.12, 0.1, 1.5, { r: [0.42, 0, 0] });
  if (two) { const uw = w - 1.6, ud = d - 1.4; T.block(c, x, 3.05, z, uw, 2.4, ud, KB).box(JP_WOOD, x, 3.6, z + ud / 2 + 0.02, uw, 0.5, 0.06, IT); for (const s of [-1, 0, 1]) pane(T, 'f', x + (s * uw) / 3.2, 4.5, z + ud / 2, 1.7, 1.2, r, 0.24, JP_WOOD); pane(T, 'r', x + uw / 2, 4.5, z, 1.3, 1, r, 0.2, JP_WOOD); pane(T, 'l', x - uw / 2, 4.5, z, 1.3, 1, r, 0.2, JP_WOOD); kawara(T, x, 5.45, z, uw, ud, 1.8, rf, 0xefe9da, 9); } else kawara(T, x, 3.05, z, w, d, 2.3, rf, 0xefe9da, 10);
  fence(T, W, D, [e, 2.2], 1.5, r() < 0.5 ? 0xe4dcc6 : BLOCK, r); if (r() < 0.6) { T.box(rf, e, 2.62, D / 2 - 0.1, 3.2, 0.14, 1.2, {}).box(rf, e, 2.78, D / 2 - 0.1, 3, 0.22, 0.24, {}); for (const s of [-1, 1]) T.box(JP_WOOD, e + s * 1.2, 1.3, D / 2 - 0.1, 0.2, 2.6, 0.2, IT); }
  const gx = -W / 2 + 2.2; T.tree('pine', gx, 1.6, 4 + r() * 1.6, 1 + Math.floor(r() * 9e5)).bushes(gx + 0.4, D / 2 - 1.2, 3, 1, 4, r); T.box(0x8f8d84, gx + 1.6, 0.5, 0.4, 0.3, 1, 0.3, {}).box(0x7d7b72, gx + 1.6, 1.16, 0.4, 0.8, 0.14, 0.8, {}).box(0xffdf9a, gx + 1.6, 0.96, 0.4, 0.3, 0.26, 0.3, { m: 'lit' }); for (let k = 0; k < 4; k++) T.box(0x9a978c, e - 0.2 + (k % 2) * 0.4, 0.06, f + 1.2 + k * 0.7, 0.6, 0.1, 0.46, {});
}
/** 2 階建てアパート。外の廊下と鉄の階段 */
export function apart(T, W, D, r) {
  const c = pickOf([0xd8d0bc, 0xb9b4a4, 0xc7a890, 0xa9b5b4], r), rail = pickOf([0x6b3a30, 0x3f5a6b, 0x4a4e52], r), w = Math.min(14, W - 3), d = Math.min(5.6, D - 3), z = -D / 2 + d / 2 + 0.6, f = z + d / 2, n = Math.max(3, Math.round(w / 3.3)), p = w / n;
  T.block(c, 0, 0, z, w, 5.9, d, KB).box(0x4a4f52, 0, 6.05, z + 0.4, w + 0.8, 0.2, d + 1.9, { s: 1 }).box(0x8f8b80, 0, 2.95, f + 0.65, w, 0.16, 1.3, { s: 1 }).box(0x9a968b, 0, 0.08, f + 0.65, w, 0.16, 1.3, {});
  for (let k = 0; k < n; k++) for (const y of [0.1, 3.05]) { const x = -w / 2 + p * (k + 0.5); T.box(pickOf([0x5a6b6e, 0x7a4a38, 0x6b6f66], r), x - 0.7, y + 1.05, f + 0.03, 0.9, 2, 0.06, {}).box(0xeeeadc, x - 0.7, y + 1.5, f + 0.07, 0.2, 0.1, 0.02, {}); pane(T, 'f', x + 0.6, y + 1.5, f, 0.9, 0.8, r, 0.25); if (r() < 0.6) aircon(T, x + 0.6, y + 0.36, f + 0.3); T.box(0xffe8c0, x - 0.1, y + 2.2, f + 0.1, 0.14, 0.2, 0.12, { m: 'lit' }); }
  for (let k = 0; k <= n * 2; k++) T.box(rail, -w / 2 + (p / 2) * k, 3.55, f + 1.26, 0.05, 1.1, 0.05, {}); T.box(rail, 0, 4.1, f + 1.26, w, 0.07, 0.07, {}).solid(0, 3.55, f + 1.28, w, 1.1, 0.08); for (let k = 0; k <= n; k += 1) T.box(rail, -w / 2 + p * k, 1.5, f + 1.26, 0.1, 3, 0.1, {});
  for (let k = 0; k < 9; k++) { const y = 0.33 * (k + 1), x = w / 2 + 1.1; T.box(rail, x, y - 0.05, f + 3.4 - k * 0.34, 1.1, 0.08, 0.34, {}).solid(x, y / 2, f + 3.4 - k * 0.34, 1.1, y, 0.34); } T.box(rail, w / 2 + 0.9, 2.95, f + 0.4, 1.8, 0.12, 1.2, { s: 1 }).pipe(rail, 0.04, [w / 2 + 1.62, 1.3, f + 3.5], [w / 2 + 1.62, 4.1, f + 0.5]);
  for (let k = 0; k < 3; k++) bicycle(T, -w / 2 + 1 + k * 0.8, D / 2 - 1.2, pickOf([0x2f6fae, 0xc23a2e, 0x8a8f94], r)); T.floor(0xa8a59c, 0, D / 2 - 1.4, W - 1, 2.4, 3, 'concrete'); if (D > 9) T.car(pickOf(JP_CARS, r), 1.6, D / 2 - 1.5, 'x', { len: 3.5 });
}
/** 1 階が店の家。ひさし・看板・のれん。art = 看板の絵を決める関数 */
export function shopHouse(T, W, D, r, art) {
  const c = pickOf(JP_WALLS, r), w = Math.min(10, W - 1), d = D - 1.6, x = (r() - 0.5) * (W - w - 0.6), z = -0.7, f = z + d / 2, col = pickOf([0xb5382a, 0x24406a, 0x2f6b48, 0xc8842a], r), rf = pickOf(ROOF, r);
  T.block(c, x, 0, z, w, 6, d, KB); T.box(0x2b3036, x, 1.4, f + 0.02, w - 0.8, 2.5, 0.08, {}).box(JP_LIT, x, 1.45, f + 0.05, w - 1.2, 2.2, 0.06, { m: r() < 0.6 ? 'lit' : 'glass' }); for (let k = 1; k < 4; k++) T.box(JP_WOOD, x - w / 2 + 0.6 + ((w - 1.2) / 4) * k, 1.45, f + 0.1, 0.1, 2.2, 0.06, IT);
  for (let k = 0; k < 8; k++) T.box(k % 2 ? 0xf0ece2 : col, x - w / 2 + (w / 8) * (k + 0.5), 2.95, f + 0.75, w / 8, 0.08, 1.7, { r: [0.36, 0, 0] }); art(T, 'h', x, 3.75, f + 0.16, Math.min(w * 0.86, 6.4)); if (r() < 0.6) noren(T, x + w / 5, 2.5, f + 0.2, 2.2, col); for (const s of [-1, 1]) if (r() < 0.6) T.box(0xff5a30, x + s * (w / 2 - 0.4), 2.1, f + 0.5, 0.4, 0.55, 0.4, { m: 'neon' });
  for (const s of [-1, 1]) pane(T, 'f', x + (s * w) / 4, 5, f, 2, 1.1, r, 0.3); pane(T, 'l', x - w / 2, 4.6, z, 1.4, 1, r); pane(T, 'r', x + w / 2, 4.6, z, 1.4, 1, r); if (r() < 0.5) kawara(T, x, 6, z, w, d, 1.8, rf, c, 7); else { T.box(0x8f8b80, x, 6.3, z, w + 0.2, 0.6, 0.2, {}).box(0xa7a49a, x, 6.05, z, w + 0.3, 0.14, d + 0.3, {}); T.box(0xd8d6cc, x - 1, 6.7, z - 1, 1.4, 1.2, 1.4, { s: 1 }); }
  T.box(0x6b4a34, x - w / 2 + 0.9, 0.4, f + 0.9, 1.4, 0.7, 0.7, {}); for (let k = 0; k < 4; k++) T.box([0xd8583a, 0xe6b52e, 0x5f9a4a, 0xf0ece2][k], x - w / 2 + 0.4 + k * 0.34, 0.82, f + 0.9, 0.28, 0.18, 0.5, {});
}
