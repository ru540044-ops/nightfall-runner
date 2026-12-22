// 北西刑務所: 高い塀・監視塔・独房の棟・運動場（配置だけ。純ロジック）
import { seeded } from './city-parts.js';
import { guard, rectLine, ringLine, stairs, yard } from './city-kit.js';

export function prison(P) {
  const rnd = seeded(5903), x0 = -1896, x1 = -1702, z0 = -1562, z1 = -1376, X = -1799, Z = -1469; P.floor(0x6f6f69, -1800, -1469, 214, 206, 1).floor(0x5c5e60, X, Z, 190, 10, 2);
  yard(P, x0, x1, z0, z1, 8, 1, 0x9a9b95, [['w', Z, 11]]); yard(P, x0, x1, z0, z1, 0.6, 1.5, 0x7e7f7a, [['w', Z, 11]]); for (const z of [z0, z1]) for (const y of [8.3, 8.8]) P.pipe(0x9ba1a4, 0.04, [x0, y, z], [x1, y, z]); for (const x of [x0, x1]) for (const y of [8.3, 8.8]) P.pipe(0x9ba1a4, 0.04, [x, y, z0], [x, y, z1]);
  for (let k = 0; k < 24; k++) { for (const z of [z0, z1]) P.pipe(0x9ba1a4, 0.05, [x0 + k * 8.4, 8, z], [x0 + k * 8.4, 9.1, z]); }
  // 門と監視塔
  for (const s of [-1, 1]) P.block(0x85867f, x0, 0, Z + s * 8, 5, 10, 5, { m: 'stone' }).box(0xff6a4a, x0 - 2.6, 9, Z + s * 8, 0.2, 0.5, 0.5, { m: 'red' }); P.box(0x85867f, x0, 9, Z, 4, 2, 12, { m: 'stone', s: 1 }); P.sign('北西刑務所', 'NORTHWEST PRISON', x0 - 2.4, 9, Z, 11, -Math.PI / 2, '#3a3f44'); for (let k = 0; k < 9; k++) P.pipe(0x4b525a, 0.09, [x0 + 2, 0, Z - 5 + k * 0.62], [x0 + 2, 7.6, Z - 5 + k * 0.62]); P.solid(x0 + 2, 4, Z - 2.5, 0.3, 8, 5.4);
  guard(P, x0 + 6, z0 + 6, 12, 1, 0); guard(P, x1 - 6, z0 + 6, 12, -1, 0); guard(P, x1 - 6, z1 - 24, 12, -1, 0); guard(P, x0 + 6, z1 - 6, 12, 1, 0);
  // 独房の棟 2 つ（小さい窓）と、つなぐ渡り廊下
  for (const z of [-1528, -1488]) { P.box(0xa39d8d, -1770, 6, z, 96, 12, 17, { m: 'stone', s: 1 }).box(0x5b5f63, -1770, 12.1, z, 97, 0.5, 18, { m: 'concrete' }); for (const s of [-1, 1]) for (let f = 0; f < 3; f++) { P.box(0x8a8476, -1770, 3.7 + f * 3.8, z + s * 8.55, 96, 0.26, 0.2, { m: 'stone' }); for (let k = 0; k < 19; k++) P.box(0x23303a, -1815 + k * 5, 2.4 + f * 3.8, z + s * 8.53, 1, 0.8, 0.12, { m: rnd() < 0.1 ? 'lit' : 'glass' }); } }
  P.box(0xa39d8d, -1770, 5.4, -1508, 6, 3.6, 23, { m: 'stone', s: 1 }); P.ladder(-1721.7, -1488, 1, 0, 12.3).ladder(-1721.7, -1528, 1, 0, 12.3); P.solid(-1770, 12.2, -1528, 97, 0.3, 18).solid(-1770, 12.2, -1488, 97, 0.3, 18); for (let k = 0; k < 5; k++) P.block(0x8c9396, -1800 + k * 14, 12.35, -1530, 3.4, 1.6, 2.6, { m: 'metal' });
  // 事務棟
  P.tower(0xb4ad9b, -1858, -1512, 34, 11, 30, { rnd, pitch: 3.6 }); stairs(P, -1840.9, -1512, 'x+', 3, 0.3, 0.5, 5); P.box(0x4a3a2c, -1840.9, 1.9, -1512, 0.2, 2.6, 2.4, {}); P.ladder(-1858, -1496.6, 0, 1, 11);
  // 運動場: 金網の中のバスケットコート・ベンチ・ウェイト
  const C = [-1770, -1434]; P.floor(0x4f5a62, C[0], C[1], 44, 28, 2.2); rectLine(P, 0xe4e1d6, C[0], C[1], 34, 19, 0.16, 0.1); P.box(0xe4e1d6, C[0], 0.1, C[1], 0.16, 0.03, 19, {}); ringLine(P, 0xe4e1d6, C[0], C[1], 3, 16, 0.16, 0.1);
  for (const s of [-1, 1]) { P.pipe(0x59626a, 0.12, [C[0] + s * 18, 0, C[1]], [C[0] + s * 17, 4, C[1]]).box(0xe4e1d6, C[0] + s * 16.4, 4, C[1], 0.1, 1.4, 2.2, {}); ringLine(P, 0xc8743a, C[0] + s * 15.7, C[1], 0.36, 8, 0.05, 3.5); P.fence(C[0] - 24, C[1] + s * 16, C[0] + 24, C[1] + s * 16, 4); } P.fence(C[0] + 24, C[1] - 16, C[0] + 24, C[1] + 16, 4).fence(C[0] - 24, C[1] - 16, C[0] - 24, C[1] - 4, 4).fence(C[0] - 24, C[1] + 4, C[0] - 24, C[1] + 16, 4);
  for (let k = 0; k < 6; k++) P.block(0x8b8d88, C[0] - 12 + (k % 3) * 12, k > 2 ? 0 : 0, C[1] - 13.6, 5, 0.5 + (k > 2 ? 0 : 0), 0.7, { m: 'stone' }); for (let k = 0; k < 4; k++) P.box(0x2f3338, C[0] + 14 + k * 1.6, 0.5, C[1] + 12.6, 1.3, 0.1, 0.4, { m: 'metal' }).pipe(0x6d7478, 0.04, [C[0] + 13.4 + k * 1.6, 0.8, C[1] + 12.6], [C[0] + 14.6 + k * 1.6, 0.8, C[1] + 12.6]);
  // 護送車・バリケード・荒れた跡
  P.truck(0x39444e, -1862, -1462, 'x', 0x39444e).truck(0x39444e, -1830, -1476, 'x', 0x4b525a).car(0xd9d4c4, -1846, -1452, 'z').car(0x2e3033, -1815, -1455, 'x'); for (let k = 0; k < 9; k++) P.box(0x7a5b3c, -1880 + k * 2, 0.6, -1478 + (k % 3), 1.8, 0.2, 0.2, { r: [0.5, k * 0.7, 0.4] }); for (let k = 0; k < 90; k++) P.box([0x8f3b2e, 0xc8743a, 0x8b8d88][k % 3], x0 + 8 + rnd() * 180, 0.1, z0 + 8 + rnd() * 170, 0.3 + rnd() * 0.5, 0.16, 0.3 + rnd() * 0.4, { r: [rnd(), rnd() * 3, 0] });
  for (const x of [-1880, -1820, -1760]) for (const z of [-1454, -1398]) P.lamp(x, z + 2, 9, 1, 0); for (let k = 0; k < 12; k++) P.block(0x59646a, -1880 + (k % 4) * 1.4, Math.floor(k / 8) * 1.1, -1396 + (Math.floor(k / 4) % 2) * 1.4, 1.2, 1.1, 1.2, { m: 'metal' });
  P.weeds(x0 + 2, x1 - 2, z0 + 2, z0 + 20, 90, rnd).weeds(x0 + 2, x1 - 2, z1 - 50, z1 - 2, 260, rnd).weeds(-1906, -1694, -1571, -1564, 60, rnd).weeds(-1906, -1694, -1374, -1367, 60, rnd).bushes(x0 + 4, x1 - 30, z1 - 10, z1 - 3, 26, rnd);
  P.crate(-1735, 12.35, -1488, 3).crate(-1858, 11, -1520, 2).crate(x1 - 6, 12, z0 + 7, 2).crate(-1752, 0.07, -1440, 1).crate(-1712, 0, -1552, 1);
}
