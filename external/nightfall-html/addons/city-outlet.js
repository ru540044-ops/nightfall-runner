// 青空アウトレット: 小さな家の形の店が並ぶ、屋根のないモール。まん中に時計塔（配置だけ。純ロジック）
import { seeded, shift } from './city-parts.js';
import { gable, stairs } from './city-kit.js';
import { counter, lounger, palm, parasol, plant, shelf, table, walls } from './city-room.js';
import { GOODS_C, island, mannequin, parking, rack } from './city-shops.js';
import { fountain } from './site-rich.js';

const WALLS = [0xe8dcc4, 0xd9a78c, 0xa9c1b8, 0xe3c98c, 0xb8bccf, 0xd8c2c6], TILES = [0x8a4a38, 0x4f5f6a, 0x6d4a3a, 0x5a6b52];
/** 店 1 軒（正面 = f の向き 'x+' か 'x-'）。中に入れる */
function boutique(P, x, z, f, k, rnd) {
  const s = f === 'x+' ? 1 : -1, w = 13, d = 15, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, c = WALLS[k % 6], fx = s > 0 ? x1 : x0, y = 0.1; P.floor(0xbfa983, x, z, w, d, 3, 'stone');
  walls(P, x0, x1, z0, z1, 0, 4.6, c, [[s > 0 ? 'e' : 'w', z, 4, 3.2]]); P.block(0x7d766a, x, 4.6, z, w + 0.4, 0.24, d + 0.4, { m: 'stone' }); gable(P, TILES[k % 4], x, 4.8, z, w + 0.6, d + 0.6, 3, 'z', 'metal'); for (const e of [z0, z1]) for (let q = 0; q < 4; q++) P.box(c, x, 5.2 + q * 0.7, e, (w - 1) * (1 - (q + 0.4) / 4.2), 0.72, 0.24, { m: 'stone' });
  for (const u of [-4.8, 4.8]) { P.box(0xffe3b0, fx + s * 0.1, 1.8, z + u, 0.1, 2.4, 3.6, { m: 'lit' }).block(0x7a5b3c, fx + s * 0.6, 0, z + u, 1, 0.36, 3.6, {}); mannequin(P, fx + s * 0.6, 0.36, z + u, GOODS_C[(k + (u > 0 ? 2 : 0)) % 7], k); }
  P.box(GOODS_C[k % 5], fx + s * 1.1, 3.5, z, 2.3, 0.08, d - 1, { r: [0, 0, -s * 0.24] }).box(0xf0ece4, fx + s * 0.16, 4.1, z, 0.12, 0.7, 6.4, {}).box(GOODS_C[(k + 2) % 7], fx + s * 0.24, 4.1, z, 0.06, 0.34, 3 + (k % 3), {}); P.box(0xffedc8, x, 4.5, z, 0.6, 0.08, 7, { m: 'beacon' });
  counter(P, x - s * 4.4, y, z - 3.4, f, 2.6); shelf(P, x - s * 5.8, y, z + 2.6, f, 5, GOODS_C, rnd); if (k % 2) { rack(P, x, y, z - 5.6, rnd, 4); rack(P, x, y, z + 5.6, rnd, 4); island(P, x + s * 0.6, y, z + 1.6, rnd); } else { shelf(P, x, y, z + 7, 'z-', 5, GOODS_C, rnd); island(P, x, y, z - 5, rnd); island(P, x + s, y, z + 2, rnd); }
}
export function outlet(W) {
  const P = shift(W, 1536, 1586), rnd = seeded(5209); P.floor(0x77797a, 0, 0, 214, 180, 1).floor(0xc8b491, -22, 0, 132, 152, 2, 'stone'); for (let k = 0; k < 9; k++) P.floor(0xd9c7a4, -22, -68 + k * 17, 12, 1.2, 3, 'stone');
  let n = 0; for (const [x, f] of [[-74, 'x+'], [-40, 'x-'], [-4, 'x+'], [30, 'x-']]) for (const z of [-62, -44, -26, 26, 44, 62]) boutique(P, x, z, f, n++, rnd);
  // 時計塔（外のはしごで上がれる）
  const X = -22, T = 24; P.block(0xd8cfbb, X, 0, 0, 9, 0.4, 9, { m: 'stone' }); walls(P, X - 3.6, X + 3.6, -3.6, 3.6, 0.4, T, 0xe3d3b4, [['s', 0, 2, 2.6]], 0.4); P.ladder(X + 4.25, 0, 1, 0, T + 0.4); P.block(0xb9ae94, X, T + 0.2, 0, 8.4, 0.24, 8.4, { m: 'stone' }); for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { P.pipe(0xf4f0e4, 1.7, [X + a * 3.8, 20, b * 3.8], [X + a * 3.95, 20, b * 3.95], 'beacon').box(0x23272b, X + a * 4 + b * 0.02, 20.5, b * 4, a ? 0.06 : 0.16, 1.2, a ? 0.16 : 0.06, {}).box(0x23272b, X + a * 4 + (b ? 0.4 : 0), 20, b * 4 + (a ? 0.4 : 0), a ? 0.06 : 0.9, 0.16, a ? 0.9 : 0.06, {}); for (const y of [6, 11, 16]) P.box(0x35505e, X + a * 3.84, y, b * 3.84, a ? 0.1 : 1.2, 2, a ? 1.2 : 0.1, { m: 'glass' }); }
  for (const a of [-3.6, 3.6]) for (const b of [-3.6, 3.6]) P.box(0xb9ae94, X + a, T + 2, b, 0.6, 3.4, 0.6, { m: 'stone', s: 1 }); for (let q = 0; q < 6; q++) P.box(0x4f6b62, X, T + 4 + q * 1.1, 0, 9 * (1 - q / 6), 1.12, 9 * (1 - q / 6), { m: 'metal' }); P.pipe(0xc9a24a, 0.08, [X, T + 10, 0], [X, T + 13.4, 0]).drum(0xc9a24a, X, T + 2, 0, 0.8, 1.1, { m: 'metal' });
  // 広場: 噴水・日よけの席・ヤシ・売店ワゴン
  for (const s of [-1, 1]) { fountain(P, X + s * 26, 0, 3); for (let k = 0; k < 4; k++) { const x = X + s * (12 + (k % 2) * 5), z = k < 2 ? -8 : 8; parasol(P, x, 0.05, z, GOODS_C[k]); table(P, x, 0.05, z, 1.3, 1.3, 0xe7e2d4, 0.72, 2); } for (let k = 0; k < 5; k++) palm(P, X + s * 9, -64 + k * 32 + (k === 2 ? 14 : 0), 7); lounger(P, X + s * 36, 0.05, 6, 'z-'); }
  for (const [x, z, c] of [[-22, -34, 0xb5452f], [-22, 36, 0x3f6f86]]) { P.block(c, x, 0.5, z, 3, 1.1, 1.6, { m: 'metal' }).box(0xf0ece4, x, 2.6, z, 3.8, 0.1, 2.6, {}).box(c, x, 2.76, z, 3.8, 0.14, 0.9, {}); for (const a of [-1.4, 1.4]) { P.pipe(0x8b9297, 0.04, [x + a, 1.6, z + 0.7], [x + a, 2.6, z + 0.7]).pipe(0x23272b, 0.4, [x + a, 0.4, z + 0.85], [x + a, 0.4, z + 0.95], 'plain'); } }
  for (const x of [-57, 13]) for (let k = 0; k < 8; k++) { if (k === 3 || k === 4) continue; plant(P, x - 5, 0.06, -62 + k * 17.7, 1.8, 0x9a5a40); P.block(0x7a5b3c, x + 5, 0.06, -62 + k * 17.7, 0.7, 0.46, 2.4, {}); }
  // 旗のついたひも、入口の門、東の駐車場
  for (let k = 0; k < 6; k++) { const z = -62 + k * 24.8; for (const x of [-57, 13]) { P.pipe(0x6d6056, 0.02, [x - 10, 5, z], [x, 4.3, z], 'plain').pipe(0x6d6056, 0.02, [x, 4.3, z], [x + 10, 5, z], 'plain'); for (let q = 0; q < 9; q++) P.box(GOODS_C[(q + k) % 7], x - 8 + q * 2, 4.2 + Math.abs(q - 4) * 0.13, z, 0.5, 0.5, 0.03, { r: [0, 0, 0.785] }); } }
  for (const s of [-1, 1]) P.block(0xe3d3b4, 48, 0, s * 9, 2.4, 8, 2.4, { m: 'stone' }).box(0x8a4a38, 48, 8.3, s * 9, 3, 0.6, 3, { m: 'metal' }); P.box(0xe3d3b4, 48, 7.2, 0, 1, 1.6, 16, { m: 'stone', s: 1 }).sign('青空アウトレット', 'BLUE SKY OUTLET', 48.7, 10.2, 0, 17, Math.PI / 2, '#2f6f9a').sign('青空アウトレット', 'BLUE SKY OUTLET', -22, 6.4, 79.6, 15, 0, '#2f6f9a'); for (const s of [-1, 1]) P.pipe(0x59626a, 0.14, [-22 + s * 6, 0, 79], [-22 + s * 6, 8, 79]);
  for (const z of [-66, -40, 40, 66]) parking(P, 56, z, 14, rnd, 0.5); P.truck(0xe7e2d4, 94, -8, 'z', 0x3f6f86); for (const z of [-54, -20, 20, 54]) P.lamp(78, z, 8, 1, 0); for (let k = 0; k < 9; k++) P.tree('leaf', 102, -76 + k * 19, 6.4 + rnd() * 2, 6200 + k); P.weeds(-104, -92, -86, 86, 80, rnd).weeds(52, 100, 74, 88, 70, rnd).bushes(-104, -94, -84, 84, 26, rnd);
  stairs(P, -98, 84, 'x+', 6, 0.36, 0.7, 2.6); P.block(0x9a9384, -89, 0, 84, 9, 2.16, 4, { m: 'stone' }); P.crate(X + 1.4, T + 0.44, 1.6, 3).crate(-88, 2.16, 84, 2).crate(-79, 0.09, -65.5, 1).crate(-6.2, 0.09, 43.4, 1).crate(32.2, 0.09, -44.6, 2).crate(66, 0, 0, 1);
}
