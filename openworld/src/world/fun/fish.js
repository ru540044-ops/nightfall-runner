// 水族館の生き物の形（配置だけ。純ロジック）。頭が +z、長さは 1 m。体は輪を重ねた丸い形で、背・腹・しまの色を点ごとに塗る
import { layerOf } from '../jp/layers.js';
const GLOW = layerOf('glow'), S = Math.sin, C = Math.cos, TAU = 6.28319, mix = (a, b, k) => [16, 8, 0].reduce((n, s) => n | (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0), ease = (t) => t * t * (3 - 2 * t);
/** 体。wide(t)・tall(t) = 半分の幅と高さ（t: 0 頭 〜 1 しっぽ）、mid(t) = 中心の高さ、paint(t, 上下 -1..1, i, j) = 色 */
function body(K, { nz = 16, na = 14, z0 = 0.5, z1 = -0.34, wide, tall, mid = () => 0, paint }) {
  const M = K.M, l = GLOW, id = []; for (let i = 0; i <= nz; i++) { const t = i / nz, z = z0 + (z1 - z0) * t; id.push(Array.from({ length: na + 1 }, (_, j) => { const a = (j / na) * TAU, x = C(a), y = S(a); return M.vert(x * wide(t), mid(t) + y * tall(t), z, x, y, 0, 0, 0, paint(t, y, i, j % na), l, 0.74 + 0.3 * y + 0.06 * Math.abs(x)); })); }
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const p = id[i][j], b = id[i][j + 1], d = id[i + 1][j], e = id[i + 1][j + 1]; M.tri(p, d, b).tri(b, d, e); }
}
/** ひれ: 点の並び（3〜5 点）を、両面で張る。k = 点ごとの明るさ */
function fin(K, pts, c, k = 0.95) { const M = K.M, l = GLOW; for (const s of [1, -1]) { const v = pts.map((p, i) => M.vert(p[0], p[1], p[2], s, 0, 0, 0, 0, c, l, Array.isArray(k) ? k[i] : k)); for (let i = 1; i < v.length - 1; i++) if (s > 0) M.tri(v[0], v[i], v[i + 1]); else M.tri(v[0], v[i + 1], v[i]); } }
const eyes = (K, x, y, z, r = 0.02) => { for (const s of [-1, 1]) K.b(s * x, y - r, z, r * 0.5, r * 2, r * 2, 0x08090b, 'glow').b(s * (x + r * 0.3), y + r * 0.2, z + r * 0.4, r * 0.2, r * 0.6, r * 0.6, 0xffffff, 'glow'); };
const hump = (t, p = 0.72) => Math.max(0.012, S(Math.PI * (0.06 + 0.86 * t ** p)));
/** 小さい魚 */
const small = ({ h = 0.2, w = 0.08, c, belly = 0xffffff, tail, paint = null, fork = 0.5 }) => (K) => {
  body(K, { nz: 18, wide: (t) => hump(t) * w, tall: (t) => hump(t) * h, paint: paint || ((t, y) => mix(c, belly, ease(Math.max(0, Math.min(1, -y * 1.2 - 0.1))))) }); const q = tail ?? c, e = h * 0.95; for (const s of [-1, 1]) { fin(K, [[0, s * 0.01, -0.3], [0, s * e, -0.52], [0, s * e * fork, -0.44], [0, 0, -0.4]], q, [0.9, 1.1, 1, 0.9]); fin(K, [[s * w * 0.8, -h * 0.15, 0.12], [s * (w + 0.09), -h * 0.55, -0.02], [s * w * 0.8, -h * 0.3, 0]], q); }
  fin(K, [[0, h * 0.8, 0.16], [0, h * 1.36, 0.02], [0, h * 1.25, -0.16], [0, h * 0.42, -0.24]], q, [0.9, 1.1, 1.05, 0.9]); fin(K, [[0, -h * 0.8, 0], [0, -h * 1.3, -0.12], [0, -h * 0.4, -0.24]], q); eyes(K, w * 0.62, h * 0.16, 0.36, Math.min(0.03, h * 0.14));
};
const band = (t, a, b) => t > a && t < b;
export const FISH = {
  f0: small({ h: 0.19, w: 0.09, c: 0xff7a14, tail: 0xff9a30, fork: 0.9, paint: (t) => (band(t, 0.2, 0.33) || band(t, 0.52, 0.66) || band(t, 0.88, 0.95) ? 0xffffff : band(t, 0.16, 0.38) || band(t, 0.48, 0.7) ? 0x2a1408 : 0xff7a14) }),
  f1: small({ h: 0.22, w: 0.08, c: 0x1f5af0, belly: 0x6ab0ff, tail: 0xffd82a }), f3: small({ h: 0.13, w: 0.06, c: 0x5a82a8, belly: 0xf2f8ff, tail: 0x8aa4bc, fork: 0.3 }), f4: small({ h: 0.19, w: 0.07, c: 0xf0508a, belly: 0xffc4a0, tail: 0xffa0c8, fork: 0.25 }),
  f2: small({ h: 0.33, w: 0.06, c: 0xffd21c, tail: 0xffe98a, fork: 0.9, paint: (t, y) => (band(t, 0.1, 0.2) ? 0x14161c : band(t, 0.86, 0.94) ? 0x14161c : mix(0xffd21c, 0xfffbe0, ease(Math.max(0, 1 - t * 2.4)) * (y < 0.4 ? 1 : 0.4))) }),
  shark: (K) => {
    const w = (t) => Math.max(0.008, S(Math.PI * (0.05 + 0.88 * t ** 0.62)) * 0.085), h = (t) => Math.max(0.008, S(Math.PI * (0.05 + 0.87 * t ** 0.66)) * 0.088), BACK = 0x52687c; body(K, { nz: 22, na: 16, z1: -0.4, wide: w, tall: h, mid: (t) => (t < 0.2 ? (0.2 - t) * 0.06 : 0), paint: (t, y) => mix(BACK, 0xf0f5f6, ease(Math.max(0, Math.min(1, (-y - 0.02) * 2.6)))) });
    fin(K, [[0, 0.075, 0.14], [0, 0.21, -0.01], [0, 0.1, -0.02], [0, 0.07, -0.03]], BACK, [0.95, 1.15, 0.9, 0.85]); fin(K, [[0, 0.04, -0.24], [0, 0.09, -0.31], [0, 0.03, -0.31]], BACK); fin(K, [[0, 0.012, -0.36], [0, 0.2, -0.53], [0, 0.07, -0.45], [0, 0, -0.42]], BACK, [0.95, 1.15, 1, 0.95]); fin(K, [[0, -0.008, -0.36], [0, -0.1, -0.47], [0, 0, -0.42]], BACK);
    for (const s of [-1, 1]) { fin(K, [[s * 0.07, -0.035, 0.17], [s * 0.27, -0.1, 0.0], [s * 0.1, -0.05, 0.05]], BACK, [0.9, 1.05, 0.85]); fin(K, [[s * 0.03, -0.05, -0.16], [s * 0.09, -0.09, -0.24], [s * 0.02, -0.04, -0.23]], BACK); for (let k = 0; k < 4; k++) K.b(s * 0.083, -0.03, 0.235 - k * 0.018, 0.004, 0.055, 0.004, 0x2a3642, 'glow', [0, 0, 0]); } eyes(K, 0.052, 0.018, 0.375, 0.011); K.b(0, -0.05, 0.37, 0.07, 0.006, 0.05, 0x3a2024, 'glow', [0.25, 0, 0]);
  },
  /** ジンベエの仲間: 平たい頭・星のような点 */
  whale: (K) => {
    const BACK = 0x24425e, e = (t) => (t < 0.12 ? 0.62 + 0.38 * ease(t / 0.12) : 1), w = (t) => e(t) * (0.125 * (1 - ease(Math.max(0, (t - 0.25) / 0.75)) * 0.9)), h = (t) => (t < 0.12 ? 0.45 + 0.4 * ease(t / 0.12) : 0.85 + 0.15 * ease(Math.min(1, (t - 0.12) / 0.2))) * (0.1 * (1 - ease(Math.max(0, (t - 0.3) / 0.7)) * 0.86)); body(K, { nz: 44, na: 30, z1: -0.4, wide: w, tall: h, paint: (t, y, i, j) => (y < -0.28 ? mix(BACK, 0xeaf2f4, ease(Math.min(1, (-y - 0.28) * 3))) : i % 4 === 2 && (j + (i % 8 === 2 ? 0 : 1)) % 2 === 0 && t < 0.92 ? 0xdcecf2 : i % 4 === 0 && t > 0.2 && t < 0.8 ? 0x38597a : BACK) });
    const M = K.M, l = GLOW; for (const s of [-1, 1]) { const v = [[0, 0.043], [0.074, 0], [0, -0.043], [-0.074, 0]].map(([x, y]) => M.vert(x, y, 0.501, 0, 0, 1, 0, 0, 0x16283a, l, 1)); if (s > 0) M.tri(v[0], v[2], v[1]).tri(v[0], v[3], v[2]); else M.tri(v[0], v[1], v[2]).tri(v[0], v[2], v[3]); }
    fin(K, [[0, 0.075, -0.06], [0, 0.17, -0.17], [0, 0.06, -0.17]], BACK, [0.95, 1.1, 0.9]); fin(K, [[0, 0.01, -0.36], [0, 0.2, -0.52], [0, 0.05, -0.45], [0, 0, -0.42]], BACK, [0.95, 1.15, 1, 0.95]); fin(K, [[0, 0, -0.36], [0, -0.12, -0.48], [0, 0, -0.42]], BACK); for (const s of [-1, 1]) { fin(K, [[s * 0.1, -0.04, 0.16], [s * 0.3, -0.11, 0], [s * 0.27, -0.11, -0.03], [s * 0.1, -0.05, 0.05]], BACK, [0.9, 1.1, 1, 0.85]); for (const q of [0.03, 0.06]) K.b(s * (0.085 - (q - 0.03)), 0.092 - (0.06 - q) * 0.5, -0.02, 0.006, 0.006, 0.5, 0x4a6a8a, 'glow'); } eyes(K, 0.104, 0, 0.43, 0.009);
  },
};
