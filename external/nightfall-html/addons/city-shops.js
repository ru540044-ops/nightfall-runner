// 店や売り場で使い回す形（服の棚・マネキン・ゲーム機・座席・穴のあいた床・駐車場・動物の像）。P = city-parts.js の部品置き場
import { facing } from './city-room.js';

export const GOODS_C = [0xb5452f, 0xd8a83a, 0x3f6f86, 0x57834f, 0x7a4f86, 0xe7e2d4, 0xd0708a];
/** 穴 V = [x0, x1, z0, z1] のあいた床。y = 床の上の面 */
export function slab(P, c, [x0, x1, z0, z1], y, V = null, m = 'stone', t = 0.4) {
  for (const [a, b, e, f] of V ? [[x0, x1, z0, V[2]], [x0, x1, V[3], z1], [x0, V[0], V[2], V[3]], [V[1], x1, V[2], V[3]]] : [[x0, x1, z0, z1]]) if (b - a > 0.1 && f - e > 0.1) P.box(c, (a + b) / 2, y - t / 2, (e + f) / 2, b - a, t, f - e, { m, s: 1 });
  return P;
}
/** ガラスの手すり（まっすぐ） */
export function rail(P, x0, z0, x1, z1, y, c = 0x8fb6c4) { const w = Math.abs(x1 - x0) || 0.08, d = Math.abs(z1 - z0) || 0.08; return P.box(c, (x0 + x1) / 2, y + 0.55, (z0 + z1) / 2, w, 0.95, d, { m: 'glass' }).pipe(0xc6cacc, 0.045, [x0, y + 1.08, z0], [x1, y + 1.08, z1]).solid((x0 + x1) / 2, y + 0.55, (z0 + z1) / 2, Math.max(w, 0.12), 1.1, Math.max(d, 0.12)); }
export function mannequin(P, x, y, z, c, k = 0) {
  P.pipe(0x8b9297, 0.03, [x, y, z], [x, y + 0.9, z]).box(c, x, y + 1.12, z, 0.42, 0.62, 0.24, { r: [0, k, 0] }).box(0xe9dfd0, x, y + 1.62, z, 0.19, 0.26, 0.2, { r: [0, k, 0] }); if (k % 2) P.box(c, x, y + 0.66, z, 0.5, 0.42, 0.34, { r: [0, k, 0] }); else for (const s of [-0.1, 0.1]) P.box(0x33373d, x + s, y + 0.45, z, 0.15, 0.8, 0.17, {}); return P;
}
/** 服のかかったラック（x 向き） */
export function rack(P, x, y, z, rnd, w = 2.4) { P.pipe(0x8b9297, 0.03, [x - w / 2, y + 1.45, z], [x + w / 2, y + 1.45, z]); for (const s of [-1, 1]) P.pipe(0x8b9297, 0.03, [x + (s * w) / 2, y, z], [x + (s * w) / 2, y + 1.45, z]); for (let k = 0; k < 5; k++) if (rnd() < 0.86) P.box(GOODS_C[Math.floor(rnd() * 7)], x - w / 2 + 0.3 + (k * (w - 0.6)) / 4, y + 1.02, z, 0.32, 0.8, 0.46, { r: [0, (rnd() - 0.5) * 0.3, 0] }); return P.solid(x, y + 0.7, z, w, 1.4, 0.5); }
/** 品物を積んだ台 */
export function island(P, x, y, z, rnd, c = 0xd9d4c4, w = 2, d = 1.2) { P.box(c, x, y + 0.42, z, w, 0.84, d, { m: 'stone', s: 1 }); for (let k = 0; k < 4; k++) if (rnd() < 0.85) P.box(GOODS_C[Math.floor(rnd() * 7)], x - w / 2 + 0.35 + (k % 2) * (w - 0.7), y + 1, z + (k > 1 ? 0.28 : -0.28), 0.5, 0.32, 0.36, { r: [0, rnd(), 0] }); return P; }
/** ゲーム機。f = 正面の向き */
export function arcadeCab(P, x, y, z, f, c, glow) { const b = facing(P, x, y, z, f); b(c, 0, 0.5, 0, 0.74, 1, 0.8)(c, 0, 1.4, -0.2, 0.74, 0.9, 0.42)(glow, 0, 1.36, 0.04, 0.6, 0.5, 0.06, { m: 'neon', r: f[0] === 'x' ? null : [f === 'z+' ? -0.25 : 0.25, 0, 0] })(glow, 0, 1.9, 0, 0.74, 0.22, 0.5, { m: 'neon' })(0x23272b, 0, 1.02, 0.28, 0.66, 0.06, 0.32); b.solid(0, 0.95, 0, 0.8, 1.9, 0.85); return P; }
/** ぬいぐるみの箱（クレーンゲーム） */
export function clawBox(P, x, y, z, c, rnd) { P.box(c, x, y + 0.45, z, 1.2, 0.9, 1.2, {}).box(c, x, y + 2.05, z, 1.24, 0.3, 1.24, {}).box(0xffe3b0, x, y + 1.88, z, 0.9, 0.05, 0.9, { m: 'beacon' }); for (const a of [-0.56, 0.56]) for (const b of [-0.56, 0.56]) P.box(0xc6cacc, x + a, y + 1.4, z + b, 0.06, 1, 0.06, {}); for (let k = 0; k < 5; k++) P.box(GOODS_C[Math.floor(rnd() * 7)], x - 0.36 + (k % 3) * 0.36, y + 1.02 + (k > 2 ? 0.1 : 0), z - 0.3 + (k % 2) * 0.55, 0.3, 0.3, 0.3, { r: [rnd(), rnd(), 0] }); return P.solid(x, y + 1.1, z, 1.2, 2.2, 1.2); }
/** 白線の駐車場（x に沿って n 台分）と、置き去りの車 */
export function parking(P, x, z, n, rnd, odds = 0.55) { for (let k = 0; k <= n; k++) P.box(0xd9d6c8, x + k * 3.2, 0.1, z, 0.14, 0.03, 5.4, {}); for (let k = 0; k < n; k++) if (rnd() < odds) P.car([0x7d3b34, 0x39566a, 0x8c8a82, 0x6d6951, 0x2e3033, 0xd0cdc2][Math.floor(rnd() * 6)], x + 1.6 + k * 3.2 + (rnd() - 0.5) * 0.4, z + (rnd() - 0.5) * 0.8, 'z'); return P; }
/** とがった石を並べた水辺のふち */
export function rocks(P, x, z, rx, rz, n, rnd, c = [0x77736a, 0x8b867a, 0x5f5b50]) { for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832, s = 0.6 + rnd() * 0.7; P.box(c[k % 3], x + Math.cos(a) * rx, 0.26, z + Math.sin(a) * rz, s * 1.5, s, s * 1.2, { m: 'stone', r: [rnd(), a, rnd()] }); } return P; }
/** 動物の像。kind: elephant / giraffe / lion / bear。s = 大きさ、x の + を向く */
export function beast(P, kind, x, y, z, s, c) {
  const b = (dx, dy, dz, w, h, d, r, col = c) => P.box(col, x + dx * s, y + dy * s, z + dz * s, w * s, h * s, d * s, { r: r || null }), leg = (h, w, L, D) => { for (const a of [-1, 1]) for (const q of [-1, 1]) b(a * L, h / 2, q * D, w, h, w); };
  if (kind === 'elephant') { leg(1.3, 0.55, 0.95, 0.5); b(0, 2, 0, 2.9, 1.7, 1.8); b(1.75, 2.5, 0, 1.2, 1.3, 1.2); for (const q of [-1, 1]) { b(1.5, 2.6, q * 0.95, 0.16, 1.2, 1.1, [0, q * 0.5, 0]); b(2.5, 1.75, q * 0.36, 0.9, 0.14, 0.14, [0, 0, 0.3], 0xf0ece0); } b(2.45, 2, 0, 0.42, 1.1, 0.42, [0, 0, 0.25]); b(2.68, 1.2, 0, 0.32, 1.1, 0.32); b(-1.5, 2, 0, 0.12, 1, 0.12, [0, 0, -0.3]); }
  else if (kind === 'giraffe') { leg(1.9, 0.26, 0.8, 0.3); b(0, 2.3, 0, 2.1, 1, 0.8, [0, 0, 0.12]); b(1.25, 3.7, 0, 0.46, 2.7, 0.44, [0, 0, -0.28]); b(1.95, 5.05, 0, 1, 0.42, 0.42, [0, 0, -0.2]); for (const q of [-1, 1]) b(1.62, 5.4, q * 0.12, 0.08, 0.4, 0.08); for (let k = 0; k < 7; k++) b(-0.8 + (k % 4) * 0.5, 2.2 + (k > 3 ? 0.3 : 0), 0.41, 0.3, 0.3, 0.03, [0, 0, k], 0x7d5a34); }
  else { const L = kind === 'lion'; leg(0.8, 0.32, 0.75, 0.32); b(0, 1.15, 0, 2.1, L ? 0.85 : 1.15, L ? 0.8 : 1.1); if (L) b(1.05, 1.6, 0, 0.6, 1.2, 1.15, null, 0x8a5a34); b(1.4, 1.65, 0, 0.7, 0.66, 0.66); b(1.8, 1.5, 0, 0.36, 0.32, 0.36); for (const q of [-1, 1]) b(1.25, 2.06, q * 0.28, 0.14, 0.22, 0.2); if (L) b(-1.3, 1.3, 0, 0.9, 0.1, 0.1, [0, 0, -0.5]); }
  return P;
}
