// トタン横丁（重なった小屋・板の橋・電線）と、川べりバラック（川・廃材の小屋・バスの家）の建物。位置は集落の中心から
import { HUTS, SHACKS } from './site-list2.js';
import { seeded } from './city-parts.js';
import { table } from './city-room.js';

const RUST = [0x8a5a3e, 0x7d6a58, 0x6f7f86, 0x9a7a4a, 0x59736f, 0x8d4a3a, 0x75808a, 0xa08a62], CLOTH = [0xb5574a, 0x4f7390, 0xd8c79a, 0x6f8a5a, 0xcfc8ba, 0x8a5f7d];
/** 洗濯物: a から b へひもを渡して布を下げる（y = ひもの高さ） */
export function laundry(P, a, b, y, rnd, drop = 0.3) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 0.8)), ax = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), at = (t) => [a[0] + (b[0] - a[0]) * t, y - Math.sin(t * Math.PI) * drop, a[1] + (b[1] - a[1]) * t];
  P.pipe(0xcfc8ba, 0.015, at(0), at(0.5), 'plain').pipe(0xcfc8ba, 0.015, at(0.5), at(1), 'plain');
  for (let k = 0; k < n; k++) { if (rnd() < 0.22) continue; const [x, h, z] = at((k + 0.5) / n), s = 0.5 + rnd() * 0.5, w = 0.4 + rnd() * 0.24; P.box(CLOTH[Math.floor(rnd() * 6)], x, h - s / 2, z, ax ? w : 0.03, s, ax ? 0.03 : w, { r: ax ? [0.08 * (rnd() - 0.5), 0, 0] : [0, 0, 0.08 * (rnd() - 0.5)] }); }
  return P;
}
export function tyre(P, x, y, z, n = 1) { for (let k = 0; k < n; k++) P.pipe(0x1b1c1e, 0.36, [x + (k % 2) * 0.05, y + k * 0.22, z], [x + (k % 2) * 0.05, y + 0.2 + k * 0.22, z], 'plain'); return P; }
/** ドラム缶のたき火 */
export const drumFire = (P, x, z) => P.drum(0x6a4634, x, 0, z, 0.36, 0.9, { m: 'metal', s: 1 }).box(0xff8a3a, x, 0.94, z, 0.46, 0.1, 0.46, { m: 'red' }).box(0xffc070, x, 1.12, z, 0.2, 0.36, 0.2, { m: 'beacon', r: [0, 0.6, 0.1] });

function shack(P, x, z, n, seed) {
  const r = seeded(seed), pick = (a) => a[Math.floor(r() * a.length)], m = () => (r() < 0.62 ? 'metal' : 'plain'), side = x > 0 ? 1 : -1; let y = 0, w = 5.7 + r() * 0.6, d = 5 + r() * 0.7, ox = 0;
  for (let q = 0; q < n; q++) {
    const h = q ? 2.3 : 2.5, c = pick(RUST), bx = x + ox * side, f = r() < 0.5 ? 1 : -1; P.box(c, bx, y + h / 2, z, w, h, d, { m: m(), s: 1 }); const seam = 3; for (let k = 0; k < seam; k++) P.box(pick(RUST), bx + (r() - 0.5) * (w - 1.4), y + 0.6 + r() * (h - 1.2), z + f * (d / 2 + 0.02), 0.8 + r() * 0.8, 0.6 + r() * 0.9, 0.04, { m: 'metal', r: [0, 0, (r() - 0.5) * 0.12] });
    P.box(0x33291f, bx - w * 0.22, y + 1, z + f * (d / 2 + 0.04), 0.9, 1.95, 0.06, {}).box(r() < 0.6 ? 0xffd59a : 0x2a333a, bx + w * 0.2, y + 1.45, z + f * (d / 2 + 0.04), 0.9, 0.7, 0.05, { m: r() < 0.6 ? 'lit' : 'glass' }).box(r() < 0.5 ? 0xffd59a : 0x2a333a, bx + side * (w / 2 + 0.03), y + 1.5, z - 1, 0.05, 0.6, 0.8, { m: r() < 0.5 ? 'lit' : 'glass' });
    if (r() < 0.55) P.box(pick(q ? CLOTH : RUST), bx, y + 2.15, z + f * (d / 2 + 0.55), w * 0.8, 0.05, 1.2, { m: q ? 'plain' : 'metal', r: [f * 0.28, 0, 0.03] });
    y += h; P.block(0x5a4a3c, bx, y, z, w + 0.5, 0.12, d + 0.4, {}); y += 0.12; for (let k = 0; k < 2; k++) P.box(pick(RUST), bx + (k ? 1 : -1) * w * 0.25, y + 0.03, z, w * 0.5 + 0.1, 0.05, d + 0.6, { m: 'metal', r: [(r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.03] });
    if (q === 0 && n > 1) P.ladder(bx + side * (w / 2 + 0.45), z + 0.6, side, 0, y);
    ox -= q ? 0.3 : 0.95; w -= q ? 1 : 1.9; d -= 0.5;
  }
  const tx = x + ox * side, k = r(); if (k < 0.3) P.drum(0x2f6f9a, tx, y, z, 0.6, 1.2, { s: 1 }); else if (k < 0.55) tyre(P, tx - 0.6, y, z + 0.6, 2).box(pick(RUST), tx + 0.6, y + 0.25, z, 0.9, 0.5, 0.7, {}); else if (k < 0.8) P.pipe(0x59626a, 0.03, [tx, y, z], [tx, y + 2.2, z]).pipe(0x59626a, 0.02, [tx - 0.6, y + 2, z], [tx + 0.6, y + 2, z]).pipe(0x59626a, 0.02, [tx - 0.4, y + 1.7, z], [tx + 0.4, y + 1.7, z]);
  if (r() < 0.5) P.box(0xb5643f, x + side * 3.6, 0.2, z - 2.2, 0.4, 0.4, 0.4, {}).box(0x4f7d40, x + side * 3.6, 0.55, z - 2.2, 0.5, 0.34, 0.5, { r: [0.2, seed, 0.1] }); if (r() < 0.35) P.drum(pick([0x2f6f9a, 0x6a4634, 0x59736f]), x - side * 3.5, 0, z + 2.2, 0.32, 0.9);
}
/** 電柱と、たるんだ電線 */
function wires(P, posts, rnd) {
  posts.forEach(([x, z]) => { P.pipe(0x5f4f3e, 0.11, [x, 0, z], [x + 0.12, 7, z], 'plain').box(0x4a3f34, x + 0.1, 6.5, z, 1.6, 0.1, 0.1, {}).box(0x6d767e, x + 0.3, 5.6, z, 0.4, 0.6, 0.4, { m: 'metal' }).solid(x, 3, z, 0.24, 6, 0.24); });
  for (let a = 0; a < posts.length; a++) for (let b = a + 1; b < posts.length; b++) { const p = posts[a], q = posts[b], L = Math.hypot(p[0] - q[0], p[1] - q[1]); if (L > 30) continue; for (const o of [-0.6, 0.6]) { const s = 0.5 + rnd() * 0.9, m = [(p[0] + q[0]) / 2 + o, 6.5 - s, (p[1] + q[1]) / 2]; P.pipe(0x17181a, 0.018, [p[0] + o, 6.55, p[1]], m, 'plain').pipe(0x17181a, 0.018, m, [q[0] + o, 6.55, q[1]], 'plain'); } }
}
export function tinrow(P, rnd) {
  SHACKS.forEach((s) => shack(P, ...s)); const has = new Map(SHACKS.map((s) => [s[0].toFixed(1) + ',' + s[1].toFixed(1), s])); let laid = 0;
  for (const [x, z, n] of SHACKS) {
    const nx = has.get((x + Math.sign(x) * 8.6).toFixed(1) + ',' + z.toFixed(1)), nz = has.get(x.toFixed(1) + ',' + (z + Math.sign(z) * 8.4).toFixed(1));
    if (nx && n > 1 && nx[2] >= 1) P.box(0x8a6a48, x + Math.sign(x) * 4.3, 2.68, z + 1.6, 3.6, 0.1, 0.9, { s: 1 }).box(0x6d5136, x + Math.sign(x) * 4.3, 2.74, z + 1.35, 3.5, 0.03, 0.3, {});
    if (nz && n > 1) P.box(0x8a6a48, x + Math.sign(x) * 2.1, 2.68, z + Math.sign(z) * 4.2, 0.9, 0.1, 3.8, { s: 1 }); else if (nz && laid++ % 2) laundry(P, [x - 1.5, z + Math.sign(z) * 3], [x - 1.5, z + Math.sign(z) * 5.4], 2.3, rnd, 0.1); else if (nx && laid % 3) laundry(P, [x + Math.sign(x) * 3.1, z - 1], [x + Math.sign(x) * 5.5, z - 1], 2.4, rnd, 0.1);
  }
  wires(P, [[-5, -30], [5, -52], [-5, -70], [5, 20], [-5, 42], [5, 64], [-28, 5], [-52, -5], [28, -5], [52, 5], [-38.8, 24], [-38.8, 48], [38.8, 24], [38.8, 48], [38.8, -30], [-38.8, -30], [-38.8, -56], [38.8, -56]], rnd);
  drumFire(P, 8, 8.5); drumFire(P, -8.4, -9); drumFire(P, 6, 58); for (let k = 0; k < 40; k++) { const x = (rnd() * 2 - 1) * 66, z = (rnd() * 2 - 1) * 72; if (Math.abs(x) < 5 || Math.abs(z) < 5) continue; P.box([0x9a8a68, 0x6b6257, 0x7d8a90, 0x8d4a3a][k % 4], x, 0.09, z, 0.5 + rnd(), 0.06, 0.4 + rnd() * 0.8, { r: [0, rnd() * 3, 0] }); }
  for (let k = 0; k < 20; k++) P.box(0x8a6a48, (k % 2 ? 1 : -1) * (6.2 + rnd()), 0.1, -70 + k * 7.4, 1.9, 0.08, 0.5, { r: [0, rnd() * 0.3, 0] }); P.sign('トタン横丁', 'TIN ROW', 0, 5.6, 74.4, 6.4, 0, '#6b3a22').sign('トタン横丁', 'TIN ROW', 0, 5.6, -74.4, 6.4, Math.PI, '#6b3a22'); for (const z of [74, -74]) for (const s of [-1, 1]) P.pipe(0x5f4f3e, 0.12, [s * 3.4, 0, z], [s * 3.4, 6.6, z], 'plain');
}

function hut(P, x, z, k, i, rnd) {
  const f = z > 26 ? -1 : 1, c = RUST[(i * 3) % 8], S = { m: 'plain', s: 1 };
  if (k === 0) {   // 廃材の小屋 + 青いシートの屋根
    P.block(0x7d5f40, x, 0, z, 6.4, 2.3, 5, {}); for (let q = 0; q < 9; q++) P.box([0x8a6a48, 0x6d5136, 0x9a7a55, 0x6f7f86][(q + i) % 4], x - 2.85 + q * 0.71, 1.15, z + f * 2.53, 0.6, 2.2 - (q % 3) * 0.16, 0.06, {}); P.box(0x2f68a8, x, 2.55, z, 7.2, 0.07, 5.8, { r: [f * 0.1, 0, 0.05] }).box(0x2f68a8, x - 3.5, 2.1, z, 0.06, 0.9, 5.4, { r: [0, 0, 0.16] }); tyre(P, x + 1.6, 2.7, z, 1); tyre(P, x - 1.6, 2.74, z + 1, 1);
  } else if (k === 1) {   // 動かないバスの家
    P.box([0xc99a2e, 0x59837a, 0xb0563f][i % 3], x, 1.65, z, 7.8, 2.4, 2.5, { m: 'metal', s: 1 }).box(0xd9d4c4, x, 2.94, z, 7.6, 0.2, 2.4, { m: 'metal' }); for (let q = 0; q < 5; q++) for (const s of [-1, 1]) P.box(0xffd59a, x - 2.9 + q * 1.3, 2.05, z + s * 1.27, 1, 0.8, 0.05, { m: (q + i) % 3 ? 'glass' : 'lit' }); for (const u of [-2.4, 2.4]) for (const s of [-1, 1]) P.pipe(0x1b1c1e, 0.45, [x + u, 0.45, z + s * 1.05], [x + u, 0.45, z + s * 1.3], 'plain');
    P.box(CLOTH[i % 6], x, 2.6, z + f * 2.3, 5.4, 0.05, 2.2, { r: [f * 0.16, 0, 0] }); for (const u of [-2.6, 2.6]) P.pipe(0x5f4f3e, 0.05, [x + u, 0, z + f * 3.2], [x + u, 2.4, z + f * 3.2], 'plain'); table(P, x - 1, 0, z + f * 2.3, 1.2, 0.8, 0x7d5f40, 0.6, 2);
  } else if (k === 2) {   // コンテナの家
    P.box(c, x, 1.4, z, 6.4, 2.6, 2.7, { m: 'metal', s: 1 }); for (let q = 0; q < 8; q++) P.box(c, x - 2.9 + q * 0.83, 1.4, z + f * 1.38, 0.24, 2.4, 0.08, { m: 'metal' }); P.box(0x33291f, x + 1.4, 1.2, z + f * 1.44, 0.95, 2.1, 0.06, {}).box(0xffd59a, x - 1.3, 1.6, z + f * 1.44, 1.3, 0.8, 0.06, { m: 'lit' }).box(0x8a6a48, x, 2.72, z + f * 0.6, 7, 0.08, 4.2, { r: [f * 0.05, 0, 0] }); P.ladder(x + 3.65, z, 1, 0, 2.7); P.drum(0x2f6f9a, x - 2, 2.76, z - f * 0.6, 0.5, 0.9);
  } else {   // 高床の小屋
    for (const a of [-2.6, 2.6]) for (const b of [-2, 2]) P.pipe(0x5f4f3e, 0.13, [x + a, 0, z + b], [x + a, 1.2, z + b], 'plain'); P.box(0x8a6a48, x, 1.2, z, 6.6, 0.16, 5.4, S).box(0x9a7a55, x - 0.6, 2.4, z - f * 0.5, 4.8, 2.3, 3.8, S).box(0x33291f, x - 1.6, 2.2, z + f * 1.42, 0.9, 1.9, 0.06, {}).box(0xffd59a, x + 0.6, 2.6, z + f * 1.42, 1, 0.7, 0.06, { m: 'lit' }); for (const s of [-1, 1]) P.box(c, x - 0.6, 3.95, z - f * 0.5 + s * 1.15, 5.6, 0.07, 2.6, { m: 'metal', r: [s * 0.36, 0, 0] }); for (let q = 0; q < 4; q++) P.block(0x7d5f40, x + 2.5, 0, z + f * (3.9 - q * 0.36), 1, 0.3 * (q + 1), 0.36, {});
  }
  if (i % 3 === 0) laundry(P, [x - 3.4, z + f * 3.4], [x + 3.4, z + f * 3.4], 2.2, rnd); if (i % 4 === 1) drumFire(P, x + 4.6, z + f * 3.6);
}
export function riverside(P, rnd) {
  // 濁った川。まん中の通りの所は、土管の上に土をかぶせた橋
  for (const s of [-1, 1]) { P.box(0x5d5f3f, s * 42.6, 0.07, 36, 73, 0.06, 18, { m: 'water' }).box(0x4d4a36, s * 42.6, 0.03, 36, 74, 0.05, 21, { m: 'stone' }); for (let k = 0; k < 3; k++) P.pipe(0x9a9890, 1, [s * 5.2, 0.5, 30.5 + k * 5.5], [s * 7.4, 0.5, 30.5 + k * 5.5], 'stone').pipe(0x23272b, 0.8, [s * 7.36, 0.5, 30.5 + k * 5.5], [s * 7.5, 0.5, 30.5 + k * 5.5], 'plain'); }
  for (let k = 0; k < 90; k++) { const x = (k % 2 ? 1 : -1) * (7 + rnd() * 72), z = rnd() < 0.5 ? 25.8 + rnd() * 1.4 : 45 + rnd() * 1.4, s = 0.5 + rnd() * 0.9; P.box([0x77736a, 0x5f5b50, 0x8b867a][k % 3], x, 0.14, z, s * 1.5, s * 0.6, s, { m: 'stone', r: [rnd(), rnd() * 3, rnd()] }); }
  for (let k = 0; k < 44; k++) P.box([0x2f68a8, 0xd9d4c4, 0xb5452f, 0x7d5f40, 0x59837a][k % 5], (k % 2 ? 1 : -1) * (9 + rnd() * 68), 0.13, 28 + rnd() * 16, 0.3 + rnd() * 0.8, 0.12, 0.3 + rnd() * 0.5, { r: [0.1, rnd() * 3, 0.1] }); P.weeds(-80, -7, 24.6, 26.6, 90, rnd).weeds(7, 80, 24.6, 26.6, 90, rnd).weeds(-80, -7, 45, 47, 90, rnd).weeds(7, 80, 45, 47, 90, rnd);
  for (const x of [-50, 50]) { for (let k = 0; k < 24; k++) P.box(k % 3 ? 0x8a6a48 : 0x6d5136, x, 0.78, 25 + k * 0.95, 2.2, 0.09, 0.8, { r: [0, (rnd() - 0.5) * 0.08, 0] }); P.solid(x, 0.7, 36, 2.2, 0.24, 23); for (const z of [23.6, 48.4]) P.block(0x7d5f40, x, 0, z, 2.2, 0.42, 1.1, {}); for (const s of [-1, 1]) { P.pipe(0xa08a5e, 0.03, [x + s * 1.1, 1.8, 25], [x + s * 1.1, 1.55, 36], 'plain').pipe(0xa08a5e, 0.03, [x + s * 1.1, 1.55, 36], [x + s * 1.1, 1.8, 47], 'plain'); for (let k = 0; k < 5; k++) P.pipe(0x5f4f3e, 0.08, [x + s * 1.1, 0, 25 + k * 5.5], [x + s * 1.1, 1.8, 25 + k * 5.5], 'plain'); } }
  HUTS.forEach(([x, z, k], i) => hut(P, x, z, k, i, rnd)); drumFire(P, 9, -9); drumFire(P, -9.5, 9.5); drumFire(P, 9, 53);
  for (let k = 0; k < 7; k++) { const x = -74 + k * 24 + rnd() * 5, z = k % 2 ? -52 : -56; if (Math.abs(x) < 8) continue; P.box(0xa8adb0, x, 0.65, z, 0.7, 0.7, 1.1, { m: 'metal', r: [0, rnd() * 3, 0] }).box([0x8a7a68, 0x2f68a8][k % 2], x, 1.02, z, 0.6, 0.5, 0.9, { r: [0.2, k, 0] }); tyre(P, x + 3, 0, z, 1 + (k % 3)); } P.crate(63.6, 0, -53, 1);
  // 土手の細い板道・拾い物の山・網を干す棚・畑・引き上げた小舟
  for (const s of [-1, 1]) for (let k = 0; k < 26; k++) P.box(k % 3 ? 0x8a6a48 : 0x6d5136, s * (8 + k * 2.9), 0.07, -26.5 + Math.sin(k * 0.5) * 1.6, 2.7, 0.07, 1.3, { r: [0, (rnd() - 0.5) * 0.2, 0] });
  for (const [x, z] of [[-80, -30], [31, -26], [80, -46], [-12, 56], [76, 57]]) { for (let k = 0; k < 16; k++) { const a = rnd() * 6.28, q = rnd() * 2.2; P.box([0x8d4a3a, 0x7d8a90, 0x8a6a48, 0x2f68a8, 0xc6cacc][k % 5], x + Math.cos(a) * q, 0.25 + (2.2 - q) * 0.42, z + Math.sin(a) * q, 0.4 + rnd() * 1.1, 0.2 + rnd() * 0.5, 0.3 + rnd() * 0.9, { m: k % 3 ? 'plain' : 'metal', r: [rnd() * 0.8, rnd() * 3, rnd() * 0.8] }); } P.solid(x, 0.6, z, 3, 1.2, 3); tyre(P, x + 2.8, 0, z + 1, 2); }
  for (const [x, z] of [[-36, 22.6], [36, 22.6], [-14, 49], [16, 49.6]]) { for (const u of [-2.4, 2.4]) P.pipe(0x5f4f3e, 0.07, [x + u, 0, z], [x + u, 2.1, z], 'plain'); P.pipe(0x5f4f3e, 0.05, [x - 2.5, 2, z], [x + 2.5, 2, z], 'plain'); for (let k = 0; k < 12; k++) P.box([0x59837a, 0x6f8a5a][k % 2], x - 2.2 + k * 0.4, 1.35, z, 0.05, 1.2, 0.03, { r: [0, 0, (k % 2 ? 1 : -1) * 0.42] }); }
  for (const [x, z] of [[-78, 5], [12, -46], [84, 8]]) { P.floor(0x4a3a2a, x, z > 0 ? z + 6 : z, 9, 6, 2.4, 'stone'); for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) P.box([0x57834f, 0x6f8a3a][(a + b) % 2], x - 3.6 + a * 1.8, 0.3, (z > 0 ? z + 6 : z) - 2.2 + b * 1.45, 0.5, 0.4 + rnd() * 0.3, 0.5, { r: [0.2, a + b, 0.2] }); }
  P.sign('川べりバラック', 'RIVERSIDE SHACKS', 0, 4.6, -61.4, 6.4, Math.PI, '#4a4a30'); for (const s of [-1, 1]) P.pipe(0x5f4f3e, 0.12, [s * 3.4, 0, -61], [s * 3.4, 5.6, -61], 'plain').tree('leaf', s * 76, -56, 7, 1201 + s);
}
