// 家具・店・庭の共通部品（ソファ・ベッド・棚・ヤシの木・日よけなど）。P = city-parts.js の部品置き場。y は床の高さ。
// f = 向き: 'z+' 'z-' 'x+' 'x-'（その家具の正面が向く方）
/** 街の建物で使い回す色 */
export const HC = { wood: 0x7a5236, dark: 0x2b2f33, gold: 0xc9a24a, stone: 0xd6d1c5, lawn: 0x5a7046 };
const ROOM_DIR = { 'z+': [1, 0, 0, 1], 'z-': [-1, 0, 0, -1], 'x+': [0, 1, -1, 0], 'x-': [0, -1, 1, 0] };
/** 向き f で置く道具。戻り値 b(色, 右, 高さ, 前, 幅, 高, 奥行, o) は、その向きに回した箱を置く */
export function facing(P, x, y, z, f) {
  const [a, b, c, d] = ROOM_DIR[f], turn = f[0] === 'x';
  const at = (u, v) => [x + a * u + b * v, z + c * u + d * v];
  const put = (col, u, h, v, w, t, e, o) => { const [p, q] = at(u, v); P.box(col, p, y + h, q, turn ? e : w, t, turn ? w : e, o); return put; };
  put.at = at; put.solid = (u, h, v, w, t, e) => { const [p, q] = at(u, v); P.solid(p, y + h, q, turn ? e : w, t, turn ? w : e); return put; }; return put;
}
export function sofa(P, x, y, z, f, w = 2.4, c = 0x8f8779) {
  const b = facing(P, x, y, z, f); b(c, 0, 0.24, 0, w, 0.36, 0.95)(c, 0, 0.62, -0.38, w, 0.62, 0.24); for (const s of [-1, 1]) b(c, s * (w / 2 - 0.1), 0.42, 0, 0.22, 0.5, 0.95); for (let k = 0; k < Math.round(w / 0.9); k++) b(k % 2 ? 0xe6dccb : 0xb9875a, -w / 2 + 0.55 + k * 0.9, 0.6, -0.16, 0.42, 0.36, 0.14, { r: [-0.2, 0, 0] });
  b.solid(0, 0.4, 0, w, 0.8, 0.95); return P;
}
export function table(P, x, y, z, w = 1.6, d = 0.9, c = 0x7a5236, h = 0.74, chairs = 0) {
  P.box(c, x, y + h, z, w, 0.07, d, { m: 'stone' }).box(0x2b2f33, x, y + h / 2, z, 0.12, h, 0.12, {}).solid(x, y + h / 2, z, w, h, d);
  for (let k = 0; k < chairs; k++) { const s = k % 2 ? 1 : -1, u = chairs > 2 ? (k < 2 ? -w / 4 : w / 4) : 0; P.box(0x4a4038, x + u, y + 0.44, z + s * (d / 2 + 0.34), 0.46, 0.06, 0.46, {}).box(0x4a4038, x + u, y + 0.74, z + s * (d / 2 + 0.56), 0.46, 0.6, 0.05, {}).box(0x33302c, x + u, y + 0.21, z + s * (d / 2 + 0.34), 0.08, 0.42, 0.08, {}); }
  return P;
}
export function bed(P, x, y, z, f, w = 1.8, c = 0x4d6076) {
  const b = facing(P, x, y, z, f); b(0x5a4030, 0, 0.18, 0, w + 0.14, 0.3, 2.2)(0xf0ece4, 0, 0.42, 0, w, 0.24, 2.1)(c, 0, 0.55, 0.35, w + 0.06, 0.08, 1.4)(0x5a4030, 0, 0.6, -1.12, w + 0.3, 1.1, 0.1); for (const s of w > 1.3 ? [-1, 1] : [0]) b(0xfaf7f0, s * w * 0.24, 0.6, -0.8, 0.62, 0.14, 0.36);
  b.solid(0, 0.3, 0, w, 0.6, 2.2); return P;
}
/** 品物の並んだ棚 */
export function shelf(P, x, y, z, f, w, cols, rnd, h = 1.9) {
  const b = facing(P, x, y, z, f); b(0x5d5148, 0, h / 2, -0.18, w, h, 0.06); for (const v of [0.3, 0.85, 1.4]) { b(0x6d6056, 0, v, 0, w, 0.05, 0.42); for (let u = -w / 2 + 0.2; u < w / 2 - 0.1; u += 0.36) if (rnd() < 0.74) b(cols[Math.floor(rnd() * cols.length)], u, v + 0.17, 0, 0.24, 0.28 + rnd() * 0.08, 0.26); }
  b.solid(0, h / 2, 0, w, h, 0.45); return P;
}
export function counter(P, x, y, z, f, w = 3, c = 0x6b4a34, top = 0xd9d4cc) { const b = facing(P, x, y, z, f); b(c, 0, 0.5, 0, w, 1, 0.6, { m: 'stone' })(top, 0, 1.03, 0.04, w + 0.14, 0.07, 0.78, { m: 'stone' }); b.solid(0, 0.53, 0, w, 1.06, 0.7); return P; }
/** 植木鉢の木（どの階にも置ける） */
export function plant(P, x, y, z, h = 1.5, pot = 0xd8d2c6) {
  P.pipe(pot, 0.26, [x, y, z], [x, y + 0.46, z], 'stone').pipe(0x5d4a38, 0.035, [x, y + 0.4, z], [x, y + h * 0.7, z], 'plain');
  for (let k = 0; k < 6; k++) { const a = k * 1.05; P.box([0x3f6a3a, 0x4f7d40, 0x355a33][k % 3], x + Math.cos(a) * 0.22, y + h * (0.6 + (k % 3) * 0.16), z + Math.sin(a) * 0.22, 0.5, 0.05, 0.2, { r: [0.5 * Math.sin(a), -a, 0.55] }); } return P;
}
export function palm(P, x, z, h = 6, y = 0) {
  P.pipe(0x8a7355, 0.17, [x, y, z], [x + 0.2, y + h * 0.5, z], 'plain').pipe(0x8a7355, 0.14, [x + 0.2, y + h * 0.5, z], [x + 0.5, y + h, z], 'plain').solid(x + 0.2, y + h / 2, z, 0.36, h, 0.36);
  for (let k = 0; k < 9; k++) { const a = k * 0.698, c = Math.cos(a), s = Math.sin(a); P.box(k % 2 ? 0x4c7a3a : 0x3c6833, x + 0.5 + c * 0.85, y + h + 0.16, z + s * 0.85, 1.8, 0.05, 0.42, { r: [0, -a, 0.12] }).box(k % 2 ? 0x44713a : 0x37602f, x + 0.5 + c * 2.2, y + h - 0.22, z + s * 2.2, 1.4, 0.05, 0.34, { r: [0, -a, -0.62] }); } return P;
}
export function lounger(P, x, y, z, f, c = 0xf0ece4) { const b = facing(P, x, y, z, f); b(c, 0, 0.3, 0.2, 0.66, 0.08, 1.4)(c, 0, 0.52, -0.72, 0.66, 0.08, 0.66, { r: null })(0x8a7355, 0, 0.14, 0.1, 0.5, 0.26, 1.2); return P; }
export function parasol(P, x, y, z, c = 0xe9e2d2) { P.pipe(0x8a7355, 0.04, [x, y, z], [x, y + 2.4, z], 'plain'); for (let k = 0; k < 4; k++) { const a = k * 1.5708; P.box(c, x + Math.cos(a) * 0.62, y + 2.3, z + Math.sin(a) * 0.62, 1.34, 0.05, 2.1, { r: [0, -a, -0.3] }); } return P; }
/** 水の入ったプール（縁は石、当たり判定なし） */
export function pool(P, x, y, z, w, d, rim = 0xdad5c9) { return P.box(rim, x, y + 0.07, z, w + 1.2, 0.14, d + 1.2, { m: 'stone' }).box(0x2f8fae, x, y + 0.13, z, w, 0.06, d, { m: 'water' }); }
export function hedge(P, x, z, w, d, h = 1, c = 0x3c5c33) { P.block(c, x, 0, z, w, h, d, {}); const L = Math.max(w, d), n = Math.floor(L / 2.4); for (let k = 0; k < n; k++) { const u = -L / 2 + (k + 0.5) * (L / n), v = k % 3; P.box([0x4a6f3c, 0x35542e, 0x54793f][v], x + (w > d ? u : 0), h - 0.04 + v * 0.03, z + (w > d ? 0 : u), w > d ? 1.7 : w + 0.12, 0.22, w > d ? d + 0.12 : 1.7, { r: [0.08 * (v - 1), k, 0.06] }); } return P; }
export const pendant = (P, x, y, z, drop = 0.8, s = 0.4) => P.pipe(0x2b2f33, 0.015, [x, y, z], [x, y - drop, z]).box(0xffe3b0, x, y - drop, z, s, s * 0.7, s, { m: 'beacon' });
/** シャンデリア */
export function chandelier(P, x, y, z, r = 1) { P.pipe(0xc9a24a, 0.03, [x, y, z], [x, y - 1, z]); for (const [q, h] of [[r, 1.1], [r * 0.55, 0.75]]) for (let k = 0; k < 8; k++) { const a = k * 0.7854 + q; P.box(0xffe9b8, x + Math.cos(a) * q, y - h, z + Math.sin(a) * q, 0.12, 0.26, 0.12, { m: 'beacon' }); } return P.box(0xc9a24a, x, y - 1.24, z, r * 1.7, 0.05, 0.08, {}).box(0xc9a24a, x, y - 1.24, z, 0.08, 0.05, r * 1.7, {}); }
export function rug(P, x, y, z, w, d, c = 0x8a3a35, e = 0xd9c79a) { return P.box(e, x, y + 0.012, z, w, 0.024, d, {}).box(c, x, y + 0.02, z, w - 0.3, 0.026, d - 0.3, {}); }
export function screen(P, x, y, z, f, w = 2) { const b = facing(P, x, y, z, f); b(0x14181c, 0, 1.35, 0, w, w * 0.58, 0.08, { m: 'glass' })(0x4a4038, 0, 0.28, 0, w * 0.9, 0.4, 0.4); return P; }
/** 四角い部屋の壁（窓なし）。gaps は city-kit.js の yard と同じ。y から高さ h */
export function walls(P, x0, x1, z0, z1, y, h, c, gaps = [], t = 0.24, o = { m: 'stone', s: 1 }) {
  for (const [side, fix, a, b, ax] of [['n', z0, x0, x1, 1], ['s', z1, x0, x1, 1], ['w', x0, z0, z1, 0], ['e', x1, z0, z1, 0]]) {
    let from = a; const cut = gaps.filter((g) => g[0] === side).sort((p, q) => p[1] - q[1]).map((g) => [g[1] - g[2] / 2, g[1] + g[2] / 2, g[3]]); cut.push([b, b, 0]);
    for (const [p, q, top] of cut) { const L = p - from, m = (p + from) / 2; if (L > 0.05) P.box(c, ax ? m : fix, y + h / 2, ax ? fix : m, ax ? L : t, h, ax ? t : L, o); if (top && top < h && q > p) P.box(c, ax ? (p + q) / 2 : fix, y + (top + h) / 2, ax ? fix : (p + q) / 2, ax ? q - p : t, h - top, ax ? t : q - p, o); from = q; }
  }
  return P;
}
