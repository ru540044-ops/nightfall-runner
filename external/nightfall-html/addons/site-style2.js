// 外側の集落の飾り（後半 6 か所）。書き方は site-style.js と同じ
const TIMBER = 0x7a5b3c, STEEL = 0x59626a;
const bale = (P, x, z, y = 0) => P.pipe(0xc2a65a, 0.7, [x - 0.65, y + 0.7, z], [x + 0.65, y + 0.7, z], 'plain');
export function coach(P, x, z, c, rnd) {   // 客車 1 両（z 向き・長さ 20 m）と、その下の線路
  for (const s of [-1, 1]) P.box(0x6a6f73, x + s * 0.72, 0.2, z, 0.12, 0.16, 22, { m: 'metal' }); for (let k = 0; k < 16; k++) P.box(0x4a3a2c, x, 0.07, z - 10.4 + k * 1.38, 2.5, 0.14, 0.34, {});
  for (const b of [-6.8, 6.8]) { P.box(0x2f3338, x, 0.62, z + b, 2.2, 0.5, 3.2, { m: 'metal' }); for (const w of [-1, 1]) for (const s of [-1, 1]) P.pipe(0x23272b, 0.44, [x + s * 0.7, 0.62, z + b + w], [x + s * 0.86, 0.62, z + b + w]); }
  P.box(c, x, 2.3, z, 2.9, 2.5, 19.6, { m: 'metal' }).box(0xd8d2bd, x, 2.62, z, 2.96, 0.9, 19.64, { m: 'metal' }).box(0x4a4f55, x, 3.68, z, 2.6, 0.3, 19.8, { m: 'metal' }).box(0x4a4f55, x, 3.9, z, 1.6, 0.2, 19.4, { m: 'metal' });
  for (const s of [-1, 1]) { for (let k = 0; k < 9; k++) P.box(0x35505e, x + s * 1.49, 2.68, z - 7.2 + k * 1.8, 0.06, 0.72, 1.2, { m: rnd() < 0.55 ? 'lit' : 'glass' }); for (const d of [-9, 9]) P.box(0x5a4632, x + s * 1.49, 2.2, z + d, 0.07, 2.1, 0.9, {}).box(STEEL, x + s * 1.75, 0.55, z + d, 0.6, 0.12, 0.9, { m: 'metal' }); }
  P.pipe(0x3a3f44, 0.12, [x + 0.6, 3.9, z - 4], [x + 0.6, 5.1, z - 4]); for (let k = 0; k < 5; k++) P.box([0xb5452f, 0x8fb0ba, 0xd9d4c4, 0x57683f][k % 4], x - 1.75, 1.9, z - 3.6 + k * 1.1, 0.04, 0.9, 0.8, { r: [0, 0, 0.05] });
}
export const STYLES2 = {
  farmland(P, rnd) {
    for (const x of [27, 39]) {   // 温室
      P.box(0xb9ddcf, x, 1.5, 30, 8.7, 3, 21.7, { m: 'glass' }); for (const s of [-1, 1]) P.box(0xcfe6da, x + s * 2.25, 3.72, 30, 4.8, 0.1, 21.8, { m: 'glass', r: [0, 0, -s * 0.34] }); for (let k = 0; k <= 7; k++) { const z = 19.1 + k * 3.11; for (const s of [-1, 1]) P.pipe(0xe0e3df, 0.06, [x + s * 4.4, 0, z], [x + s * 4.4, 3, z], 'plain').pipe(0xe0e3df, 0.06, [x + s * 4.4, 3, z], [x, 4.6, z], 'plain'); }
      P.box(0x57713a, x, 1.2, 19.06, 2, 2.3, 0.1, {}).box(0xe0e3df, x, 4.6, 30, 0.14, 0.14, 21.9, {});
    }
    for (const [x, z, r, h] of [[-34, 34, 3.2, 11], [-25, 36, 3.2, 8]]) { P.drum(0xb4babd, x, 0, z, r, h).drum(0x9aa1a5, x, h, z, r * 0.72, 1.1).drum(0x8b9297, x, h + 1.1, z, r * 0.3, 0.7); for (let y = 1.4; y < h; y += 1.6) P.drum(0x8b9297, x, y, z, r + 0.05, 0.12); P.pipe(0x8b9297, 0.07, [x + r, 0, z], [x + r, h, z]); }
    for (const a of [-1.8, 1.8]) for (const b of [-1.8, 1.8]) P.pipe(STEEL, 0.1, [33 + a, 0, -34 + b], [33 + a * 0.24, 13.4, -34 + b * 0.24]); for (const y of [3, 6, 9]) P.box(STEEL, 33, y, -34, 3.6 - y * 0.2, 0.1, 3.6 - y * 0.2, { m: 'metal' });   // 風車
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; P.box(k % 2 ? 0xd9d4c4 : 0xb5452f, 33 + Math.cos(a) * 1.8, 13.8 + Math.sin(a) * 1.8, -31.9, 2.5, 0.5, 0.05, { r: [0.3, 0, a] }); } P.pipe(0x3f474e, 0.2, [33, 13.8, -31.8], [33, 13.8, -36.4]).box(0xb5452f, 33, 14, -36.8, 0.06, 1.4, 1.8, {});
    for (let k = 0; k < 15; k++) bale(P, -40 + (k % 5) * 1.5, -44 + Math.floor((k % 10) / 5) * 1.5, k > 9 ? 1.25 : 0); P.car(0x8f3b2e, 18, 44, 'x', { len: 3.4 }); P.weeds(-44, 44, -48, 48, 160, rnd);
  },
  railtown(P, rnd) {
    [[24, 30, 0x35596a], [32, 30, 0x6b3a35], [40, 30, 0x45603f], [32, -30, 0x35596a], [-38, 34, 0x6b3a35]].forEach(([x, z, c]) => coach(P, x, z, c, rnd));
    P.pipe(0x3f474e, 0.14, [22, 0, 14], [22, 7, 14]); for (const [y, on] of [[6.4, 0], [5.7, 0], [5, 1]]) P.box(0x1f2327, 22, y, 14.3, 0.5, 0.56, 0.3, {}).box(0xff6a4a, 22, y, 14.48, 0.28, 0.28, 0.08, { m: on ? 'red' : 'metal' });
    for (let k = 0; k < 3; k++) P.box([0xb5452f, 0xd8a83a, 0x3f6f86][k], 28, 4.15 + k * 0.02, 23 + k * 7, 5, 0.05, 4, { r: [0, 0, (k - 1) * 0.05] });   // 客車の間の日よけ
    P.box(0x8a7550, 28, 0.62, 30, 1, 0.1, 6, {}); for (const s of [-1, 1]) P.box(0x7a5b3c, 28 + s, 0.4, 30, 0.4, 0.1, 6, {});
  },
  schoolfort(P, rnd) {
    P.box(0x274a38, 22, 2.1, 29, 8, 1.9, 0.12, {}).box(TIMBER, 22, 2.1, 29.1, 8.5, 2.3, 0.1, {}); for (const s of [-1, 1]) P.box(TIMBER, 22 + s * 3.8, 1, 29.1, 0.2, 2, 0.2, {}); for (let k = 0; k < 9; k++) P.box(0xe4e1d6, 19 + (k % 3) * 2.4, 2.6 - Math.floor(k / 3) * 0.5, 28.92, 0.6 + rnd() * 1.4, 0.06, 0.02, {});   // 青空教室
    for (const z of [22, 18]) for (let k = 0; k < 4; k++) P.box(0xb08f5e, 18.4 + k * 2.4, 0.74, z, 1.7, 0.08, 0.8, {}).box(0x6d7478, 18.4 + k * 2.4, 0.36, z, 1.4, 0.7, 0.08, { m: 'metal' }).box(0xb08f5e, 18.4 + k * 2.4, 0.44, z - 1, 0.6, 0.06, 0.5, {});
    P.box(0x3f6f86, 18, 1.5, -24, 2, 3, 2, { m: 'metal' }).box(0xd8a83a, 18, 1.6, -21.3, 1.4, 0.1, 4.6, { m: 'metal', r: [0.62, 0, 0] }); for (const s of [-1, 1]) P.pipe(0xb5452f, 0.05, [18 + s, 3, -25], [18 + s, 4, -25]).pipe(0xb5452f, 0.05, [18 + s, 3, -23], [18 + s, 4, -23]);   // すべり台
    for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) { const c = [0xb5452f, 0xd8a83a, 0x3f6f86][(a + b) % 3]; P.pipe(c, 0.05, [24.3 + a * 1.8, 0, -26.7 + b * 1.8], [24.3 + a * 1.8, 3, -26.7 + b * 1.8]); if (b === 0) for (const y of [1, 2, 3]) P.pipe(c, 0.05, [24.3 + a * 1.8, y, -26.7], [24.3 + a * 1.8, y, -21.3]).pipe(c, 0.05, [24.3, y, -26.7 + a * 1.8], [29.7, y, -26.7 + a * 1.8]); }
    P.box(0x8a5a3a, -22, 0.4, 25, 10, 0.8, 5, { m: 'stone' }); for (let k = 0; k < 70; k++) P.box([0xd8536a, 0xe8c04a, 0xe4e1d6, 0x7a6ac0, 0x57713a][k % 5], -26.6 + rnd() * 9.2, 0.98 + rnd() * 0.22, 22.9 + rnd() * 4.2, 0.2, 0.34, 0.2, {});   // 花だん
    P.pipe(0xc6cacc, 0.07, [13, 0, -31], [13, 9, -31]).box(0xe4e1d6, 14, 8.2, -31, 1.9, 1.2, 0.04, { r: [0, 0.2, 0.04] }).box(0x2d5f8a, 14, 8.2, -30.97, 0.7, 0.7, 0.04, { r: [0, 0.2, 0.04] });
  },
  beacon(P) {
    const x = 13.5, z = 14.5; for (let k = 0; k < 6; k++) P.drum(k % 2 ? 0xb5392e : 0xe4e1d6, x, k * 4.3, z, 3.3 - k * 0.14, 4.32); P.drum(0x3f474e, x, 25.6, z, 3.9, 0.4);
    P.drum(0x2c3a44, x, 26, z, 1.5, 0.7).box(0xfff0c0, x, 27.6, z, 1.7, 1.7, 1.7, { m: 'beacon' }).drum(0x8f2f28, x, 28.7, z, 2.1, 0.5).drum(0x8f2f28, x, 29.2, z, 1.3, 0.6).drum(0x8f2f28, x, 29.8, z, 0.5, 0.9);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283, b = ((k + 1) / 16) * 6.283, q = (t) => [x + Math.cos(t) * 3.7, z + Math.sin(t) * 3.7]; const [u, v] = q(a), [m, n] = q(b); P.pipe(0xc6cacc, 0.04, [u, 26, v], [u, 27, v]).pipe(0xc6cacc, 0.04, [u, 27, v], [m, 27, n]); }
    P.ladder(x - 3.15, z, -1, 0, 26).crate(x + 2, 26, z - 1.6, 3); for (const y of [6, 13, 20]) P.box(0x22303a, x, y, z - 3.15, 0.8, 1.3, 0.3, { m: 'lit' });
    P.box(0xe4e1d6, -14, 0.9, 15, 3.2, 0.1, 3.2, {}); for (const [a, b] of [[-1.5, -1.5], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5]]) P.pipe(TIMBER, 0.06, [-14 + a, 0, 15 + b], [-14 + a, 0.9, 15 + b], 'plain');
  },
  duststorm(P, rnd) {
    P.truck(0x8a7550, 13, 14, 'z', 0x9a8864).truck(0x6d6951, 18, 13, 'z', 0x7f6040); for (const x of [13, 18]) for (let k = 0; k < 5; k++) P.box(0xa8916a, x, 3.55 + (k % 2) * 0.1, 12.5 + k * 1.2, 1.6 + rnd() * 0.6, 0.6, 1.1, { r: [0, rnd() * 0.4, 0] });
    for (let k = 0; k < 9; k++) P.box([0x7f6040, 0x5b6b48, 0x59646a][k % 3], -15 + (k % 3) * 1.25 - 1.2, 0.5 + Math.floor(k / 6) * 0.9, 14 + Math.floor((k % 6) / 3) * 1.25, 1.1, 0.9, 1.1, {}); P.pipe(STEEL, 0.07, [19.5, 0, -16], [19.5, 11, -16]).box(0xff6a4a, 19.5, 11.1, -16, 0.18, 0.2, 0.18, { m: 'red' }); for (const a of [0, 2.1, 4.2]) P.pipe(0x9ba1a4, 0.015, [19.5, 9.5, -16], [19.5 + Math.cos(a) * 3.4, 0, -16 + Math.sin(a) * 3.4]);
    for (let k = 0; k < 24; k++) P.box(0xa8916a, (rnd() - 0.5) * 42, 0.12, (rnd() < 0.5 ? -1 : 1) * (21 + rnd() * 2.4), 1.4 + rnd() * 2, 0.4, 0.8 + rnd(), { m: 'stone', r: [0, rnd() * 3, 0] });   // 吹きだまりの砂
  },
  whitenight(P) {
    const wall = (x, z, w, d) => { P.box(0x9c9ea0, x, 2.5, z, w, 5, d, { m: 'stone' }).box(0x7c7f82, x, 0.4, z, w + 0.3, 0.8, d + 0.3, { m: 'stone' }); const L = Math.max(w, d); for (let k = -L / 2 + 0.8; k < L / 2; k += 2) P.box(0x9c9ea0, w > d ? x + k : x, 5.4, w > d ? z : z + k, w > d ? 1.1 : d, 0.8, w > d ? d : 1.1, { m: 'stone' }); };
    for (const a of [-1, 1]) for (const b of [-1, 1]) { wall(a * 26, b * 42, 38, 1.2); wall(a * 45, b * 24, 1.2, 36); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) {   // 四隅の塔
      const x = a * 62, z = b * 68; P.box(0x8f9295, x, 7.4, z, 6.8, 14.8, 6.8, { m: 'stone' }).box(0x7c7f82, x, 14.9, z, 8, 0.6, 8, { m: 'stone' }); for (const s of [-1, 1]) for (const u of [-3, 0, 3]) P.box(0x9c9ea0, x + u, 15.6, z + s * 3.6, 1.5, 0.9, 0.6, { m: 'stone' }).box(0x9c9ea0, x + s * 3.6, 15.6, z + u, 0.6, 0.9, 1.5, { m: 'stone' });
      for (const y of [4, 8, 12]) P.box(0xffe0a8, x - a * 3.42, y, z, 0.08, 1.4, 0.5, { m: 'lit' }).box(0xffe0a8, x, y, z - b * 3.42, 0.5, 1.4, 0.08, { m: 'lit' }); P.pipe(0x3f474e, 0.12, [x, 15, z], [x, 17.4, z]).box(0xfff0c0, x, 17.6, z, 1.6, 0.9, 1.6, { m: 'beacon' });
    }
    const x = 24, z = -28; P.box(0xa4a6a4, x, 10, z, 12, 20, 12, { m: 'stone' }).box(0x7c7f82, x, 20.1, z, 13.4, 0.5, 13.4, { m: 'stone' }); for (const y of [4, 8.4, 12.8, 17]) for (const s of [-1, 1]) for (const u of [-3.6, 0, 3.6]) P.box(0x35505e, x + u, y, z + s * 6.03, 1.2, 2, 0.1, { m: y > 8 || u ? 'lit' : 'glass' }).box(0x35505e, x + s * 6.03, y, z + u, 0.1, 2, 1.2, { m: u ? 'glass' : 'lit' });
    for (const s of [-1, 1]) for (const u of [-5.8, -2.9, 0, 2.9, 5.8]) P.box(0xa4a6a4, x + u, 20.9, z + s * 6.3, 1.4, 1.1, 0.7, { m: 'stone' }).box(0xa4a6a4, x + s * 6.3, 20.9, z + u, 0.7, 1.1, 1.4, { m: 'stone' }); P.pipe(0xc6cacc, 0.1, [x, 20, z], [x, 28, z]).box(0x24407a, x + 1.6, 26.8, z, 3, 1.9, 0.06, { r: [0, 0.2, 0.03] });
    P.ladder(x + 6.1, z, 1, 0, 20).crate(x - 3, 20.05, z + 3, 3); for (const [u, w] of [[-1.7, 1.2], [1.7, 1.2]]) P.box(0x24407a, x + u * 2.2, 12, z + 6.2, w * 1.4, 9, 0.06, {}).box(0xc8a24a, x + u * 2.2, 14.6, z + 6.25, w * 0.8, w * 0.8, 0.04, { m: 'metal' });
    for (const a of [-1, 1]) for (const u of [14, 30]) P.box(0x24407a, a * u, 3.1, 41.3, 1.8, 3, 0.05, {}).box(0x24407a, a * u, 3.1, -41.3, 1.8, 3, 0.05, {});
  },
};
