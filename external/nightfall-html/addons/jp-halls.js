// お堂・五重塔・かやぶきの家・山の段の、細かい形（配置だけ。純ロジック）。当たり判定は jp-old.js の簡単な形の側が持つ
const JH = { white: 0xece6d6, wood: 0x4a3526, ita: { m: 'ita' }, kabe: { m: 'shikkui' } }, FACE = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];   // [x, z の向き, yaw]（南・東・北・西）
const bright = (c, k) => (Math.min(255, (c >> 16) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
/** お堂 1 つ（正面 = 南）。u, v 中心・y 床・w × d・h 壁の高さ・rise 屋根。porch = 正面の千鳥破風と向拝 */
export function hallFine(P, u, y, v, w, d, h, { c = 0xb23422, roof = 0x3f4a44, rise = 2.6, porch = 0, gold = 1 } = {}) {
  const y0 = y + 0.7, n = Math.max(3, Math.round(w / 2.6)), m = Math.max(2, Math.round(d / 2.6)), big = w > 14 ? 1.15 : 0.8;
  P.box(0x9b978b, u, y + 0.35, v, w + 2.4, 0.7, d + 2.4, { m: 'mikage' }).box(0x7a5a40, u, y0 + 0.05, v, w + 2.6, 0.12, d + 2.6, JH.ita).box(JH.white, u, y0 + h * 0.45, v, w, h * 0.9, d, { m: 'shikkui', k: [0.85, 1] }).box(JH.white, u, y0 + h * 0.95, v, w, h * 0.1, d, { m: 'shikkui', k: [0.9, 0.6] });
  for (const [fx, fz, yaw] of FACE) {
    const len = fx ? d : w, off = (fx ? w : d) / 2, k = fx ? m : n, at = (t, o) => [u + (fx ? fx * (off + o) : t), v + (fx ? t : fz * (off + o))], bay = len / k, front = fz > 0;
    for (let i = 0; i <= k; i++) { const [x, z] = at(-len / 2 + bay * i, 0.04); P.mesh('hashira', x, y0, z, { r: 0.17 * big + 0.03, h, c }); }
    for (const [yy, hh, t] of [[0.3, 0.26, 0.2], [h * 0.72, 0.24, 0.2], [h - 0.18, 0.32, 0.26]]) { const [x, z] = at(0, 0.07); P.box(c, x, y0 + yy, z, fx ? t : len + 0.3, hh, fx ? len + 0.3 : t, JH.kabe); }
    for (let i = 0; i < k; i++) { const mid = Math.abs(i - (k - 1) / 2) < (front ? 1.2 : 0.6), [x, z] = at(-len / 2 + bay * (i + 0.5), 0.05); if (front || mid) P.mesh('shoji', x, y0 + 0.42 + h * 0.29, z, { w: bay - 0.42 * big, h: h * 0.54, lit: front && mid ? 1 : 0, c: JH.wood }, yaw); else P.box(JH.wood, x, y0 + h * 0.42, z, fx ? 0.06 : bay - 0.4, h * 0.36, fx ? bay - 0.4 : 0.06, JH.ita); }
    const [bx, bz] = at(0, 0.05); P.mesh('tokyo', bx, y0 + h, bz, { len, step: bay, c, s: big }, yaw);
  }
  P.box(JH.white, u, y0 + h + 0.35 * big, v, w - 0.1, 0.8 * big, d - 0.1, { m: 'shikkui', k: [0.7, 0.45] }); const ry = y0 + h + 0.62 * big, out = (w > 14 ? 2.5 : 1.7), long = d > w, [a, b] = long ? [d, w] : [w, d];
  P.mesh('roof', u, ry, v, { w: a + out * 2, d: b + out * 2, wall: [a, b], rise: rise * 1.35, tw: a * 0.74, gable: 0.42, c: bright(roof, 1.55), under: c === 0xb23422 ? 0x8f3326 : 0x5b4634, tip: 0xf0ece0, gold, barge: c === 0xb23422 ? 0x9b2f22 : JH.wood }, long ? Math.PI / 2 : 0);
  if (porch) { const z = v + d / 2 + out + 0.5, pw = Math.min(6, w * 0.42); for (const s of [-1, 1]) P.mesh('hashira', u + (s * pw) / 2, y + 0.1, z - 0.3, { r: 0.2, h: h + 0.6, c }).box(c, u + (s * pw) / 2, y + h * 0.86, z - out / 2 - 0.3, 0.2, 0.3, out + 0.6, JH.kabe); P.box(c, u, y + h * 0.95, z - 0.3, pw + 0.9, 0.34, 0.26, JH.kabe).mesh('rope', u, y + h * 0.82, z - 0.1, { w: pw * 0.94, r: 0.12 }).mesh('dormer', u, ry + 0.05, z - 0.4, { w: pw + 2.4, h: rise * 0.62, dp: 5, c: bright(roof, 1.55), face: JH.white }); for (let k = 0; k < 4; k++) P.box(0x9b978b, u, y + 0.08 + k * 0.16, v + d / 2 + 2.6 - k * 0.36, pw, 0.16, 0.4, { m: 'mikage' }); }
  return P;
}
/** 五重塔の 1 階分。y = 床。w = 壁の幅、out = 軒の出、last = いちばん上 */
export function towerFine(P, u, y, v, w, h, out, next, last, red = 0xb23422) {
  const c = bright(0x3f464b, 1.6); P.box(JH.white, u, y + h * 0.4, v, w, h * 0.8, w, { m: 'shikkui', k: [0.85, 0.9] }); P.box(JH.wood, u, y + 0.12, v, w + 2.3, 0.2, w + 2.3, JH.ita);
  for (const [fx, fz, yaw] of FACE) {
    const at = (t, o) => [u + (fx ? fx * (w / 2 + o) : t), v + (fx ? t : fz * (w / 2 + o))]; for (let i = 0; i <= 3; i++) { const [x, z] = at(-w / 2 + (w * i) / 3, 0.03); P.mesh('hashira', x, y + 0.2, z, { r: 0.18, h: h * 0.82, c: red, base: 0 }); }
    for (const q of [0.38, h * 0.5, h * 0.78]) { const [x, z] = at(0, 0.05); P.box(red, x, y + q, z, fx ? 0.18 : w + 0.3, 0.22, fx ? w + 0.3 : 0.18, JH.kabe); }
    for (const i of [-1, 0, 1]) { const [x, z] = at((i * w) / 3, 0.04); if (i) P.mesh('koshi', x, y + h * 0.36, z, { w: w * 0.2, h: h * 0.24, n: 6, c: 0x3f6b52, frame: 0x8f3326 }, yaw); else P.mesh('shoji', x, y + h * 0.36, z, { w: w * 0.26, h: h * 0.5, lit: 1, c: 0x7a3a26 }, yaw); }
    const [bx, bz] = at(0, 0.02); P.mesh('tokyo', bx, y + h * 0.8, bz, { len: w, step: w / 3, c: red, s: 0.95 }, yaw);
    for (const q of [0.62, 0.95]) { const [x0, z0] = at(-w / 2 - 1, 1), [x1, z1] = at(w / 2 + 1, 1); P.pipe(red, 0.055, [x0, y + q, z0], [x1, y + q, z1], 'shikkui'); } for (let i = 0; i <= 5; i++) { const [x, z] = at(-w / 2 - 1 + ((w + 2) * i) / 5, 1); P.box(red, x, y + 0.6, z, 0.1, 0.8, 0.1, JH.kabe); }
  }
  P.box(JH.wood, u, y + h + 0.1, v, w - 0.5, h * 0.42, w - 0.5, JH.kabe); const W = w + out * 2; P.mesh('roof', u, y + h + 0.32, v, { w: W, d: W, wall: [w + 0.6, w + 0.6], c, under: 0x8f3326, tip: 0xf0ece0, lift: 0.75, raf: 0.55, ...(last ? { rise: 3.6, tw: 0.9, td: 0.9 } : { rise: 1.75, tw: next + 1.6, td: next + 1.6 }) }); return P;
}
/** 塔の先の飾り（相輪） */
export function sorin(P, u, y, v) { const c = 0x7d8f78, g = 0xc8a24a; P.box(c, u, y + 0.3, v, 1.2, 0.6, 1.2, JH.kabe).pipe(c, 0.13, [u, y, v], [u, y + 9, v], 'shikkui').pipe(c, 0.5, [u, y + 0.6, v], [u, y + 0.85, v], 'shikkui'); for (let k = 0; k < 9; k++) P.pipe(c, 0.72 - k * 0.045, [u, y + 1.5 + k * 0.62, v], [u, y + 1.62 + k * 0.62, v], 'shikkui'); return P.mesh('jewel', u, y + 8.1, v, { s: 1, c: g }); }
/** かやぶきの家（正面 = 南）。土間と板の間・縁側・障子・軒下の薪 */
export function farmFine(P, u, v, w, d, seed = 0) {
  P.box(0x8f8b7e, u, 0.16, v, w + 1.2, 0.32, d + 1.2, { m: 'mikage' }).box(0xd9cfb6, u, 2.1, v, w, 3, d, { m: 'shikkui', k: [0.85, 0.75] }).box(0x54402f, u, 0.95, v, w + 0.12, 1.3, d + 0.12, JH.ita);
  const n = Math.round(w / 1.9); for (let k = 0; k <= n; k++) for (const s of [-1, 1]) P.box(JH.wood, u - w / 2 + (w * k) / n, 1.8, v + s * (d / 2 + 0.05), 0.2, 3.2, 0.2, JH.ita); const m = Math.round(d / 2.2); for (let k = 0; k <= m; k++) for (const s of [-1, 1]) P.box(JH.wood, u + s * (w / 2 + 0.05), 1.8, v - d / 2 + (d * k) / m, 0.2, 3.2, 0.2, JH.ita);
  for (const y of [2.55, 3.3]) P.box(JH.wood, u, y, v, w + 0.34, 0.2, d + 0.34, JH.ita); const bay = w / n; for (let k = 0; k < n; k++) { const x = u - w / 2 + bay * (k + 0.5); if (k < n - 2) P.mesh('shoji', x, 1.42, v + d / 2 + 0.1, { w: bay - 0.2, h: 2, lit: (k + seed) % 3 !== 2 ? 1 : 0 }); else P.box(0x5f4734, x, 1.4, v + d / 2 + 0.12, bay - 0.2, 2.1, 0.08, JH.ita); }
  P.box(0x8a6a48, u - bay, 0.5, v + d / 2 + 0.7, w - bay * 2, 0.14, 1.2, JH.ita); for (let k = 0; k < 4; k++) P.box(JH.wood, u - w / 2 + 0.3 + (k * (w - bay * 2.4)) / 3, 0.25, v + d / 2 + 1.15, 0.12, 0.5, 0.12, JH.ita);
  for (let q = 0; q < 3; q++) for (let k = 0; k < 9 - q; k++) P.pipe([0x8a6a48, 0x9a7a55, 0x7a5c40][(k + q) % 3], 0.1, [u + w / 2 + 0.2, 0.42 + q * 0.19, v - d * 0.36 + k * 0.21 + q * 0.1], [u + w / 2 + 0.75, 0.42 + q * 0.19, v - d * 0.36 + k * 0.21 + q * 0.1], 'kawa');
  return P.mesh('thatch', u, 3.05, v, { w, d, rise: 6.4 + (seed % 3) * 0.4, out: 1.15 });
}
