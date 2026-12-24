// 日本の道・横断歩道・電柱・さくら川・環状線の高架（配置だけ。純ロジック）。(u, v) は日本の中の座標
import { bridgeAt } from '../civic/places.js';
import { CX, CZ } from './grid.js';
import { stairs } from './city-kit.js';
import { BANK, BED, HALF, RING, WATER, riverAt, signalAt, streetH, streetV } from './plan.js';
import { chochin, pickOf, pole, jpWires } from './bits.js';
import { chargeAt } from '../charge.js';

export const DECK = 6.6;   // 高架の床の高さ
const WHITE = 0xe6e4da, YELLOW = 0xd9b13a, line = (P, u, v, w, d, c = WHITE, y = 0.055) => P.box(c, u, y, v, w, 0.02, d, {});
/** 横断歩道。along 'u' = 東西の道を渡る（南北に歩く）縞 */
function zebra(P, u, v, len, along) { const n = Math.floor(len / 1.1); for (let k = 0; k < n; k++) { const q = -len / 2 + 0.55 + k * 1.1; if (along === 'u') line(P, u + q, v, 0.55, 3.2); else line(P, u, v + q, 3.2, 0.55); } }

/** 信号の柱 4 本。左側通行なので、交差点を渡った先の左角に立つ。向き = その信号を見る車の側 */
function signals(P, u, v, hw, hn) { for (const [s, q, yaw] of [[1, 1, Math.PI], [-1, -1, 0], [1, -1, -Math.PI / 2], [-1, 1, Math.PI / 2]]) P.mesh('signal', u + s * (hw + 0.7), 0, v + q * (hn + 0.7), { arm: s === q ? hw * 0.62 : hn * 0.62 }, yaw).solid(u + s * (hw + 0.7), 2, v + q * (hn + 0.7), 0.24, 4, 0.24); }

/** マス (a, b) の西の道（線 a）と北の道（線 b）を描く。土地と歩道は jp-build が敷く */
export function roads(P, a, b, r) {
  const u = a * CX, v = b * CZ, w = streetV(a, b), n = streetH(b, a), river = riverAt(a, b), up = streetV(a, b - 1), left = streetH(b, a - 1);
  if (w && !river) {
    const s2 = streetH(b + 1, a), y0 = v + (n ? HALF[n] + (signalAt(a, b) ? 5 : 1) : 0), y1 = v + CZ - (s2 ? HALF[s2] + (signalAt(a, b + 1) ? 5 : 1) : 0), L = y1 - y0, m = (y0 + y1) / 2;
    if (w === 3) { for (const s of [-0.16, 0.16]) line(P, u + s, m, 0.12, L, YELLOW); for (const s of [-1, 1]) { line(P, u + s * 6.8, m, 0.14, L); for (let k = 0; k < 3; k++) line(P, u + s * 3.5, y0 + (k + 0.5) * (L / 3), 0.14, L / 6); } }
    else if (w === 2) { for (let k = 0; k < 4; k++) line(P, u, y0 + (k + 0.5) * (L / 4), 0.12, L / 8); for (const s of [-1, 1]) line(P, u + s * 2.9, m, 0.12, L); }
    else for (const s of [-1, 1]) line(P, u + s * 2.2, m, 0.11, L);
    if (w === 1) { if (r() < 0.34) P.art('stop', u + 1.2, 0.07, y1 - 4.2, 1.9, 4.6, Math.PI, 1); const go = streetV(a, b + 1) === 1 && !riverAt(a, b + 1), p0 = v + (n === 3 ? 9.4 : 5); pole(P, u + 3.05, p0, 9.4, r() < 0.34); if (go) jpWires(P, u + 3.05, p0, v + CZ + (streetH(b + 1, a) === 3 ? 9.4 : 5));   // 大通りの車線に電柱を立てない
      if (r() < 0.5) { P.box(0xffe8c0, u + 2.3, 5.3, p0, 0.9, 0.12, 0.2, { m: 'beacon' }); P.pipe(0x8d9296, 0.03, [u + 3, 5.2, p0], [u + 2, 5.35, p0], 'plain'); } }
    const inV = (t) => Math.max(v + HALF[n] + 1.6, Math.min(v + CZ - HALF[s2] - 1.6, t));   // 交差する道にはみ出さない
    if (w > 1) for (const s of [-1, 1]) { const open = w === 3 && chargeAt('jp', s > 0 ? a : a - 1, b); P.lamp(u + s * (HALF[w] + 0.5), inV(v + (s > 0 ? (open ? 5 : 7) : open ? 23 : 20)), w === 3 ? 8.4 : 5.6, -s, 0); if (w === 3) for (let k = 0; k < 2; k++) { const t = inV(v + 9.6 + k * 11), h = 6.4 + r() * 2, id = 1 + Math.floor(r() * 9e5); if (open) continue; P.tree(((a * 3 + b) & 3) ? 'leaf' : 'ginkgo', u + s * 8, t, h, id); P.floor(0x4a3f30, u + s * 8, t, 1.3, 1.3, 5, 'concrete'); } }
    if (w === 3) for (const s of [-1, 1]) { P.floor(YELLOW, u + s * 9.1, m, 0.36, L, 6, 'concrete'); if (!chargeAt('jp', s > 0 ? a : a - 1, b)) for (const y of [0.5, 0.86]) P.pipe(0xe9e9e4, 0.035, [u + s * 7.35, y, y0 + 1], [u + s * 7.35, y, y0 + L * 0.38], 'plain'); }
  }
  if (n) {
    const x0 = u + (w ? HALF[w] + (signalAt(a, b) ? 5 : 1) : 0), e = streetV(a + 1, b), x1 = u + CX - (e ? HALF[e] + (signalAt(a + 1, b) ? 5 : 1) : 0), L = x1 - x0, m = (x0 + x1) / 2;
    if (n === 3) { for (const s of [-0.16, 0.16]) line(P, m, v + s, L, 0.12, YELLOW); for (const s of [-1, 1]) { line(P, m, v + s * 6.8, L, 0.14); for (let k = 0; k < 3; k++) line(P, x0 + (k + 0.5) * (L / 3), v + s * 3.5, L / 6, 0.14); P.floor(YELLOW, m, v + s * 9.1, L, 0.36, 6, 'concrete'); if (!bridgeAt(a, b)) P.tree(((a * 3 + b) & 3) ? 'leaf' : 'ginkgo', u + 12, v + s * 8, 6.4 + r() * 2, 1 + Math.floor(r() * 9e5)); P.lamp(Math.max(u + HALF[w] + 1.6, Math.min(u + CX - HALF[streetV(a + 1, b)] - 1.6, u + (s > 0 ? 6 : 18))), v + s * 7.7, 8.4, 0, -s); } }
    else if (n === 2) { for (let k = 0; k < 4; k++) line(P, x0 + (k + 0.5) * (L / 4), v, L / 8, 0.12); for (const s of [-1, 1]) line(P, m, v + s * 2.9, L, 0.12); P.lamp(u + 12, v - 3.7, 5.6, 0, 1); } else for (const s of [-1, 1]) line(P, m, v + s * 2.2, L, 0.11);
  }
  // 交差点（線 a と線 b の交わる所）の横断歩道と信号
  if (w && n && up && left && !river && !(a === 0 && b === 0) && (signalAt(a, b) || (w === 2 && n === 2))) {
    const hw = HALF[w], hn = HALF[n]; zebra(P, u, v - hn - 2.4, hw * 2 - 0.6, 'u'); zebra(P, u, v + hn + 2.4, hw * 2 - 0.6, 'u'); zebra(P, u - hw - 2.4, v, hn * 2 - 0.6, 'v'); zebra(P, u + hw + 2.4, v, hn * 2 - 0.6, 'v');
    for (const s of [-1, 1]) { line(P, u + s * hw * 0.5, v - s * (hn + 5), hw - 0.5, 0.4); line(P, u - s * (hw + 5), v - s * hn * 0.5, 0.4, hn - 0.5); }
    if (signalAt(a, b)) signals(P, u, v, hw, hn);
  }
  if (a === 0 && b === 0) scramble(P);
}
/** 星渡スクランブル: 四方と、ななめの横断歩道 */
function scramble(P) {
  const H = HALF[3]; for (const s of [-1, 1]) { zebra(P, 0, s * (H + 2.6), H * 2 - 0.4, 'u'); zebra(P, s * (H + 2.6), 0, H * 2 - 0.4, 'v'); for (let k = -8; k <= 8; k++) { const q = k * 0.98; P.box(WHITE, q, 0.058 + s * 0.002, s * q, 0.55, 0.02, 4.2, { r: [0, (-s * Math.PI) / 4 + Math.PI / 2, 0] }); } }
  signals(P, 0, 0, H, H);
  for (const s of [-1, 1]) for (const q of [-1, 1]) { P.block(0x5a4030, s * 12.4, 0, q * 12.4, 1.8, 0.5, 0.6, {}); P.box(0x2a2d31, s * 11, 1.5, q * 9.2, 1.6, 2.6, 0.3, { s: 1 }).art('big', s * 11, 1.6, q * 9.2 + 0.17, 1.4, 1.05).art('screen0', s * 11, 1.6, q * 9.2 - 0.17, 1.4, 1.05, Math.PI); }
}

/** さくら川のマス（列 31 と 32）。岸の道・桜・ぼんぼり・階段・橋。橋は、線 a の道の幅 */
export function river(P, a, b, r) {
  const u = a * CX + CX / 2, top = b === 31, edge = top ? BANK[0] : BANK[1], s = top ? -1 : 1, mid = 32 * CZ, inner = (edge + mid) / 2, wide = Math.abs(mid - edge), walk = edge + s * 3.1, w = streetV(a, b), w1 = streetV(a + 1, b), gap = (q) => (q ? HALF[q] + (q > 1 ? 2.6 : 0.6) : 0), x0 = u - 12 + gap(w), x1 = u + 12 - gap(w1), cu = (x0 + x1) / 2, cw = x1 - x0, on = (x, k = 0.4) => x > x0 + k && x < x1 - k;   // x0〜x1 = 橋の入口をあけた、柵のある所
  P.box(0x5a6152, u, BED - 0.25, inner, CX, 0.5, wide, { m: 'plain' }).box(0x3f7480, u, WATER, inner, CX, 0.04, wide, { m: 'water' }); P.box(0x9a968a, u, BED / 2 - 0.05, edge + s * 0.3, CX, -BED + 0.1, 0.6, { m: 'ishi' }); for (let k = 0; k < 3; k++) P.box(0x807c70, u, BED + 0.8 + k * 0.9, edge - s * 0.02, CX, 0.07, 0.06, {});
  P.box(0x8d8a7e, cu, 0.05, edge + s * 0.45, cw, 0.24, 0.9, { m: 'plain' }).floor(0x837a66, cu, walk, cw, 5.2, 4, 'jari'); for (let k = 0; k < 6; k++) if (on(u - 10 + k * 4, 0)) P.pipe(0x7a3a2a, 0.06, [u - 10 + k * 4, 0, edge + s * 0.3], [u - 10 + k * 4, 1.15, edge + s * 0.3], 'plain'); for (const y of [0.62, 1.1]) P.pipe(0x7a3a2a, 0.045, [x0, y, edge + s * 0.3], [x1, y, edge + s * 0.3], 'plain');
  const st = ((a % 7) + 7) % 7 === 2; if (st) { stairs(P, u - 4, edge - s * 0.9, 'x+', 9, -BED / 9, 0.5, 1.6, 0x98958a, BED); P.solid((x0 + u - 4) / 2, 0.55, edge + s * 0.3, u - 4 - x0, 1.1, 0.14).solid((u + 4 + x1) / 2, 0.55, edge + s * 0.3, x1 - u - 4, 1.1, 0.14); } else P.solid(cu, 0.55, edge + s * 0.3, cw, 1.1, 0.14);
  for (const q of [-7, 5]) { const tz = edge + s * (3.2 + r()), h = 6.6 + r() * 2.6, id = 1 + Math.floor(r() * 9e5); if (on(u + q, 1)) P.tree('sakura', u + q, tz, h, id); } for (let k = 0; k < 22; k++) P.box(0xf6d0dc, u + (r() - 0.5) * CX, r() < 0.5 ? WATER + 0.04 : 0.14, r() < 0.5 ? edge - s * r() * wide : edge + s * (1 + r() * 4.6), 0.18, 0.02, 0.13, { r: [0, r() * 3, 0] });
  for (let k = 0; k < 4; k++) if (on(u - 9 + k * 6)) chochin(P, u - 9 + k * 6, 2.9, edge + s * 1.1, k % 2 ? 0xffb0c4 : 0xfff0d8, 0.9); P.pipe(0x2b2f33, 0.015, [x0, 3.3, edge + s * 1.1], [x1, 3.3, edge + s * 1.1], 'plain').pipe(0x5a4030, 0.06, [x0, 0, edge + s * 1.1], [x0, 3.4, edge + s * 1.1], 'plain'); if (r() < 0.4) P.block(0x7a5a3a, u, 0.1, edge + s * 5, 1.9, 0.4, 0.5, {});
  if (w) jpBridge(P, a * CX, b, w, a === 0);
}
function jpBridge(P, u, b, w, red) {
  const top = b === 31, v0 = top ? BANK[0] - 0.6 : 32 * CZ, v1 = top ? 32 * CZ : BANK[1] + 0.6, m = (v0 + v1) / 2, L = v1 - v0, f0 = top ? 31 * CZ : v1 - 0.1, f1 = top ? v0 + 0.1 : 33 * CZ, W = (HALF[w] + (w > 1 ? 2.6 : 0.6)) * 2, c = red ? 0xc23a26 : w === 3 ? 0x9aa3a6 : 0x8a7a64;
  P.floor(0x55585b, u, (f0 + f1) / 2, W, f1 - f0, 3, 'street');   // 川の手前の、橋までの道
  P.box(0x55585b, u, -0.3, m, W, 0.6, L, { m: 'street', s: 1 }).box(c, u, -0.75, m, W + 0.3, 0.4, L, { m: 'plain' }); for (const s of [-1, 1]) { P.box(c, u + s * (W / 2), 0.95, m, 0.24, 0.18, L, { m: 'plain' }).box(c, u + s * (W / 2), 0.2, m, 0.3, 0.4, L, { m: 'plain' }).solid(u + s * (W / 2), 0.5, m, 0.3, 1.1, L); for (let k = 0; k < 7; k++) P.box(c, u + s * (W / 2), 0.55, v0 + (k + 0.5) * (L / 7), 0.16, 0.8, 0.16, {}); P.block(c, u + s * (W / 2), 0, top ? v0 : v1, 0.6, 1.7, 0.6, {}).box(red ? 0xd9b04a : 0xffe8b8, u + s * (W / 2), 1.9, top ? v0 : v1, 0.4, 0.4, 0.4, { m: red ? 'plain' : 'beacon' }); }
  P.box(0x8d8a80, u, (BED - 0.6) / 2, 32 * CZ + (top ? -0.7 : 0.7), W * 0.7, -BED - 0.5, 1.2, { m: 'plain' }); if (w === 3) { for (const s of [-1, 1]) P.floor(0xa9a69c, u + s * (HALF[3] + 1.4), m, 2.4, L, 5, 'concrete'); for (const s of [-0.16, 0.16]) line(P, u + s, m, 0.12, L, YELLOW); }
}

/** 環状線のまっすぐな高架（マス 1 つ分）。along 'u' 東西・'v' 南北 */
export function jpRail(P, a, b, along, r, art, open = false) {
  const cu = a * CX + CX / 2, cv = b * CZ + CZ / 2, L = along === 'u' ? CX : CZ, B = (c, q, y, t, l, h, w, o) => (along === 'u' ? P.box(c, cu + q, y, cv + t, l, h, w, o) : P.box(c, cu + t, y, cv + q, w, h, l, o)), pipe = (c, rr, p, q) => { const f = ([x, y, t]) => (along === 'u' ? [cu + x, y, cv + t] : [cu + t, y, cv + x]); P.pipe(c, rr, f(p), f(q), 'plain'); };
  if (open !== 'water') P.floor(0x7f817f, cu, cv, along === 'u' ? CX : 13, along === 'u' ? 13 : CZ, 3, 'concrete'); else for (const q of [-L / 4, L / 4]) for (const t of [-3.1, 3.1]) B(0x9b9c97, q, BED / 2, t, 1.1, -BED, 1.1, { m: 'concrete' }); B(0xa7a8a3, 0, DECK - 0.45, 0, L, 0.9, 9.6, { m: 'concrete', s: 1 }); for (const s of [-1, 1]) { if (open !== true) B(0xb3b4ae, 0, DECK + 0.5, s * 4.7, L, 1, 0.22, { m: 'concrete', s: 1 }); B(0x8d8f8a, 0, DECK - 0.9, s * 3.4, L, 0.5, 0.8, { m: 'plain' }); }
  B(0x5e5a52, 0, DECK + 0.08, 0, L, 0.16, 8.6, { m: 'plain' }); for (const t of [-2.1, 2.1]) { for (const s of [-0.72, 0.72]) B(0x9a8a78, 0, DECK + 0.32, t + s, L, 0.14, 0.09, { m: 'metal' }); for (let k = 0; k < 8; k++) B(0x77746a, -L / 2 + (k + 0.5) * (L / 8), DECK + 0.2, t, 0.3, 0.12, 2.3, {}); }
  const edge = (w) => L / 2 - Math.max(L / 4, w ? HALF[w] + 2.2 : 0), foot = along === 'u' ? [-edge(streetV(a, b)), edge(streetV(a + 1, b))] : [-edge(streetH(b, a)), edge(streetH(b + 1, a))];   // 柱は、横切る道の外に立てる
  for (const q of foot) { for (const t of [-3.1, 3.1]) B(0x9b9c97, q, (DECK - 1.2) / 2, t, 1.1, DECK - 1.2, 1.1, { m: 'concrete', s: 1 }); B(0x9b9c97, q, DECK - 1.3, 0, 1.2, 0.7, 8, { m: 'concrete' }); }
  for (const s of [-1, 1]) pipe(0x6d7276, 0.11, [0, DECK, s * 4.4], [0, DECK + 6, s * 4.4]); pipe(0x6d7276, 0.08, [0, DECK + 5.7, -4.4], [0, DECK + 5.7, 4.4]); for (const t of [-2.1, 2.1]) for (const [y, rr] of [[DECK + 4.6, 0.02], [DECK + 5.5, 0.02]]) pipe(0x17191c, rr, [-L / 2, y, t], [L / 2, y, t]);
  if (open) return; if (r() < 0.5) { if (along === 'u') P.ladder(cu + 3, cv + 4.8, 0, 1, DECK + 1); else P.ladder(cu + 4.8, cv + 3, 1, 0, DECK + 1); }
  // 高架の下: 小さな店か、駐輪場
  if (r() < 0.55) { const col = pickOf([0xb5382a, 0x24406a, 0x2f6b48, 0xc8842a], r); B(0x4a4540, 0, 1.6, 0, L / 2 - 1.3, 3.2, 6.4, { s: 1 }); for (const s of [-1, 1]) { B(0xffd9a0, 0, 1.5, s * 3.23, L / 2 - 2.4, 2, 0.06, { m: 'lit' }); B(col, 0, 2.9, s * 3.7, L / 2 - 1.2, 0.12, 1.2, {}); for (let q = -2; q <= 2; q++) B(0xff4a2a, q * 2, 2.4, s * 4, 0.36, 0.5, 0.36, { m: 'neon' }); } art(P, along, cu, cv); }
}
/** 線路の輪 R の角 4 か所。なめらかに曲がる高架 */
export function railCorners(P, R = RING) {
  const { a0, a1, b0, b1, c } = R, W = (a0 + 0.5) * CX, E = (a1 + 0.5) * CX, N = (b0 + 0.5) * CZ, S = (b1 + 0.5) * CZ;
  for (const [cu, cv, su, sv] of [[(a0 + c) * CX, (b0 + c) * CZ, -1, -1], [(a1 + 1 - c) * CX, (b0 + c) * CZ, 1, -1], [(a0 + c) * CX, (b1 + 1 - c) * CZ, -1, 1], [(a1 + 1 - c) * CX, (b1 + 1 - c) * CZ, 1, 1]]) {
    const ru = Math.abs((su < 0 ? W : E) - cu), rv = Math.abs((sv < 0 ? N : S) - cv), n = 16, at = (k, off = 0) => { const t = (k / n) * (Math.PI / 2); return [cu + su * Math.cos(t) * (ru + off), cv + sv * Math.sin(t) * (rv + off)]; };
    for (let k = 0; k < n; k++) {
      const p = at(k), q = at(k + 1), u = (p[0] + q[0]) / 2, v = (p[1] + q[1]) / 2, L = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.9, yaw = Math.atan2(q[0] - p[0], q[1] - p[1]), o = (m) => ({ m, r: [0, yaw, 0] }), nx = Math.cos(yaw), nz = -Math.sin(yaw);
      P.box(0xa7a8a3, u, DECK - 0.45, v, 9.6, 0.9, L, o('concrete')).box(0x5e5a52, u, DECK + 0.08, v, 8.6, 0.16, L, o('plain')); for (const s of [-1, 1]) P.box(0xb3b4ae, u + nx * s * 4.7, DECK + 0.5, v + nz * s * 4.7, 0.22, 1, L + 0.3, o('concrete')); for (const t of [-2.82, -1.38, 1.38, 2.82]) P.box(0x9a8a78, u + nx * t, DECK + 0.32, v + nz * t, 0.09, 0.14, L, o('metal'));
      for (const t of [-3, 0, 3]) P.solid(u + nx * t, DECK - 0.45, v + nz * t, 5.6, 0.9, 5.6); if (k % 2 === 0) for (const t of [-3.1, 3.1]) P.box(0x9b9c97, u + nx * t, (DECK - 1) / 2, v + nz * t, 1.1, DECK - 1, 1.1, o('concrete')).solid(u + nx * t, (DECK - 1) / 2, v + nz * t, 1.2, DECK - 1, 1.2);
    }
  }
}
