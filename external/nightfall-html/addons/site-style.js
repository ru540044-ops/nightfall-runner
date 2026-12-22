// 外側の集落の飾り（前半 6 か所と、共通の広場・街灯）。位置は集落の中心から。当たり判定は site-list.js の keep が受け持つ（同じ位置に置く）
import { CX, CZ } from './city-bounds.js';
import { seeded, shift } from './city-parts.js';
import { NEW_SITES } from './site-list.js';
import { STYLES2 } from './site-style2.js';

const SILVER = 0xb9c2c6, ROPE = 0xa08a5e, WOOD = 0x7a5b3c, DARK = 0x2b2f33;
function boat(P, x, z, L, W, c, cabin) {   // 船台に載せた漁船（z 向き）
  for (const u of [-0.3, 0.3]) P.box(WOOD, x, 0.25, z + L * u, W * 1.1, 0.5, 0.4, {});
  [[0.62, 0.72, 0.55], [0.84, 0.86, 0.95], [1, 0.96, 1.4]].forEach(([w, l, y], k) => P.box(k === 0 ? 0x7d2f28 : c, x, y, z, W * w, 0.46, L * l, { m: 'metal' }));
  for (const s of [-1, 1]) { P.box(c, x + s * W * 0.26, 1.5, z - L * 0.5, W * 0.58, 0.7, 0.24, { m: 'metal', r: [0, s * 0.62, 0] }); P.box(0xe4dfd0, x + s * W * 0.49, 1.78, z, 0.12, 0.34, L * 0.94, {}); }
  P.box(0x9b8460, x, 1.66, z, W * 0.92, 0.06, L * 0.92, {});
  if (cabin) { P.box(0xe2e0d6, x, 2.5, z + L * 0.16, W * 0.66, 1.7, L * 0.24, {}).box(0x2c424c, x, 2.8, z + L * 0.036, W * 0.56, 0.6, 0.08, { m: 'glass' }).box(0x35596a, x, 3.42, z + L * 0.16, W * 0.78, 0.14, L * 0.3, {}); P.pipe(0x59626a, 0.05, [x, 3.4, z + L * 0.16], [x, 6.4, z + L * 0.16]).box(0xff6a4a, x, 6.45, z + L * 0.16, 0.16, 0.16, 0.16, { m: 'red' }); for (const u of [-0.3, 0.42]) P.pipe(ROPE, 0.015, [x, 6.2, z + L * 0.16], [x, 1.9, z + L * u], 'plain'); }
}
const STYLES1 = {
  fishers(P, rnd) {
    boat(P, 23, 23, 14, 4.6, 0x35596a, 1); boat(P, 13.5, 28, 9, 3.2, 0x8c8a82, 0);
    for (const [x0, z0, n, w] of [[22, -22, 3, 11], [-20, 24, 2, 12]]) for (let r = 0; r < n; r++) {   // 魚を干す棚
      const z = z0 + (r - (n - 1) / 2) * 2.6; for (let k = 0; k <= 4; k++) P.pipe(WOOD, 0.06, [x0 - w / 2 + (w * k) / 4, 0, z], [x0 - w / 2 + (w * k) / 4, 2.4, z], 'plain');
      for (const y of [1.5, 2.3]) { P.pipe(ROPE, 0.03, [x0 - w / 2, y, z], [x0 + w / 2, y, z], 'plain'); for (let k = 0; k < w * 2.4; k++) P.box(k % 3 ? SILVER : 0xc79f72, x0 - w / 2 + 0.3 + k / 2.5, y - 0.3, z, 0.1, 0.42 + rnd() * 0.14, 0.05, { m: 'metal', r: [0, rnd(), (rnd() - 0.5) * 0.2] }); }
    }
    for (let k = 0; k < 10; k++) P.drum([0xc8642c, 0xd8b13a, 0x8f3b2e][k % 3], 22 + (k % 5) * 1.2, k > 4 ? 0.62 : 0, -31 + (k % 2) * 0.9, 0.42, 0.62);   // 浮き
    for (let k = 0; k < 6; k++) P.box(0x5f7f78, 28.4, 0.2 + k * 0.16, -30, 1.7 - k * 0.2, 0.18, 1.7 - k * 0.22, { r: [0, k * 0.5, 0.05] });   // 網の山
  },
  runway(P, rnd) {
    const body = (x0, x1, y, z, r) => P.pipe(0xd5d9db, r, [x0, y, z], [x1, y, z], 'plain');
    body(8, 31, 2.9, 24, 2.4); [[31, 32.1, 2.2], [32.1, 33, 1.7], [33, 33.5, 1]].forEach(([a, b, r]) => body(a, b, 2.8, 24, r)); P.box(0x22303a, 32, 3.7, 24, 1.3, 0.6, 2.6, { m: 'glass' });
    for (const s of [-1, 1]) { P.box(0x2d5f8a, 19.5, 2.55, 24 + s * 2.4, 23, 0.34, 0.06, {}); for (let k = 0; k < 17; k++) P.box(0x1f2b33, 9.4 + k * 1.26, 3.35, 24 + s * 2.36, 0.5, 0.62, 0.1, { m: rnd() < 0.5 ? 'lit' : 'glass' }); }
    P.box(0x3a3f44, 7.9, 2.7, 24, 0.12, 3.4, 3.4, { m: 'metal' }).box(0xe7c98a, 14, 2.5, 21.55, 1.1, 2, 0.1, { m: 'lit' }); for (let k = 0; k < 5; k++) P.block(0x8a8d90, 14, 0, 20.9 - k * 0.42, 1.5, 1.45 - k * 0.29, 0.42, { m: 'metal' });
    [[-30, -22, 1.5], [-22, -16, 1.9], [-16, -10, 2.2]].forEach(([a, b, r]) => body(a, b, 2.6, 27, r)); P.box(0x2d5f8a, -27, 6.6, 27, 5, 5.4, 0.3, { r: [0, 0, 0.42] }).box(0xc6cacc, -28, 4.4, 27, 3, 0.2, 10, {}).box(0x3a3f44, -9.9, 2.6, 27, 0.12, 3, 3, { m: 'metal' });
    P.box(0xc6cacc, 22, 1.1, -25, 20, 0.44, 5.4, { r: [0, 0.16, 0.03] }).box(0xc6cacc, 24, 1.05, -22, 9, 0.3, 2.4, { r: [0, 0.4, 0.02] }); P.pipe(0x9aa0a4, 1.3, [28, 1.5, -16.2], [28, 1.5, -11.8]).pipe(0x23272b, 1.12, [28, 1.5, -11.9], [28, 1.5, -11.7]);
    for (let k = 0; k < 5; k++) P.box([0xc99a2e, 0x7d8a90, 0x8f3b2e][k % 3], 13 + k * 3.4, 4.6, 19.4, 3.2, 0.06, 3.6, { r: [0.3, 0, 0] }); for (let k = 0; k < 16; k++) P.box([0x35414c, 0x6b3a35, 0x57683f, 0x8a7550][k % 4], -29 + (k % 8) * 0.95, 0.3 + Math.floor(k / 8) * 0.6, 31.6, 0.8, 0.56, 0.5, {});
  },
  anvil(P, rnd) {
    P.drum(0x5e3a2a, 28, 0, -30, 5.2, 3).drum(0x6b4634, 28, 3, -30, 4.4, 3).drum(0x5e3a2a, 28, 6, -30, 3.2, 2.4).drum(0x3a3f44, 28, 8.4, -30, 2, 0.8); for (const y of [2.9, 5.9]) P.drum(0x2f3338, 28, y, -30, y < 4 ? 5.35 : 4.55, 0.22);
    P.box(0xff7a2a, 28, 1.3, -24.75, 2.4, 1.7, 0.3, { m: 'beacon' }).box(0x2f3338, 28, 2.4, -24.7, 3.2, 0.4, 0.6, { m: 'metal' }).box(0xff8a3a, 28, 0.1, -22.4, 0.7, 0.14, 4.4, { m: 'red' }).box(0x3a3f44, 28, 0.06, -22.4, 1.4, 0.12, 5, { m: 'metal' });
    P.drum(0x7a4a35, 40, 0, -30, 2.5, 12).drum(0x7a4a35, 40, 12, -30, 2.1, 10).drum(0x2f3338, 40, 21.6, -30, 2.35, 0.7).box(0xff6a4a, 40, 22.6, -30, 0.4, 0.5, 0.4, { m: 'red' }); P.pipe(0x6a5a50, 0.8, [31, 7.4, -30], [38.2, 9.4, -30]);
    for (const x of [28, 40]) for (const z of [28, 38]) P.box(0x4b525a, x, 2.7, z, 0.5, 5.4, 0.5, { m: 'metal' }); for (const s of [-1, 1]) P.box(0x6f5a4c, 34, 6.1, 33 + s * 3.2, 14, 0.16, 7, { m: 'metal', r: [s * 0.22, 0, 0] });   // 鍛冶場の屋根
    P.box(0x33373c, 34, 0.45, 33, 1, 0.9, 0.7, { m: 'metal' }).box(0x4a4f55, 34, 1.05, 33, 2, 0.34, 0.8, { m: 'metal' }).box(0xff8a3a, 34.3, 1.26, 33, 1.2, 0.08, 0.16, { m: 'red' }); for (let k = 0; k < 9; k++) P.box(0x8b9297, 29.6 + k * 1.1, 1.3, 38.2, 0.16, 1.9, 0.08, { m: 'metal', r: [0.12, 0, 0] });
    for (let k = 0; k < 90; k++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()); P.box([0x7a4a35, 0x59626a, 0x8a6a4a, 0x3f474e][k % 4], -30 + Math.cos(a) * q * 7, 0.2 + (1 - q) * 2.1 * rnd(), 30 + Math.sin(a) * q * 4.6, 0.4 + rnd() * 1.7, 0.12 + rnd() * 0.4, 0.4 + rnd() * 1.2, { m: 'metal', r: [rnd() * 0.8, rnd() * 3, rnd() * 0.8] }); }
  },
  grove(P, rnd) {
    for (const [x, z, h] of [[27, -28, 13], [14, -30, 11], [-31, 12, 12], [31, 11, 13], [-12, 33, 11], [11, 33, 12], [31, -12, 14], [21, -18, 11], [-31, -31, 13]]) P.tree(h > 12 ? 'pine' : 'leaf', x, z, h, Math.floor(h * 97 + x * 3 + 400));
    for (let y = 0.3; y < 8.8; y += 0.62) for (const s of [-1, 1]) { P.pipe(y % 1.24 < 0.62 ? 0x6d5136 : 0x7d5f40, 0.31, [18.3, y, 23 + s * 3.2], [25.7, y, 23 + s * 3.2], 'plain').pipe(y % 1.24 < 0.62 ? 0x7d5f40 : 0x6d5136, 0.31, [22 + s * 3.2, y, 19.3], [22 + s * 3.2, y, 26.7], 'plain'); }   // 丸太の見張り塔
    P.box(0x8a6c49, 22, 9.06, 23, 8.4, 0.14, 8.4, {}).box(0xe7c98a, 22, 5.4, 19.4, 1.2, 1.2, 0.1, { m: 'lit' }); for (const a of [-3.9, 3.9]) for (const b of [-3.9, 3.9]) P.pipe(WOOD, 0.12, [22 + a, 9, 23 + b], [22 + a, 11.6, 23 + b], 'plain'); for (const s of [-1, 1]) { P.pipe(WOOD, 0.07, [18.1, 10, 23 + s * 3.9], [25.9, 10, 23 + s * 3.9], 'plain'); P.box(0x4f6b3c, 22, 12.2, 23 + s * 2.1, 9.4, 0.18, 4.8, { r: [s * 0.3, 0, 0] }); }
    P.ladder(18.4, 23, -1, 0, 9).crate(23.6, 9.1, 24.4, 2);
    for (const z of [28, 22]) for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - r; k++) { P.pipe([0x6d5136, 0x7d5f40, 0x5f4930][(r + k) % 3], 0.24, [-26.4, 0.25 + r * 0.42, z - 1.05 + k * 0.52 + r * 0.26], [-17.6, 0.25 + r * 0.42, z - 1.05 + k * 0.52 + r * 0.26], 'plain'); P.pipe(0xc9a878, 0.2, [-17.6, 0.25 + r * 0.42, z - 1.05 + k * 0.52 + r * 0.26], [-17.55, 0.25 + r * 0.42, z - 1.05 + k * 0.52 + r * 0.26], 'plain'); }
    P.bushes(-33, 33, -36, -33, 18, rnd).bushes(-34, 34, 33, 36, 18, rnd).weeds(-34, 34, -36, 36, 170, rnd);
  },
  clinic(P) {
    const cross = (x, y, z, s) => P.box(0xd23a34, x, y, z, s, s / 3, 0.08, { m: 'red' }).box(0xd23a34, x, y, z, s / 3, s, 0.08, { m: 'red' });
    for (const z of [23, -23]) { const f = z > 0 ? -1 : 1; for (const s of [-1, 1]) P.box(0xe0e1da, 22 + s * 2.05, 2.72, z, 4.5, 0.1, 13, { r: [0, 0, -s * 0.36] }).box(0xd2d3cb, 22 + s * 3.95, 0.98, z, 0.1, 1.96, 13, {}); for (const s of [-1, 1]) P.box(0xd2d3cb, 22, 1.4, z + s * 6.4, 7.8, 2.6, 0.1, {}); P.box(0xf3e6c0, 22, 1.2, z + f * 6.48, 1.8, 2.2, 0.06, { m: 'lit' }); cross(22, 3, z + f * 6.52, 0.9); for (const x of [-1, 1]) P.pipe(0x8c9094, 0.05, [22 + x * 4, 1.9, z + f * 6.4], [22 + x * 5.4, 0, z + f * 8], 'plain'); }
    for (const x of [-19, -25]) { P.car(0xe4e5df, x, 25, 'z', { len: 5.4 }).box(0xe4e5df, x, 1.9, 25.7, 1.9, 1.1, 3.4, { m: 'metal' }).box(0xc8372f, x, 1.6, 25.7, 1.96, 0.26, 3.5, {}).box(0xff5a3a, x, 2.55, 24.4, 1.1, 0.16, 0.3, { m: 'red' }); }
    P.box(0xb9c2c6, -14, 0.7, 30, 2.9, 1.3, 1.9, { m: 'metal' }).box(0x2f3338, -14, 1.38, 30, 3, 0.1, 2, { m: 'metal' }).pipe(0x2f3338, 0.12, [-13, 1.4, 30], [-13, 2.6, 30]);   // 発電機
    for (const [x, z] of [[17, 12], [27, 12], [17, -12], [27, -12]]) P.lamp(x, z, 5, 0, z > 0 ? 1 : -1); for (let k = 0; k < 9; k++) P.box(k % 2 ? 0xe0e1da : 0xbfd3d6, -30 + k * 1.3, 1.6, 33.6, 1, 1.3, 0.04, { r: [0.06, 0, 0] }); P.pipe(ROPE, 0.02, [-31, 2.26, 33.6], [-18, 2.26, 33.6], 'plain');
  },
  market(P, rnd) {
    P.box(0x9b9d99, 0, 9.7, 32, 95, 1.4, 13, { m: 'stone' }).solid(0, 9.7, 32, 95, 1.4, 13); for (const s of [-1, 1]) P.block(0xa9aba6, 0, 10.4, 32 + s * 6.2, 95, 0.95, 0.4, { m: 'stone' }).box(0xc7a02c, 0, 9.5, 32 + s * 6.53, 95, 0.4, 0.05, {});
    for (const x of [-40, -22, -8, 8, 22, 40]) P.box(0x90938f, x, 4.4, 32, 2.4, 8.8, 2.4, { m: 'stone' }).box(0x90938f, x, 8.5, 32, 3.2, 1, 10, { m: 'stone' });
    for (let x = -42; x <= 42; x += 7) P.box(0xffe0a8, x, 8.94, 32 + (x % 2 ? 3 : -3), 2.6, 0.1, 0.24, { m: 'beacon' }); P.car(0x7d3b34, 12, 30, 'x').box(0x474b51, 0, 10.43, 32, 94, 0.05, 11.6, { m: 'street' }); P.crate(-30, 10.45, 33, 2);
    const shop = (x, z, f, c, y = 0) => { P.box(c, x, y + 1.35, z, 12, 2.6, 2.5, { m: 'metal' }).box(0xf3d9a0, x, y + 1.35, z + f * 1.27, 10.6, 1.9, 0.06, { m: 'lit' }).box(0x7a5b3c, x, y + 0.5, z + f * 1.5, 11, 1, 0.5, {}); for (let k = 0; k < 6; k++) P.box(k % 2 ? 0xd9d4c4 : c, x - 5 + k * 2, y + 2.5, z + f * 2.1, 2, 0.08, 1.9, { r: [f * 0.3, 0, 0] }); for (let k = 0; k < 14; k++) P.box([0xb5452f, 0xd8a83a, 0x5f8a4a, 0x8a7a68, 0x3f6f86][k % 5], x - 5 + k * 0.76, y + 1.16, z + f * 1.5, 0.5, 0.3, 0.4, {}); };
    shop(31, 24, -1, 0x35596a); shop(31, 40, -1, 0x7d3b34); shop(-31, 24, -1, 0x57683f); shop(-31, 40, -1, 0x8a5a3a); shop(-31, 40, -1, 0x4a4f55, 2.65); shop(32, -30, 1, 0x6b4a6e);
    for (const [x, z, t, s, c] of [[31, 26, '闇市', 'BLACK MARKET', '#8a1d1d'], [-31, 26, '何でも屋', 'ANYTHING SHOP', '#5a2f7a']]) P.sign(t, s, x, 4.6, z - 3.4, 7, Math.PI, c);
    for (const [a, b] of [[[-26, 16], [26, 16]], [[-26, 16], [-26, -14]], [[26, 16], [26, -14]]]) for (let k = 0; k <= 14; k++) { const t = k / 14, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = 5 - Math.sin(t * Math.PI) * 0.8; P.box(k % 3 ? 0xffd9a0 : 0xff6a4a, x, y, z, 0.2, 0.24, 0.2, { m: k % 3 ? 'beacon' : 'red' }); if (k < 14) { const u = (k + 1) / 14; P.pipe(DARK, 0.018, [x, y + 0.12, z], [a[0] + (b[0] - a[0]) * u, 5.12 - Math.sin(u * Math.PI) * 0.8, a[1] + (b[1] - a[1]) * u], 'plain'); } }
    for (const [x, z] of [[-26, 16], [26, 16], [-26, -14], [26, -14]]) P.pipe(0x4b525a, 0.09, [x, 0, z], [x, 5.3, z]);
  },
};

const GROUND = { fishers: 0x8d8470, runway: 0x6f7378, anvil: 0x5d5651, grove: 0x6b6a4a, clinic: 0x868a82, market: 0x5a5d62, farmland: 0x6d5a40, railtown: 0x77706a, schoolfort: 0xa08e6c, beacon: 0x8a8776, duststorm: 0x9a8864, whitenight: 0x74777a };
/** 全部の集落の飾りを P に足す */
export function siteStyles(P) {
  NEW_SITES.forEach((s, k) => {
    const Q = shift(P, ((s.i0 + s.i1) / 2) * CX, ((s.j0 + s.j1) / 2) * CZ), rnd = seeded(5101 + k * 977), hw = ((s.i1 - s.i0 + 1) * CX) / 2, hd = ((s.j1 - s.j0 + 1) * CZ) / 2, r = { T: 7, M: 9, L: 11, XL: 14 }[s.size], c = GROUND[s.id];
    Q.floor(c, 0, 0, hw * 2 - 2, hd * 2 - 2, 1, 'stone').floor(0x7d7f7c, 0, 0, 5, hd * 2 - 1, 2.6).floor(0x7d7f7c, 0, 0, hw * 2 - 1, 5, 2.2).drum(0x8b8d88, 0, 0, 0, r, 0.14, { m: 'concrete' });   // 土・十字の通り・丸い広場
    for (const a of [-1, 1]) for (const b of [-1, 1]) Q.lamp(a * (hw - 3), b * (hd - 3), 6.5, -a, 0); Q.weeds(-hw + 2, hw - 2, -hd + 2, hd - 2, Math.round(hw * hd * 0.035), rnd);
    (STYLES1[s.id] || STYLES2[s.id])(Q, rnd);
  });
  return P;
}
