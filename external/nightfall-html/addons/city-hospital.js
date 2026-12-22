// 中央病院と封鎖線: 病院・屋上ヘリポート・検問・監視塔・仮設テント（配置だけ。純ロジック）
import { seeded } from './city-parts.js';

const cross = (P, x, y, z, s, ax) => { const [w, d] = ax === 'z' ? [1, 0] : [0, 1]; for (const [a, b] of [[3, 1], [1, 3]]) P.box(0xd23a34, x, y, z, w ? s * a / 3 : 0.16, s * b / 3, d ? s * a / 3 : 0.16, { m: 'red' }); };
function tent(P, x, z, c, red) {   // 長さ 12 m・幅 7 m。中を通り抜けられる
  for (const s of [-1, 1]) { P.box(c, x + s * 1.85, 2.75, z, 4.4, 0.08, 12, { r: [0, 0, -s * 0.44] }); P.box(c, x + s * 3.7, 0.95, z, 0.08, 1.9, 12, { s: 1 }); for (const u of [-5.8, 0, 5.8]) P.pipe(0x8c9094, 0.05, [x + s * 3.7, 0, z + u], [x, 3.7, z + u]); }
  P.solid(x, 3, z, 5, 0.2, 12); if (red) cross(P, x + 2.1, 2.9, z + 6.1, 1.4, 'z'); for (let k = 0; k < 4; k++) P.box(0xd8d8d0, x - 2.2 + (k % 2) * 4.4, 0.55, z - 3 + Math.floor(k / 2) * 5, 0.9, 0.16, 2, {}).box(0x6d7478, x - 2.2 + (k % 2) * 4.4, 0.25, z - 3 + Math.floor(k / 2) * 5, 0.8, 0.5, 1.8, { m: 'metal' });
}
function watch(P, x, z, face) {   // 監視塔 9 m
  for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7]) P.pipe(0x5a4a38, 0.14, [x + a, 0, z + b], [x + a * 0.8, 9, z + b * 0.8], 'plain'); for (const y of [3, 6]) P.box(0x5a4a38, x, y, z, 3.3, 0.14, 3.3, {});
  P.box(0x6b5a45, x, 9, z, 4.4, 0.3, 4.4, { s: 1 }); for (const s of [-1, 1]) P.box(0x59664e, x + s * 2.1, 9.7, z, 0.12, 1.1, 4.3, { s: 1 }).box(0x59664e, x, 9.7, z + s * 2.1, s === face ? 4.3 : 2, 1.1, 0.12, { s: 1 }); P.box(0x47513e, x, 12, z, 5, 0.2, 5, { m: 'metal', s: 1 }); for (const a of [-2, 2]) for (const b of [-2, 2]) P.pipe(0x5a4a38, 0.08, [x + a, 9, z + b], [x + a, 12, z + b], 'plain');
  P.box(0xddd7be, x, 11.2, z + face * 2.3, 1, 0.7, 0.4, { m: 'beacon' }).ladder(x + 2.3, z, 1, 0, 9.15);
}
export function hospital(P) {
  const rnd = seeded(3307), H = { x: -210, z: -1500 };
  P.floor(0x62666a, -216, -1404, 400, 436, 1.5, 'concrete'); P.floor(0x4a4e54, -216, -1240, 400, 18, 3); P.floor(0x4a4e54, -210, -1350, 16, 210, 3);
  // 本館（12 階）・左右の棟・玄関。はしごで棟の屋上 → 本館の屋上へ
  P.tower(0xc9ccc6, H.x, H.z, 74, 41, 24, { rnd, pitch: 3.4 }); for (const s of [-1, 1]) P.tower(0xb9bdb8, H.x + s * 62, H.z + 14, 48, 21, 40, { rnd, pitch: 3.4 }); P.block(0xd6d8d2, H.x, 0, H.z + 22, 30, 5.4, 20, { m: 'plain' }).box(0x35505e, H.x, 2.6, H.z + 32.1, 22, 3.8, 0.2, { m: 'glass' }); P.box(0x9ea4a5, H.x, 5.6, H.z + 36, 34, 0.4, 14, { s: 1 }); for (const s of [-1, 1]) P.pipe(0xc9cecd, 0.35, [H.x + s * 14, 0, H.z + 41], [H.x + s * 14, 5.4, H.z + 41]);
  cross(P, H.x, 35, H.z + 12.2, 8, 'z'); cross(P, H.x - 86.2, 16, H.z + 14, 5, 'x'); cross(P, H.x + 86.2, 16, H.z + 14, 5, 'x'); P.sign('中央病院', 'CENTRAL HOSPITAL', H.x, 9.4, H.z + 42.6, 24, 0, '#7c1f24');
  P.ladder(H.x - 70, H.z + 34.3, 0, 1, 21).ladder(H.x + 70, H.z + 34.3, 0, 1, 21).ladder(H.x - 37.3, H.z + 6, -1, 0, 41); P.solid(H.x - 40, 20.8, H.z + 6, 5, 0.4, 4);
  P.drum(0x777c7e, H.x + 14, 41, H.z, 9.6, 0.7, { m: 'concrete' }).solid(H.x + 14, 41.3, H.z, 16, 0.7, 16); for (const [a, w, d] of [[-2.4, 0.8, 7], [2.4, 0.8, 7], [0, 4.8, 0.8]]) P.box(0xe4e1d6, H.x + 14 + a, 41.72, H.z, w, 0.05, d, {}); for (let k = 0; k < 8; k++) P.box(0xddd7be, H.x + 14 + Math.cos(k * 0.785) * 9, 41.8, H.z + Math.sin(k * 0.785) * 9, 0.3, 0.2, 0.3, { m: 'beacon' });
  for (let k = 0; k < 6; k++) P.block(0x8c9396, H.x - 30 + (k % 3) * 9, 41, H.z - 6 + Math.floor(k / 3) * 11, 4, 1.8, 3, { m: 'metal' });
  // 封鎖線: 二重のコンクリート塀と有刺鉄線、検問、監視塔（街に向いた南側）
  for (const z of [-1206, -1222]) for (let x = -408; x < -24; x += 8) { if (Math.abs(x + 212) < 10) continue; P.block(0xa3a49e, x + 4, 0, z, 7.6, z === -1206 ? 3.2 : 1.1, 0.7, { m: 'stone' }); if (z === -1206) for (let k = 0; k < 4; k++) P.pipe(0x9ba1a4, 0.03, [x + k * 2, 3.3 + (k % 2) * 0.5, z - 0.2], [x + k * 2 + 2, 3.8 - (k % 2) * 0.5, z + 0.2]); }
  for (const x of [-392, -304, -120, -40]) watch(P, x, -1232, 1); for (const s of [-1, 1]) { P.block(0x59664e, -212 + s * 15, 0, -1214, 5, 3, 5, { m: 'metal' }).box(0x35505e, -212 + s * 15, 1.9, -1211.4, 3.6, 1, 0.12, { m: 'glass' }); P.box(0xd8d5ca, -212 + s * 6, 1.3 + (s > 0 ? 2.6 : 0), -1206, 11, 0.24, 0.24, { r: [0, 0, s > 0 ? -0.6 : 0] }).box(0xb8372e, -212 + s * 6, 1.34, -1205.9, 2, 0.26, 0.26, {}); }
  P.sign('この先 立入禁止', 'QUARANTINE - NO ENTRY', -212, 8.4, -1203, 22, 0, '#8a1d1d'); for (const s of [-1, 1]) P.pipe(0x4b525a, 0.2, [-212 + s * 10.4, 0, -1203.3], [-212 + s * 10.4, 11, -1203.3]);
  for (let k = 0; k < 40; k++) { const a = k % 20, r = Math.floor(k / 20); P.box(0x8a7c5a, -250 + a * 0.95 + (a > 9 ? 58 : 0), 0.24 + r * 0.42, -1196, 0.9, 0.42, 0.6, { m: 'stone' }); } P.solid(-245, 0.5, -1196, 10, 1, 0.8).solid(-178, 0.5, -1196, 10, 1, 0.8);
  // 仮設テントの村・救急車・軍のトラック
  for (const side of [-1, 1]) for (let a = 0; a < 5; a++) for (let b = 0; b < 6; b++) {   // 中央の道の両側に 5 × 6 張り。ところどころ空けて、中庭にする
    if ((a * 7 + b * 5 + (side > 0 ? 3 : 0)) % 6 === 0) continue; const q = (a + b) % 3 === 0; tent(P, -210 + side * (28 + a * 15.5), -1428 + b * 27, q ? 0xd2d3cb : 0x55634a, q);
  }
  for (const side of [-1, 1]) for (let k = 0; k < 9; k++) { const x = -210 + side * 11.4, z = -1440 + k * 21; P.block(0xa3a49e, x, 0, z, 0.6, 1, 5, { m: 'stone' }); if (k % 2) P.lamp(x + side * 1.4, z + 8, 7, -side, 0); }
  for (let k = 0; k < 26; k++) { const side = k % 2 ? 1 : -1, x = -210 + side * (112 + (k % 3) * 9), z = -1440 + Math.floor(k / 2) * 14.5 + rnd() * 3; if (Math.abs(z + 1240) < 14 || Math.abs(x + 118) < 7 && z > -1370 && z < -1354) continue; P.car([0x7d3b34, 0x39566a, 0x8c8a82, 0x6d6951, 0x2e3033][k % 5], x, z, rnd() < 0.6 ? 'z' : 'x'); }
  for (let k = 0; k < 70; k++) { const x = -400 + rnd() * 370, z = -1450 + rnd() * 190; P.box([0xcfcfc6, 0x5b6b48, 0x7f6040][k % 3], x, 0.12, z, 0.5 + rnd() * 0.9, 0.24, 0.4 + rnd() * 0.8, { r: [0, rnd() * 3, 0] }); }
  for (const [x, z] of [[-190, -1430], [-182, -1424], [-236, -1416], [-160, -1330]]) { P.car(0xdfe0da, x, z, 'z', { len: 5.4 }); P.box(0xdfe0da, x, 1.9, z + 0.7, 1.9, 1.1, 3.4, { m: 'metal' }).box(0xc8372f, x, 1.6, z + 0.7, 1.96, 0.26, 3.5, {}).box(0xff5a3a, x, 2.55, z - 0.6, 1.2, 0.18, 0.3, { m: 'red' }); }
  for (let k = 0; k < 6; k++) P.truck(0x53644c, -300 + k * 9 + (k > 2 ? 130 : 0), -1262, 'z', 0x4d5b45); for (let k = 0; k < 18; k++) P.block([0x5b6b48, 0x7f6040, 0x59646a][k % 3], -330 + (k % 6) * 3, Math.floor(k / 12) * 1.2, -1290 + (Math.floor(k / 6) % 2) * 3, 2, 1.2, 1.4, { m: 'plain' });
  for (let x = -400; x < -20; x += 48) P.lamp(x, -1252, 10, 0, 1).lamp(x, -1450, 9, 0, 1); for (const s of [-1, 1]) P.fence(-216 + s * 200, -1610, -216 + s * 200, -1240); P.fence(-416, -1610, -16, -1610);
  P.weeds(-412, -16, -1620, -1190, 900, rnd).bushes(-412, -16, -1618, -1530, 90, rnd).bushes(-412, -340, -1450, -1200, 40, rnd).bushes(-90, -16, -1450, -1200, 40, rnd); for (let k = 0; k < 26; k++) P.tree('leaf', (k % 2 ? -400 : -28) + rnd() * 10, -1600 + k * 13.6, 6 + rnd() * 4, Math.floor(rnd() * 1e6));
  P.crate(H.x + 14, 41.7, H.z + 4, 3).crate(-238, 0, -1364.6, 1).crate(-118, 0, -1362, 2).crate(H.x + 62, 21, H.z + 14, 2).crate(-304, 9.15, -1232, 1);
}
