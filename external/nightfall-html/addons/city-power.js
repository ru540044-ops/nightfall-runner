// 第4発電所: 冷却塔 2 基・煙突・タービン建屋・変電所（配置だけ。純ロジック）
import { seeded } from './city-parts.js';
import { lattice, round } from './city-kit.js';

function tallCooling(P, x, z, R, H) {   // 冷却塔。真ん中がくびれた形
  const n = 26, r = (t) => R * (0.62 + 0.38 * Math.pow(Math.abs(t - 0.72) / 0.72, 1.7)); for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, w = (r(a) + r(b)) / 2; P.drum(k % 2 ? 0x908f87 : 0x8b8a82, x, H * a, z, w, H / n + 0.05, { m: 'stone' }); }
  P.drum(0x2f3338, x, H, z, r(1) * 0.93, 0.1, { m: 'plain' }).drum(0x75746d, x, H - 0.9, z, r(1) + 0.25, 0.9, { m: 'stone' }); for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.2832; P.box(0x3a3f44, x + Math.cos(a) * R * 1.0, 1.8, z + Math.sin(a) * R * 1.0, 3, 3.6, 0.5, { r: [0, 1.5708 - a, 0] }); }
  round(P, x, 0, z, R * 0.98, H * 0.3); round(P, x, H * 0.3, z, R * 0.72, H * 0.7);
}
export function power(P) {
  const rnd = seeded(2707), X = 1452, Z = 143; P.floor(0x666a6d, X, Z, 238, 258, 1).floor(0x54585c, X, 60, 236, 10, 2.2).floor(0x54585c, 1452, Z, 10, 256, 2);
  tallCooling(P, 1388, 208, 25, 62); tallCooling(P, 1448, 222, 25, 62);
  // 煙突（はしごで上まで。73 m）
  for (let k = 0; k < 9; k++) P.drum(k % 2 && k > 4 ? 0xb5392e : 0xd4d0c4, 1540, k * 8, 230, 3.6 - k * 0.16, 8.05, { m: 'stone' }); P.solid(1540, 36, 230, 4.6, 72, 4.6); P.drum(0x3f474e, 1540, 72, 230, 3.4, 0.4); P.solid(1540, 72.1, 230, 5.6, 0.6, 5.6).ladder(1542.9, 230, 1, 0, 72.4); for (const y of [48, 71]) for (const s of [-1, 1]) P.box(0xff6a4a, 1540 + s * 3.2, y, 230 - 1.5, 0.4, 0.5, 0.4, { m: 'red' });
  // タービン建屋と管理棟
  P.tower(0x9aa3a6, 1530, 130, 60, 22, 84, { rnd, pitch: 5, fl: 7 }); for (const s of [-1, 1]) P.box(0x35607a, 1530 + s * 30.1, 19, 130, 0.2, 2.4, 84, {}); P.ladder(1499.7, 150, -1, 0, 22); for (let k = 0; k < 5; k++) P.drum(0x8c9396, 1530, 22, 100 + k * 15, 3, 2.4, { s: 1 }); for (const z of [105, 130, 155]) P.pipe(0xb4babd, 1.3, [1500, 9, z], [1476, 9, z]).pipe(0xb4babd, 1.3, [1476, 9, z], [1476, 9, 190]);
  for (let z = 96; z < 190; z += 13) for (const x of [1472, 1480]) P.pipe(0x59626a, 0.16, [x, 0, z], [x, 8, z]); P.tower(0xc4bfb0, 1420, 96, 40, 11, 18, { rnd }); P.ladder(1420, 105.3, 0, 1, 11); P.sign('第4発電所', 'POWER PLANT', 1452, 12.6, 21, 18, Math.PI, '#8a6a1d'); for (const s of [-1, 1]) P.pipe(0x4b525a, 0.26, [1452 + s * 8.4, 0, 21.3], [1452 + s * 8.4, 15, 21.3]).solid(1452 + s * 8.4, 7, 21.3, 0.5, 14, 0.5);
  // 変電所: 変圧器・がいし・電線
  P.fence(1340, 90, 1390, 90, 2.6).fence(1340, 170, 1390, 170, 2.6).fence(1340, 90, 1340, 170, 2.6).fence(1390, 90, 1390, 120, 2.6).fence(1390, 132, 1390, 170, 2.6);
  for (let k = 0; k < 12; k++) { const x = 1350 + (k % 3) * 14, z = 101 + Math.floor(k / 3) * 18; P.block(0x7d8a90, x, 0.3, z, 4, 3, 3, { m: 'metal' }).box(0x8b8d88, x, 0.15, z, 5.4, 0.3, 4.4, { m: 'stone' }); for (let q = -3; q <= 3; q++) P.box(0x6a767c, x + q * 0.5, 1.7, z + 1.7, 0.14, 2.4, 0.5, { m: 'metal' }); for (const s of [-1, 0, 1]) { P.pipe(0x8a5a3a, 0.16, [x + s * 1.2, 3.3, z], [x + s * 1.2, 4.7, z], 'plain'); for (let q = 0; q < 3; q++) P.drum(0xa0694a, x + s * 1.2, 3.5 + q * 0.4, z, 0.3, 0.12, { m: 'plain' }); } }
  for (const z of [96, 132, 166]) { for (const x of [1344, 1386]) P.pipe(0x59626a, 0.2, [x, 0, z], [x, 9, z]); P.box(0x59626a, 1365, 9, z, 43, 0.4, 0.4, { m: 'metal' }); } for (const x of [1349, 1363, 1377]) P.pipe(0x2f3338, 0.03, [x, 8.8, 96], [x, 8.8, 166], 'plain');
  const T = [[1352, 62], [1410, 40], [1470, 40], [1530, 40]]; T.forEach(([x, z], k) => { lattice(P, x, z, 5, 30, 0x7b8388, 0.2); for (const y of [20, 25]) P.box(0x7b8388, x, y, z, 1, 0.3, 11, { m: 'metal' }); P.solid(x, 3, z, 4, 6, 4); if (k) for (const y of [19.4, 24.4]) for (const s of [-5, 5]) { const [a, b] = T[k - 1], m = [(a + x) / 2, y - 2.4, (b + z) / 2 + s]; P.pipe(0x23272b, 0.035, [a, y, b + s], m, 'plain').pipe(0x23272b, 0.035, m, [x, y, z + s], 'plain'); } });
  // 燃料タンク・配管・車
  for (const [x, z] of [[1552, 60], [1552, 80]]) { P.drum(0xc6cacc, x, 0, z, 8, 9).drum(0xb4babd, x, 9, z, 5, 0.8); round(P, x, 0, z, 8, 9); P.solid(x, 9.4, z, 7, 0.8, 7); P.drum(0xd8a83a, x, 4.6, z, 8.06, 0.5, { m: 'plain' }); } P.ladder(1543.2, 60, -1, 0, 9).pipe(0x8b9297, 0.3, [1544, 0.8, 70], [1500, 0.8, 70]);
  for (let k = 0; k < 8; k++) P.car([0xd8a83a, 0x8c8a82, 0x39566a, 0x2e3033][k % 4], 1396 + k * 6, 76 + rnd(), 'z'); P.truck(0xd8a83a, 1466, 120, 'z', 0x59655a); for (let x = 1346; x < 1570; x += 42) P.lamp(x, 53, 9, 0, 1); for (let k = 0; k < 14; k++) P.block(0xd8a83a, 1482 + (k % 7) * 1.2, Math.floor(k / 7) * 1.1, 200, 0.9, 1.1, 0.9, { m: 'metal' });
  P.weeds(1336, 1568, 16, 34, 130, rnd).weeds(1336, 1568, 238, 270, 220, rnd).weeds(1336, 1380, 172, 186, 50, rnd).bushes(1336, 1568, 262, 270, 50, rnd); for (let k = 0; k < 10; k++) P.tree('pine', 1342 + k * 24, 264, 9 + rnd() * 4, 1900 + k);
  P.crate(1541.4, 72.4, 231, 3).crate(1512, 22, 160, 2).crate(1412, 11, 96, 2).crate(1552, 9.8, 60, 1).crate(1384, 0, 126, 1);
}
