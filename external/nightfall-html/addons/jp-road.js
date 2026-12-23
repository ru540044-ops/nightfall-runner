// 日本の道・横断歩道・電柱・さくら川・環状線の高架（配置だけ。純ロジック）。(u, v) は日本の中の座標
import { CX, CZ } from './city-bounds.js';
import { stairs } from './city-kit.js';
import { BANK, BED, HALF, RING, WATER, isRiver, streetH, streetV } from './jp-plan.js';
import { JP_CARS, chochin, pickOf, pole, jpWires } from './jp-bits.js';

const WHITE = 0xe6e4da, YELLOW = 0xd9b13a, line = (P, u, v, w, d, c = WHITE, y = 0.055) => P.box(c, u, y, v, w, 0.02, d, {});
/** 横断歩道。along 'u' = 東西の道を渡る（南北に歩く）縞 */
function zebra(P, u, v, len, along) { const n = Math.floor(len / 1.1); for (let k = 0; k < n; k++) { const q = -len / 2 + 0.55 + k * 1.1; if (along === 'u') line(P, u + q, v, 0.55, 3.2); else line(P, u, v + q, 3.2, 0.55); } }
function signal(P, u, v, dir) { const e = u + v > 0 ? -1 : 1; P.mesh('signal', u, 0, v, { on: Math.abs(Math.round(u)) % 2 }, dir === 'u' ? (e > 0 ? 0 : Math.PI) : e > 0 ? -Math.PI / 2 : Math.PI / 2); return P.low(() => signalLow(P, u, v, dir)); }
function signalLow(P, u, v, dir) { P.pipe(0x8d9296, 0.09, [u, 0, v], [u, 5.6, v], 'plain'); const du = dir === 'u' ? 1 : 0, dv = 1 - du, s = u + v > 0 ? -1 : 1; P.pipe(0x8d9296, 0.06, [u, 5.4, v], [u + du * 2.6 * s, 5.6, v + dv * 2.6 * s], 'plain').box(0x3a4a44, u + du * 2 * s, 5.4, v + dv * 2 * s, du ? 1.3 : 0.3, 0.46, du ? 0.3 : 1.3, {}); [0x2fd08a, 0xe6b52e, 0xff3a2a].forEach((c, k) => P.box(k === 2 ? c : (c >> 2) & 0x3f3f3f, u + du * (2 * s + (k - 1) * 0.4), 5.4, v + dv * (2 * s + (k - 1) * 0.4), 0.32, 0.28, 0.32, { m: k === 2 ? 'neon' : 'plain' })); }

/** マス (a, b) の西の道（線 a）と北の道（線 b）を描く。土地と歩道は jp-build が敷く */
export function roads(P, a, b, r) {
  const u = a * CX, v = b * CZ, w = streetV(a, b), n = streetH(b, a), river = isRiver(b), up = streetV(a, b - 1), left = streetH(b, a - 1);
  if (w && !river) {
    const y0 = v + (n ? HALF[n] + 1 : 0), y1 = v + CZ - (streetH(b + 1, a) ? HALF[streetH(b + 1, a)] + 1 : 0), L = y1 - y0, m = (y0 + y1) / 2;
    if (w === 3) { for (const s of [-0.16, 0.16]) line(P, u + s, m, 0.12, L, YELLOW); for (const s of [-1, 1]) { line(P, u + s * 6.8, m, 0.14, L); for (let k = 0; k < 3; k++) line(P, u + s * 3.5, y0 + (k + 0.5) * (L / 3), 0.14, L / 6); } }
    else if (w === 2) { for (let k = 0; k < 4; k++) line(P, u, y0 + (k + 0.5) * (L / 4), 0.12, L / 8); for (const s of [-1, 1]) line(P, u + s * 2.9, m, 0.12, L); }
    else for (const s of [-1, 1]) line(P, u + s * 2.2, m, 0.11, L);
    if (w === 1) { if (r() < 0.34) P.art('stop', u - 1.2, 0.07, y1 - 3.4, 1.9, 4.6, 0, 1); const go = streetV(a, b + 1) === 1 && !isRiver(b + 1); pole(P, u + 3.05, v + 5, 9.4, r() < 0.34); if (go) jpWires(P, u + 3.05, v + 5, v + CZ + 5); if (r() < 0.5) { P.box(0xffe8c0, u + 2.3, 5.3, v + 5, 0.9, 0.12, 0.2, { m: 'beacon' }); P.pipe(0x8d9296, 0.03, [u + 3, 5.2, v + 5], [u + 2, 5.35, v + 5], 'plain'); } }
    if (w > 1) for (const s of [-1, 1]) { P.lamp(u + s * (HALF[w] + 0.5), v + (s > 0 ? 7 : 20), w === 3 ? 8.4 : 5.6, -s, 0); if (w === 3) for (let k = 0; k < 2; k++) { const t = v + 9.6 + k * 11; P.tree('ginkgo', u + s * 8, t, 6.4 + r() * 2, 1 + Math.floor(r() * 9e5)); P.floor(0x4a3f30, u + s * 8, t, 1.3, 1.3, 5, 'concrete'); } }
    if (w === 3) for (const s of [-1, 1]) { P.floor(YELLOW, u + s * 9.1, m, 0.36, L, 6, 'concrete'); for (const y of [0.5, 0.86]) P.pipe(0xe9e9e4, 0.035, [u + s * 7.35, y, y0 + 1], [u + s * 7.35, y, y0 + L * 0.38], 'plain'); }
    const x = r(); if (x < (w === 3 ? 0.5 : 0.16)) P.car(pickOf(JP_CARS, r), u + (w === 3 ? (r() < 0.5 ? -5.2 : 1.8) : -1.5), m + (r() - 0.5) * 6, 'z', { len: w === 1 ? 3.4 : 4.2 }); else if (w === 3 && x > 0.9) bus(P, u + 5.2, m, r);
  }
  if (n) {
    const x0 = u + (w ? HALF[w] + 1 : 0), e = streetV(a + 1, b), x1 = u + CX - (e ? HALF[e] + 1 : 0), L = x1 - x0, m = (x0 + x1) / 2;
    if (n === 3) { for (const s of [-0.16, 0.16]) line(P, m, v + s, L, 0.12, YELLOW); for (const s of [-1, 1]) { line(P, m, v + s * 6.8, L, 0.14); for (let k = 0; k < 3; k++) line(P, x0 + (k + 0.5) * (L / 3), v + s * 3.5, L / 6, 0.14); P.floor(YELLOW, m, v + s * 9.1, L, 0.36, 6, 'concrete'); P.tree('ginkgo', u + 12, v + s * 8, 6.4 + r() * 2, 1 + Math.floor(r() * 9e5)); P.lamp(u + (s > 0 ? 6 : 18), v + s * 7.7, 8.4, 0, -s); } if (r() < 0.4) P.car(pickOf(JP_CARS, r), m, v + (r() < 0.5 ? -5.2 : 1.8), 'x'); }
    else if (n === 2) { for (let k = 0; k < 4; k++) line(P, x0 + (k + 0.5) * (L / 4), v, L / 8, 0.12); for (const s of [-1, 1]) line(P, m, v + s * 2.9, L, 0.12); P.lamp(u + 12, v - 3.7, 5.6, 0, 1); } else for (const s of [-1, 1]) line(P, m, v + s * 2.2, L, 0.11);
  }
  // 交差点（線 a と線 b の交わる所）の横断歩道と信号
  if (w && n && up && left && !river && (w > 1 || n > 1) && !(a === 0 && b === 0)) {
    const hw = HALF[w], hn = HALF[n]; zebra(P, u, v - hn - 2.4, hw * 2 - 0.6, 'u'); zebra(P, u, v + hn + 2.4, hw * 2 - 0.6, 'u'); zebra(P, u - hw - 2.4, v, hn * 2 - 0.6, 'v'); zebra(P, u + hw + 2.4, v, hn * 2 - 0.6, 'v');
    if (w === 3 || n === 3) for (const [s, q] of [[-1, 1], [1, -1]]) { signal(P, u + s * (hw + 0.8), v + q * (hn + 0.8), 'u'); }
  }
  if (a === 0 && b === 0) scramble(P);
}
/** 星渡スクランブル: 四方と、ななめの横断歩道 */
function scramble(P) {
  const H = HALF[3]; for (const s of [-1, 1]) { zebra(P, 0, s * (H + 2.6), H * 2 - 0.4, 'u'); zebra(P, s * (H + 2.6), 0, H * 2 - 0.4, 'v'); for (let k = -8; k <= 8; k++) { const q = k * 0.98; P.box(WHITE, q, 0.058 + s * 0.002, s * q, 0.55, 0.02, 4.2, { r: [0, (-s * Math.PI) / 4 + Math.PI / 2, 0] }); } }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { P.block(0x5a4030, s * 12.4, 0, q * 12.4, 1.8, 0.5, 0.6, {}); signal(P, s * 8.3, q * 8.3, 'u'); P.box(0x2a2d31, s * 11, 1.5, q * 9.2, 1.6, 2.6, 0.3, { s: 1 }).art('big', s * 11, 1.6, q * 9.2 + 0.17, 1.4, 1.05).art('screen0', s * 11, 1.6, q * 9.2 - 0.17, 1.4, 1.05, Math.PI); }
}
export function bus(P, u, v, r) {
  const c = r() < 0.5 ? 0x2f7a5a : 0xb5402e; P.mesh('bus', u, 0.05, v, { c }, Math.PI).low(() => busLow(P, u, v, c)); return P.solid(u, 1.5, v, 2.5, 3, 10.4);
}
function busLow(P, u, v, c) {
  P.box(0xeae8de, u, 1.75, v, 2.5, 2.4, 10.4, {}).box(c, u, 1.05, v, 2.54, 0.7, 10.44, {}).box(0x22303a, u, 2.2, v, 2.56, 0.9, 9.4, { m: 'glass' }).box(0x22303a, u, 2, v - 5.22, 2.2, 1.4, 0.06, { m: 'glass' }).box(0x22303a, u, 2, v + 5.22, 2.2, 1.4, 0.06, { m: 'glass' }); for (const s of [-1, 1]) for (const q of [-3.2, 3]) P.box(0x141518, u + s * 1.16, 0.5, v + q, 0.3, 1, 1, {}); P.box(0xffb03a, u, 2.86, v - 5.24, 1.8, 0.24, 0.05, { m: 'neon' });
}

/** さくら川のマス（列 31 と 32）。岸の道・桜・ぼんぼり・階段・橋。橋は、線 a の道の幅 */
export function river(P, a, b, r) {
  const u = a * CX + CX / 2, top = b === 31, edge = top ? BANK[0] : BANK[1], s = top ? -1 : 1, mid = 32 * CZ, inner = (edge + mid) / 2, wide = Math.abs(mid - edge), walk = edge + s * 3.1;
  P.box(0x5a6152, u, BED - 0.25, inner, CX, 0.5, wide, { m: 'plain' }).box(0x3f7480, u, WATER, inner, CX, 0.04, wide, { m: 'water' }); P.box(0x9a968a, u, BED / 2 - 0.05, edge + s * 0.3, CX, -BED + 0.1, 0.6, { m: 'ishi' }); for (let k = 0; k < 3; k++) P.box(0x807c70, u, BED + 0.8 + k * 0.9, edge - s * 0.02, CX, 0.07, 0.06, {});
  P.box(0x8d8a7e, u, 0.05, edge + s * 0.45, CX, 0.24, 0.9, { m: 'plain' }).floor(0x837a66, u, walk, CX, 5.2, 4, 'jari'); for (let k = 0; k < 6; k++) P.pipe(0x7a3a2a, 0.06, [u - 10 + k * 4, 0, edge + s * 0.3], [u - 10 + k * 4, 1.15, edge + s * 0.3], 'plain'); for (const y of [0.62, 1.1]) P.pipe(0x7a3a2a, 0.045, [u - 12, y, edge + s * 0.3], [u + 12, y, edge + s * 0.3], 'plain');
  const st = ((a % 7) + 7) % 7 === 2; if (st) { stairs(P, u - 4, edge - s * 0.9, 'x+', 9, -BED / 9, 0.5, 1.6, 0x98958a, BED); P.solid(u - 8, 0.55, edge + s * 0.3, 8, 1.1, 0.14).solid(u + 8, 0.55, edge + s * 0.3, 8, 1.1, 0.14); } else P.solid(u, 0.55, edge + s * 0.3, CX, 1.1, 0.14);
  for (const q of [-7, 5]) P.tree('sakura', u + q, edge + s * (3.2 + r()), 6.6 + r() * 2.6, 1 + Math.floor(r() * 9e5)); for (let k = 0; k < 22; k++) P.box(0xf6d0dc, u + (r() - 0.5) * CX, r() < 0.5 ? WATER + 0.04 : 0.14, r() < 0.5 ? edge - s * r() * wide : edge + s * (1 + r() * 4.6), 0.18, 0.02, 0.13, { r: [0, r() * 3, 0] });
  for (let k = 0; k < 4; k++) chochin(P, u - 9 + k * 6, 2.9, edge + s * 1.1, k % 2 ? 0xffb0c4 : 0xfff0d8, 0.9); P.pipe(0x2b2f33, 0.015, [u - 12, 3.3, edge + s * 1.1], [u + 12, 3.3, edge + s * 1.1], 'plain').pipe(0x5a4030, 0.06, [u - 12, 0, edge + s * 1.1], [u - 12, 3.4, edge + s * 1.1], 'plain'); if (r() < 0.4) P.block(0x7a5a3a, u, 0.1, edge + s * 5, 1.9, 0.4, 0.5, {});
  const w = streetV(a, b); if (w) jpBridge(P, a * CX, b, w, a === 0);
}
function jpBridge(P, u, b, w, red) {
  const top = b === 31, v0 = top ? BANK[0] - 0.6 : 32 * CZ, v1 = top ? 32 * CZ : BANK[1] + 0.6, m = (v0 + v1) / 2, L = v1 - v0, W = (HALF[w] + (w > 1 ? 2.6 : 0.6)) * 2, c = red ? 0xc23a26 : w === 3 ? 0x9aa3a6 : 0x8a7a64;
  P.box(0x55585b, u, -0.3, m, W, 0.6, L, { m: 'street', s: 1 }).box(c, u, -0.75, m, W + 0.3, 0.4, L, { m: 'plain' }); for (const s of [-1, 1]) { P.box(c, u + s * (W / 2), 0.95, m, 0.24, 0.18, L, { m: 'plain' }).box(c, u + s * (W / 2), 0.2, m, 0.3, 0.4, L, { m: 'plain' }).solid(u + s * (W / 2), 0.5, m, 0.3, 1.1, L); for (let k = 0; k < 7; k++) P.box(c, u + s * (W / 2), 0.55, v0 + (k + 0.5) * (L / 7), 0.16, 0.8, 0.16, {}); P.block(c, u + s * (W / 2), 0, top ? v0 : v1, 0.6, 1.7, 0.6, {}).box(red ? 0xd9b04a : 0xffe8b8, u + s * (W / 2), 1.9, top ? v0 : v1, 0.4, 0.4, 0.4, { m: red ? 'plain' : 'beacon' }); }
  P.box(0x8d8a80, u, (BED - 0.6) / 2, 32 * CZ + (top ? -0.7 : 0.7), W * 0.7, -BED - 0.5, 1.2, { m: 'plain' }); if (w === 3) { for (const s of [-1, 1]) P.floor(0xa9a69c, u + s * (HALF[3] + 1.4), m, 2.4, L, 5, 'concrete'); for (const s of [-0.16, 0.16]) line(P, u + s, m, 0.12, L, YELLOW); }
}

const DECK = 6.6;   // 高架の床の高さ
/** 環状線のまっすぐな高架（マス 1 つ分）。along 'u' 東西・'v' 南北 */
export function jpRail(P, a, b, along, r, art) {
  const cu = a * CX + CX / 2, cv = b * CZ + CZ / 2, L = along === 'u' ? CX : CZ, B = (c, q, y, t, l, h, w, o) => (along === 'u' ? P.box(c, cu + q, y, cv + t, l, h, w, o) : P.box(c, cu + t, y, cv + q, w, h, l, o)), pipe = (c, rr, p, q) => { const f = ([x, y, t]) => (along === 'u' ? [cu + x, y, cv + t] : [cu + t, y, cv + x]); P.pipe(c, rr, f(p), f(q), 'plain'); };
  P.floor(0x7f817f, cu, cv, along === 'u' ? CX : 13, along === 'u' ? 13 : CZ, 3, 'concrete'); B(0xa7a8a3, 0, DECK - 0.45, 0, L, 0.9, 9.6, { m: 'concrete', s: 1 }); for (const s of [-1, 1]) { B(0xb3b4ae, 0, DECK + 0.5, s * 4.7, L, 1, 0.22, { m: 'concrete', s: 1 }); B(0x8d8f8a, 0, DECK - 0.9, s * 3.4, L, 0.5, 0.8, { m: 'plain' }); }
  B(0x5e5a52, 0, DECK + 0.08, 0, L, 0.16, 8.6, { m: 'plain' }); for (const t of [-2.1, 2.1]) { for (const s of [-0.72, 0.72]) B(0x9a8a78, 0, DECK + 0.32, t + s, L, 0.14, 0.09, { m: 'metal' }); for (let k = 0; k < 8; k++) B(0x77746a, -L / 2 + (k + 0.5) * (L / 8), DECK + 0.2, t, 0.3, 0.12, 2.3, {}); }
  for (const q of [-L / 4, L / 4]) { for (const t of [-3.1, 3.1]) B(0x9b9c97, q, (DECK - 1.2) / 2, t, 1.1, DECK - 1.2, 1.1, { m: 'concrete', s: 1 }); B(0x9b9c97, q, DECK - 1.3, 0, 1.2, 0.7, 8, { m: 'concrete' }); }
  for (const s of [-1, 1]) pipe(0x6d7276, 0.11, [0, DECK, s * 4.4], [0, DECK + 6, s * 4.4]); pipe(0x6d7276, 0.08, [0, DECK + 5.7, -4.4], [0, DECK + 5.7, 4.4]); for (const t of [-2.1, 2.1]) for (const [y, rr] of [[DECK + 4.6, 0.02], [DECK + 5.5, 0.02]]) pipe(0x17191c, rr, [-L / 2, y, t], [L / 2, y, t]);
  if (r() < 0.5) { if (along === 'u') P.ladder(cu + 3, cv + 4.8, 0, 1, DECK + 1); else P.ladder(cu + 4.8, cv + 3, 1, 0, DECK + 1); }
  const k = along === 'u' ? a - RING.a0 : b - RING.b0; if (k % 19 > 5 && k % 19 < 12) { const o = { len: L - 1.2, k }, ty = DECK + 0.39; if (along === 'u') P.mesh('train', cu, ty, cv + 2.1, o, k % 2 ? Math.PI / 2 : -Math.PI / 2); else P.mesh('train', cu + 2.1, ty, cv, o, k % 2 ? 0 : Math.PI); P.low(() => train(B, 2.1, L, k)); }
  // 高架の下: 小さな店か、駐輪場
  if (r() < 0.55) { const col = pickOf([0xb5382a, 0x24406a, 0x2f6b48, 0xc8842a], r); B(0x4a4540, 0, 1.6, 0, L / 2 - 1.3, 3.2, 6.4, { s: 1 }); for (const s of [-1, 1]) { B(0xffd9a0, 0, 1.5, s * 3.23, L / 2 - 2.4, 2, 0.06, { m: 'lit' }); B(col, 0, 2.9, s * 3.7, L / 2 - 1.2, 0.12, 1.2, {}); for (let q = -2; q <= 2; q++) B(0xff4a2a, q * 2, 2.4, s * 4, 0.36, 0.5, 0.36, { m: 'neon' }); } art(P, along, cu, cv); }
}
function train(B, t, L, k) {   // 停まったままの電車 1 両（銀の車体と、あい色の帯）
  B(0xc9cccd, 0, DECK + 2.15, t, L - 1.2, 2.7, 2.8, { m: 'plain', s: 1 }); B(0x2a4a8a, 0, DECK + 1.5, t, L - 1.18, 0.34, 2.84, {}); B(0xe08a2a, 0, DECK + 3.2, t, L - 1.18, 0.16, 2.84, {}); B(0x9aa0a2, 0, DECK + 3.62, t, L - 1.6, 0.3, 2.3, {}); B(0x2b2f33, 0, DECK + 0.6, t, L - 3, 0.5, 2.2, {});
  for (let q = 0; q < 4; q++) { const x = -L / 2 + 3.2 + q * ((L - 6.4) / 3); B(0xe2e4e4, x, DECK + 2, t, 1.5, 2.1, 2.86, {}); B(0x2a3a44, x, DECK + 2.45, t, 1.1, 0.8, 2.88, { m: 'glass' }); if (q < 3) B((k + q) % 3 ? 0xffe8c0 : 0x2a3a44, x + (L - 6.4) / 6, DECK + 2.45, t, 2.4, 0.85, 2.87, { m: (k + q) % 3 ? 'lit' : 'glass' }); }
}
/** 環状線の角 4 か所。なめらかに曲がる高架 */
export function railCorners(P) {
  const { a0, a1, b0, b1, c } = RING, W = (a0 + 0.5) * CX, E = (a1 + 0.5) * CX, N = (b0 + 0.5) * CZ, S = (b1 + 0.5) * CZ;
  for (const [cu, cv, su, sv] of [[(a0 + c) * CX, (b0 + c) * CZ, -1, -1], [(a1 + 1 - c) * CX, (b0 + c) * CZ, 1, -1], [(a0 + c) * CX, (b1 + 1 - c) * CZ, -1, 1], [(a1 + 1 - c) * CX, (b1 + 1 - c) * CZ, 1, 1]]) {
    const ru = Math.abs((su < 0 ? W : E) - cu), rv = Math.abs((sv < 0 ? N : S) - cv), n = 16, at = (k, off = 0) => { const t = (k / n) * (Math.PI / 2); return [cu + su * Math.cos(t) * (ru + off), cv + sv * Math.sin(t) * (rv + off)]; };
    for (let k = 0; k < n; k++) {
      const p = at(k), q = at(k + 1), u = (p[0] + q[0]) / 2, v = (p[1] + q[1]) / 2, L = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.9, yaw = Math.atan2(q[0] - p[0], q[1] - p[1]), o = (m) => ({ m, r: [0, yaw, 0] }), nx = Math.cos(yaw), nz = -Math.sin(yaw);
      P.box(0xa7a8a3, u, DECK - 0.45, v, 9.6, 0.9, L, o('concrete')).box(0x5e5a52, u, DECK + 0.08, v, 8.6, 0.16, L, o('plain')); for (const s of [-1, 1]) P.box(0xb3b4ae, u + nx * s * 4.7, DECK + 0.5, v + nz * s * 4.7, 0.22, 1, L + 0.3, o('concrete')); for (const t of [-2.82, -1.38, 1.38, 2.82]) P.box(0x9a8a78, u + nx * t, DECK + 0.32, v + nz * t, 0.09, 0.14, L, o('metal'));
      for (const t of [-3, 0, 3]) P.solid(u + nx * t, DECK - 0.45, v + nz * t, 5.6, 0.9, 5.6); if (k % 2 === 0) for (const t of [-3.1, 3.1]) P.box(0x9b9c97, u + nx * t, (DECK - 1) / 2, v + nz * t, 1.1, DECK - 1, 1.1, o('concrete')).solid(u + nx * t, (DECK - 1) / 2, v + nz * t, 1.2, DECK - 1, 1.2);
    }
  }
}
