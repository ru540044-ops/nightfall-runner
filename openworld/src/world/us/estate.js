// 豪邸の丘: 白い壁とかわら屋根の邸宅・ガラスの現代の家・門・プール・テニスコート（配置だけ。純ロジック）。正面 = 手前（+z）
import { DARK, LITS, pickOf, plot } from './kit.js';

const id = (r) => 1 + Math.floor(r() * 9e5), WHITE = 0xf6f2e8, CAR = [0xc8102a, 0x15171a, 0xf4f6f6, 0xf2b01c, 0x1c2f52, 0xe8641c, 0x3f7a4a];
const lit = (r, k = 0.4) => (r() < k ? [pickOf(LITS, r), 'lit'] : [DARK, 'glass']);
/** 生け垣 */
const hedge = (T, x, z, w, d, h = 1.7) => T.box(0x55703a, x, h / 2 + 0.1, z, w, h, d, { m: 'kusa', s: 1 });
/** プールと、寝いす・日がさ・小さな家 */
function pool(T, x, z, w, d, r) {
  T.box(0xe0d8c6, x, 0.17, z, w + 7, 0.08, d + 7, { m: 'paver' }).box(0x2fa8c0, x, 0.225, z, w, 0.03, d, { m: 'water' }); for (const s of [-1, 1]) T.box(0xf6f4ee, x, 0.24, z + s * (d / 2 + 0.2), w + 0.8, 0.1, 0.4, {}).box(0xf6f4ee, x + s * (w / 2 + 0.2), 0.24, z, 0.4, 0.1, d, {}); for (let k = 0; k < 5; k++) { const a = x - w / 2 + 1.4 + (k * (w - 2.8)) / 4; T.box(0xf4f4f0, a, 0.5, z - d / 2 - 2, 0.75, 0.12, 1.9, { r: [0.1, 0, 0] }); if (k % 2) T.mesh('parasol', a + 1.2, 0.2, z - d / 2 - 2.4, { c: 0xf4f0e6, c2: 0xd9c8a0, r: 1.5, h: 2.5 }); }
  T.box(0x8fd0dc, x + w / 2 + 2.4, 0.5, z, 2.6, 0.7, 2.6, { m: 'tile' }).box(0x3fb0c8, x + w / 2 + 2.4, 0.86, z, 2.1, 0.03, 2.1, { m: 'water' }); void r;
}
/** 門・塀・車回し・噴水・車 */
function front(T, W, D, f, r, mod) {
  const g = D / 2 - 1, m = mod ? 0x9a9c9c : 0xe6dcc6; T.box(mod ? 0x7d8084 : 0xc9b79a, 0, 0.165, (f + g) / 2, 6, 0.05, g - f, { m: 'paver' }).box(mod ? 0x7d8084 : 0xc9b79a, 0, 0.17, f + 8.5, Math.min(W - 10, 30), 0.05, 13, { m: 'paver' }); for (const s of [-1, 1]) { T.block(m, s * 4.1, 0, g, 1, 3, 1, { m: 'shikkui' }).box(0xffe2b0, s * 4.1, 3.3, g, 0.5, 0.6, 0.5, { m: 'beacon' }).box(0x23272b, s * 2, 1.2, g, 3, 2, 0.08, { m: 'metal' }); hedge(T, s * (W / 4 + 2.1), g, W / 2 - 5, 1.1, 2.1); hedge(T, s * (W / 2 - 0.7), 0, 1, D - 4, 2.2); for (let k = 0; k < 3; k++) T.tree('palm', s * 4.6, g - 5 - k * 6.5, 10 + r() * 4, id(r)); }
  hedge(T, 0, -D / 2 + 0.7, W - 1, 1, 2.2); if (!mod) T.drum(0xe2dccb, 0, 0.1, f + 9, 2.9, 0.7, { m: 'granite', s: 1 }).box(0x3f8fa8, 0, 0.82, f + 9, 3.9, 0.04, 3.9, { m: 'water' }).drum(0xe2dccb, 0, 0.6, f + 9, 0.4, 1.7, { m: 'granite' }).drum(0xe2dccb, 0, 2.2, f + 9, 1.1, 0.2, { m: 'granite' }); else T.pipe(0xd0885a, 0.5, [-0.8, 0.1, f + 9], [0.9, 4, f + 8.6], 'metal').box(0x23272b, 0, 0.3, f + 9, 3, 0.4, 3, { m: 'granite', s: 1 });
  for (let k = 0; k < 3; k++) if (r() < 0.8) T.car(pickOf(CAR, r), -8.6 + k * 8.4 + (k === 1 ? 6 : 0), f + 11 - (k % 2) * 5, k % 2 ? 'x' : 'z', { len: 4.6 });
}
/** 白い壁と赤いかわらの邸宅 */
function villa(T, W, D, r) {
  const c = pickOf([WHITE, 0xf0dfc0, 0xeccfae, 0xf4e6d6], r), roof = pickOf([0xa8583a, 0xb56a44, 0x9a4f38], r), z = D * 0.02, w = Math.min(24, W - 18), d = 12, h = 7.6, f = z + d / 2, win = (x, y, zz, ww, hh) => { const [q, m] = lit(r); T.box(WHITE, x, y, zz + 0.04, ww + 0.36, hh + 0.36, 0.1, {}).box(q, x, y, zz + 0.1, ww, hh, 0.08, { m }).box(0x4a3a2c, x, y, zz + 0.15, 0.07, hh, 0.04, {}); };
  T.block(0xcfc4ac, 0, 0, z, w + 1, 0.6, d + 1, { m: 'granite' }).box(c, 0, h / 2 + 0.5, z, w, h, d, { m: 'shikkui', s: 1 }).mesh('uhip', 0, h + 0.5, z, { w, d, rise: 3, c: roof, layer: 'kawara', out: 0.9 }); for (const s of [-1, 1]) { const x = s * (w / 2 + 3.4); T.box(c, x, 2.6, z - 1, 7, 4.8, d + 4, { m: 'shikkui', s: 1 }).mesh('uhip', x, 5, z - 1, { w: d + 4, d: 7, rise: 2, c: roof, layer: 'kawara', out: 0.7 }, Math.PI / 2); win(x, 2.6, z + d / 2 + 1, 3.4, 2.4); }
  for (let k = 0; k < 6; k++) { const x = -w / 2 + ((k + 0.5) * w) / 6; if (Math.abs(x) > 3.2) win(x, 2.6, f, 1.7, 2.7); win(x, 6.2, f, 1.5, 1.9); const [q, m] = lit(r); T.box(q, x, 2.6, z - d / 2 - 0.05, 2.4, 3, 0.1, { m }).box(q, x, 6.2, z - d / 2 - 0.05, 1.7, 1.9, 0.1, { m }); }
  for (const s of [-1, 1]) for (const e of [1.1, 2.7]) T.pipe(WHITE, 0.24, [s * e, 0.6, f + 2.4], [s * e, 4.3, f + 2.4], 'plain'); T.box(c, 0, 4.6, f + 1.5, 7, 0.6, 3.2, { m: 'shikkui', s: 1 }).box(0xb9b2a4, 0, 0.3, f + 2.4, 8, 0.6, 3.6, { m: 'granite', s: 1 }).box(0x4a2a1a, 0, 2.2, f + 0.08, 2.4, 3.2, 0.1, { m: 'ita' }).box(LITS[1], 0, 4, f + 0.1, 2.4, 0.5, 0.08, { m: 'lit' }); for (let k = 0; k < 9; k++) T.box(0x23272b, -3.2 + k * 0.8, 5.4, f + 2.9, 0.05, 1, 0.05, {}); T.box(0x23272b, 0, 5.9, f + 2.9, 6.6, 0.07, 0.07, {});
  if (r() < 0.6) { const x = (r() < 0.5 ? -1 : 1) * (w / 2 - 1); T.drum(c, x, 0, f, 2.3, 10.6, { m: 'shikkui', s: 1 }).mesh('uhip', x, 10.6, f, { w: 4.6, d: 4.59, rise: 2.6, c: roof, layer: 'kawara', out: 0.5 }); for (let k = 0; k < 2; k++) T.box(LITS[0], x, 4 + k * 4.4, f + 2.28, 0.9, 1.8, 0.1, { m: 'lit' }); } return [f, z - d / 2 - 2];
}
/** ガラスとコンクリートの、箱を重ねた家 */
function modern(T, W, D, r) {
  const z = 0, w = Math.min(28, W - 10), d = 12, f = z + d / 2, c = pickOf([0xf4f4f0, 0xe4e2dc, 0x3a3d40], r), wood = 0x9a6a42, s = r() < 0.5 ? 1 : -1, [g, m] = [LITS[1], 'lit']; T.block(0xb9b5aa, 0, 0, z, w + 4, 0.4, d + 4, { m: 'concrete' }); T.box(c, -s * w * 0.3, 2.1, z, w * 0.4, 3.6, d, { m: 'paint', s: 1 }).box(g, s * w * 0.2, 2.1, z, w * 0.6, 3.4, d - 1, { m }).solid(s * w * 0.2, 2.1, z, w * 0.6, 3.6, d - 1); for (let k = 0; k <= 6; k++) for (const e of [-1, 1]) T.box(0x23272b, s * w * (-0.1 + k * 0.1), 2.1, z + e * (d / 2 - 0.46), 0.12, 3.4, 0.12, {});
  T.box(c, 0, 4.1, z, w + 2.4, 0.5, d + 2.4, { m: 'paint', s: 1 }).box(c, s * w * 0.12, 5.9, z - 0.6, w * 0.72, 3.2, d * 0.8, { m: 'paint', s: 1 }).box(DARK, s * w * 0.12, 5.9, z - 0.6 + d * 0.4 + 0.05, w * 0.62, 2.2, 0.1, { m: r() < 0.5 ? 'lit' : 'glass' }).box(DARK, s * w * 0.12, 5.9, z - 0.6 - d * 0.4 - 0.05, w * 0.66, 2.6, 0.1, { m: 'glass' }).box(c, s * w * 0.12, 7.6, z - 0.4, w * 0.8, 0.4, d * 0.94, { m: 'paint', s: 1 }).box(wood, -s * w * 0.3, 2.1, f + 0.06, w * 0.36, 3.3, 0.1, { m: 'ita' });
  T.box(wood, s * w * 0.42, 5.6, z + 2, 2.4, 4, d * 0.5, { m: 'ita', s: 1 }).box(0xffe2b0, 0, 3.82, f + 1.1, w + 2, 0.06, 0.12, { m: 'neon' }).box(0x23272b, -s * w * 0.12, 1.6, f + 0.1, 1.5, 2.6, 0.12, {}).box(0x9fc0cc, -s * w * 0.34, 4.9, f + 0.9, w * 0.3, 1, 0.05, { m: 'glass' }); for (let k = 0; k < 4; k++) T.tree(k % 2 ? 'palm' : 'leaf', -s * (w / 2 + 3) + k * 1.2, f + 3 + k, 6 + r() * 5, id(r)); return [f + 1, z - d / 2 - 2];
}
/** 1 街区 = 邸宅 2 つ。どちらも西か東の道に面する */
export function estate(P, rect, r, l) {
  const [x0, x1, z0, z1] = rect, m = (z0 + z1) / 2; P.box(0x6f9a44, (x0 + x1) / 2, 0.07, m, x1 - x0, 0.14, z1 - z0, { m: 'lawn', s: 1 }); for (const [a, b] of [[z0, m], [m, z1]]) {
    const { T, W, D } = plot(P, [x0, x1, a, b], l.w && (r() < 0.5 || !l.e) ? 3 : 1), mod = r() < 0.42, [f, back] = mod ? modern(T, W, D, r) : villa(T, W, D, r); front(T, W, D, f, r, mod); const e = -D / 2 + 2, room = back - e; pool(T, -W * 0.2, back - 7, 13, 6, r);
    if (room > 22) { const x = W * 0.22, z = e + room / 2 - 1; T.box(0x3f7a5a, x, 0.17, z, 14, 0.05, 24, { m: 'paint' }).box(0x4a6fa0, x, 0.2, z, 8.2, 0.03, 23.8 - 4, { m: 'paint' }); for (const s of [-1, 1]) T.box(0xf4f4f0, x + s * 4.1, 0.22, z, 0.08, 0.02, 20, {}).box(0xf4f4f0, x, 0.22, z + s * 9.9, 8.2, 0.02, 0.08, {}).box(0xf4f4f0, x, 0.22, z + s * 5, 8.2, 0.02, 0.08, {}); T.box(0x23272b, x, 0.7, z, 9.4, 1, 0.05, {}).box(0xf4f4f0, x, 1.2, z, 9.4, 0.07, 0.07, {}); } else T.box(0xf4f0e6, W * 0.24, 1.5, e + 5, 7, 3, 5, { m: 'shikkui', s: 1 }).mesh('uhip', W * 0.24, 3, e + 5, { w: 7, d: 5, rise: 1.6, c: 0xa8583a, layer: 'kawara' });
    for (let k = 0; k < 6; k++) T.tree(r() < 0.5 ? 'palm' : 'leaf', (k % 2 ? 1 : -1) * (W / 2 - 2.6), D * (0.36 - k * 0.14), 7 + r() * 5, id(r)); T.bushes(0, f + 1, W * 0.5, 1.4, 8, r);
  }
}
