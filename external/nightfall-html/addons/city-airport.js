// 封鎖空港: 滑走路・誘導路・ターミナル・管制塔・格納庫・壊れた旅客機（配置だけ。純ロジック）
import { seeded } from './city-parts.js';

function airliner(P, x, z, c, broken) {
  // 胴体は x 方向。後ろ半分は、折れた機体では少しずれて傾く
  const y = broken ? 2.5 : 3.6, R = 2.3, tail = broken ? [19, 0.6, 3.4] : [15.5, 0, 0];
  P.pipe(0xd9dcdc, R, [x - 17, y, z], [x + 1, y, z], 'plain').pipe(0xd9dcdc, R, [x + (broken ? 5 : 1), y + tail[1], z + (broken ? 1.4 : 0)], [x + tail[0], y + tail[1] + (broken ? -0.4 : 0.3), z + tail[2]], 'plain');
  P.pipe(0xcfd3d3, R * 0.86, [x - 19.2, y - 0.15, z], [x - 17, y, z], 'plain').pipe(0xc4c9c9, R * 0.55, [x - 20.6, y - 0.3, z], [x - 19.2, y - 0.2, z], 'plain').box(0x1b2630, x - 18.7, y + 0.95, z, 1.5, 0.7, 2.6, { m: 'glass' });
  P.pipe(0xc4c9c9, R * 0.62, [x + tail[0], y + tail[1] + 0.2, z + tail[2]], [x + tail[0] + 5, y + tail[1] + 0.9, z + tail[2]], 'plain');
  for (const s of [-1, 1]) {
    P.box(c, x - 6, y + 0.35, z + s * (R + 0.02), 21, 0.32, 0.08, {}); for (let u = -15; u < 0; u += 1.5) P.box(0x1b2630, x + u, y + 0.85, z + s * (R - 0.18), 0.62, 0.5, 0.2, { m: 'glass' });
    P.box(0xb9bfc2, x - 2.6, y - 0.9, z + s * 8.6, 4.6, 0.34, 13.4, { r: [broken && s > 0 ? 0.12 : 0, -s * 0.42, 0] }); for (let k = 0; k < 3; k++) P.solid(x - 3.8 + k * 1.9, y - 0.9, z + s * (4 + k * 4.2), 4, 0.36, 4.4);
    P.pipe(0x8d9498, 1.05, [x - 5.6, y - 1.9, z + s * 6.6], [x - 2, y - 1.9, z + s * 6.6]).pipe(0x24282b, 0.86, [x - 5.66, y - 1.9, z + s * 6.6], [x - 5.5, y - 1.9, z + s * 6.6]);
    P.box(0xb9bfc2, x + tail[0] + 3, y + tail[1] + 1.2, z + tail[2] + s * 3, 2.4, 0.22, 5, { r: [0, -s * 0.4, 0] });
  }
  P.box(c, x + tail[0] + 3.4, y + tail[1] + 4.4, z + tail[2], 3.4, 6.2, 0.36, { r: [0, 0, -0.42] });
  P.solid(x - 8, y, z, 19, R * 1.8, R * 1.8).solid(x + (broken ? 12 : 9), y + tail[1], z + tail[2] * 0.6, broken ? 14 : 16, R * 1.8, R * 1.8);
  if (!broken) for (const [a, b] of [[-14, 0], [-1, -2.4], [-1, 2.4]]) P.pipe(0x444a4e, 0.16, [x + a, 0, z + b], [x + a, y - 1.6, z + b]).box(0x111114, x + a, 0.5, z + b, 1, 1, 0.5, {});
  else for (let k = 0; k < 7; k++) P.box(0x6c7275, x + 3 + Math.cos(k * 2.4) * 3, 0.25, z + Math.sin(k * 2.4) * 4.4, 1.3, 0.12, 0.8, { m: 'metal', r: [0.3 * k, k, 0.2] });
}

export function airport(P) {
  const rnd = seeded(5501), RZ = -440, TZ = -352;
  // 滑走路（長さ 690 m・幅 46 m）と誘導路。ジェットが降りられるように、何も置かない
  P.floor(0x3f4349, 1500, RZ, 690, 46, 2); P.floor(0x4a4e54, 1500, TZ, 690, 20, 2); for (const x of [1180, 1500, 1820]) P.floor(0x4a4e54, x, (RZ + TZ) / 2, 22, 70, 3);
  for (let x = 1190; x < 1820; x += 30) P.floor(0xd8d6cc, x, RZ, 15, 0.9, 4); for (const s of [-1, 1]) { P.floor(0xd8d6cc, 1500, RZ + s * 21.6, 690, 0.5, 4); P.floor(0xc7a02c, 1500, TZ, 690, 0.24, 4); for (let k = 0; k < 10; k++) P.floor(0xd8d6cc, 1500 + s * 334, RZ - 18 + k * 4, 16, 1.8, 4); }
  for (let x = 1160; x <= 1840; x += 40) for (const s of [-1, 1]) P.box(0xddd7be, x, 0.2, RZ + s * 24.4, 0.34, 0.4, 0.34, { m: 'beacon' });
  P.floor(0x5d6b3c, 1500, -391, 690, 50, 1, 'concrete').floor(0x5d6b3c, 1500, -497, 690, 62, 1, 'concrete').floor(0x5d6b3c, 1174, -262, 60, 150, 1, 'concrete');
  P.floor(0x74777a, 1510, -262, 560, 130, 2, 'concrete'); for (let x = 1290; x <= 1700; x += 60) P.floor(0xc7a02c, x, -262, 0.24, 110, 5);
  // ターミナル（屋上に上がれる）
  const T = { x: 1500, z: -160, w: 340, d: 46, h: 13 };
  P.block(0x9da3a4, T.x, 0, T.z, T.w, T.h, T.d, { m: 'plain' }); P.box(0xdfe2df, T.x, T.h + 0.3, T.z, T.w + 8, 0.7, T.d + 10, { m: 'plain', s: 1 }); P.box(0x5d6468, T.x, 4.4, T.z, T.w + 1, 0.5, T.d + 1, {});
  for (let x = T.x - T.w / 2 + 3; x < T.x + T.w / 2 - 2; x += 5.2) for (const s of [-1, 1]) { P.box(rnd() < 0.5 ? 0x35505e : 0x466470, x, 8.4, T.z + s * (T.d / 2 + 0.03), 4.5, 6.6, 0.16, { m: rnd() < 0.09 ? 'lit' : 'glass' }); if (rnd() < 0.8) P.box(0x2b3d47, x, 2.1, T.z + s * (T.d / 2 + 0.03), 4.5, 3.4, 0.16, { m: 'glass' }); }
  for (let x = T.x - 150; x <= T.x + 150; x += 25) P.pipe(0xc9cecd, 0.3, [x, 0, T.z + 30], [x, 6, T.z + 30]); P.box(0xcfd3d1, T.x, 6.1, T.z + 27, 320, 0.4, 9, { s: 1 });
  for (let k = 0; k < 16; k++) P.block(0x8c9396, T.x - 150 + k * 20, T.h + 0.65, T.z - 8 + (k % 3) * 8, 4, 1.8, 3, { m: 'metal' }); P.ladder(T.x - 60, T.z + 23, 0, 1, T.h + 0.65).ladder(T.x + 90, T.z - 23, 0, -1, T.h + 0.65);
  P.sign('封鎖空港', 'QUARANTINE AIRPORT', T.x, 10.7, T.z + 28.4, 30, 0, '#12344a');
  for (let k = 0; k < 4; k++) { const x = 1360 + k * 84; P.box(0xb9bfc2, x, 5.6, -206, 3.2, 3, 42, { m: 'plain' }).solid(x, 5.6, -206, 3.2, 3, 42); P.drum(0x6c7377, x, 0, -222, 0.7, 4.2); P.box(0x20262a, x, 5.7, -227.2, 3.5, 3.4, 0.6, {}); }   // 搭乗橋
  airliner(P, 1372, -252, 0xa83a32, false); airliner(P, 1610, -262, 0x2f6d8c, false); airliner(P, 1488, -300, 0xc99a2e, true);
  // 管制塔（はしごで上がれる）
  const C = [1262, -176]; P.drum(0xb5b8b4, C[0], 0, C[1], 4.2, 32, { m: 'stone', s: 1 }); P.drum(0x7a8083, C[0], 32, C[1], 7.4, 0.7, {}); P.solid(C[0], 32.35, C[1], 13, 0.7, 13);
  P.drum(0x2d4450, C[0], 32.7, C[1], 5, 3.4, { m: 'glass' }); P.solid(C[0], 34.4, C[1], 7.6, 3.4, 7.6); P.drum(0x9aa09f, C[0], 36.1, C[1], 6.2, 0.6, {}); P.pipe(0xc33d30, 0.12, [C[0], 36.7, C[1]], [C[0], 46, C[1]]); P.box(0xff5a3a, C[0], 46, C[1], 0.6, 0.6, 0.6, { m: 'red' });
  P.ladder(C[0] + 6.5, C[1], 1, 0, 32.7); P.solid(C[0] + 5.2, 16, C[1], 2.4, 32, 1.4); P.box(0x7a8083, C[0] + 5.2, 16, C[1], 2.2, 32, 0.9, { m: 'metal' });
  // 格納庫 2 つ（中に入れる。入口は西）
  for (const z of [-318, -252]) {
    const x = 1800, w = 62, d = 48, h = 15; for (const s of [-1, 1]) P.block(0x7c8a8e, x, 0, z + s * d / 2, w, h, 0.7, { m: 'metal' }); P.block(0x7c8a8e, x + w / 2, 0, z, 0.7, h, d, { m: 'metal' }); P.box(0x68757a, x, h + 0.3, z, w + 2, 0.7, d + 2, { m: 'metal', s: 1 });
    for (let k = -3; k <= 3; k++) P.box(0x3d464a, x + k * 9, h - 0.6, z, 0.5, 0.9, d, { m: 'metal' }); P.box(0x68757a, x - w / 2, h - 1.6, z, 0.6, 3.2, d, { m: 'metal' }); P.box(0xddd7be, x - 6, h - 1.3, z, 2.4, 0.2, 0.6, { m: 'beacon' });
    for (let k = 0; k < 7; k++) P.block([0x8a5a34, 0x5d6a52, 0x596a78][k % 3], x + 22 - (k % 3) * 3.4, 0, z - 16 + k * 5.4, 2.6, 1.3 + (k % 2) * 1.2, 2.6, { m: 'metal' }); P.ladder(x + w / 2 + 0.4, z + 12, 1, 0, h + 0.65);
  }
  // 駐車場と、荷物の車
  P.floor(0x5a5e63, 1500, -88, 420, 58, 2); for (let k = 0; k < 40; k++) { const x = 1300 + k * 10; for (const z of [-104, -74]) { P.floor(0xd0cec4, x, z, 0.14, 6, 4); if (rnd() < 0.34) P.car([0x7d3b34, 0x39566a, 0x8c8a82, 0x2e3033][k % 4], x + 5, z, 'z'); } }
  for (let k = 0; k < 9; k++) P.block(0xc7a02c, 1420 + k * 22, 0, -232 + (k % 3) * 5, 3, 1, 1.6, { m: 'metal' }); for (let x = 1300; x <= 1700; x += 80) P.lamp(x, -118, 10, 0, 1).lamp(x, -196, 12, 0, -1);
  P.fence(1150, -520, 1850, -520).fence(1850, -520, 1850, -400); P.truck(0x53644c, 1690, -210, 'x', 0x4d5b45).truck(0x53644c, 1705, -214, 'x', 0x4d5b45);
  for (const [x, z] of [[1330, -232], [1560, -226], [1660, -236], [1440, -262]]) { P.block(0xc7a02c, x, 0, z, 2, 1.5, 3, { m: 'metal' }); for (let k = 1; k < 5; k++) { P.block(0x5d6468, x, 0.3, z + k * 3.6, 1.9, 0.5, 2.8, { m: 'metal' }); for (let q = 0; q < 3; q++) P.box([0x7a3f3a, 0x35506a, 0x3a3a3c, 0x6d5a38][(k + q) % 4], x - 0.5 + (q % 2), 1.05 + (q > 1 ? 0.45 : 0), z + k * 3.6 - 0.6 + q * 0.5, 0.8, 0.5, 0.6, { r: [0, rnd(), 0] }); } }
  for (const [x, z, c] of [[1410, -276, 0xb9bfc2], [1650, -288, 0x9c4a36], [1300, -300, 0xb9bfc2], [1720, -250, 0xb9bfc2]]) P.truck(0xb0b4b2, x, z, 'x', c);
  for (const [x, z] of [[1345, -246], [1585, -254]]) { for (let k = 0; k < 9; k++) P.block(0x9aa0a2, x, 0, z + 9 + k * 0.62, 2, 3 - k * 0.32, 0.62, { m: 'metal' }); }   // 階段車（上がれる）
  for (let k = 0; k < 60; k++) { const x = 1290 + rnd() * 440, z = -322 + rnd() * 116; P.box([0x7a3f3a, 0x35506a, 0x3a3a3c, 0x8a8a84][k % 4], x, 0.26, z, 0.8, 0.5, 0.36, { r: [0, rnd() * 3, 0] }); }
  for (let k = 0; k < 24; k++) P.block(0xa3a49e, 1290 + k * 18.4, 0, -331, 5, 1, 0.6, { m: 'stone' });
  P.bushes(1145, 1855, -414, -368, 150, rnd).bushes(1145, 1855, -528, -470, 130, rnd).bushes(1146, 1200, -335, -190, 40, rnd);
  P.weeds(1145, 1855, -530, -466, 420, rnd).weeds(1145, 1855, -416, -364, 420, rnd).weeds(1145, 1855, -340, -45, 700, rnd);
  P.crate(C[0] - 4.6, 32.7, C[1] + 4.6, 3).crate(1804, 0, -326, 2).crate(1816, 0, -262, 2).crate(1500, T.h + 0.65, -158, 2).crate(1494, 0, -306, 1);
}
