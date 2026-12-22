// ベイサイド・タワー（タワーマンション 3 棟と店）と、湖畔の別荘地（山小屋 9 軒・桟橋・湖）の建物。位置は集落の中心から
import { CABINS, TOWERS } from './site-list2.js';
import { boat, gable, heli, ringLine } from './city-kit.js';
import { bollard, fountain, salon } from './site-rich.js';
import { HC, bed, chandelier, counter, facing, hedge, lounger, palm, parasol, pendant, plant, pool, rug, sofa, table, walls } from './city-room.js';

/** タワーマンション 1 棟: 入れるロビー・エレベーター・屋上のプール。f = 入口の向き */
export function condo(P, x, z, H, c, name, f, k, rnd) {
  const L = 5.2, w = 24, S = { m: 'stone', s: 1 }, G = { m: 'glass', s: 1 }, n = Math.round((H - L) / 3.45), fl = (H - L) / n;
  P.floor(HC.stone, x, z, 32, 32, 2.6, 'stone').box(0xc9c2b2, x, 0.12, z, 27, 0.24, 27, S);
  // ロビー
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(0x3b3a38, x + a * 11.6, L / 2, z + b * 11.6, 1.6, L, 1.6, S); P.box(0x57483a, x, L / 2, z - f * 9.2, 12, L, 4.6, S);
  for (const s of [-1, 1]) { P.box(0x9fc0c9, x + s * 11.8, L / 2, z, 0.1, L, 21, G).box(0x9fc0c9, x + s * 6.6, L / 2, z + f * 11.8, 8.6, L, 0.1, G).box(HC.gold, x + s * 2.3, L / 2, z + f * 11.8, 0.16, L, 0.24, {}); P.box(0x9fc0c9, x + s * 8.6, L / 2, z - f * 11.8, 5, L, 0.1, G); }
  rug(P, x, 0.24, z + f * 5, 5, 11, 0x5c1f26); chandelier(P, x, L, z + f * 3, 1.7); const F = f > 0 ? 'z+' : 'z-'; counter(P, x - 6, 0.24, z - f * 3.4, F, 4.2, 0x3a2f28, HC.gold); for (const s of [-1, 1]) { sofa(P, x + s * 8, 0.24, z + f * 6.4, s > 0 ? 'x-' : 'x+', 2.8, 0xd8d2c4); table(P, x + s * 6.2, 0.24, z + f * 6.4, 0.8, 1.4, 0x3a3d40, 0.4); plant(P, x + s * 9.8, 0.24, z + f * 10, 2.2); plant(P, x + s * 3.2, 0.24, z + f * 13, 1.7); }
  P.box(0x1f2326, x + 8.6, 2.4, z - f * 5.4, 3.4, 4.3, 0.3, { m: 'metal', s: 1 }).box(HC.gold, x + 8.6, 4.7, z - f * 5.2, 3.4, 0.16, 0.1, {}); P.lift([x + 8.6, 0.24, z - f * 3.2], [x + 8.6, H + 0.2, z - f * 3.2], ['ロビー', '屋上']); P.sign(name, 'BAYSIDE TOWERS', x, L + 1.3, z + f * 12.7, 9, f > 0 ? 0 : Math.PI, '#1b2c3a');
  // 上の階: 1 階ごとの床の線・ガラス・灯りのついた部屋・ベランダ
  P.box(c, x, (H + L) / 2, z, w, H - L, w, { m: 'stone' }).solid(x, (H + L) / 2, z, w, H - L, w); for (const s of [-1, 1]) for (const u of [-6.2, 6.2]) P.box(0x4d6470, x + u, (H + L) / 2, z + s * (w / 2 + 0.03), 9.6, H - L - 0.6, 0.12, { m: 'glass' }).box(0x4d6470, x + s * (w / 2 + 0.03), (H + L) / 2, z + u, 0.12, H - L - 0.6, 9.6, { m: 'glass' });
  for (let q = 0; q < n; q++) {
    const y = L + q * fl; P.box(q % 6 ? 0xecebe4 : 0x8d8a82, x, y + 0.12, z, w + 1, 0.3, w + 1, { m: 'stone' }); const b = q % 2 ? 1 : -1; for (const s of [-1, 1]) P.box(0xb4d0d6, x + b * 6.2, y + 0.75, z + s * (w / 2 + 1.35), 9.6, 1, 0.05, { m: 'glass' }).box(0xe2e0d8, x + b * 6.2, y + 0.16, z + s * (w / 2 + 0.7), 9.8, 0.2, 1.5, { m: 'stone' });
    for (let g = 0; g < 5; g++) if (rnd() < 0.62) { const s = rnd() < 0.5 ? -1 : 1, u = (rnd() < 0.5 ? -1 : 1) * 6.2 + (rnd() - 0.5) * 6; if (g % 2) P.box(0xffe2b4, x + u, y + 1.75, z + s * (w / 2 + 0.1), 2.6, 2.3, 0.08, { m: 'lit' }); else P.box(0xffe2b4, x + s * (w / 2 + 0.1), y + 1.75, z + u, 0.08, 2.3, 2.6, { m: 'lit' }); }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(0x6d675d, x + a * (w / 2 + 0.2), (H + L) / 2, z + b * (w / 2 + 0.2), 0.9, H - L, 0.9, { m: 'stone' });
  // 屋上
  const y = H + 0.2; P.box(0xb9b3a6, x, H, z, w + 1.4, 0.4, w + 1.4, S); for (const s of [-1, 1]) P.box(0xb4d0d6, x + s * (w / 2 + 0.5), y + 0.6, z, 0.08, 1.2, w + 1, G).box(0xb4d0d6, x, y + 0.6, z + s * (w / 2 + 0.5), w + 1, 1.2, 0.08, G);
  P.box(0xe7e4dc, x + 8.6, y + 1.5, z - f * 6.4, 4, 3, 3.4, S).box(0xffedcf, x + 8.6, y + 2.5, z - f * 4.66, 2.4, 0.2, 0.06, { m: 'beacon' }).box(0xff5a3a, x + 8.6, y + 3.3, z - f * 6.4, 0.4, 0.5, 0.4, { m: 'red' });
  if (k) { pool(P, x - 3.4, y, z + f * 4.6, 13, 7); for (let q = 0; q < 4; q++) lounger(P, x - 8 + q * 3, y, z - f * 1.6, F); for (const u of [-6.5, -0.5]) parasol(P, x + u, y, z - f * 1.4, 0xe9dcc0); } else { ringLine(P, 0xf0d060, x - 3, z + 3 * f, 5.4, 26, 0.3, y + 0.03); heli(P, x - 3, z + f * 4, 0x24384a, 0, y); }
  counter(P, x - 7, y, z - f * 9.4, F, 5, 0x3a2f28, 0xefece4); for (const u of [-9.4, -4.6]) P.pipe(HC.wood, 0.08, [x + u, y, z - f * 8.4], [x + u, y + 2.7, z - f * 8.4], 'plain'); P.box(HC.wood, x - 7, y + 2.8, z - f * 9.4, 6, 0.1, 3, {}); for (let q = 0; q < 3; q++) pendant(P, x - 9 + q * 2, y + 2.75, z - f * 9, 0.6, 0.26);
  for (const s of [-1, 1]) { palm(P, x + s * 10.4, z + f * 10.4, 4, y); plant(P, x + s * 11, y, z, 1.8); } P.crate(x + 2, y, z - f * 9.6, 1);
}
export function bayside(P, rnd) {
  P.floor(HC.stone, 0, 0, 24, 24, 1.7, 'stone'); fountain(P, 14, -14, 3);
  TOWERS.forEach(([x, z, h, c, n], k) => condo(P, x, z, h, c, n, z > 0 ? -1 : 1, k, rnd));
  P.floor(HC.stone, -50, -36.4, 42, 5, 2.6, 'stone'); salon(P, -60.2, -46, 19, 15, 'ベイ・ブティック', 'BAY BOUTIQUE', 0x23303a); salon(P, -39.8, -46, 19, 15, 'グラン・マルシェ', 'GRAND MARCHE', 0x3a2c23);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { palm(P, s * 8.6, -66 + k * 33 + (k === 2 ? 16 : 0), 7.4); palm(P, -70 + k * 35 + (k === 2 ? 17 : 0), s * 8.6, 6.8); } for (const s of [-1, 1]) for (const b of [-1, 1]) { hedge(P, s * 20, b * 13, 10, 1.2, 0.8); hedge(P, s * 14.5, b * 19, 1.2, 10, 0.8); }
  pool(P, -14, 0, 66, 10, 14); for (let k = 0; k < 4; k++) lounger(P, -21.4, 0.02, 61 + k * 3, 'x+'); parasol(P, -22, 0, 62.4); parasol(P, -22, 0, 68.4); for (let k = 0; k < 6; k++) P.car([0x8c1f24, 0x23272b, 0xe7e6e0, 0x2f4a63, 0xc9a24a, 0x3f5a45][k], 67 + (k % 2) * 5.4, [-17, -9, 10][k >> 1], 'z', { len: 4.6 });
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) bollard(P, s * 3.6, -73 + k * 21, 0.8);
}
/** 木とガラスの山小屋。f = 正面の向き */
export function lodge(P, x, z, f, k, rnd) {
  const c = [0x8a5f3c, 0x74502f, 0x96704a][k % 3], F = f > 0 ? 'z+' : 'z-', S = { m: 'stone', s: 1 }, z1 = z + f * 4.4, y = 0.5;
  P.block(0x5f4730, x, 0, z, 14, 0.5, 15.4, {}); for (let q = 0; q < 13; q++) P.box(q % 2 ? 0x8a6a48 : 0x7d5f40, x, 0.52, z + f * (4.9 + q * 0.22), 13.8, 0.04, 0.2, {}); P.block(0x5f4730, x, 0, z + f * 8, 3, 0.25, 0.8, {});
  P.box(c, x, y + 1.4, z - f * 6, 11, 2.8, 0.3, { s: 1 }); for (const s of [-1, 1]) { P.box(c, x + s * 5.4, y + 1.4, z - f * 0.8, 0.3, 2.8, 10.6, { s: 1 }); for (let q = 0; q < 5; q++) P.pipe(q % 2 ? c : 0x5f4730, 0.16, [x + s * 5.62, y + 0.3 + q * 0.56, z - f * 6.3], [x + s * 5.62, y + 0.3 + q * 0.56, z + f * 4.8], 'plain'); P.box(0x9fc0c9, x + s * 3.3, y + 1.4, z1, 4.2, 2.8, 0.08, { m: 'glass', s: 1 }).box(0x5f4730, x + s * 1.2, y + 1.4, z1, 0.2, 2.8, 0.26, {}); }
  for (let q = 0; q < 5; q++) { const w = 10.6 * (1 - (q + 0.5) / 5); P.box(0x9fc0c9, x, y + 3.1 + q * 0.72, z1, w, 0.68, 0.08, { m: q < 2 ? 'lit' : 'glass' }).box(c, x, y + 3.1 + q * 0.72, z - f * 6, w, 0.74, 0.26, {}); } P.box(0x5f4730, x, y + 2.8, z1, 11, 0.2, 0.3, {});
  gable(P, 0x3d4247, x, y + 2.8, z - f * 0.2, 11.6, 13.4, 3.8, 'z', 'stone'); for (const [w, h] of [[10.4, 0.9], [7, 1.2], [3.4, 1.4]]) P.solid(x, y + 2.9 + (10.4 - w) * 0.34 + h / 2, z - f * 0.2, w, h, 13.4);
  P.block(0x77736a, x + 6.2, 0, z - f * 2.4, 1.3, 8.4, 1.6, { m: 'stone' }).box(0x4a4742, x + 6.2, 8.5, z - f * 2.4, 1.6, 0.24, 1.9, { m: 'stone' });
  P.box(0xb08a5e, x, y + 0.02, z - f * 0.8, 10.6, 0.04, 10.4, {}); P.box(0x77736a, x + 4.7, y + 1.1, z - f * 2.4, 1.1, 2.2, 2.4, { m: 'stone', s: 1 }).box(0xff8a3a, x + 4.1, y + 0.55, z - f * 2.4, 0.2, 0.7, 1.2, { m: 'red' }); rug(P, x + 1.6, y + 0.04, z - f * 2.4, 3, 3.4, [0x8a3a35, 0x3d5a70, 0x55684a][k % 3]); sofa(P, x + 0.2, y, z - f * 2.4, 'x+', 2.4, 0xcfc4ae); bed(P, x - 3.6, y, z - f * 4.4, F, 1.8, [0x8a3a35, 0x3d5a70, 0x55684a][k % 3]); table(P, x - 3.3, y, z + f * 1.6, 1.4, 1, HC.wood, 0.74, 2); pendant(P, x - 3.3, y + 3, z + f * 1.6, 0.9); pendant(P, x + 1.6, y + 3, z - f * 2.4, 0.7);
  for (const s of [-1, 1]) P.box(0xffe3b0, x + s * 1.2, y + 2.3, z1 + f * 0.24, 0.18, 0.3, 0.18, { m: 'beacon' }); table(P, x + 4.4, y, z + f * 6.2, 1, 0.7, HC.wood, 0.5); lounger(P, x + 2.6, y, z + f * 6, F, 0xb08a5e); for (let q = 0; q < 12; q++) P.pipe(q % 2 ? 0x6d5136 : 0x8a6a48, 0.13, [x - 6.3, 0.63 + Math.floor(q / 4) * 0.26, z - f * (0.4 + (q % 4) * 0.27)], [x - 5.7, 0.63 + Math.floor(q / 4) * 0.26, z - f * (0.4 + (q % 4) * 0.27)], 'plain');
  P.tree('pine', x + (rnd() < 0.5 ? -9 : 9.4), z - f * 6.5, 10 + rnd() * 4, 700 + k * 19);
}
export function lakeside(P, rnd) {
  P.floor(HC.lawn, 0, 0, 188, 178, 1.3, 'stone'); CABINS.forEach(([x, z], k) => lodge(P, x, z, z > 0 ? -1 : 1, k, rnd)); for (const [x, z] of [[49, -49], [-49, 52]]) P.floor(0x9a8a68, x, z, 78, 3.4, 2, 'stone');
  // 湖と桟橋
  P.box(0x2f7f96, 50, 0.07, 46, 70, 0.06, 58, { m: 'water' }).box(0x2f7f96, 50, 0.066, 46, 60, 0.055, 65, { m: 'water' }).box(0x2f7f96, 50, 0.062, 46, 75, 0.05, 44, { m: 'water' });
  for (let k = 0; k < 84; k++) { const a = (k / 84) * 6.2832, q = (v) => Math.sign(v) * Math.abs(v) ** 0.55, s = 0.7 + rnd() * 1.1; P.box([0x8b8d88, 0x77736a, 0x9d9a90][k % 3], 50 + q(Math.cos(a)) * 37, 0.2, 46 + q(Math.sin(a)) * 32, s * 1.4, s * 0.8, s, { m: 'stone', r: [rnd(), rnd() * 3, rnd()] }); }
  P.box(0x7d5f40, 27, 0.5, 46, 30, 0.16, 3, { s: 1 }); for (let k = 0; k < 11; k++) for (const s of [-1, 1]) P.pipe(0x5f4730, 0.12, [13 + k * 2.8, 0, 46 + s * 1.5], [13 + k * 2.8, k % 2 ? 0.6 : 1.4, 46 + s * 1.5], 'plain'); P.block(0x7d5f40, 11.4, 0, 46, 1, 0.28, 3, {}); P.block(0x7d5f40, 45.4, 0, 46, 7, 0.58, 7, {});
  for (const a of [-3, 3]) for (const b of [-3, 3]) P.pipe(0xe9e5db, 0.12, [45.4 + a, 0.5, 46 + b], [45.4 + a, 3.4, 46 + b], 'plain'); gable(P, 0x35596a, 45.4, 3.4, 46, 7.6, 7.6, 1.8, 'x', 'stone'); pendant(P, 45.4, 4.4, 46, 1.1, 0.5); table(P, 45.4, 0.58, 46, 1.6, 1.6, HC.wood, 0.74, 4);
  boat(P, 33, 52, 7, 2.6, 0x8c1f24, 0); boat(P, 39, 39, 8, 2.8, 0x35596a, 1); boat(P, 66, 62, 7, 2.6, 0xe7e6e0, 0); P.block(0x8a8776, 66, 0, 34, 9, 0.5, 7, { m: 'stone' }); P.tree('leaf', 66, 34, 8, 811).crate(68.4, 0.5, 35, 2); P.weeds(14, 24, 16, 34, 60, rnd).weeds(76, 87, 56, 78, 60, rnd);
  // 本館（店・食事・手当て）
  const x = -32, z = -62; P.box(0xb08a5e, x, 0.15, z, 26, 0.3, 16, { s: 1 }); walls(P, x - 12.4, x + 12.4, z - 7.4, z + 7.4, 0.3, 3.4, 0x74502f, [['s', x, 4, 2.9], ['s', x - 8, 5, 0], ['s', x + 8, 5, 0]]); for (const s of [-1, 1]) P.box(0x9fc0c9, x + s * 8, 2, z + 7.4, 5, 3.4, 0.08, { m: 'glass', s: 1 }); gable(P, 0x3d4247, x, 3.7, z, 26, 16, 4.4, 'x', 'stone'); for (const [d, h, y] of [[15, 1, 3.8], [10, 1.4, 4.8], [5, 1.8, 6.2]]) P.solid(x, y + h / 2, z, 26, h, d); for (const s of [-1, 1]) for (let q = 0; q < 5; q++) P.box(0x8a5f3c, x + s * 12.4, 4.1 + q * 0.86, z, 0.3, 0.88, 14.6 * (1 - (q + 0.5) / 5), {});
  P.sign('湖畔の本館', 'LAKESIDE LODGE', x, 4.9, z + 8.7, 7, 0, '#2c3a2a'); for (const u of [-7, 0, 7]) { counter(P, x + u, 0.3, z + 0.4, 'z+', 4.4, 0x5f4730, 0xb08a5e); pendant(P, x + u, 3.7, z + 0.6, 0.9); } for (const s of [-1, 1]) { table(P, x + s * 8.4, 0.3, z + 4.4, 1.6, 1, HC.wood, 0.74, 4); const b = facing(P, x + s * 6, 0.3, z - 6.9, 'z+'); for (let q = 0; q < 12; q++) b([0x7a2f2a, 0xc9a24a, 0x35563a, 0xd8dde0][q % 4], -2.6 + q * 0.47, 1 + (q % 2) * 0.7, 0, 0.3, 0.4, 0.3, {}); }
  for (let k = 0; k < 16; k++) { const a = k < 8 ? [-88 + k * 10.5, -84] : [-88, -76 + (k - 8) * 20]; if (Math.abs(a[1]) > 8 && Math.abs(a[0]) > 8) P.tree('pine', a[0], a[1], 10 + rnd() * 5, 900 + k * 7); } for (let k = 0; k < 9; k++) for (const s of [-1, 1]) bollard(P, s * 3.6, -84 + k * 21, 0.7);
  P.floor(0x9a8a68, -32, -30, 4, 50, 1.9, 'stone').floor(0x9a8a68, 10, 46, 7, 3.4, 2, 'stone');
}
