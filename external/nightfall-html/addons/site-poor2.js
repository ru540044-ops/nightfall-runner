// ひだまり団地: 外廊下と外階段で屋上まで登れる 5 階建て 6 棟・公園・ポンプ・自転車置き場。位置は集落の中心から
import { BLOCKS } from './site-list2.js';
import { laundry, tyre, drumFire } from './site-poor.js';
import { plant } from './city-room.js';

const SEG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc' };
/** 棟の番号を、壁に箱で描く（x の面・z の面）。u = 横の向き */
function digit(P, n, x, y, z, s, side) {
  const on = SEG[n], bar = (u, v, w, h) => (side ? P.box(0x2f4a63, x, y + v * s, z + u * s, 0.08, h * s, w * s, {}) : P.box(0x2f4a63, x + u * s, y + v * s, z, w * s, h * s, 0.08, {}));
  for (const [k, u, v, w, h] of [['a', 0, 1, 1, 0.24], ['g', 0, 0, 1, 0.24], ['d', 0, -1, 1, 0.24], ['f', -0.5, 0.5, 0.24, 1], ['b', 0.5, 0.5, 0.24, 1], ['e', -0.5, -0.5, 0.24, 1], ['c', 0.5, -0.5, 0.24, 1]]) if (on.includes(k)) bar(u, v, w, h);
}
function block(P, x, z, f, no, rnd) {
  const FH = 3, N = 5, H = FH * N, wall = [0xcfc3a8, 0xbfc4bb, 0xd2b8a0][no % 3], S = { m: 'stone', s: 1 }, Z = (v) => z + v * f;
  P.box(wall, x, H / 2, Z(-0.9), 44, H, 8.2, S); P.box(0x9a9384, x, H + 0.12, z, 44.6, 0.24, 10.2, S);   // 本体と屋上
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) P.box([0x8f8672, 0xa89c84][k % 2], x + s * 22.03, 2 + rnd() * 9, Z(-3.4 + k * 2.2), 0.05, 2 + rnd() * 3, 1 + rnd(), {}); digit(P, no, x + s * 22.06, 11.4, Z(-0.9), 1.5, 1); }   // 雨の染み・号棟
  for (let q = 0; q < N; q++) {
    const y = q * FH; if (q) P.box(0xb4ab98, x, y - 0.09, Z(4.2), 44, 0.18, 2, S); if (q) P.box(0xc8c0ae, x, y + 0.5, Z(5.1), 44, 1, 0.14, S); if (q) P.box(0xb4ab98, x, y - 0.08, Z(-5.6), 43, 0.16, 1.4, { m: 'stone' }).box(0xc2baa6, x, y + 0.45, Z(-6.25), 43, 0.9, 0.12, { m: 'stone' });
    for (let k = 0; k < 8; k++) {
      const u = x - 19.2 + k * 5.5, lit = rnd() < 0.4; P.box([0x3f6a63, 0x59736f, 0x7a4a3a][(k * 7 + no + q) % 3], u - 1.2, y + 1.05, Z(3.24), 0.95, 2.05, 0.08, {}).box(lit ? 0xffd59a : 0x2a333a, u + 0.8, y + 1.5, Z(3.24), 1.3, 0.9, 0.06, { m: lit ? 'lit' : 'glass' }); if ((k + q) % 3 === 0) P.box(0xa8adb0, u + 2, y + 0.45, Z(3.6), 0.7, 0.8, 0.5, { m: 'metal' });
      const l2 = rnd() < 0.3, broken = rnd() < 0.12; P.box(broken ? 0x14181b : l2 ? 0xffd59a : 0x33424c, u, y + 1.3, Z(-5.04), 2.9, 1.9, 0.06, { m: broken ? 'plain' : l2 ? 'lit' : 'glass' }); if (broken) P.box(0x8a6a48, u, y + 1.3, Z(-5.1), 3, 0.3, 0.06, { r: [0, 0, 0.4] }).box(0x8a6a48, u, y + 1.3, Z(-5.1), 3, 0.3, 0.06, { r: [0, 0, -0.4] });
      if (q && rnd() < 0.34) P.box([0xe7e2d4, 0xd46a5a, 0x8aa8c4, 0xe0c67a][Math.floor(rnd() * 4)], u + (rnd() - 0.5), y + 0.5, Z(-6.36), 1.4, 1.1, 0.12, { r: [0.03, 0, 0] }); else if (q && rnd() < 0.4) laundry(P, [u - 1.6, Z(-5.9)], [u + 1.6, Z(-5.9)], y + 2.3, rnd, 0.08);
    }
  }
  for (let k = 0; k <= 8; k++) P.box(0xb4ab98, x - 21.9 + k * 5.475, H / 2, Z(5.1), 0.2, H, 0.2, { m: 'stone' });
  // 外階段（東のはし）: 1 階ぶんずつ上がって、横の通路で戻る
  for (let q = 0; q < N; q++) {
    const y = q * FH; for (let k = 0; k < 10; k++) { const v = 3.7 - (k + 0.5) * 0.42, t = y + (k + 1) * 0.3; P.box(0x8b8d88, x + 22.9, t - 0.15, Z(v), 1.4, 0.3, 0.42, { m: 'stone' }).solid(x + 22.9, t - 0.3, Z(v), 1.4, 0.6, 0.42); }
    const t = y + FH; P.box(0xa9a69c, x + 23.8, t - 0.09, Z(-1.2), 3.2, 0.18, 1.4, S).box(0xa9a69c, x + 24.6, t - 0.09, Z(1.7), 1.6, 0.18, 4.6, S).box(0xa9a69c, x + 23.8, t - 0.09, Z(4.55), 3.4, 0.18, 1.3, S); for (const [a, b] of [[-1.9, 5.2]]) P.pipe(0x59626a, 0.04, [x + 25.4, t + 1, Z(a)], [x + 25.4, t + 1, Z(b)]).pipe(0x59626a, 0.04, [x + 25.4, t + 0.5, Z(a)], [x + 25.4, t + 0.5, Z(b)]).solid(x + 25.44, t + 0.5, z + f * 1.65, 0.1, 1, 7.1);
    P.pipe(0x59626a, 0.04, [x + 22.2, t + 1, Z(-1.9)], [x + 25.4, t + 1, Z(-1.9)]).solid(x + 23.8, t + 0.5, Z(-1.94), 3.2, 1, 0.1);
  }
  for (const v of [-1.8, 5.1]) P.pipe(0x6d767e, 0.1, [x + 25.3, 0, Z(v)], [x + 25.3, H, Z(v)]);
  // 屋上: 水槽・アンテナ・物干し・鉢植え
  const y = H + 0.24; P.box(0xb9b3a6, x - 12, y + 1.6, z, 4, 2, 3, S); for (const a of [-1.6, 1.6]) for (const b of [-1.1, 1.1]) P.box(0x59626a, x - 12 + a, y + 0.3, z + b, 0.2, 0.6, 0.2, {}); for (let k = 0; k < 3; k++) P.pipe(0x8b9297, 0.03, [x - 2 + k * 5, y, Z(-3)], [x - 2 + k * 5, y + 2.4, Z(-3)]).pipe(0x8b9297, 0.02, [x - 2.7 + k * 5, y + 2.1, Z(-3)], [x - 1.3 + k * 5, y + 2.1, Z(-3)]);
  laundry(P, [x + 2, Z(2)], [x + 12, Z(2)], y + 1.9, rnd); for (const u of [2, 12]) P.pipe(0x8b9297, 0.05, [x + u, y, Z(2)], [x + u, y + 2, Z(2)]); for (let k = 0; k < 4; k++) plant(P, x - 6 + k * 1.2, y, Z(3.6), 1 + (k % 2) * 0.4, 0xb5643f); if (no % 2 === 0) P.crate(x + 17, y, z - 1, no === 6 ? 2 : 1);
  P.box(0x8a8d90, x - 18, 1, Z(6.6), 5, 0.08, 1.6, { m: 'metal' }); for (let k = 0; k < 5; k++) { const u = x - 20 + k; P.pipe(0x23272b, 0.33, [u, 0.34, Z(6.1)], [u + 0.05, 0.34, Z(6.1)], 'plain').pipe(0x23272b, 0.33, [u, 0.34, Z(7)], [u + 0.05, 0.34, Z(7)], 'plain').pipe([0xb5452f, 0x3f6f86, 0x8a8d90][k % 3], 0.03, [u, 0.5, Z(6.1)], [u, 0.85, Z(6.9)]); }
}
export function danchi(P, rnd) {
  BLOCKS.forEach(([x, z, f, no]) => block(P, x, z, f, no, rnd));
  // 公園: すべり台・ぶらんこ・ジャングルジム・砂場
  const X = -60, Z = -58; P.floor(0xa08e6c, X, Z, 30, 26, 1.6, 'stone'); P.box(0xb9b3a6, X + 8, 0.12, Z + 6, 7, 0.24, 6, { m: 'stone' }).box(0xd8c79a, X + 8, 0.2, Z + 6, 6.2, 0.14, 5.2, { m: 'stone' });
  for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) P.pipe(0xb5452f, 0.06, [X - 8 + a, 0, Z + 6 + b], [X - 8 + a, 3, Z + 6 + b]); P.block(0x3f6f86, X - 8, 1.9, Z + 6, 1.5, 0.12, 1.5, { m: 'metal' }).box(0xc9ced1, X - 5.6, 1.02, Z + 6, 3.9, 0.08, 0.9, { m: 'metal', r: [0, 0, -0.52] }); P.ladder(X - 9.2, Z + 6, -1, 0, 2.02);
  for (const s of [-1, 1]) P.pipe(0x3f6f86, 0.07, [X + s * 3.4 + 6, 0, Z - 7.2], [X + s * 3.4 + 6, 2.8, Z - 6]).pipe(0x3f6f86, 0.07, [X + s * 3.4 + 6, 0, Z - 4.8], [X + s * 3.4 + 6, 2.8, Z - 6]); P.pipe(0x3f6f86, 0.07, [X + 2.6, 2.8, Z - 6], [X + 9.4, 2.8, Z - 6]); for (const u of [4.4, 7.6]) { for (const s of [-0.24, 0.24]) P.pipe(0x8b9297, 0.015, [X + u + s, 2.8, Z - 6], [X + u + s, 0.6, Z - 6]); P.box(0x8a5a3a, X + u, 0.58, Z - 6, 0.6, 0.06, 0.26, {}); }
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) P.pipe([0xd8a83a, 0xb5452f, 0x57834f][(a + b) % 3], 0.045, [X - 9 + a, 0, Z - 7 + b], [X - 9 + a, 2.7, Z - 7 + b]); for (const y of [0.9, 1.8, 2.7]) for (let a = 0; a <= 3; a++) P.pipe(0xd8a83a, 0.04, [X - 9, y, Z - 7 + a], [X - 6, y, Z - 7 + a]).pipe(0x57834f, 0.04, [X - 9 + a, y, Z - 7], [X - 9 + a, y, Z - 4]); P.solid(X - 7.5, 1.35, Z - 5.5, 3, 2.7, 3);
  for (const [a, b] of [[-14, 0], [14, 0], [0, 12]]) P.block(0x7a5b3c, X + a, 0, Z + b, a ? 0.5 : 2, 0.45, a ? 2 : 0.5, {}); P.tree('leaf', X - 13, Z + 11, 8, 1301).tree('leaf', X + 13, Z - 11, 9, 1307).tree('leaf', X + 13, Z + 11, 7, 1311);
  // 駐車場（白線・動かない車・ドラム缶）と、棟の前の小道、物干し場の芝生、住人の畑
  P.floor(0x4f5254, -62, -17, 52, 22, 1.6); for (let k = 0; k <= 16; k++) for (const s of [-1, 1]) P.floor(0xc9c6ba, -86 + k * 3, -17 + s * 7.8, 0.14, 5.4, 1.9); for (const [x, s, c] of [[-81.5, -1, 0x7a8a90], [-72.5, 1, 0x3a332c], [-66.5, -1, 0xa33a32], [-54.5, 1, 0xd0cdc2], [-45.5, -1, 0x4d6a52]]) P.car(c, x, -17 + s * 7.6, 'z', { wreck: c === 0x3a332c }); for (const [x, z] of [[-60, -17], [-75, -16], [-48, -18.4]]) P.drum([0x6a4634, 0x2f6f9a][x === -75 ? 1 : 0], x, 0, z, 0.32, 0.9, { s: 1 }); P.weeds(-88, -36, -28, -6, 60, rnd);
  for (const [x, z, f] of BLOCKS) { P.floor(0xa7a294, x, z + f * 8.6, 47, 2.4, 1.8, 'stone'); P.floor(0xa7a294, x > 0 ? 25 : -25, z + f * 8.6, 3, 2.4, 1.8, 'stone'); for (let k = 0; k < 9; k++) P.bushes(x - 20 + k * 5, x - 18 + k * 5, z - f * 7.6, z - f * 8.4, 1, rnd); }
  for (const s of [-1, 1]) { P.floor(0x66714a, 50, s * 11, 46, 9, 1.5, 'stone'); for (let k = 0; k < 4; k++) { const x = 32 + k * 11, z = s * 11; for (const u of [0, 8]) P.pipe(0x8b9297, 0.05, [x + u, 0, z], [x + u, 2.2, z]).box(0x8b9297, x + u, 2.1, z, 0.06, 0.06, 1.6, { m: 'metal' }).solid(x + u, 1.1, z, 0.16, 2.2, 0.16); for (const v of [-0.7, 0.7]) laundry(P, [x, z + v], [x + 8, z + v], 2.08, rnd, 0.2); } }
  for (const z of [20, 27, 34, 41, 56, 63]) { P.box(0x7a5b3c, -83, 0.14, z, 10, 0.28, 4.4, {}).box(0x4a3a2a, -83, 0.24, z, 9.6, 0.12, 4, { m: 'stone' }); for (let k = 0; k < 14; k++) P.box([0x57834f, 0x6f8a3a, 0xb5452f][(k * 5 + z) % 3], -87.2 + (k % 7) * 1.4, 0.5, z - 0.9 + (k > 6 ? 1.8 : 0), 0.4, 0.3 + rnd() * 0.5, 0.4, { r: [0.2, k, 0.2] }); }
  // 手押しポンプと、水をくむ列のバケツ・焼けた車・掲示板
  P.block(0x8b8d88, 13, 0, 12, 2, 0.3, 2, { m: 'stone' }).pipe(0x3f5a4a, 0.14, [13, 0.3, 12], [13, 1.5, 12]).pipe(0x3f5a4a, 0.06, [13, 1.2, 12], [13, 1, 12.8]).pipe(0x3f5a4a, 0.04, [13, 1.5, 12], [13, 1.8, 11]); for (let k = 0; k < 8; k++) P.drum([0x2f68a8, 0xb5452f, 0xd8a83a, 0xc6cacc][k % 4], 13 + Math.sin(k) * 0.2, 0, 14 + k * 0.7, 0.2, 0.36, { m: 'plain' });
  P.car(0x3a332c, -14, 58, 'z').car(0x6d6951, -14, -62, 'z').car(0x7d3b34, 13, -44, 'z'); tyre(P, -12, 0, 61.4, 3); P.block(0x7a5b3c, -9.5, 0, 9, 0.14, 2.2, 3, {}); for (let k = 0; k < 8; k++) P.box([0xf0ece4, 0xe0c67a, 0xd9d4c4][k % 3], -9.4, 0.9 + (k % 2) * 0.8, 7.9 + (k >> 1) * 0.72, 0.04, 0.6, 0.44, { r: [(k % 3) * 0.06, 0, 0] });
  drumFire(P, 9, -9); drumFire(P, -10, 13); drumFire(P, 22, 48); for (const [x, z] of [[-20, 48], [20, -47], [22, 14], [-22, -80]]) P.tree('leaf', x, z, 7 + rnd() * 3, 1400 + Math.round(x + z)); P.weeds(-90, -8, 40, 60, 90, rnd).weeds(24, 78, -52, -40, 70, rnd).weeds(24, 78, 44, 56, 70, rnd);
  P.sign('ひだまり団地', 'HIDAMARI ESTATE', 0, 5.6, 87.2, 6.4, 0, '#35556b').sign('ひだまり団地', 'HIDAMARI ESTATE', 0, 5.6, -87.2, 6.4, Math.PI, '#35556b'); for (const z of [87, -87]) for (const s of [-1, 1]) P.pipe(0x6d767e, 0.12, [s * 3.4, 0, z], [s * 3.4, 6.6, z]);
}
