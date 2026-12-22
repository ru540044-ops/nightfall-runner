// 夢の跡ランド: 観覧車・ジェットコースター・メリーゴーラウンド・お城（配置だけ。純ロジック）
import { seeded } from './city-parts.js';
import { rides } from './city-amuse2.js';
import { gable, PAINT, round, stairs } from './city-kit.js';


/** コースターの線路の通り道。t = 0..1 → [x, 高さ, z] */
export function coasterAt(t) {
  const W = 118, D = 58, R = 20, sx = W - 2 * R, sz = D - 2 * R, per = 2 * (sx + sz) + 2 * Math.PI * R; let s = (((t % 1) + 1) % 1) * per, x, z;
  const arc = (Math.PI * R) / 2, seg = [[sx, 0], [arc, 1], [sz, 2], [arc, 3], [sx, 4], [arc, 5], [sz, 6], [arc, 7]]; let k = 0; while (k < 7 && s > seg[k][0]) { s -= seg[k][0]; k++; } const a = s / R;
  if (k === 0) [x, z] = [-sx / 2 + s, -D / 2]; else if (k === 1) [x, z] = [sx / 2 + R * Math.sin(a), -D / 2 + R - R * Math.cos(a)]; else if (k === 2) [x, z] = [W / 2, -sz / 2 + s]; else if (k === 3) [x, z] = [W / 2 - R + R * Math.cos(a), sz / 2 + R * Math.sin(a)];
  else if (k === 4) [x, z] = [sx / 2 - s, D / 2]; else if (k === 5) [x, z] = [-sx / 2 - R * Math.sin(a), D / 2 - R + R * Math.cos(a)]; else if (k === 6) [x, z] = [-W / 2, sz / 2 - s]; else [x, z] = [-W / 2 + R - R * Math.cos(a), -sz / 2 - R * Math.sin(a)];
  const u = ((t % 1) + 1) % 1, hill = (c, w, h) => { const d = Math.abs(u - c); return d < w ? h * (0.5 + 0.5 * Math.cos((d / w) * Math.PI)) : 0; };
  return [x, 3 + hill(0.33, 0.22, 19) + hill(0.62, 0.11, 9) + hill(0.82, 0.09, 6), z];
}
export function amuse(P) {
  const rnd = seeded(8111), X = -180, Z = 1443; P.floor(0x77706a, X, Z, 334, 310, 1, 'stone').floor(0x9a8f80, X, Z, 334, 14, 2.4).floor(0x9a8f80, X - 20, Z, 12, 300, 2.1);
  // 入口の門（東の道に向く）
  for (const s of [-1, 1]) { P.drum(0xe0d6c0, -26, 0, Z + s * 11, 3, 10, { m: 'stone', s: 1 }).drum(PAINT[0], -26, 10, Z + s * 11, 3.4, 0.8, { m: 'plain' }).drum(PAINT[0], -26, 10.8, Z + s * 11, 2.2, 1.6, { m: 'plain' }).drum(PAINT[1], -26, 12.4, Z + s * 11, 1, 1.8, { m: 'plain' }); P.block(0xc9bda4, -26, 0, Z + s * 44, 1, 4, 60, { m: 'stone' }); }
  P.sign('夢の跡ランド', 'DREAMLAND', -24.4, 8.4, Z, 17, Math.PI / 2, '#7a2f6a').box(PAINT[2], -26, 11.2, Z, 1, 0.8, 18, {}); for (let k = 0; k < 6; k++) P.block(0x8d8f8a, -38, 0, Z - 8 + k * 3.2, 1.6, 2.2, 1.1, { m: 'metal' });
  // 観覧車（半径 24 m。入口の方＝東を向く。遠くからの目印）
  const W = { x: -262, y: 28, z: 1348 }, R = 24, at = (a, r, d) => [W.x + d, W.y + Math.sin(a) * r, W.z + Math.cos(a) * r];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * 6.2832, b = ((k + 1) / 24) * 6.2832; for (const d of [-1.8, 1.8]) { P.pipe(0xc0392b, 0.34, at(a, R, d), at(b, R, d), 'plain').pipe(0xe4dccb, 0.18, at(a, R - 5, d), at(b, R - 5, d), 'plain'); if (k % 2 === 0) P.pipe(0xe4dccb, 0.17, at(a, 0.6, d), at(a, R, d), 'plain'); }
    if (k % 2 === 0) { const q = at(a, R, 0), c = PAINT[(k / 2) % 6]; for (const d of [-2.2, 2.2]) { const e = at(a + 0.13, R, d); P.box(k % 4 ? 0xffc25a : 0xfff0c0, e[0], e[1], e[2], 0.5, 0.5, 0.5, { m: 'beacon' }); } P.pipe(0x9aa1a5, 0.1, at(a, R, -1.8), at(a, R, 1.8)).box(c, q[0], q[1] - 2, q[2], 2.6, 1.2, 2.4, { m: 'plain' }).box(0x35505e, q[0], q[1] - 0.9, q[2], 2.4, 1, 2.2, { m: 'glass' }).box(c, q[0], q[1] - 0.3, q[2], 2.7, 0.24, 2.5, { m: 'plain' }).solid(q[0], q[1] - 1.4, q[2], 2.6, 2.3, 2.4); }
  }
  P.pipe(0xc0392b, 1.1, at(0, 0, -3.6), at(0, 0, 3.6), 'plain'); for (const d of [-3.4, 3.4]) for (const s of [-1, 1]) P.pipe(0x7a4f86, 0.55, [W.x + d * 1.7, 0, W.z + s * 12], [W.x + d, W.y, W.z], 'plain'); P.block(0x9a8f80, W.x, 0, W.z, 9, 1.1, 16, { m: 'stone' }).solid(W.x, W.y - 0.6, W.z, 7, 0.8, 1.8);
  // ジェットコースター: 線路の上を歩いて登れる
  const C = { x: -120, z: 1536 }, N = 150; for (let k = 0; k < N; k++) {
    const a = coasterAt(k / N), b = coasterAt((k + 1) / N), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, w = [C.x + (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, C.z + (a[2] + b[2]) / 2];
    for (const s of [-0.7, 0.7]) P.pipe(0xb5452f, 0.09, [C.x + a[0] + nx * s, a[1] + 0.12, C.z + a[2] + nz * s], [C.x + b[0] + nx * s, b[1] + 0.12, C.z + b[2] + nz * s]);
    P.box(0x6d7478, w[0], w[1] - 0.04, w[2], 2, 0.1, 0.5, { m: 'metal', r: [0, Math.atan2(-nz, nx), 0] }).solid(w[0], w[1] - 0.25, w[2], Math.abs(dx) + 1.7 * Math.abs(nx) + 0.5, 0.5, Math.abs(dz) + 1.7 * Math.abs(nz) + 0.5);
    if (k % 4 === 0 && a[1] > 3.4) for (const s of [-1, 1]) P.pipe(0xc6cacc, 0.13, [C.x + a[0] + nx * s * 2.2, 0, C.z + a[2] + nz * s * 2.2], [C.x + a[0] + nx * s * 0.7, a[1], C.z + a[2] + nz * s * 0.7]);
  }
  const sx = C.x - 10, sz = C.z - 29; P.block(0x8b8d88, sx, 0, sz - 4.6, 30, 3, 6, { m: 'stone' }).box(0x3f6f86, sx, 7, sz - 2, 32, 0.24, 12, { m: 'metal' }); for (const x of [-15, 0, 15]) P.pipe(0xc6cacc, 0.14, [sx + x, 3, sz - 6.8], [sx + x, 7, sz - 6.8]); stairs(P, sx, sz - 13.6, 'z+', 10, 0.3, 0.6, 5);
  for (let k = 0; k < 4; k++) P.box(PAINT[k % 3], sx - 7 + k * 3.4, 3.8, sz, 3, 1, 1.5, { m: 'metal' }).box(0x23272b, sx - 7.4 + k * 3.4, 4.5, sz, 1.2, 0.6, 1.3, {}); P.solid(sx - 1.9, 4, sz, 13.4, 1.6, 1.5);
  const top = coasterAt(49.5 / N); P.crate(C.x + top[0], top[1], C.z + top[2], 3);
  // メリーゴーラウンド
  const M = [-92, 1370]; P.drum(0xd9cfb8, M[0], 0, M[1], 10, 0.8, { m: 'stone' }); round(P, M[0], 0, M[1], 10, 0.8); for (let k = 0; k < 4; k++) P.drum(k % 2 ? 0xe4dccb : PAINT[0], M[0], 5.4 + k * 0.7, M[1], 10.4 - k * 2.6, 0.7, { m: 'plain' }); P.drum(PAINT[1], M[0], 0.8, M[1], 2, 4.6, { m: 'plain', s: 1 });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832, x = M[0] + Math.cos(a) * 7.4, z = M[1] + Math.sin(a) * 7.4, y = 1.9 + (k % 3) * 0.3; P.pipe(0xd8a83a, 0.05, [x, 0.8, z], [x, 5.4, z]).box([0xe4e1d6, 0x6d5136, 0x2f3338][k % 3], x, y, z, 0.5, 0.6, 1.5, { r: [0, -a, 0] }).box([0xe4e1d6, 0x6d5136, 0x2f3338][k % 3], x - Math.sin(a) * -0.8, y + 0.6, z + Math.cos(a) * 0.8, 0.3, 0.9, 0.4, { r: [0.4, -a, 0] }).box(PAINT[k % 6], x, y + 0.36, z, 0.56, 0.14, 0.6, { r: [0, -a, 0] }); }
  // お城（屋上へはしご）
  const K = [-306, 1486]; P.block(0xbdb6c4, K[0], 0, K[1], 30, 11, 22, { m: 'stone' }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = K[0] + a * 15, z = K[1] + b * 11; P.drum(0xc9c2cf, x, 0, z, 3.2, 17, { m: 'stone', s: 1 }).drum(PAINT[4], x, 17, z, 3.7, 1.4, { m: 'plain' }).drum(PAINT[4], x, 18.4, z, 2.6, 1.8, { m: 'plain' }).drum(PAINT[4], x, 20.2, z, 1.4, 2, { m: 'plain' }).pipe(0xd8a83a, 0.07, [x, 22, z], [x, 24.6, z]); P.box(0xffe0a8, x + a * 0.2, 12, z + b * 3.15, 0.9, 2, 0.2, { m: 'lit' }); }
  P.box(0x4a3a2c, K[0] + 15.05, 2.4, K[1], 0.2, 4.8, 5, {}).box(0xd8a83a, K[0] + 15.1, 8, K[1], 0.2, 2.4, 2.4, { m: 'metal' }); for (const u of [-7, 7]) P.box(0xffe0a8, K[0] + 15.05, 7, K[1] + u, 0.2, 2.4, 1.2, { m: 'lit' }); for (let k = 0; k < 9; k++) P.box(0xbdb6c4, K[0] - 12 + k * 3, 11.5, K[1] - 10.6, 1.5, 1, 0.7, { m: 'stone' }).box(0xbdb6c4, K[0] - 12 + k * 3, 11.5, K[1] + 10.6, 1.5, 1, 0.7, { m: 'stone' }); P.ladder(K[0], K[1] + 11.1, 0, 1, 11).crate(K[0] - 5, 11, K[1], 2);
  // 屋台・コーヒーカップ・ベンチ・街灯・木
  for (let k = 0; k < 10; k++) { const x = -60 - k * 21, s = k % 2 ? 1 : -1, z = Z + s * 13; if (Math.abs(x + 200) < 9) continue; P.block(0xd9cfb8, x, 0, z, 6, 1.1, 3.4, {}).box(0x4a3a2c, x, 2, z + s * 1.5, 6, 1.9, 0.2, {}); for (let q = 0; q < 6; q++) P.box(q % 2 ? 0xe4dccb : PAINT[k % 6], x - 2.75 + q * 1.1, 3.2, z - s * 0.4, 1.1, 0.12, 4.6, { r: [-s * 0.18, 0, 0] }); for (const q of [-2.9, 2.9]) P.pipe(0x6d7478, 0.06, [x + q, 0, z - s * 1.7], [x + q, 3, z - s * 1.7]); }
  for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.2832, x = -170 + Math.cos(a) * 7, z = 1366 + Math.sin(a) * 7; P.drum(PAINT[k % 6], x, 0.3, z, 1.7, 1, { m: 'plain', s: 1 }).drum(0xe4dccb, x, 1.3, z, 1.75, 0.12, { m: 'plain' }).drum(0xd8a83a, x, 0.5, z, 0.25, 1, { m: 'plain' }); } round(P.drum(0x8d8f8a, -170, 0, 1366, 10.5, 0.3, { m: 'stone' }), -170, 0, 1366, 10.5, 0.3);
  for (let x = -330; x < -40; x += 36) P.lamp(x, Z - 7.8, 6, 0, 1).lamp(x + 18, Z + 7.8, 6, 0, -1); for (let k = 0; k < 40; k++) { const e = k % 4, u = rnd(); P.tree('leaf', e < 2 ? -338 + u * 300 : e === 2 ? -342 : -30, e === 0 ? 1294 + rnd() * 6 : e === 1 ? 1590 + rnd() * 5 : 1300 + u * 290 < 1500 && e === 3 && 1300 + u * 290 > 1385 ? 1300 : 1300 + u * 290, 6 + rnd() * 3, 700 + k); }
  for (let k = 0; k < 60; k++) P.box([0xcfcfc6, 0xb5452f, 0x3f6f86, 0xd8a83a][k % 4], -330 + rnd() * 295, 0.12, 1300 + rnd() * 285, 0.4 + rnd() * 0.6, 0.12, 0.3 + rnd() * 0.5, { r: [0, rnd() * 3, 0] }); P.weeds(-344, -16, 1290, 1596, 620, rnd).bushes(-344, -30, 1290, 1330, 30, rnd).bushes(-344, -30, 1575, 1596, 40, rnd);
  P.crate(-92, 0.8, 1376.4, 1).crate(-170, 0.3, 1366, 1).crate(-259.5, 1.1, 1352, 2).crate(-318, 0, 1390, 1);
  rides(P, rnd); gable(P, 0x5f4930, -318, 3, 1390, 9, 7, 1.6); for (const a of [-4, 4]) for (const b of [-3, 3]) P.pipe(0x5f4930, 0.12, [-318 + a, 0, 1390 + b], [-318 + a, 3, 1390 + b], 'plain');
}
