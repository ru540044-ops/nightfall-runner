// ヒカリ・モール: 中に入れる 2 階建てのショッピングモール（吹き抜け・エスカレーター・屋上・駐車場。配置だけ。純ロジック）
import { seeded } from './city-parts.js';
import { stairs } from './city-kit.js';

const SHOPS = [['くすり', 0x5fae7a], ['くつ', 0xc8743a], ['おもちゃ', 0xd85a7a], ['本', 0x6a7fc0], ['時計', 0xb89a4a], ['服', 0x9a6ab0], ['電気', 0x4aa0c0], ['花', 0xd0708a]];
export function mall(P) {
  const rnd = seeded(9203), x0 = 92, x1 = 212, z0 = -1346, z1 = -1258, X = 152, Z = -1302, V = { x0: 128, x1: 176, z0: -1318, z1: -1286 };   // V = 吹き抜け
  P.floor(0x6a6d70, 132, -1274, 190, 180, 1).floor(0x86806f, X, Z, x1 - x0, z1 - z0, 3, 'stone');
  // 外壁: 南と西に大きな入口
  const wall = (x, z, w, d, y = 0, h = 12) => P.box(0xc4b79e, x, y + h / 2, z, w, h, d, { m: 'stone', s: 1 });
  wall(X, z0, 120, 0.7); wall(x1, Z, 0.7, 88); for (const s of [-1, 1]) { wall(X + s * 33.5, z1, 53, 0.7); wall(x0, Z + s * 24.5, 0.7, 39); } wall(X, z1, 14, 0.7, 5.6, 6.4); wall(x0, Z, 0.7, 10, 5.6, 6.4);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) P.box(0x35505e, X + s * (12 + k * 10.4), 7.8, z1 + 0.4, 8, 3.2, 0.1, { m: k % 2 ? 'lit' : 'glass' }); P.box(0x8f3b2e, X, 5.4, z1 + 2, 18, 0.4, 4.6, { m: 'metal' }).box(0x8f3b2e, x0 - 2, 5.4, Z, 4.6, 0.4, 13, { m: 'metal' }); for (const s of [-1, 1]) P.drum(0xc6cacc, X + s * 8, 0, z1 + 3.8, 0.3, 5.3, { s: 1 }).drum(0xc6cacc, x0 - 3.8, 0, Z + s * 5.6, 0.3, 5.3, { s: 1 });
  P.sign('ヒカリ・モール', 'HIKARI SHOPPING MALL', X, 13.6, z1 + 0.9, 26, 0, '#b5452f').sign('ヒカリ・モール', 'HIKARI SHOPPING MALL', x0 - 0.9, 13.6, Z, 18, -Math.PI / 2, '#b5452f');
  // 2 階と屋上: 吹き抜けの周りの床
  for (const [y, c, m] of [[5.6, 0xa39c8e, 'stone'], [11.7, 0x6d7072, 'concrete']]) for (const [a, b, e, f] of [[x0, x1, z0, V.z0], [x0, x1, V.z1, z1], [x0, V.x0, V.z0, V.z1], [V.x1, x1, V.z0, V.z1]]) P.box(c, (a + b) / 2, y - 0.2, (e + f) / 2, b - a, 0.4, f - e, { m, s: 1 });
  for (const y of [5.6]) { for (const z of [V.z0, V.z1]) P.box(0x8fb6c4, X, y + 0.55, z, 48, 1, 0.08, { m: 'glass' }).pipe(0xc6cacc, 0.05, [V.x0, y + 1.1, z], [V.x1, y + 1.1, z]); for (const x of [V.x0, V.x1]) P.box(0x8fb6c4, x, y + 0.55, Z + (x < X ? 0 : 5.5), 0.08, 1, x < X ? 32 : 21, { m: 'glass' }); }
  for (let k = 0; k <= 6; k++) P.box(0xe0e3df, V.x0 + k * 8, 12.3, Z, 0.4, 0.9, 32, { m: 'metal' }); for (const k of [-1, 0, 1]) P.box(0xe0e3df, X, 12.6, Z + k * 10, 48, 0.3, 0.3, { m: 'metal' });   // 天窓の骨組み（ガラスは割れて無い）
  for (const x of [V.x0 - 1, V.x1 + 1]) for (const z of [V.z0 - 1, V.z1 + 1]) P.block(0xd4cdbd, x, 0, z, 1.3, 11.4, 1.3, { m: 'stone' });
  // 止まったエスカレーター 2 本（東の 2 階へ）
  for (const z of [V.z0 + 3.4, V.z0 + 6.4]) stairs(P, V.x1 - 9.8, z, 'x+', 14, 0.4, 0.7, 2, 0x4a4f55);
  // 店: 北と南の壁ぞいに、1 階と 2 階で 8 軒ずつ
  for (const y of [0, 5.6]) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
    const x = x0 + 8 + k * 14.8, z = s < 0 ? z0 + 5.6 : z1 - 5.6, [, c] = SHOPS[(k + (y ? 3 : 0) + (s > 0 ? 5 : 0)) % 8]; if (s > 0 && y === 0 && Math.abs(x - X) < 12) continue; if (y === 0 && s > 0 && x > x1 - 8) continue;
    P.box(0xcfc8b8, x - 7.2, y + 2.6, z, 0.3, 5, 10.4, { m: 'stone', s: 1 }).box(c, x, y + 4.4, z - s * 5.3, 13.6, 1, 0.24, {}).box(0xfff0d0, x, y + 4.4, z - s * 5.46, 6 + (k % 3), 0.4, 0.06, { m: 'beacon' }); if (rnd() < 0.42) P.box(0x8d9296, x + 2.6, y + 2, z - s * 5.2, 7.6, 3.9, 0.12, { m: 'metal', s: 1 });
    for (let q = 0; q < 3; q++) { const sx = x - 3.6 + q * 3.4; P.box(0x7a7f82, sx, y + 0.95, z + s * 1.4, 0.7, 1.9, 5, { m: 'metal', s: 1 }); for (let g = 0; g < 5; g++) if (rnd() < 0.7) P.box([c, 0xd9d4c4, 0x8a7a68][g % 3], sx - 0.38, y + 0.5 + (g % 3) * 0.55, z + s * (-0.4 + g * 0.8), 0.24, 0.36, 0.5, { r: [0, rnd() * 0.5, 0] }); }
  }
  for (const y of [5.3, 11.2]) for (let k = 0; k < 7; k++) for (const z of [z0 + 13, z1 - 13]) P.box(0xddd7be, x0 + 12 + k * 16, y - 0.06, z, 3.4, 0.08, 0.5, { m: 'beacon' });
  // 吹き抜けの広場: 枯れた噴水・ベンチ・植木・時計
  P.drum(0xb9b2a4, 146, 0, -1300, 5, 0.8, { m: 'stone' }).drum(0x3c5a5e, 146, 0.8, -1300, 4.5, 0.05, { m: 'water' }).drum(0xb9b2a4, 146, 0, -1300, 1, 2.6, { m: 'stone', s: 1 }).drum(0xb9b2a4, 146, 2.6, -1300, 2, 0.4, { m: 'stone' }); for (const [a, b, w, d] of [[0, -4.6, 7, 0.8], [0, 4.6, 7, 0.8], [-4.6, 0, 0.8, 7], [4.6, 0, 0.8, 7]]) P.solid(146 + a, 0.4, -1300 + b, w, 0.8, d);
  for (const [x, z] of [[132, -1290], [160, -1290], [132, -1314], [156, -1314]]) { P.block(0x8a5a3a, x, 0, z, 2, 0.8, 2, { m: 'stone' }).bushes(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 3, rnd); P.block(0x7a5b3c, x + 3.4, 0, z, 2.6, 0.5, 0.8, {}); }
  // 屋上: 室外機・駐車場への看板。はしごで上がれる
  for (let k = 0; k < 9; k++) P.block(0x8c9396, 100 + (k % 5) * 6, 11.7, -1338 + Math.floor(k / 5) * 6, 3.6, 1.7, 2.6, { m: 'metal' }); P.ladder(x1 + 0.45, -1270, 1, 0, 11.7).ladder(x0 + 20, z0 - 0.45, 0, -1, 11.7);
  // 駐車場
  for (let k = 0; k < 13; k++) for (const z of [-1236, -1214]) P.box(0xd9d6c8, 92 + k * 9, 0.1, z, 0.16, 0.03, 9, {}); for (let k = 0; k < 24; k++) { const c = k % 12, z = k < 12 ? -1236 : -1214; if (rnd() < 0.42) continue; P.car([0x7d3b34, 0x39566a, 0x8c8a82, 0x6d6951, 0x2e3033, 0x9aa3a8][k % 6], 96.5 + c * 9 + rnd() * 0.6, z + rnd(), 'z'); }
  for (let k = 0; k < 14; k++) P.box(0xa8adb0, 60 + rnd() * 140, 0.55, -1250 + rnd() * 50, 0.6, 0.7, 1, { m: 'metal', r: [rnd() < 0.3 ? 1.4 : 0, rnd() * 3, 0] }); P.truck(0x8c8a82, 70, -1300, 'z', 0xb5452f).truck(0x39566a, 62, -1262, 'z', 0xd8a83a);
  for (const x of [80, 120, 160, 200]) P.lamp(x, -1225, 8, 1, 0).lamp(x, -1196, 8, 0, -1); for (let k = 0; k < 16; k++) P.tree('leaf', k < 10 ? 50 + k * 18 : 222, k < 10 ? -1190 : -1350 + (k - 10) * 26, 6 + rnd() * 2.6, 900 + k); P.weeds(38, 226, -1363, -1348, 90, rnd).weeds(38, 226, -1200, -1185, 120, rnd).weeds(38, 88, -1346, -1250, 60, rnd);
  P.crate(204, 11.7, -1340, 3).crate(200, 5.6, -1302, 2).crate(107, 5.6, -1330, 2).crate(121, 0.09, -1336, 1).crate(186, 0.09, -1266, 1).crate(214, 0, -1200, 1);
}
