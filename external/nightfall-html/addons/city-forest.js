// 見晴らしの森: 木・段々の丘と展望台・廃屋・池・たき火（配置だけ。純ロジック）
import { seeded } from './city-parts.js';

function cabin(P, x, z, face, rnd) {   // 6 × 7 m の廃屋。入口は face 側（±1 = z 方向）
  const c = 0x6e543c, w = 6.4, d = 7.4, h = 2.9; for (const s of [-1, 1]) P.block(c, x + s * w / 2, 0, z, 0.24, h, d, {}); P.block(c, x, 0, z - face * d / 2, w, h, 0.24, {}); for (const s of [-1, 1]) P.block(c, x + s * 2.1, 0, z + face * d / 2, 2.2, h, 0.24, {}); P.box(c, x, h - 0.3, z + face * d / 2, 2.2, 0.6, 0.24, {});
  for (const s of [-1, 1]) P.box(0x4b3a2c, x + s * 1.95, h + 1, z, 4.6, 0.18, d + 1.2, { r: [0, 0, -s * 0.5] }); P.solid(x, h + 0.9, z, 4.4, 1.6, d); P.floor(0x5d4835, x, z, w, d, 3, 'plain'); P.box(0x1f2a30, x - w / 2 - 0.02, 1.6, z, 0.3, 1.1, 1.6, { m: rnd() < 0.5 ? 'lit' : 'glass' }).block(0x7f6040, x - 1.8, 0, z - face * 2.4, 1.6, 0.8, 1, {});
  P.pipe(0x55504a, 0.24, [x + 1.8, 0, z - face * 2.6], [x + 1.8, h + 2.6, z - face * 2.6], 'stone');
}
export function forest(P) {
  const rnd = seeded(6607), C = [-1580, 1530], pond = [-1390, 1700], clear = [[C[0], C[1], 78], [pond[0], pond[1], 44], [-1290, 1230, 16], [-1720, 1330, 20], [-1450, 1330, 18], [-1790, 1700, 18], [-1600, 1780, 16]];
  P.floor(0x4c6a38, -1572, 1534, 668, 698, 1.5, 'concrete'); const path = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 5); for (let k = 0; k <= n; k++) P.floor(0x7b6a50, x0 + ((x1 - x0) * k) / n + rnd() * 0.8, z0 + ((z1 - z0) * k) / n + rnd() * 0.8, 5.6, 5.6, 3 + (k % 2), 'concrete'); };
  path(-1236, 1230, -1450, 1318); path(-1450, 1318, -1532, 1490); path(-1720, 1342, -1620, 1486); path(-1548, 1580, -1420, 1680); path(-1610, 1580, -1600, 1768); path(-1640, 1560, -1780, 1690);
  const onPath = []; for (const q of P.list) if (q.c === 0x7b6a50) onPath.push([q.x, q.z]);
  for (let k = 0; k < 2100; k++) {   // 木。小道・広場・道路ぎわは空ける
    const x = -1900 + rnd() * 656, z = 1192 + rnd() * 684; if (clear.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || onPath.some(([a, b]) => Math.abs(x - a) < 5 && Math.abs(z - b) < 5)) continue;
    P.tree(rnd() < 0.72 ? 'pine' : 'leaf', x, z, 7 + rnd() * 9, Math.floor(rnd() * 1e6));
  }
  // 段々の丘（1 段 2.1 m。よじ登れる）と、木組みの展望台
  for (let k = 0; k < 5; k++) { const w = 112 - k * 21, d = 96 - k * 18; P.block(0x6e6a5e, C[0], k * 2.1, C[1], w, 2.1, d, { m: 'stone' }).box(0x4d6440, C[0], (k + 1) * 2.1 + 0.02, C[1], w - 0.3, 0.06, d - 0.3, { m: 'concrete' }); }
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) P.block(0x77705f, C[0] + s * (56 - k * 10.5) + s * 1.6, k * 2.1, C[1] + 8, 3.2, 1.05, 5, { m: 'stone' });   // 登り口の踏み段
  const B = 10.5, T = B + 17; for (const a of [-3, 3]) for (const b of [-3, 3]) P.box(0x5f4a35, C[0] + a, B + 8.5, C[1] + b, 0.44, 17, 0.44, { s: 1 }); for (let y = B + 3; y < T; y += 4.6) for (const s of [-1, 1]) { P.pipe(0x6e573f, 0.11, [C[0] - 3, y, C[1] + s * 3], [C[0] + 3, y + 3.6, C[1] + s * 3], 'plain').pipe(0x6e573f, 0.11, [C[0] + s * 3, y + 3.6, C[1] - 3], [C[0] + s * 3, y, C[1] + 3], 'plain'); }
  P.box(0x6e573f, C[0], T, C[1], 9, 0.36, 9, { s: 1 }); for (const s of [-1, 1]) P.box(0x6e573f, C[0] + s * 4.4, T + 1.1, C[1], 0.12, 0.14, 9, {}).box(0x6e573f, C[0], T + 1.1, C[1] + s * 4.4, 9, 0.14, 0.12, {}); for (const a of [-4.3, 4.3]) for (const b of [-4.3, 4.3]) P.pipe(0x5f4a35, 0.12, [C[0] + a, T, C[1] + b], [C[0] + a, T + 3.4, C[1] + b], 'plain'); P.box(0x4b3a2c, C[0], T + 3.5, C[1], 10.6, 0.26, 10.6, { s: 1 }); P.box(0xddd7be, C[0], T + 3.1, C[1], 0.4, 0.4, 0.4, { m: 'beacon' });
  P.ladder(C[0] + 4.6, C[1], 1, 0, T + 0.18); P.sign('見晴らし台', 'LOOKOUT POINT', C[0], T + 4.9, C[1] + 5.4, 9, 0, '#33502c');
  cabin(P, -1720, 1330, 1, rnd); cabin(P, -1450, 1330, 1, rnd); cabin(P, -1790, 1700, -1, rnd); cabin(P, -1600, 1780, -1, rnd);
  P.floor(0x16323c, pond[0], pond[1], 50, 40, 4, 'water'); P.floor(0x16323c, pond[0], pond[1], 34, 54, 5, 'water'); for (let k = 0; k < 40; k++) { const a = k * 0.157, r = 0.6 + rnd() * 1.3; P.box(0x77756b, pond[0] + Math.cos(a) * 29, r * 0.3, pond[1] + Math.sin(a) * 28, r * 1.3, r, r, { m: 'stone', r: [rnd(), rnd() * 3, rnd()] }); } P.box(0x6e573f, pond[0] - 24, 0.4, pond[1], 16, 0.2, 2.4, { s: 1 });
  for (const [x, z] of [[-1442, 1344], [-1712, 1344]]) { for (let k = 0; k < 8; k++) P.box(0x77756b, x + Math.cos(k * 0.785) * 0.9, 0.12, z + Math.sin(k * 0.785) * 0.9, 0.36, 0.3, 0.36, { m: 'stone' }); P.box(0x3a2a1e, x, 0.2, z, 1, 0.2, 0.2, { r: [0, 0.6, 0] }).box(0x3a2a1e, x, 0.2, z, 0.2, 0.2, 1, { r: [0, 0.4, 0] }).box(0xffb45a, x, 0.42, z, 0.4, 0.5, 0.4, { m: 'beacon', r: [0.3, 0.6, 0.2] }); for (const s of [-1, 1]) P.pipe(0x5b4430, 0.22, [x + s * 2.2, 0.24, z - 1.2], [x + s * 2.2, 0.24, z + 1.2], 'plain'); }
  P.weeds(-1900, -1240, 1190, 1880, 2400, rnd).bushes(-1900, -1240, 1190, 1880, 700, rnd);
  P.crate(C[0] - 3, T + 0.18, C[1] - 3, 3).crate(-1720, 0, 1331.2, 1).crate(-1790, 0, 1698.8, 2).crate(-1600, 0, 1778.8, 1).crate(pond[0] - 18, 0.5, pond[1], 1);
}
