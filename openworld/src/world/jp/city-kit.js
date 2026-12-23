// 新しい場所で使い回す形（階段・囲い・ヘリ・戦車・切妻屋根など）。P = city-parts.js の部品置き場
export const PAINT = [0xb5452f, 0xd8a83a, 0x3f6f86, 0x57834f, 0x7a4f86, 0xc8743a];   // 色あせたペンキの色
/** 登れる階段。(x, z) = いちばん下の端、dir = 'x+' 'x-' 'z+' 'z-'、n 段、1 段の高さ rise・奥行 run・幅 w */
export function stairs(P, x, z, dir, n, rise, run, w, c = 0x8b8d88, y = 0) {
  const s = dir[1] === '+' ? 1 : -1, ax = dir[0] === 'x';
  for (let k = 0; k < n; k++) { const u = s * (k + 0.5) * run, h = (k + 1) * rise; P.box(c, ax ? x + u : x, y + h - rise / 2, ax ? z : z + u, ax ? run : w, rise, ax ? w : run, { m: 'stone' }); P.solid(ax ? x + u : x, y + h / 2, ax ? z : z + u, ax ? run : w, h, ax ? w : run); }
  const L = n * run, H = n * rise; for (const q of [-1, 1]) { const a = q * (w / 2), p = (t) => (ax ? [x + s * L * t, y + H * t + 1.05, z + a] : [x + a, y + H * t + 1.05, z + s * L * t]); P.pipe(0x59626a, 0.045, p(0), p(1)); for (const t of [0, 0.5, 1]) { const b = p(t); P.pipe(0x59626a, 0.04, [b[0], b[1] - 1.05, b[2]], b); } }
  return P;
}
/** 四角い塀。gaps: [辺 'n' 's' 'e' 'w', 中心, 幅] の所をあける */
export function yard(P, x0, x1, z0, z1, h, t, c, gaps = [], o = { m: 'stone' }) {
  for (const [side, fixed, a, b, along] of [['n', z0, x0, x1, 'x'], ['s', z1, x0, x1, 'x'], ['w', x0, z0, z1, 'z'], ['e', x1, z0, z1, 'z']]) {
    let from = a; const cut = gaps.filter((g) => g[0] === side).sort((p, q) => p[1] - q[1]).map((g) => [g[1] - g[2] / 2, g[1] + g[2] / 2]); cut.push([b, b]);
    for (const [p, q] of cut) { const L = p - from, m = (p + from) / 2; if (L > 0.3) { if (along === 'x') P.block(c, m, 0, fixed, L, h, t, o); else P.block(c, fixed, 0, m, t, h, L, o); } from = q; }
  }
  return P;
}
/** 切妻屋根（棟は x か z の向き）。y = 軒の高さ */
export function gable(P, c, x, y, z, w, d, rise, along = 'x', m = 'plain') {
  const half = (along === 'x' ? d : w) / 2, a = Math.atan2(rise, half), L = Math.hypot(rise, half) + 0.5;
  const T = (along === 'x' ? w : d) + 0.8, n = Math.ceil(T / 46), one = T / n;   // 長い屋根は、近くの分だけ読み込めるように切り分ける
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const u = (k + 0.5) * one - T / 2; P.box(c, along === 'x' ? x + u : x + s * half * 0.5, y + rise / 2, along === 'x' ? z + s * half * 0.5 : z + u, along === 'x' ? one : L, 0.22, along === 'x' ? L : one, { m, r: along === 'x' ? [s * a, 0, 0] : [0, 0, -s * a] }); }
  return P;
}
/** 丸い塔の当たり判定（四角 3 つで円に近づける） */
export function round(P, x, y, z, r, h) { P.solid(x, y + h / 2, z, r * 1.41, h, r * 1.41).solid(x, y + h / 2, z, r * 1.84, h, r * 0.78).solid(x, y + h / 2, z, r * 0.78, h, r * 1.84); return P; }
/** 鉄骨のやぐら（4 本脚・筋かい） */
export function lattice(P, x, z, w, h, c = 0x59626a, top = 0.4) {
  const at = (y, a, b) => { const k = (w / 2) * (1 - (1 - top) * (y / h)); return [x + a * k, y, z + b * k]; }, n = Math.max(2, Math.round(h / 5));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.pipe(c, 0.11, at(0, a, b), at(h, a, b));
  for (let k = 0; k < n; k++) { const y0 = (h * k) / n, y1 = (h * (k + 1)) / n; for (const [a, b, e, f] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) P.pipe(c, 0.05, at(y0, a, b), at(y1, e, f)).pipe(c, 0.05, at(y1, a, b), at(y1, e, f)); }
  return P;
}
/** 見張り塔。上の床の高さ h、はしごは向き (nx, nz) の側 */
export function guard(P, x, z, h, nx, nz, c = 0x6b5a45) {
  lattice(P, x, z, 4.4, h, 0x4f463a, 0.86); P.box(c, x, h - 0.12, z, 4.6, 0.24, 4.6, { s: 1 }); for (const s of [-1, 1]) { if (nx !== s) P.box(c, x + s * 2.2, h + 0.55, z, 0.12, 1.1, 4.4, { s: 1 }); if (nz !== s) P.box(c, x, h + 0.55, z + s * 2.2, 4.4, 1.1, 0.12, { s: 1 }); }
  for (const a of [-2, 2]) for (const b of [-2, 2]) P.pipe(0x4f463a, 0.08, [x + a, h, z + b], [x + a, h + 2.7, z + b]); P.box(0x47513e, x, h + 2.8, z, 5.4, 0.18, 5.4, { m: 'metal' }).box(0xddd7be, x - nx * 2.4, h + 1.5, z - nz * 2.4, 0.8, 0.6, 0.8, { m: 'beacon' });
  return P.ladder(x + nx * 2.4, z + nz * 2.4, nx, nz, h);
}
/** ヘリコプター（along の向き・長さ約 13 m）。wreck = 墜落して傾いた姿 */
export function heli(P, x, z, c = 0x4d5b45, wreck = 0, y = 0) {
  const t = wreck ? 0.2 : 0, b = (col, dx, dy, dz, w, h, d, m, r) => P.box(col, x + dx, y + dy + (wreck ? -dz * 0.12 : 0), z + dz, w, h, d, { m, r: r || (t ? [t * 0.6, 0, t] : null) });
  b(c, 0, 1.7, 0, 2.3, 1.9, 4.6, 'metal'); b(0x1d2a33, 0, 1.9, 2.5, 2, 1.3, 1, 'glass'); b(c, 0, 1.15, 2.5, 2.1, 0.7, 1.5, 'metal'); b(c, 0, 2.2, -4.6, 0.7, 0.8, 5, 'metal'); b(c, 0, 3.2, -7, 0.18, 2, 1.3, 'metal'); b(0x3f474e, 0, 2.85, -0.2, 1.3, 0.6, 2.6, 'metal'); b(0x2c3a44, 1.17, 1.85, 0.4, 0.06, 1, 1.5, 'glass'); b(0x2c3a44, -1.17, 1.85, 0.4, 0.06, 1, 1.5, 'glass');
  if (!wreck) { for (const s of [-1, 1]) P.pipe(0x3f474e, 0.07, [x + s * 1.2, y + 0.1, z - 1.8], [x + s * 1.2, y + 0.1, z + 2.4]).pipe(0x3f474e, 0.05, [x + s * 1.2, y + 0.1, z - 1], [x + s * 0.7, y + 0.8, z - 1]).pipe(0x3f474e, 0.05, [x + s * 1.2, y + 0.1, z + 1.4], [x + s * 0.7, y + 0.8, z + 1.4]); }
  P.pipe(0x2f3338, 0.12, [x, y + 2.8, z - 0.2], [x, y + 3.7, z - 0.2]); for (let k = 0; k < 4; k++) if (!wreck || k < 2) { const a = 0.5 + k * 1.5708; P.box(0x23272b, x + Math.cos(a) * 2.9, y + 3.66 + (wreck ? k * 0.5 : 0), z - 0.2 + Math.sin(a) * 2.9, 5.6, 0.07, 0.34, { m: 'metal', r: [0, -a, wreck ? 0.25 : 0] }); }
  return P.solid(x, y + 1.5, z - 1, 2.4, 3, 8.4);
}
/** 戦車（x 向き・z 向き） */
export function armor(P, x, z, c = 0x5a6643, turn = 0) {
  for (const s of [-1, 1]) { P.box(0x2b2f2c, x + s * 1.45, 0.55, z, 0.62, 0.95, 6.2, { m: 'metal' }); for (let k = 0; k < 6; k++) P.pipe(0x3f4438, 0.36, [x + s * 1.72, 0.45, z - 2.4 + k * 0.96], [x + s * 1.82, 0.45, z - 2.4 + k * 0.96]); P.box(c, x + s * 1.45, 1.1, z, 0.76, 0.1, 6.5, { m: 'metal' }); }
  P.box(c, x, 0.95, z, 2.4, 0.8, 6, { m: 'metal' }).box(c, x, 1.15, z + 2.9, 2.4, 0.1, 1.5, { m: 'metal', r: [0.5, 0, 0] }).box(c, x, 1.75, z - 0.4, 2.3, 0.8, 2.9, { m: 'metal', r: [0, turn, 0] }).box(c, x + 0.4, 2.24, z - 0.8, 0.8, 0.24, 0.8, { m: 'metal' });
  const q = [Math.sin(turn), Math.cos(turn)]; P.pipe(c, 0.11, [x + q[0] * 1.2, 1.8, z - 0.4 + q[1] * 1.2], [x + q[0] * 5.4, 1.95, z - 0.4 + q[1] * 5.4]).pipe(0x2b2f2c, 0.16, [x + q[0] * 5, 1.94, z - 0.4 + q[1] * 5], [x + q[0] * 5.7, 1.96, z - 0.4 + q[1] * 5.7]);
  return P.solid(x, 1.1, z, 3.5, 2.2, 6.4);
}
/** 地面の丸い線・四角い線（白線など） */
export function ringLine(P, c, x, z, r, n = 28, w = 0.25, y = 0.13) { for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * 6.2832; P.box(c, x + Math.cos(a) * r, y, z + Math.sin(a) * r, w, 0.03, (6.2832 * r) / n + 0.1, { r: [0, -a, 0] }); } return P; }
export function rectLine(P, c, x, z, w, d, t = 0.2, y = 0.13) { for (const s of [-1, 1]) P.box(c, x, y, z + (s * d) / 2, w, 0.03, t, {}).box(c, x + (s * w) / 2, y, z, t, 0.03, d, {}); return P; }
export function boat(P, x, z, L, W, c, cabin) {   // 船台に載せた漁船（z 向き）
  for (const u of [-0.3, 0.3]) P.box(0x7a5b3c, x, 0.25, z + L * u, W * 1.1, 0.5, 0.4, {});
  [[0.62, 0.72, 0.55], [0.84, 0.86, 0.95], [1, 0.96, 1.4]].forEach(([w, l, y], k) => P.box(k === 0 ? 0x7d2f28 : c, x, y, z, W * w, 0.46, L * l, { m: 'metal' }));
  for (const s of [-1, 1]) { P.box(c, x + s * W * 0.26, 1.5, z - L * 0.5, W * 0.58, 0.7, 0.24, { m: 'metal', r: [0, s * 0.62, 0] }); P.box(0xe4dfd0, x + s * W * 0.49, 1.78, z, 0.12, 0.34, L * 0.94, {}); }
  P.box(0x9b8460, x, 1.66, z, W * 0.92, 0.06, L * 0.92, {});
  if (cabin) { P.box(0xe2e0d6, x, 2.5, z + L * 0.16, W * 0.66, 1.7, L * 0.24, {}).box(0x2c424c, x, 2.8, z + L * 0.036, W * 0.56, 0.6, 0.08, { m: 'glass' }).box(0x35596a, x, 3.42, z + L * 0.16, W * 0.78, 0.14, L * 0.3, {}); P.pipe(0x59626a, 0.05, [x, 3.4, z + L * 0.16], [x, 6.4, z + L * 0.16]).box(0xff6a4a, x, 6.45, z + L * 0.16, 0.16, 0.16, 0.16, { m: 'red' }); for (const u of [-0.3, 0.42]) P.pipe(0xa08a5e, 0.015, [x, 6.2, z + L * 0.16], [x, 1.9, z + L * u], 'plain'); }
}
