// 鉄錆工場地帯: 煙突・冷却塔・タンク・配管の橋・工場棟・貨物列車（配置だけ。純ロジック）
import { seeded } from './city-parts.js';

function tank(P, x, z, r, h, c) {
  P.drum(c, x, 0, z, r, h, { m: null, s: 1 }).drum(0x4f565a, x, h, z, r * 1.02, 0.3); for (const y of [h * 0.33, h * 0.66]) P.drum(0x3f4649, x, y, z, r * 1.012, 0.22);
  P.solid(x, h + 0.15, z, r * 1.7, 0.3, r * 1.7); P.box(0x5c6367, x + r * 0.92, h / 2, z, r * 0.3, h, 1.1, { m: 'metal', s: 1 }).ladder(x + r * 1.08, z, 1, 0, h + 0.3);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; P.pipe(0xc7a02c, 0.035, [x + Math.cos(a) * r * 0.96, h + 0.3, z + Math.sin(a) * r * 0.96], [x + Math.cos(a) * r * 0.96, h + 1.3, z + Math.sin(a) * r * 0.96]); }
}
function chimney(P, x, z, h) {
  for (let k = 0; k < 7; k++) P.drum(k > 3 && k % 2 ? 0xd9d6cc : k > 3 ? 0xa6392f : 0x8d8a83, x, (h / 7) * k, z, 3.6 - k * 0.22, h / 7, { m: 'stone' });
  P.solid(x, h / 2, z, 6, h, 6).box(0x7b7f80, x, 2, z, 9, 4, 9, { m: 'stone', s: 1 }); for (const a of [0, 1, 2, 3]) P.box(0xff5a3a, x + Math.cos(a * 1.57) * 2.5, h - 1, z + Math.sin(a * 1.57) * 2.5, 0.4, 0.4, 0.4, { m: 'red' });
}
function cooling(P, x, z) {
  const R = [17, 15, 13.2, 12, 11.4, 11.5, 12, 12.8]; R.forEach((r, k) => P.drum(k % 2 ? 0x9b9a93 : 0xa3a29b, x, 3 + k * 5, z, r, 5.02, { m: 'stone' })); P.drum(0x1d1f20, x, 42.9, z, 11.6, 0.16, { m: 'plain' });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; P.pipe(0x8c8b84, 0.35, [x + Math.cos(a) * 18, 0, z + Math.sin(a) * 18], [x + Math.cos(a + 0.22) * 16.4, 3.4, z + Math.sin(a + 0.22) * 16.4]); } P.solid(x, 22, z, 21, 44, 21);
}
export function factory(P) {
  const rnd = seeded(4409);
  P.floor(0x5f5d59, -1512, 234, 640, 436, 1.5, 'concrete'); for (let k = 0; k < 26; k++) P.floor(0x3a3631, -1800 + rnd() * 590, 30 + rnd() * 400, 5 + rnd() * 11, 5 + rnd() * 9, 3 + (k % 2));
  // 工場棟（のこぎり屋根。屋上を走れる）
  const M = { x: -1500, z: 150, w: 150, d: 60, h: 16 }; P.block(0x7d6a58, M.x, 0, M.z, M.w, M.h, M.d, { m: 'metal' }); P.box(0x4b4f51, M.x, M.h - 0.1, M.z, M.w + 1, 0.5, M.d + 1, {});
  for (let k = 0; k < 9; k++) { const x = M.x - 66 + k * 16.5; P.box(0x5b6063, x, M.h + 2, M.z, 13.5, 0.4, M.d - 4, { m: 'metal', r: [0, 0, 0.42] }).box(0x3a4c55, x + 6, M.h + 2.2, M.z, 0.2, 5, M.d - 4, { m: 'glass' }).solid(x + 4, M.h + 1.6, M.z, 5, 3.2, M.d - 4); }
  for (let x = M.x - 70; x <= M.x + 70; x += 7) for (const s of [-1, 1]) for (const y of [5, 11]) P.box(rnd() < 0.5 ? 0x33444d : 0x54636a, x, y, M.z + s * (M.d / 2 + 0.04), 4.6, 2.6, 0.16, { m: rnd() < 0.12 ? 'lit' : 'glass' }); for (const x of [-40, 0, 40]) P.box(0x34383a, M.x + x, 3, M.z + M.d / 2 + 0.1, 9, 6, 0.3, { m: 'metal' });
  P.ladder(M.x - 58, M.z + 30.4, 0, 1, M.h + 0.15).ladder(M.x + 58, M.z - 30.4, 0, -1, M.h + 0.15);
  chimney(P, -1590, 214, 74); chimney(P, -1560, 236, 66); chimney(P, -1604, 252, 58); cooling(P, -1730, 330); cooling(P, -1676, 372);
  // タンク群と、つなぐ渡り廊下
  const Tn = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const x = -1330 + a * 30, z = 260 + b * 30, h = 10 + ((a + b) % 3) * 2; Tn.push([x, z, h]); tank(P, x, z, 9.4, h, [0xb4b2a7, 0x8d6b52, 0x72858a][(a + b * 2) % 3]); }
  for (const [x, z, h] of Tn) { if (x < -1280) P.box(0x6a7175, x + 15, h + 0.2, z, 14.5, 0.24, 1.8, { m: 'metal', s: 1 }); if (z < 310) P.box(0x6a7175, x, h + 0.2, z + 15, 1.8, 0.24, 14.5, { m: 'metal', s: 1 }); }
  // 配管の橋（上を走れる。工場棟 → タンク群 → 冷却塔）
  const rack = (x0, x1, z, y) => { for (let x = x0; x <= x1; x += 14) { for (const s of [-1, 1]) P.box(0x59605f, x, y / 2, z + s * 2.4, 0.4, y, 0.4, { m: 'metal', s: 1 }); P.box(0x59605f, x, y - 0.3, z, 0.5, 0.5, 5.4, { m: 'metal' }); }
    [0x9a5a3a, 0x7f8a8c, 0xb08a3a, 0x5e7467].forEach((c, k) => P.pipe(c, 0.34 + (k % 2) * 0.14, [x0 - 3, y + 0.35, z - 1.8 + k * 1.2], [x1 + 3, y + 0.35, z - 1.8 + k * 1.2])); P.solid((x0 + x1) / 2, y + 0.4, z, x1 - x0 + 6, 0.8, 4.6); P.ladder(x0 - 3.2, z, -1, 0, y + 0.8); };
  rack(-1660, -1360, 200, 9); rack(-1780, -1480, 290, 7.5); rack(-1660, -1400, 420, 8.5);
  for (const [x, z] of [[-1420, 120], [-1424, 180]]) { P.box(0x5d6467, x + 14, 9, z, 46, 1.4, 3, { m: 'metal', r: [0, 0, 0.34] }); for (let k = 0; k < 4; k++) P.pipe(0x4a5153, 0.18, [x - 2 + k * 10, 0, z], [x - 2 + k * 10, 4 + k * 3.4, z]); P.block(0x6c5a48, x + 40, 0, z, 11, 18, 11, { m: 'metal' }).ladder(x + 45.7, z, 1, 0, 18); }
  for (const [x, z, h] of [[-1380, 60, 7], [-1352, 78, 5], [-1370, 96, 6], [-1700, 90, 8], [-1672, 110, 5]]) for (let k = 0; k < 6; k++) P.block(0x3b3632, x, k * h / 6, z, 26 - k * 4, h / 6, 22 - k * 3.4, { m: 'stone' });   // 石炭・くず鉄の山（段々で登れる）
  // 線路と貨車
  for (const z of [44, 52]) { for (const s of [-0.75, 0.75]) P.box(0x77706a, -1512, 0.12, z + s, 620, 0.16, 0.1, { m: 'metal' }); for (let x = -1810; x < -1210; x += 6) P.box(0x4d4036, x, 0.05, z, 0.3, 0.1, 2.5, {}); }
  for (let k = 0; k < 9; k++) { const x = -1750 + k * 16, z = k % 4 === 3 ? 52 : 44, c = [0x7a4a38, 0x4f5f56, 0x5a6672][k % 3]; P.block(c, x, 1.1, z, 13.4, k % 3 === 1 ? 1.6 : 3, 2.9, { m: 'metal' }).box(0x24282a, x, 0.85, z, 13, 0.4, 2.2, {}); for (const u of [-4.6, 4.6]) for (const s of [-0.8, 0.8]) P.pipe(0x1c1e20, 0.45, [x + u, 0.5, z + s - 0.08], [x + u, 0.5, z + s + 0.08]); }
  for (let k = 0; k < 22; k++) { const x = -1800 + rnd() * 570, z = 62 + rnd() * 18; P.drum([0xa8442e, 0x3d6f86, 0xb99a34][k % 3], x, 0, z, 0.42, 1.15, { s: 1 }); } for (let x = -1800; x < -1200; x += 60) P.lamp(x, 30, 10, 0, 1).lamp(x, 398, 10, 0, 1);
  // 小さな作業棟（屋上に上がれる）・鉄パイプの山・鋼材・くず置き場
  for (const [x, z, w, d, h] of [[-1300, 210, 22, 15, 6], [-1262, 180, 16, 22, 8], [-1420, 262, 26, 14, 7], [-1470, 330, 18, 24, 9], [-1540, 340, 30, 16, 6.5], [-1396, 368, 24, 16, 8], [-1660, 130, 20, 26, 7], [-1770, 160, 26, 18, 9], [-1780, 230, 16, 30, 6], [-1620, 372, 22, 18, 7.5], [-1270, 110, 24, 18, 7], [-1300, 400, 30, 14, 6]]) {
    const c = [0x6f5f50, 0x5d6a6c, 0x7a4d38, 0x66705c][Math.floor(rnd() * 4)]; P.block(c, x, 0, z, w, h, d, { m: 'metal' }).box(0x474c4e, x, h + 0.1, z, w + 0.8, 0.3, d + 0.8, { m: 'metal' }); P.box(0x2c3033, x, 1.5, z + d / 2 + 0.06, 3.4, 3, 0.16, { m: 'metal' });
    for (let u = -w / 2 + 2.4; u < w / 2 - 1.6; u += 4) for (const q of [-1, 1]) P.box(0x3a4c55, x + u, h * 0.66, z + q * (d / 2 + 0.04), 2.6, 1.3, 0.14, { m: rnd() < 0.2 ? 'lit' : 'glass' });
    P.ladder(x + w / 2, z - d / 4, 1, 0, h + 0.25).block(0x8c9396, x - w / 4, h + 0.25, z, 3, 1.6, 2.4, { m: 'metal' }).drum(0x55504a, x + w / 4, h + 0.2, z + d / 5, 0.5, 4); P.lamp(x + w / 2 + 3, z + d / 2 + 3, 7, -1, 0);
  }
  for (let k = 0; k < 14; k++) { const x = -1430 + (k % 7) * 24 - (k > 6 ? 250 : 0), z = k > 6 ? 262 + (k % 3) * 40 : 226 + (k % 2) * 90, c = [0x9a5a3a, 0x7f8a8c, 0x5e7467][k % 3]; for (let r = 0; r < 3; r++) for (let q = 0; q < 4 - r; q++) P.pipe(c, 0.55, [x - 4.5, 0.55 + r * 0.95, z + (q + r / 2) * 1.12], [x + 4.5, 0.55 + r * 0.95, z + (q + r / 2) * 1.12]); P.solid(x, 1.3, z + 1.7, 9, 2.6, 4.2); }
  for (let k = 0; k < 90; k++) { const x = -1810 + rnd() * 590, z = 190 + rnd() * 240, w = 0.7 + rnd() * 1.8; P.box([0x4a4540, 0x6b4a36, 0x59605f][k % 3], x, w * 0.24, z, w * 1.5, w * 0.5, w, { m: 'metal', r: [rnd() * 0.5, rnd() * 3, rnd() * 0.4] }); }
  P.sign('鉄錆工場地帯', 'IRONWORKS DISTRICT', -1500, 11.6, 180.6, 26, 0, '#5a2d18'); P.truck(0x6a5038, -1440, 210, 'x', 0x50483c).truck(0x6a5038, -1560, 104, 'z', 0x50483c);
  P.weeds(-1830, -1192, 16, 450, 1100, rnd).bushes(-1830, -1192, 16, 450, 260, rnd); for (let k = 0; k < 16; k++) P.block([0x7a4a38, 0x4f5f56, 0x5a6672, 0x8a6a3a][k % 4], -1640 + (k % 8) * 13.4, Math.floor(k / 8) * 2.6, 118 - Math.floor(k / 8) * 0.4, 12, 2.6, 2.5, { m: 'metal' });
  P.crate(-1500, M.h + 0.15, 174, 2).crate(-1270, 12.3, 316, 2).crate(-1384, 18, 120, 3).crate(-1620, 0, 230, 1);
}
