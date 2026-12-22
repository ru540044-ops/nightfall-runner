// 高速道路（車道 30 m、片側 3 車線）と、街の外周の封鎖壁。マスごとに部品を作る（純ロジック）。
import { BOUNDS, CX, CZ, NEW, roadAt } from './city-bounds.js';
import { createParts, seeded } from './city-parts.js';

// 2 マス幅の道で、番号の小さい方のマス
const LEAD_I = new Set([-81, -43, 0, 42, 80]), LEAD_J = new Set([-74, -40, -1, 39, 73]);
const CARS = [0x7d3b34, 0x39566a, 0x8c8a82, 0x6d6951, 0x2e3033, 0x9aa3a8];
/** 道 1 マスぶん。lead（2 マスの小さい方）の時だけ、48 m の幅をまとめて作る */
export function roadCell(i, j) {
  const r = roadAt(i, j); if (!r) return null;
  const P = createParts(), rnd = seeded(((i + 200) * 7919 + (j + 200) * 104729) % 2147483646 + 1), x = i * CX, z = j * CZ;
  P.floor(0x565a60, x, z, CX, CZ, 1);
  if (r.v && r.h) { P.floor(0x4e5258, x, z, CX, CZ, 2); return P.list; }
  if (!(r.v ? LEAD_I : LEAD_J).has(r.v ? i : j)) return P.list;
  // u = 道の横方向、s = 進む方向。len = 1 マスの長さ
  const len = r.v ? CZ : CX, cu = (r.v ? x : z) + (r.v ? CX : CZ) / 2, cs = r.v ? z : x;
  const box = (c, u, y, s, wu, h, ws, o) => (r.v ? P.box(c, cu + u, y, cs + s, wu, h, ws, o) : P.box(c, cs + s, y, cu + u, ws, h, wu, o));
  const pole = (c, rad, u0, y0, s0, u1, y1, s1) => (r.v ? P.pipe(c, rad, [cu + u0, y0, cs + s0], [cu + u1, y1, cs + s1]) : P.pipe(c, rad, [cs + s0, y0, cu + u0], [cs + s1, y1, cu + u1]));
  const line = (c, u, s, w, l) => box(c, u, 0.08, s, w, 0.03, l);
  box(0x474b51, 0, 0.045, 0, 30, 0.04, len, { m: 'street' });
  for (const k of [-1, 1]) {
    line(0xd9d6c8, k * 14.3, 0, 0.18, len); line(0xc99a2e, k * 1.5, 0, 0.16, len);
    for (const lane of [5.6, 9.9]) for (const s of [-0.25, 0.25]) line(0xd9d6c8, k * lane, s * len, 0.15, 4.6);
    // ガードレール: 街の小道と合う所（マスの境目）は 7 m あける
    const L = len - 7; box(0x8b9297, k * 16.4, 0.72, 0, 0.1, 0.34, L, { m: 'metal', s: 1 });
    for (let s = -L / 2; s <= L / 2 + 0.01; s += L / 5) pole(0x5c6267, 0.06, k * 16.5, 0, s, k * 16.5, 0.92, s);
  }
  const n = r.v ? j : i, gap = ((n % 6) + 6) % 6 === 3;   // U ターンできる切れ目
  if (!gap) { box(0xa5a49c, 0, 0.45, 0, 0.62, 0.9, len, { m: 'stone', s: 1 }); box(0xa5a49c, 0, 0.16, 0, 1, 0.32, len, { m: 'stone' }); }
  if (((n % 2) + 2) % 2 === 0 && !gap) {   // 両側へ腕の出た照明
    pole(0x4b525a, 0.13, 0, 0.9, 0, 0, 11, 0); for (const k of [-1, 1]) { pole(0x4b525a, 0.07, 0, 10.6, 0, k * 4.4, 11.3, 0); box(0xddd7be, k * 4.4, 11.16, 0, 1.1, 0.16, 0.36, { m: 'beacon' }); }
  }
  const at = (u, s) => (r.v ? [cu + u, cs + s] : [cs + s, cu + u]);
  if (rnd() < 0.42) { const k = rnd() < 0.5 ? -1 : 1, [a, b] = at(k * (12.4 + rnd() * 0.6), (rnd() - 0.5) * (len - 8)); if (rnd() < 0.2) P.truck(CARS[Math.floor(rnd() * 6)], a, b, r.v ? 'z' : 'x'); else P.car(CARS[Math.floor(rnd() * 6)], a, b, r.v ? 'z' : 'x'); }
  for (let q = 0; q < 3; q++) { const d = 0.1 + rnd() * 0.28, [a, b] = at((rnd() - 0.5) * 44, (rnd() - 0.5) * len); P.box(0x8d8b84, a, d * 0.4, b, d, d * 0.6, d, { m: 'stone', r: [rnd() * 3, rnd() * 3, rnd()] }); }
  return P.list;
}
/** 外周の封鎖壁（高さ 13 m）。端のマスの外側に 1 枚ずつ */
export function wallCell(i, j) {
  const P = createParts(), H = 13, put = (x, z, w, d, nx, nz) => {
    P.block(0x8a8d8c, x, 0, z, w, H, d, { m: 'stone' }).box(0x5d6163, x - nx * 0.5, H + 0.2, z - nz * 0.5, w + 0.5, 0.5, d + 0.5, { m: 'stone' }).box(0xc7a02c, x - nx * 0.62, 1.4, z - nz * 0.62, nx ? 0.06 : w, 0.5, nz ? 0.06 : d, {});
    if ((i + j) % 2 === 0) P.box(0xddd7be, x - nx * 0.9, H - 0.6, z - nz * 0.9, 0.5, 0.3, 0.5, { m: 'beacon' });
  };
  if (Math.abs(i) === NEW.i) { const s = Math.sign(i); put((s > 0 ? BOUNDS.x1 : BOUNDS.x0) - s * 0.6, j * CZ, 1.2, CZ, s, 0); }
  if (Math.abs(j) === NEW.j) { const s = Math.sign(j); put(i * CX, (s > 0 ? BOUNDS.z1 : BOUNDS.z0) - s * 0.6, CX, 1.2, 0, s); }
  return P.list;
}

/** 道の上の案内板（門の形）。街から出て最初の分かれ道と、外側から街へ戻る向き */
export function gantries(P) {
  const G = (x, z, along, yaw, text, sub) => {   // along: 道の向き。板は右の車線の上
    const s = Math.sin(yaw), c = Math.cos(yaw), v = along === 'z';
    for (const k of [-1, 1]) { const px = v ? x + k * 17.4 : x, pz = v ? z : z + k * 17.4; P.pipe(0x4b525a, 0.26, [px, 0, pz], [px, 9.4, pz]).solid(px, 4.7, pz, 0.5, 9.4, 0.5); }
    P.box(0x4b525a, x, 9.2, z, v ? 0.4 : 0.6, 0.6, v ? 0.4 : 0.6, { m: 'metal' }); P.box(0x4b525a, x, 9.2, z, v ? 35 : 0.5, 0.5, v ? 0.5 : 35, { m: 'metal' });
    P.sign(text, sub, x + s * 0.5, 9.3, z + c * 0.5, 13, yaw);
  };
  const E = -Math.PI / 2, W = Math.PI / 2;   // E = 東へ走る人に見える（板は西向き）
  G(1078, -13, 'x', E, '封鎖空港　↖', 'AIRPORT  左の出口'); G(1890, -13, 'x', W, '市街地　↑', 'DOWNTOWN  2 km');
  G(-1078, -13, 'x', W, '鉄錆工場地帯　↖', 'IRONWORKS  左の出口'); G(-1890, -13, 'x', E, '市街地　↑', 'DOWNTOWN  2 km');
  G(12, 1086, 'z', Math.PI, 'コンテナ港　↖', 'CONTAINER PORT  左の出口'); G(12, 1870, 'z', 0, '市街地　↑', 'DOWNTOWN  2 km');
  G(12, -1086, 'z', 0, '中央病院　↖', 'HOSPITAL  左の出口'); G(12, -1870, 'z', Math.PI, '市街地　↑', 'DOWNTOWN  2 km');
  G(-1932, 1110, 'z', Math.PI, '見晴らしの森　↖', 'LOOKOUT WOODS  左の森');
  return P;
}
