// 道ばたの見どころ 7 種（ガソリンスタンド・コンビニ・バス停・事故現場・墜落したヘリ・見張り台・捨てられたキャンプ）。
// どれも「南（+z）を向いた 17 × 19 m の敷地」として作り、道のある向きへ 90 度ずつ回して置く。どのマスに置くかは city-bounds.js の spotCells
import { CX, CZ, spotCells } from './city-bounds.js';
import { createParts, seeded } from './city-parts.js';
import { guard, heli } from './city-kit.js';

const CAR = [0x7d3b34, 0x39566a, 0x8c8a82, 0x6d6951, 0x2e3033, 0x9aa3a8];
const fire = (P, x, z, s = 1) => { for (let k = 0; k < 5; k++) P.box(k % 2 ? 0xff8a3a : 0xffc25a, x + (k % 3 - 1) * 0.32 * s, (0.35 + (k % 2) * 0.3) * s, z + (k % 2 - 0.5) * 0.4 * s, 0.34 * s, 0.7 * s, 0.34 * s, { m: k % 2 ? 'red' : 'beacon', r: [0, k, 0.2] }); };
const MAKE = {
  gas(P, rnd) {
    P.floor(0x6f7376, 0, 0, 17, 19, 2); for (const x of [-5.4, 5.4]) for (const z of [0.6, 6]) P.drum(0xc6cacc, x, 0, z, 0.22, 4.6, { s: 1 }); P.box(0xe4e1d6, 0, 4.9, 3.3, 13.6, 0.6, 8, { m: 'metal', s: 1 }).box(0xb5452f, 0, 4.9, 7.36, 13.7, 0.34, 0.1, {}).box(0xddd7be, 0, 4.56, 3.3, 7, 0.08, 0.6, { m: 'beacon' });
    for (const x of [-3, 3]) { P.box(0x9b9d99, x, 0.12, 3.3, 1.3, 0.24, 5, { m: 'stone' }); for (const z of [1.9, 4.7]) P.block(0xd9d4c4, x, 0.2, z, 0.7, 1.7, 0.6, { m: 'metal' }).box(0xb5452f, x, 1.6, z, 0.74, 0.4, 0.64, {}).pipe(0x23272b, 0.03, [x + 0.4, 1.2, z], [x + 0.6, 0.4, z + 0.3], 'plain'); }
    P.block(0xc9bda4, -1, 0, -6.4, 13, 3.4, 5, { m: 'stone' }).box(0xf3e6c0, -1, 1.7, -3.86, 9, 1.8, 0.08, { m: 'lit' }).box(0xb5452f, -1, 3.1, -3.8, 13.1, 0.5, 0.16, {}).box(0x5b5f63, -1, 3.5, -6.4, 13.6, 0.2, 5.6, { m: 'concrete' }); P.pipe(0x4b525a, 0.14, [7.4, 0, 8.4], [7.4, 6.4, 8.4]).solid(7.4, 3, 8.4, 0.4, 6, 0.4).sign('第4石油', 'GAS  24H', 7.4, 7, 8.5, 4.4, 0, '#8a1d1d');
    if (rnd() < 0.7) P.car(CAR[Math.floor(rnd() * 6)], 0.2, 3.4, 'z'); for (let k = 0; k < 4; k++) P.drum([0xb5452f, 0x35607a][k % 2], 6.6 + (k % 2) * 0.9, 0, -7 + Math.floor(k / 2) * 0.9, 0.38, 1.1, { s: 1 }); P.ladder(-7.6, -6.4, -1, 0, 3.6); if (rnd() < 0.6) P.crate(2, 3.6, -6.6, 1); P.weeds(-8, 8, -9.4, -8.9, 12, rnd);
  },
  shop(P, rnd) {
    P.floor(0x6f7376, 0, 0, 17, 19, 2).floor(0xd4cfc0, 0, -3.6, 15, 10, 3, 'stone'); for (const s of [-1, 1]) P.box(0xd9d4c4, s * 7.5, 1.8, -3.6, 0.3, 3.6, 10, { m: 'stone', s: 1 }); P.box(0xd9d4c4, 0, 1.8, -8.5, 15, 3.6, 0.3, { m: 'stone', s: 1 }).box(0x5b5f63, 0, 3.7, -3.4, 15.8, 0.3, 11, { m: 'concrete', s: 1 }).box(0xddd7be, 0, 3.5, -3.6, 9, 0.06, 0.5, { m: 'beacon' });
    for (const s of [-1, 1]) P.box(0xc6cacc, s * 4.4, 0.3, 1.4, 6, 0.6, 0.16, { m: 'metal', s: 1 }).box(0x8fb6c4, s * 6.4, 1.9, 1.4, 1.2, 2.2, 0.05, { m: 'glass', r: [0, 0, s * 0.12] }).box(0xc6cacc, s * 1.4, 1.5, 1.4, 0.12, 3, 0.14, { m: 'metal' }); for (const [y, c] of [[3.5, 0x2f7a5a], [3.15, 0xe4e1d6], [2.95, 0xd8a83a]]) P.box(c, 0, y, 1.6, 15.2, 0.24, 0.3, {}); P.sign('デイリー4', 'DAILY FOUR  24H', 0, 4.9, 1.8, 7.4, 0, '#1f6a4a');
    for (const x of [-3.6, 0.4, 4.2]) { P.box(0x7a7f82, x, 0.8, -4.2, 0.8, 1.6, 5, { m: 'metal', s: 1 }); for (let k = 0; k < 16; k++) if (rnd() < 0.6) P.box([0xb5452f, 0xd8a83a, 0x5fae7a, 0xe4e1d6, 0x4a7fc8][k % 5], x + (k % 2 ? 0.44 : -0.44), 0.4 + (Math.floor(k / 2) % 3) * 0.5, -6.3 + Math.floor(k / 2) * 0.58, 0.16, 0.34, 0.36, {}); } P.block(0x9c8f7a, 5.6, 0, 0, 3, 1, 0.7, {}); for (let k = 0; k < 5; k++) P.box(0x8fb6c4, -5.6 + k * 1.5, 1.2, -8.2, 1.4, 2.1, 0.4, { m: k % 2 ? 'lit' : 'glass' });
    P.block(0xb9c2c6, -6.4, 0, 2.5, 1.6, 1, 0.9, { m: 'metal' }); for (let k = 0; k < 3; k++) P.block([0x35607a, 0x5f8a4a, 0x8f3b2e][k], 5 + k * 0.8, 0, 2.3, 0.6, 1, 0.6, { m: 'metal' }); for (let k = 0; k < 4; k++) P.box(0xe4e1d6, -6 + k * 3.6, 0.08, 6.6, 0.14, 0.03, 4.6, {}); if (rnd() < 0.75) P.car(CAR[Math.floor(rnd() * 6)], -4.2, 6.6, 'z'); P.crate(-6.3, 0.09, -7.1, 1); P.weeds(-8, 8, 8.6, 9.4, 14, rnd);
  },
  bus(P, rnd) {
    const c = [0x35607a, 0x5f8a4a, 0xa8453a][Math.floor(rnd() * 3)], z = 4.4; P.floor(0x7a7e80, 0, 0, 17, 19, 2);
    P.box(0xe4e1d6, 0, 1.75, z, 11, 2.6, 2.6, { m: 'metal' }).box(c, 0, 1.1, z, 11.06, 0.8, 2.66, { m: 'metal' }).box(0x5b5f63, 0, 3.12, z, 10.8, 0.16, 2.4, { m: 'metal' }); for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) P.box(0x22303a, -4.4 + k * 1.7, 2.2, z + s * 1.32, 1.4, 0.9, 0.06, { m: 'glass' }); for (const x of [-3.6, 3.4]) P.pipe(0x15161a, 0.48, [x, 0.48, z + s * 1.02], [x, 0.48, z + s * 1.34], 'plain'); } P.box(0x22303a, 5.52, 2.1, z, 0.06, 1.2, 2.2, { m: 'glass' }).box(0xffb340, 5.54, 2.95, z, 0.06, 0.3, 1.6, { m: 'beacon' }).solid(0, 1.6, z, 11, 3.2, 2.6);
    P.box(0x8fb6c4, 0, 1.5, -2.4, 6, 2.2, 0.08, { m: 'glass' }).box(0x59626a, 0, 2.8, -1.4, 6.6, 0.14, 2.6, { m: 'metal' }).block(0x7a5b3c, 0, 0, -1.9, 4.4, 0.5, 0.6, {}); for (const x of [-3, 3]) P.pipe(0x59626a, 0.07, [x, 0, -2.4], [x, 2.8, -2.4]).pipe(0x59626a, 0.07, [x, 0, -0.3], [x, 2.8, -0.3]); P.solid(0, 1.4, -2.4, 6, 2.8, 0.2); P.pipe(0x59626a, 0.06, [4.4, 0, 0], [4.4, 2.9, 0]).drum(0xe4e1d6, 4.4, 2.5, 0, 0.4, 0.08, { m: 'plain' }).box(0x35607a, 4.4, 1.7, 0, 0.7, 0.9, 0.06, {});
    for (let k = 0; k < 9; k++) P.box([0x8a5a3a, 0x35414c, 0x6b3a35][k % 3], -6 + rnd() * 12, 0.26, -6 + rnd() * 6, 0.7, 0.44, 0.34, { r: [0, rnd() * 3, 0] }); P.tree('leaf', -6.4, -6.6, 6, 2500 + Math.floor(rnd() * 90)).tree('leaf', 6.4, -6.6, 7, 2600 + Math.floor(rnd() * 90)).weeds(-8, 8, -9, -4, 40, rnd); P.lamp(-6.8, 1, 7, 0, 1);
  },
  crash(P, rnd) {
    P.floor(0x5b5f63, 0, 0, 17, 19, 2); P.car(CAR[0], -3.6, 2.4, 'z').car(CAR[1], -1.2, 0.2, 'x').car(CAR[Math.floor(rnd() * 6)], 3.4, 5, 'x').car(CAR[4], 5.6, -5.4, 'z');
    P.box(0x8c8a82, 2.4, 1.3, -2.6, 2.5, 2.5, 6.4, { m: 'metal', r: [0, 0.3, 1.45] }).box(0x7d3b34, 1.3, 1.25, -6.6, 2.2, 2.3, 1.9, { m: 'metal', r: [0, 0.3, 1.45] }); for (let k = 0; k < 4; k++) P.pipe(0x15161a, 0.5, [0.8 + (k % 2) * 0.1, 0.6 + (k > 1 ? 1.5 : 0), -4.6 + (k % 2) * 3.6], [0.5, 0.6 + (k > 1 ? 1.5 : 0), -4.6 + (k % 2) * 3.6], 'plain'); P.solid(2.2, 1.2, -3.6, 3, 2.4, 8);   // 横倒しのトラック
    fire(P, -1.4, 1.2, 1.2); fire(P, 1.4, -7.8); for (let k = 0; k < 6; k++) P.drum(0xc8642c, -7.4 + k * 2.9, 0, 8.6, 0.2, 0.7, { m: 'plain' }); for (const x of [-5, 0, 5]) P.block(0xa3a49e, x, 0, -9, 3.4, 1, 0.6, { m: 'stone' });
    for (let k = 0; k < 34; k++) P.box([0x9ba1a4, 0x7d3b34, 0x23272b, 0xe4e1d6][k % 4], -7 + rnd() * 14, 0.1, -7 + rnd() * 14, 0.2 + rnd() * 0.5, 0.06, 0.2 + rnd() * 0.4, { m: 'metal', r: [0, rnd() * 3, 0] }); if (rnd() < 0.6) P.crate(-6.4, 0.06, -5, 1);
  },
  heli(P, rnd) {
    P.floor(0x5d5a4e, 0, 0, 17, 19, 2, 'stone'); heli(P, 0.4, 1, 0x4d5b45, 1); for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, r = 3 + rnd() * 4.4; P.box(k % 3 ? 0x5f5038 : 0x3f474e, Math.cos(a) * r, 0.18, Math.sin(a) * r, 0.5 + rnd(), 0.36, 0.4 + rnd() * 0.8, { m: 'stone', r: [rnd() * 0.6, rnd() * 3, rnd() * 0.5] }); }
    fire(P, 2.2, -2.4, 1.3); fire(P, -1.8, 4); P.box(0x23272b, -5.6, 0.12, -5.8, 5, 0.07, 0.34, { m: 'metal', r: [0, 0.7, 0] }); P.crate(-5.4, 0.06, 5.6, 2); P.box(0xcfcfc6, -6.8, 0.16, 3.4, 2.6, 0.08, 2.4, { r: [0, 0.4, 0] }).weeds(-8, 8, -9, 9, 50, rnd);
  },
  tower(P, rnd) {
    const h = 9 + Math.floor(rnd() * 4); P.floor(0x67655a, 0, 0, 17, 19, 2, 'stone'); guard(P, 0, 0, h, 0, 1); P.crate(0.9, h, -1, h > 10 ? 2 : 1);
    for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.2832; if (Math.abs(a - 1.57) < 0.4) continue; for (const y of [0.24, 0.66]) P.box(0x8a7c5a, Math.cos(a) * 6.4, y, Math.sin(a) * 6.4, 1.5, 0.42, 0.7, { m: 'stone', r: [0, 1.57 - a, 0] }); } for (const [x, z, w, d] of [[-6.4, 0, 0.8, 8], [6.4, 0, 0.8, 8], [0, -6.4, 8, 0.8]]) P.solid(x, 0.45, z, w, 0.9, d);
    P.block(0x5b6b48, 3.4, 0, -3.4, 1.4, 0.9, 1, { m: 'metal' }).block(0x59646a, -3.6, 0, -3, 1, 1.1, 1, { m: 'metal' }); for (let k = 0; k < 3; k++) P.pipe(0x6b5a45, 0.06, [-7.4 + k * 7, 0, 8.6], [-6.4 + k * 7, 1.3, 8.6], 'plain').pipe(0x6b5a45, 0.06, [-6.4 + k * 7, 0, 8.6], [-7.4 + k * 7, 1.3, 8.6], 'plain'); P.weeds(-8, 8, -9, 9, 44, rnd);
  },
  camp(P, rnd) {
    P.floor(0x66694c, 0, 0, 17, 19, 2, 'stone'); [[-4.6, -4, 0x3f6f86], [4.4, -4.6, 0xb5743a], [-5, 4.4, 0x5b6b48]].forEach(([x, z, c]) => { for (const s of [-1, 1]) P.box(c, x + s * 0.95, 0.98, z, 2.5, 0.07, 3.6, { r: [0, 0, -s * 0.88] }); P.solid(x, 0.8, z, 1.5, 1.6, 3.4).box(0x23272b, x, 0.6, z + 1.78, 0.9, 1.1, 0.05, {}); });
    fire(P, 0.4, 0.6, 0.8); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; P.box(0x77776e, 0.4 + Math.cos(a) * 1.1, 0.14, 0.6 + Math.sin(a) * 1.1, 0.4, 0.28, 0.34, { m: 'stone', r: [0, a, 0] }); } P.pipe(0x5f4930, 0.22, [-1.4, 0.22, 2.9], [2.2, 0.22, 3], 'plain').pipe(0x5f4930, 0.22, [2.9, 0.22, -0.8], [3.1, 0.22, 2], 'plain'); P.solid(0.4, 0.22, 2.95, 3.6, 0.44, 0.5);
    for (const x of [1, 7]) P.pipe(0x5f4930, 0.06, [x, 0, 6.8], [x, 2.1, 6.8], 'plain'); P.pipe(0xa08a5e, 0.02, [1, 2, 6.8], [7, 2, 6.8], 'plain'); for (let k = 0; k < 5; k++) P.box([0xe4e1d6, 0x35607a, 0xa8453a][k % 3], 1.8 + k * 1.1, 1.55, 6.8, 0.8, 0.9, 0.03, {}); for (let k = 0; k < 8; k++) P.box([0x35414c, 0x6b3a35, 0xb9c2c6][k % 3], -7 + rnd() * 14, 0.2, -8 + rnd() * 16, 0.5, 0.34, 0.4, { r: [0, rnd() * 3, 0] });
    P.tree('leaf', -7, -8, 7 + rnd() * 3, 2700 + Math.floor(rnd() * 90)).tree('pine', 7, -8.4, 10 + rnd() * 3, 2800 + Math.floor(rnd() * 90)).tree('leaf', 7.4, 2, 6 + rnd() * 2, 2900 + Math.floor(rnd() * 90)); if (rnd() < 0.55) P.crate(6, 0.06, -4.6, 1); P.weeds(-8, 8, -9, 9, 90, rnd).bushes(-8, 8, -9.2, -7.6, 5, rnd);
  },
};
/** src の部品を、90 度 × q だけ回して (cx, cz) へ移し、P に足す。q: 0 = 南向き / 1 = 東 / 2 = 北 / 3 = 西 */
export function turnInto(P, src, cx, cz, q) {
  const C = [1, 0, -1, 0][q], S = [0, 1, 0, -1][q], odd = q % 2, at = (x, z) => [cx + x * C + z * S, cz - x * S + z * C];
  for (const p of src.list) {
    const n = { ...p }; [n.x, n.z] = at(p.x, p.z);
    if (p.t === 'pipe') { const [a, b] = at(p.a[0], p.a[2]), [c, d] = at(p.b[0], p.b[2]); n.a = [a, p.a[1], b]; n.b = [c, p.b[1], d]; } else if (p.t === 'ladder') { [n.nx, n.nz] = [p.nx * C + p.nz * S, -p.nx * S + p.nz * C]; }
    else if (p.r && q) n.r = [p.r[0], p.r[1] + (q * Math.PI) / 2, p.r[2]]; else if (odd && (p.t === 'box' || p.t === 'solid')) [n.w, n.d] = [p.d, p.w];
    P.list.push(n);
  }
  for (const c of src.loot) { const [x, z] = at(c.x, c.z); P.loot.push({ ...c, x, z }); } for (const s of src.signs) { const [x, z] = at(s.x, s.z); P.signs.push({ ...s, x, z, yaw: s.yaw + (q * Math.PI) / 2 }); }
  return P;
}
export function roadSpots(P) {
  for (const s of spotCells().values()) { const src = createParts(); MAKE[s.type](src, seeded((s.seed % 2147483000) + 1)); turnInto(P, src, s.i * CX, s.j * CZ, ['gas', 'shop', 'bus'].includes(s.type) ? [1, 3, 0, 2][s.side] : 0); }
  return P;
}
