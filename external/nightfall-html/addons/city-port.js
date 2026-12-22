// 第4コンテナ港: 岸壁・ガントリークレーン・コンテナの山・座礁した貨物船・倉庫・灯台（配置だけ。純ロジック）
import { seeded } from './city-parts.js';
const COL = [0x9c4a36, 0x2f5f78, 0x4f7050, 0xb08a3a, 0x77797a, 0x7a3f5a, 0x3c4a5e];

function box40(P, x, y, z, c, along) {
  const [w, d] = along === 'x' ? [12, 2.44] : [2.44, 12]; P.block(c, x, y, z, w, 2.6, d, { m: 'metal' });
  for (const s of [-1, 1]) for (const k of [-0.32, 0, 0.32]) (along === 'x' ? P.box(0x23272a, x + k * w, y + 1.3, z + s * d / 2, 0.16, 2.4, 0.08, {}) : P.box(0x23272a, x + s * w / 2, y + 1.3, z + k * d, 0.08, 2.4, 0.16, {}));
}
function crane(P, x, z) {
  const c = 0xb8562e, H = 30;
  for (const a of [-8, 8]) for (const b of [-9, 9]) { P.box(c, x + a, H / 2, z + b, 1.3, H, 1.3, { m: 'metal', s: 1 }); P.box(0x2b2e30, x + a, 0.5, z + b, 3, 1, 1.8, {}); }
  for (const b of [-9, 9]) { P.box(c, x, 11, z + b, 16, 1.2, 1.1, { m: 'metal', s: 1 }).box(c, x, H, z + b, 18, 1.5, 1.3, { m: 'metal' }); P.pipe(c, 0.22, [x - 8, 11.5, z + b], [x + 8, H - 1, z + b]).pipe(c, 0.22, [x + 8, 11.5, z + b], [x - 8, H - 1, z + b]); }
  P.box(0x6a7175, x, H + 0.95, z + 14, 6, 0.4, 74, { m: 'metal', s: 1 }); for (const s of [-1, 1]) P.box(c, x + s * 3, H + 2.2, z + 14, 0.4, 2.2, 74, { m: 'metal' });
  P.pipe(c, 0.35, [x, H + 1, z - 9], [x, H + 17, z - 3]).pipe(0x33383b, 0.1, [x, H + 17, z - 3], [x, H + 3, z + 48]).pipe(0x33383b, 0.1, [x, H + 17, z - 3], [x, H + 3, z - 22]);
  P.block(0xd6d2c4, x, H + 1.15, z - 14, 5, 3.2, 6, { m: 'metal' }).box(0x24333c, x, H - 1.2, z + 20, 2.4, 2.4, 2.4, { m: 'glass' }).pipe(0x2a2d30, 0.05, [x, H, z + 24], [x, 15, z + 24]).box(0xc7a02c, x, 14.6, z + 24, 3, 0.7, 6, { m: 'metal' });
  P.box(0xff5a3a, x, H + 17.2, z - 3, 0.6, 0.5, 0.6, { m: 'red' }).ladder(x + 8.7, z - 9, 1, 0, H + 1.15); P.solid(x + 6, H + 0.95, z - 9, 6, 0.4, 3).box(0x6a7175, x + 6, H + 0.95, z - 9, 6, 0.4, 3, { m: 'metal' });
}
function ship(P, x, z) {   // 長さ 132 m。岸壁に寄りかかって止まっている
  const L = 132, hull = 0x3b3f45, red = 0x7a2f28;
  P.box(red, x, 1.6, z, L - 8, 3.2, 20, { m: 'metal' }).box(hull, x, 6.2, z, L, 6, 22, { m: 'metal' }).solid(x, 4.6, z, L, 9.2, 22); P.box(0x6d4a3a, x, 9.3, z, L, 0.25, 21.4, { m: 'metal' });
  for (const [k, w] of [[0, 17], [1, 11], [2, 5]]) { P.box(hull, x - L / 2 - 3 - k * 5, 6.8 + k * 0.7, z, 6, 6.4 + k, w, { m: 'metal' }).solid(x - L / 2 - 3 - k * 5, 5, z, 6, 9.6, w); }
  for (const s of [-1, 1]) { P.box(0xb9b6aa, x, 10.1, z + s * 10.9, L, 0.12, 0.12, {}); for (let u = -L / 2; u <= L / 2; u += 8) P.pipe(0xb9b6aa, 0.05, [x + u, 9.3, z + s * 10.9], [x + u, 10.1, z + s * 10.9]); }
  const rnd = seeded(77); for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const n = Math.floor(rnd() * 4); for (let k = 0; k < n; k++) box40(P, x - 48 + a * 13, 9.4 + k * 2.6, z - 7 + b * 2.7, COL[Math.floor(rnd() * 7)], 'x'); }
  P.tower(0xd5d3c8, x + 48, z, 15, 17, 18, { y: 9.4, fl: 3.2, pitch: 2.6, rnd }); P.block(0xe0ded4, x + 45, 26.4, z, 9, 3, 24, { m: 'plain' }).box(0x1d2a33, x + 40.4, 28, z, 0.2, 1.4, 23, { m: 'glass' });
  P.drum(0xa83a32, x + 58, 9.4, z, 2.2, 20, { s: 1 }).drum(0x1c1d1f, x + 58, 27, z, 2.3, 2.6); P.pipe(0xb9b6aa, 0.14, [x + 45, 29.4, z], [x + 45, 38, z]).box(0xff5a3a, x + 45, 38, z, 0.5, 0.5, 0.5, { m: 'red' });
  P.ladder(x - 20, z - 11, 0, -1, 9.4).ladder(x + 30, z - 11, 0, -1, 9.4).ladder(x + 40.4, z - 6, -1, 0, 29.4);
  P.crate(x - 58, 9.4, z, 2).crate(x + 45, 29.4, z + 6, 3);
}
export function port(P) {
  const rnd = seeded(8811), Q = 1476;   // Q = 岸壁の線。ここから南は浅い海（足首まで。歩ける）
  P.floor(0x6d7073, 336, 1330, 600, 292, 1.5, 'concrete'); P.floor(0x16323c, 336, 1578, 600, 200, 1.5, 'water'); P.block(0xa3a198, 336, 0, Q, 596, 0.6, 2.2, { m: 'stone' });
  for (let x = 50; x < 630; x += 18) P.drum(0x2c2f31, x, 0.6, Q, 0.34, 0.7); for (let x = 60; x < 630; x += 36) P.box(0x18191a, x, 0.4, Q + 1.3, 3, 1.1, 0.5, {});
  for (let a = 0; a < 9; a++) for (let b = 0; b < 7; b++) {   // コンテナの山（通り道つき。よじ登って走れる）
    const x = 168 + a * 40, z = 1232 + b * 24; if ((a === 4 && b > 1) || (a === 7 && b === 3)) continue;
    for (let q = 0; q < 2; q++) { const n = 1 + Math.floor(rnd() * 3.6); for (let k = 0; k < n; k++) box40(P, x + q * 12.6, k * 2.6, z + (k === n - 1 && rnd() < 0.3 ? 0.8 : 0), COL[Math.floor(rnd() * 7)], 'x'); }
    if (rnd() < 0.6) box40(P, x + 19 + rnd(), 0, z + 9, COL[Math.floor(rnd() * 7)], 'z');
  }
  for (const x of [190, 330, 470]) crane(P, x, Q - 16); for (const s of [-1, 1]) for (let x = 60; x < 620; x += 46) P.box(0x4b4e50, x + 20, 0.09, Q - 16 + s * 9, 46, 0.1, 0.24, { m: 'metal' });
  ship(P, 262, Q + 14.5);
  for (const z of [1262, 1322]) {   // 倉庫（中に入れる。入口は東）
    const x = 90, w = 54, d = 40, h = 11; for (const s of [-1, 1]) P.block(0x8a6a4e, x, 0, z + s * d / 2, w, h, 0.6, { m: 'metal' }); P.block(0x8a6a4e, x - w / 2, 0, z, 0.6, h, d, { m: 'metal' }); for (const s of [-1, 1]) P.block(0x8a6a4e, x + w / 2, 0, z + s * 13.5, 0.6, h, 13, { m: 'metal' });
    P.box(0x5c4a3b, x, h + 0.25, z, w + 1.6, 0.6, d + 1.6, { m: 'metal', s: 1 }).box(0xddd7be, x + 6, h - 0.9, z, 2, 0.2, 0.6, { m: 'beacon' }); P.ladder(x - 10, z + d / 2 + 0.3, 0, 1, h + 0.55);
    for (let k = 0; k < 12; k++) P.block([0x7f6040, 0x6a563e, 0x57606a][k % 3], x - 20 + (k % 4) * 6, (k > 8 ? 1.7 : 0), z - 12 + Math.floor(k / 4) * 11, 2.4, 1.7, 2.4, { m: 'plain' });
  }
  const L = [606, 1636]; P.block(0x86847c, L[0] - 40, 0, L[1], 110, 1.2, 7, { m: 'stone' }); P.block(0x86847c, L[0], 0, L[1], 16, 1.6, 16, { m: 'stone' });   // 防波堤と灯台
  for (let k = 0; k < 6; k++) P.drum(k % 2 ? 0xb23a30 : 0xdedcd2, L[0], 1.6 + k * 3.6, L[1], 3.4 - k * 0.22, 3.6, { m: 'plain', s: 1 }); P.drum(0x3a3f43, L[0], 23.2, L[1], 4, 0.4, { m: 'metal' }).solid(L[0], 23.4, L[1], 7, 0.4, 7); P.drum(0xddd7be, L[0], 23.6, L[1], 1, 2, { m: 'beacon' }).drum(0xb23a30, L[0], 25.6, L[1], 1.9, 0.7, { m: 'plain' });
  P.block(0x70777b, L[0] + 3.7, 1.6, L[1], 1, 22, 1.4, { m: 'metal' }); P.ladder(L[0] + 4.2, L[1], 1, 0, 23.6);
  for (let x = 90; x < 620; x += 66) P.lamp(x, 1448, 12, 0, 1).lamp(x, 1206, 10, 0, 1); P.sign('第4コンテナ港', 'CONTAINER PORT No.4', 46, 7, 1330, 26, -Math.PI / 2, '#123d55'); for (const z of [1320, 1340]) P.pipe(0x4b525a, 0.2, [46.4, 0, z], [46.4, 10, z]);
  for (let k = 0; k < 6; k++) P.truck(COL[k], 134, 1216 + k * 44, 'z', COL[(k + 3) % 7]);
  P.weeds(42, 630, 1186, 1470, 700, rnd).bushes(42, 630, 1186, 1216, 60, rnd);
  P.crate(90, 0, 1250, 1).crate(330, 31.15, Q - 20, 3).crate(L[0] - 2.4, 23.6, L[1] + 2.4, 2).crate(470, 0, 1440, 1);
}
