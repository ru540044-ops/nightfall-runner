// スーパーの中身（純データ）: 棚の商品・冷蔵ケース・青果・札・チラシ。座標は store-plan.js と同じ（店の中心が原点）。
//  prints: { x, y, z, w, h, d, cell, glow, yaw?, round?, inside } / foods: { m, x, y, z, yaw, s, inside }
import { storePlan, LEVELS, COLD_LEVELS, WALL } from './store-plan.js';
import { packsOf } from './store-print.js';

const rng = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
// 箱の大きさの型 [幅, 高さ, 奥行]
const BOXES = [[0.17, 0.26, 0.09], [0.2, 0.2, 0.12], [0.13, 0.22, 0.1], [0.24, 0.16, 0.14], [0.2, 0.27, 0.1]], ROUNDS = [[0.085, 0.11], [0.075, 0.23], [0.1, 0.12], [0.07, 0.2]];
const FRUIT = [['apple', 0.092], ['onion', 0.092], ['lemon', 0.1], ['potato', 0.09], ['granada', 0.118], ['banana', 0.22]];

export function storeGoods(S) {
  const plan = storePlan(S), s = plan.spec, r = rng(Math.round(S.w * 97 + S.d * 13)), prints = [], foods = [], B = packsOf('b'), C = packsOf('c'), T = packsOf('t'), pr = (o) => prints.push({ glow: 0, inside: true, ...o });
  // 1 段ぶんを、同じ商品 3〜6 個ずつの列で埋める。dir = 手前の向き（±1）
  const fill = (x0, x1, y, z, dir, room, cold) => {
    for (let x = x0; x < x1 - 0.1;) {
      const round = r() < (cold ? 0.45 : 0.3), n = 3 + Math.floor(r() * 4); let w, h, d, i;
      if (cold && r() < 0.42) { i = T[Math.floor(r() * T.length)]; w = 0.2; h = 0.24; d = 0.05; } else if (round) { [w, h] = ROUNDS[Math.floor(r() * 4)]; d = w; i = C[Math.floor(r() * C.length)]; } else { [w, h, d] = BOXES[Math.floor(r() * 5)]; i = B[Math.floor(r() * B.length)]; }
      h = Math.min(h, room); for (let k = 0; k < n && x + w < x1; k++, x += w + 0.012) { if (r() < 0.05) continue; pr({ x: x + w / 2, y: y + h / 2, z: z - dir * (d / 2 + r() * 0.03), w, h, d, cell: 'p' + i, yaw: dir < 0 ? Math.PI : 0, round: round && w === d, glow: cold ? 0.16 : 0.05 }); } x += 0.05;
    }
  };
  s.rows.forEach((z, ri) => s.segs.forEach(([x0, x1], si) => {
    for (const y of LEVELS) for (const e of [-1, 1]) fill(x0 + 0.07, x1 - 0.07, y, z + e * 0.37, e, 0.3, false);
    const n = Math.max(1, Math.round((x1 - x0) / 4)); for (let k = 0; k < n; k++) for (const e of [-1, 1]) pr({ x: x0 + ((x1 - x0) * (k + 0.5)) / n, y: 2.62, z: z + e * 0.012, w: 1.25, h: 0.46, d: 0.02, cell: 'aisle' + [3, 5, 4][(ri + si + k) % 3], yaw: e < 0 ? Math.PI : 0, glow: 0.35 });
  }));
  // 冷蔵ケース
  const cz = s.zb + WALL, D = s.cold, [c0, c1] = s.coldX; for (const y of COLD_LEVELS) fill(c0 + 0.06, c1 - 0.06, y, cz + D * (y < 0.6 ? 0.93 : 0.69), 1, 0.31, true);
  const nc = Math.max(2, Math.round((c1 - c0) / 4)); for (let k = 0; k < nc; k++) pr({ x: c0 + ((c1 - c0) * (k + 0.5)) / nc, y: 2.62, z: cz + 0.03, w: 1.7, h: 0.62, d: 0.03, cell: 'aisle' + [1, 2, 4][k % 3], glow: 0.4 });
  // 青果: 台を区切って、種類ごとに積む
  const heap = (x0, x1, z0, z1, y, kind, q, inside = true) => { const st = q * 1.02, nx = Math.max(1, Math.floor((x1 - x0) / st)), nz = Math.max(1, Math.floor((z1 - z0) / st)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) foods.push({ m: kind, x: x0 + ((x1 - x0) * (i + 0.5)) / nx + (r() - 0.5) * 0.015, y: y + r() * 0.012 + (1 - Math.abs((j + 0.5) / nz - 0.5) * 2) * 0.05, z: z0 + ((z1 - z0) * (j + 0.5)) / nz + (r() - 0.5) * 0.015, yaw: r() * 6.28, s: 0.92 + r() * 0.16, inside }); };
  s.tables.forEach(([x0, x1, z0, z1], ti) => {
    const long = x1 - x0 > z1 - z0, L = long ? x1 - x0 : z1 - z0, n = Math.max(2, Math.round(L / 0.8)); for (let k = 0; k < n; k++) {
      const [kind, q] = FRUIT[(k + ti * 2) % FRUIT.length], a = (L * k) / n + 0.05, b = (L * (k + 1)) / n - 0.05;
      if (long) heap(x0 + a, x0 + b, z0 + 0.05, z1 - 0.05, 0.68, kind, q); else heap(x0 + 0.05, x1 - 0.05, z0 + a, z0 + b, 0.68, kind, q);
      pr(long ? { x: x0 + (a + b) / 2, y: 0.86, z: z1 + 0.012, w: 0.24, h: 0.12, d: 0.012, cell: k % 2 ? 'price' : 'sale', glow: 0.1 } : { x: x1 + 0.012, y: 0.86, z: z0 + (a + b) / 2, w: 0.24, h: 0.12, d: 0.012, cell: k % 2 ? 'price' : 'sale', yaw: Math.PI / 2, glow: 0.1 });
    }
  });
  if (s.island) pr({ x: (s.island[0] + s.island[1]) / 2, y: 2.62, z: s.zf - 2.2, w: 1.25, h: 0.46, d: 0.02, cell: 'aisle0', glow: 0.35 });
  for (const [x, z, q] of s.crates) { const [k, f] = FRUIT[x < s.doorX - 3.2 ? 0 : 2]; heap(x - q / 2 + 0.05, x + q / 2 - 0.05, z - q / 2 + 0.05, z + q / 2 - 0.05, q - 0.12, k, f, false); }
  // 外の印刷物: 看板・入口とレジの札・ガラスのチラシ・自動販売機
  const out = (o) => pr({ inside: false, ...o }), g = s.sign; out({ x: 0, y: g.y, z: g.z, w: g.w, h: g.h, d: 0.12, cell: 'sign', glow: 1 }); out({ x: s.doorX, y: 3.95, z: s.zf + 0.03, w: 1.05, h: 0.39, d: 0.04, cell: 'enter', glow: 0.7 }); out({ x: s.winX, y: 3.95, z: s.zf + 0.03, w: 1.05, h: 0.39, d: 0.04, cell: 'reg', glow: 0.7 });
  const [vx, vz] = s.vend; out({ x: vx, y: 0.97, z: vz + 0.37, w: 0.96, h: 1.78, d: 0.02, cell: 'vend', glow: 0.75 });
  for (const [a, b] of [[s.xl, s.doorX - 1.7], [s.doorX + 1.7, s.winX - 1.9], [s.winX + 1.9, s.xr]]) if (b - a > 1.6) { const n = Math.min(3, Math.floor((b - a - 0.7) / 0.85)); for (let k = 0; k < n; k++) out({ x: a + 0.8 + k * 0.72, y: 1.62, z: s.zf - 0.17, w: 0.52, h: 0.74, d: 0.006, cell: 'flyer' + ((k + (a > 0 ? 1 : 0)) % 3), glow: 0.12 }); }
  return { plan, prints, foods };
}
