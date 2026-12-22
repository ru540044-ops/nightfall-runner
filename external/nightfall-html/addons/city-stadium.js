// 第4スタジアム: 観客席・芝生・照明塔・避難テント（配置だけ。純ロジック）
import { seeded } from './city-parts.js';
import { guard, lattice, rectLine, ringLine } from './city-kit.js';

export function stadium(P) {
  const rnd = seeded(6607), X = -1152, Z = -676, fx = 52, fz = 34, N = 11, RUN = 2.1, RISE = 0.95; P.floor(0x696c70, X, Z, 214, 232, 1).floor(0x4f7a42, X, Z, fx * 2, fz * 2, 3, 'stone').floor(0x9a5a42, X, Z, fx * 2 + 14, fz * 2 + 14, 2, 'stone');
  for (let k = 0; k < 8; k++) if (k % 2) P.box(0x5b8a4c, X - fx + 6.5 + k * 13, 0.1, Z, 13, 0.02, fz * 2, { m: 'stone' });
  const y = 0.125; rectLine(P, 0xe4e6de, X, Z, 96, 60, 0.2, y); P.box(0xe4e6de, X, y, Z, 0.2, 0.03, 60, {}); ringLine(P, 0xe4e6de, X, Z, 9, 26, 0.2, y); for (const s of [-1, 1]) { rectLine(P, 0xe4e6de, X + s * 40, Z, 16, 36, 0.2, y); const g = X + s * 48.4; for (const q of [-3.7, 3.7]) P.pipe(0xe4e6de, 0.08, [g, 0, Z + q], [g, 2.5, Z + q]); P.pipe(0xe4e6de, 0.08, [g, 2.5, Z - 3.7], [g, 2.5, Z + 3.7]).box(0xc6cacc, g + s * 1.4, 1.2, Z, 0.04, 2.4, 7.2, { m: 'glass' }); }
  // 観客席: 4 面 × 11 段。東西の真ん中は出入口
  const seat = [0x35607a, 0xa8453a, 0xb8b2a2];
  for (let k = 0; k < N; k++) {
    const h = 1.2 + k * RISE, dx = fx + 9 + k * RUN, dz = fz + 9 + k * RUN, c = 0x8f918c, col = seat[Math.floor(k / 4)];
    for (const s of [-1, 1]) {
      P.block(c, X, 0, Z + s * dz, fx * 2 + 16, h, RUN, { m: 'stone' }); for (const q of [-3, -2, -1, 0, 1, 2, 3]) P.box(col, X + q * 17, h + 0.24, Z + s * (dz + 0.3), 15, 0.46, 0.6, {});
      for (const g of [-1, 1]) { const L = fz + 3.5, m = 5 + L / 2; P.block(c, X + s * dx, 0, Z + g * m, RUN, h, L, { m: 'stone' }); for (const q of [-1, 1]) P.box(col, X + s * (dx + 0.3), h + 0.24, Z + g * m + q * 9.3, 0.6, 0.46, 16, {}); }
    }
  }
  const H = 1.2 + (N - 1) * RISE, ox = fx + 9 + N * RUN + 0.2, oz = fz + 9 + N * RUN + 0.2;
  for (const s of [-1, 1]) {   // 外壁・屋根・柱
    P.box(0xa9aba6, X, (H + 1.4) / 2, Z + s * oz, fx * 2 + 18, H + 1.4, 0.8, { m: 'stone', s: 1 }); for (const u of [-1, 0, 1]) P.box(0xc6cacc, X + (u * (fx * 2 + 20)) / 3, H + 7, Z + s * (oz - 6), (fx * 2 + 20) / 3, 0.3, 14, { m: 'metal', r: [s * 0.1, 0, 0] }); for (const g of [-1, 1]) P.box(0xa9aba6, X + s * ox, (H + 1.4) / 2, Z + g * (5 + (fz + 5) / 2), 0.8, H + 1.4, fz + 5, { m: 'stone', s: 1 });
    for (let q = -3; q <= 3; q++) P.pipe(0x59626a, 0.24, [X + q * 18, 0, Z + s * (oz + 0.8)], [X + q * 18, H + 7.6, Z + s * (oz - 0.4)]).box(0x6d7072, X + q * 18, 5, Z + s * (oz + 0.8), 1, 10, 0.8, { m: 'stone' }); P.box(0xa9aba6, X + s * (ox - 11), 6.6, Z, 24, 0.6, 10.6, { m: 'stone', s: 1 }).box(0xddd7be, X + s * (ox - 11), 6.2, Z, 16, 0.1, 0.5, { m: 'beacon' });
  }
  P.sign('第4スタジアム', 'SECTOR 4 STADIUM', X + ox + 0.9, 9.6, Z, 20, Math.PI / 2, '#1f5a3a'); P.box(0x23272b, X - ox + 3, H + 7, Z, 1.2, 8, 20, { m: 'metal' }).box(0xffb340, X - ox + 3.7, H + 8.4, Z - 4, 0.1, 2.6, 3, { m: 'beacon' }).box(0xffb340, X - ox + 3.7, H + 8.4, Z + 4, 0.1, 2.6, 3, { m: 'beacon' }).box(0xe4e6de, X - ox + 3.7, H + 5, Z, 0.1, 0.8, 16, {}); for (const s of [-1, 1]) P.pipe(0x59626a, 0.3, [X - ox + 3, H - 1, Z + s * 8], [X - ox + 3, H + 4, Z + s * 8]);
  // 照明塔 4 本。1 本は、はしごで上まで登れる
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = X + a * 92, z = Z + b * 84; lattice(P, x, z, 5, 34, 0x7b8388, 0.4); P.box(0x4b525a, x, 34.2, z, 5, 0.4, 5, { m: 'metal', s: 1 }).box(0x3a4048, x - a * 2, 37.4, z - b * 1, 0.6, 5.6, 9, { m: 'metal', r: [0, a * b * 0.7, 0] }); for (let k = 0; k < 8; k++) P.box(0xf0ecd8, x - a * 2.5 + (k % 4 - 1.5) * -a * b * 1.35, 36.2 + Math.floor(k / 4) * 2.4, z - b * 1.3 + (k % 4 - 1.5) * 1.6, 0.5, 1.5, 1.2, { m: 'beacon', r: [0, a * b * 0.7, 0] }); if (a > 0 && b > 0) P.ladder(x + 2.6, z, 1, 0, 34.4).crate(x, 34.4, z + 1.4, 3); }
  // 芝生の避難テントと、外の車・木
  for (let k = 0; k < 18; k++) { const x = X - 38 + (k % 6) * 15 + rnd() * 3, z = Z - 18 + Math.floor(k / 6) * 17 + rnd() * 3, c = [0xb9b49c, 0x55634a, 0x3f6f86][k % 3]; if (Math.abs(x - X) < 5) continue; for (const s of [-1, 1]) P.box(c, x + s * 1, 1.05, z, 2.6, 0.08, 4, { r: [0, 0, -s * 0.86] }); P.solid(x, 0.9, z, 1.6, 1.8, 3.8); }
  for (let k = 0; k < 50; k++) P.box([0xcfcfc6, 0x5b6b48, 0x7f6040, 0xa8453a][k % 4], X - 48 + rnd() * 96, 0.2, Z - 30 + rnd() * 60, 0.4 + rnd() * 0.6, 0.2, 0.3 + rnd() * 0.6, { r: [0, rnd() * 3, 0] }); guard(P, X - 20, Z + 4, 7, 1, 0);
  for (let k = 0; k < 16; k++) { if (rnd() < 0.3) continue; P.car([0x7d3b34, 0x39566a, 0x8c8a82, 0x2e3033][k % 4], X - 78 + k * 10, Z + 104 + rnd(), 'z'); } for (let k = 0; k < 12; k++) P.tree('leaf', X - 88 + k * 16, Z - 108, 7 + rnd() * 2, 1300 + k); for (let x = X - 80; x <= X + 80; x += 40) P.lamp(x, Z + 96, 9, 0, 1);
  P.weeds(X - 50, X + 50, Z - 33, Z + 33, 300, rnd).weeds(X - 104, X + 104, Z - 114, Z - 92, 160, rnd).weeds(X - 104, X + 104, Z + 92, Z + 114, 120, rnd);
  P.crate(X, 0.09, Z, 1).crate(X - 20, 7, Z + 5, 2).crate(X + 20, H, Z - (fz + 9 + 10 * RUN), 2).crate(X + 60, 0.03, Z + 100, 1);
}
