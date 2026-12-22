// 北東駅・操車場: 駅舎・ホーム・止まった列車・跨線橋（配置だけ。純ロジック）
import { seeded } from './city-parts.js';
import { gable, lattice, stairs } from './city-kit.js';
import { coach } from './site-style2.js';

const TRACKS = [1096, 1104, 1118, 1126, 1140, 1148, 1156, 1164];
function wagon(P, x, z, c, box) {   // 貨車 1 両（長さ 13 m）
  for (const b of [-4.4, 4.4]) for (const w of [-0.9, 0.9]) P.pipe(0x23272b, 0.44, [x - 0.86, 0.62, z + b + w], [x + 0.86, 0.62, z + b + w]); P.box(0x3f474e, x, 1.15, z, 2.6, 0.3, 13, { m: 'metal' });
  if (box) { P.box(c, x, 2.7, z, 2.6, 2.7, 12.4, { m: 'metal' }); for (let k = -5; k <= 5; k++) P.box(c, x, 2.7, z + k * 1.15, 2.7, 2.6, 0.12, { m: 'metal' }); P.solid(x, 2, z, 2.7, 4.1, 13); } else { P.pipe(c, 1.35, [x, 2.65, z - 6], [x, 2.65, z + 6]).drum(c, x, 3.9, z, 0.5, 0.5); P.solid(x, 2, z, 2.6, 4, 12.4); }
}
export function station(P) {
  const rnd = seeded(3911), z0 = -1205, z1 = -797, Z = -1001; P.floor(0x6d675f, 1116, Z, 142, 414, 1, 'stone');
  for (const x of TRACKS) for (let z = z0; z < z1; z += 45.33) { const m = z + 22.66; for (const s of [-1, 1]) P.box(0x7d8286, x + s * 0.72, 0.2, m, 0.12, 0.16, 45.3, { m: 'metal' }); for (let k = 0; k < 24; k++) P.box(0x4a3a2c, x, 0.07, z + 0.95 + k * 1.89, 2.5, 0.12, 0.34, {}); }
  // 駅舎（西の道に向く）と時計・看板
  P.tower(0x9c5a44, 1064, Z, 24, 11, 80, { rnd, pitch: 4, fl: 5 }); gable(P, 0x4f565c, 1064, 11, Z, 26, 82, 4, 'z', 'metal'); P.block(0xc9bda4, 1064, 0, Z, 28, 15, 14, { m: 'stone' }); P.drum(0x4f565c, 1064, 15, Z, 5, 1.6, { m: 'plain' }).drum(0x4f565c, 1064, 16.6, Z, 3, 1.6, { m: 'plain' }); P.box(0xeeeae0, 1049.9, 12, Z, 0.2, 3.4, 3.4, {}).box(0x23272b, 1049.75, 12.5, Z, 0.08, 1.2, 0.2, {}).box(0x23272b, 1049.75, 12, Z + 0.5, 0.08, 0.2, 1, {});
  P.sign('北東駅', 'NORTHEAST STATION', 1049.6, 8, Z, 13, -Math.PI / 2, '#24407a'); P.box(0x35505e, 1049.9, 2.2, Z, 0.2, 4.4, 9, { m: 'lit' }).box(0x8f3b2e, 1047.6, 5, Z, 4.8, 0.3, 16, { m: 'metal' }); for (const s of [-1, 1]) P.pipe(0x59626a, 0.12, [1045.6, 0, Z + s * 7], [1045.6, 5, Z + s * 7]); P.ladder(1064, Z + 40.1, 0, 1, 11); P.solid(1064, 12.8, Z + 23, 10, 3.6, 33).solid(1064, 12.8, Z - 23, 10, 3.6, 33); P.box(0x8b8d88, 1064, 10.8, Z + 40.6, 6, 0.4, 2, { m: 'stone', s: 1 });
  // ホーム 2 本と屋根
  for (const x of [1111, 1133]) { P.box(0x9b9d99, x, 0.55, Z, 7, 1.1, 180, { m: 'stone', s: 1 }); for (const s of [-1, 1]) P.box(0xd8b13a, x + s * 2.9, 1.12, Z, 0.4, 0.03, 180, {}); for (let k = -7; k <= 7; k++) P.pipe(0x59626a, 0.14, [x, 1.1, Z + k * 11], [x, 5, Z + k * 11]); for (const s of [-1, 1]) P.box(0x6a7f86, x + s * 1.9, 5.2, Z, 4, 0.16, 160, { m: 'metal' }); P.solid(x, 5.2, Z, 7.6, 0.3, 160); for (let k = -3; k <= 3; k++) P.block(0x7a5b3c, x, 1.1, Z + k * 22 + 5, 0.7, 0.5, 3, {}).box(0xddd7be, x, 4.9, Z + k * 22, 0.4, 0.1, 3, { m: 'beacon' }).box(0x24407a, x, 3.6, Z + k * 22 + 10, 0.1, 0.9, 2.6, {}); }
  // 跨線橋（階段で上がって、線路を渡れる）
  P.box(0x8a9094, 1118, 7, Z + 96, 88, 0.4, 4, { m: 'metal', s: 1 }); for (const s of [-1, 1]) P.box(0x6a7f86, 1118, 7.8, Z + 96 + s * 2, 88, 1.2, 0.1, { m: 'metal', s: 1 }); for (const x of [1080, 1111, 1133, 1152]) for (const s of [-1, 1]) P.pipe(0x59626a, 0.2, [x, 0, Z + 96 + s * 1.7], [x, 7, Z + 96 + s * 1.7]); stairs(P, 1074 - 14.4, Z + 96, 'x+', 24, 0.3, 0.6, 3); stairs(P, 1162 + 14.4, Z + 96, 'x-', 24, 0.3, 0.6, 3);
  // 列車: 客車の列・貨車の列・機関車
  for (let k = 0; k < 5; k++) coach(P, 1104, Z - 50 + k * 21, 0x35596a, rnd); for (let k = 0; k < 5; k++) P.solid(1104, 2, Z - 50 + k * 21, 3, 4, 20); for (let k = 0; k < 4; k++) { coach(P, 1140, Z - 70 + k * 21, 0x6b3a35, rnd); P.solid(1140, 2, Z - 70 + k * 21, 3, 4, 20); }
  for (const [x, a, n] of [[1148, -180, 9], [1156, -90, 12], [1164, -170, 14], [1126, 104, 6], [1096, 110, 5]]) for (let k = 0; k < n; k++) { const z = Z + a + k * 14.2; if (z > z1 - 8 || Math.abs(z - Z - 96) < 9 && false) continue; wagon(P, x, z, [0x7a4a35, 0x57683f, 0x35596a, 0x6d6951, 0x8f3b2e][(k + x) % 5], (k + x) % 3 !== 0); }
  const L = [1118, Z + 60]; P.pipe(0x23272b, 1.2, [L[0], 2.7, L[1] - 6], [L[0], 2.7, L[1] + 4]).box(0x2b2f33, L[0], 1.3, L[1], 2.6, 0.4, 16, { m: 'metal' }).box(0x2b2f33, L[0], 3, L[1] + 6.4, 2.9, 3.4, 4, { m: 'metal' }).box(0x35505e, L[0], 3.8, L[1] + 4.36, 2.4, 0.9, 0.1, { m: 'glass' }).drum(0x2b2f33, L[0], 3.8, L[1] - 4.8, 0.42, 1.5).drum(0xd8a83a, L[0], 3.8, L[1] - 1.6, 0.5, 0.7).box(0xb5452f, L[0], 1.1, L[1] - 8.1, 2.6, 0.7, 0.3, { m: 'metal' }).box(0xfff0c0, L[0], 3.2, L[1] - 6.1, 0.7, 0.7, 0.2, { m: 'beacon' }); for (let k = 0; k < 6; k++) P.pipe(0x8f3b2e, k < 4 ? 0.8 : 0.5, [L[0] - 1.1, k < 4 ? 0.95 : 0.65, L[1] - 5.4 + k * 1.9], [L[0] + 1.1, k < 4 ? 0.95 : 0.65, L[1] - 5.4 + k * 1.9]); P.solid(L[0], 2, L[1], 2.8, 4, 16);
  // 架線の門・給水塔・信号所
  for (let k = 0; k < 9; k++) { const z = z0 + 16 + k * 47; for (const x of [1090, 1170]) P.pipe(0x59626a, 0.18, [x, 0, z], [x, 9, z]).solid(x, 4.5, z, 0.4, 9, 0.4); P.box(0x59626a, 1130, 8.9, z, 80, 0.3, 0.3, { m: 'metal' }); } for (const x of [1104, 1126, 1148]) P.pipe(0x2f3338, 0.025, [x, 8.2, z0 + 16], [x, 8.2, z1 - 16], 'plain');
  lattice(P, 1078, -1160, 6, 10, 0x59626a, 0.9); P.drum(0x8f3b2e, 1078, 10, -1160, 3.6, 5, { s: 1 }).drum(0x5b5f63, 1078, 15, -1160, 2.4, 1); P.ladder(1081.2, -1160, 1, 0, 15); P.solid(1078, 14.9, -1160, 6.2, 0.2, 6.2); P.block(0xb9a98a, 1176, 0, -1120, 7, 4, 9, { m: 'stone' }).box(0x35505e, 1176, 5.2, -1120, 6.4, 2.2, 8.4, { m: 'glass', s: 1 }).box(0x4f565c, 1176, 6.5, -1120, 8.4, 0.4, 10.4, { m: 'metal', s: 1 }); P.ladder(1176, -1114.7, 0, 1, 6.7);
  for (let k = 0; k < 9; k++) P.car([0x7d3b34, 0x39566a, 0x8c8a82, 0x2e3033][k % 4], 1057 + (k % 3) * 8, -900 + Math.floor(k / 3) * 14 + rnd(), 'x'); for (let k = 0; k < 6; k++) P.lamp(1050, z0 + 30 + k * 68, 8, 1, 0); for (let k = 0; k < 12; k++) P.tree('leaf', 1184, z0 + 20 + k * 33, 6 + rnd() * 3, 1700 + k);
  P.weeds(1090, 1172, z0 + 2, z1 - 2, 620, rnd).weeds(1046, 1088, z0 + 2, -1050, 120, rnd).weeds(1046, 1088, -950, z1 - 2, 120, rnd).bushes(1174, 1186, z0 + 4, z1 - 4, 40, rnd).bushes(1048, 1086, z1 - 30, z1 - 4, 24, rnd);
  P.crate(1078, 15, -1162.6, 3).crate(1111, 5.35, Z + 30, 2).crate(1133, 1.1, Z - 46, 1).crate(1130, 7.2, Z + 96, 1).crate(1176, 6.7, -1121, 2);
}
