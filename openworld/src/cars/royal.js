// 管理者だけの車「ソブリン・ノヴァ」（架空）: 黒と金の、低くて幅の広い車。細かい飾りは extra で付ける
import { KIND } from './body.js';

const GOLD = 0xe0b04a, HOT = 0xffc85a;
function trim(M, { fine, at, ringOf, cab, curve }) {
  // 後ろの大きな羽根
  const y = curve(-1.95) + 0.27; M.sheet(14, 6, (i, j) => { const x = (i / 14) * 2 - 1, a = (j / 6) * Math.PI * 2, c = 0.17 - 0.03 * x * x; return [x * 0.96, y - 0.045 * x * x + Math.sin(a) * 0.016 + Math.cos(a) * 0.028, -2.02 + Math.cos(a) * c, 0, 0, 1]; }, 0x0b0c0e, KIND.second, true); M.tube(Array.from({ length: 9 }, (_, i) => { const x = (i / 8) * 2 - 1; return [x * 0.95, y - 0.045 * x * x - 0.024, -2.19 + 0.03 * x * x]; }), 0.008, 5, GOLD, KIND.chrome);
  if (!fine) return;   // 遠くでは、羽根だけ
  const line = (z0, z1, v, r = 0.011, n = 18, c = GOLD, k = KIND.chrome, out = 0.012) => { for (const s of [1, -1]) M.tube(Array.from({ length: n + 1 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / n; return at(ringOf(z), typeof v === 'function' ? v(i / n) : v, s, out); }), r, 4, c, k); };
  line(2.02, -2.06, (t) => 5.1 - Math.sin(t * Math.PI) * 0.35); line(0.92, -0.86, 0.5, 0.016, 8); line(0.86, -0.8, 0.86, 0.006, 8, HOT, KIND.sign, 0.016);   // 肩の線・すその金の線・すその光
  // 屋根の 2 本の金の線
  for (const s of [1, -1]) M.tube(Array.from({ length: 10 }, (_, i) => { const p = cab(0.62 - i * 0.24, 4.35, s, 0.016); return p; }), 0.008, 5, GOLD, KIND.chrome);
  // 前の羽根: 鼻先の丸みにそった、うすい板と金のふち
  const lip = (u, o) => { const a = Math.abs(u), p = at(a * 8.6, 0.35, u < 0 ? -1 : 1, 0.012 + o); return [p[0], p[2]]; }, up = (u) => 0.105 + 0.075 * Math.abs(u) ** 5; for (const [y0, flip] of [[0.012, 1], [0, -1]]) M.sheet(24, 2, (i, j) => { const u = ((i / 24) * 2 - 1) * flip, q = lip(u, (j / 2) * 0.13 - 0.05); return [q[0], up(u) + y0, q[1], 0, 0, 0.8]; }, 0x0b0c0e, KIND.second, false); M.tube(Array.from({ length: 25 }, (_, i) => { const u = (i / 24) * 2 - 1, q = lip(u, 0.08); return [q[0], up(u) + 0.006, q[1]]; }), 0.009, 5, GOLD, KIND.chrome);
  // 前の口の、金の格子とふち
  for (let i = -6; i <= 6; i++) { const u = Math.abs(i) * 0.46, a = at(u, 1.25, i < 0 ? -1 : 1, 0.012), b = at(u, 2.15, i < 0 ? -1 : 1, 0.012); M.tube([a, b], 0.0055, 4, GOLD, KIND.chrome); } for (const v of [1.2, 2.2]) M.tube(Array.from({ length: 15 }, (_, i) => { const u = (i / 14) * 2 - 1; return at(Math.abs(u) * 3.2, v, u < 0 ? -1 : 1, 0.014); }), 0.009, 5, GOLD, KIND.chrome);
  for (const s of [1, -1]) { M.box(s * 0.985, 0.125, 0, 0.12, 0.022, 1.86, 0x0b0c0e, KIND.second); for (const x of [0.13, 0.3, 0.47]) M.tube([[s * x, 0.13, -1.98], [s * x, 0.17, -2.24], [s * x, 0.27, -2.37]], 0.012, 6, x === 0.3 ? GOLD : 0x0b0c0e, x === 0.3 ? KIND.chrome : KIND.second); }
  for (const s of [1, -1]) { M.tube([[s * 0.44, y - 0.31, -1.86], [s * 0.45, y - 0.12, -1.97], [s * 0.44, y - 0.012, -2.02]], 0.017, 6, GOLD, KIND.chrome); M.tube([[s * 0.955, y - 0.1, -1.92], [s * 0.965, y - 0.05, -2.02], [s * 0.965, y + 0.02, -2.2]], 0.02, 8, 0x0b0c0e, KIND.second); M.tube([[s * 0.24, 0.36, -2.2], [s * 0.24, 0.36, -2.375]], 0.056, 14, GOLD, KIND.chrome); M.tube([[s * 0.24, 0.36, -2.21], [s * 0.24, 0.36, -2.38]], 0.044, 12, 0x050505, KIND.dark); }
  // 前と後ろの印: 光る冠
  for (const [q, v, d] of [[0, 4.9, 1], [ringOf(-9), 3.4, -1]]) { const m = at(q, v, 1, 0.012); for (const [x, h] of [[-0.06, 0.036], [-0.03, 0.022], [0, 0.044], [0.03, 0.022], [0.06, 0.036]]) M.tube([[x, m[1], m[2]], [x * 1.12, m[1] + h, m[2] - d * h * (d > 0 ? 1.3 : 0.1)]], 0.0075, 6, HOT, KIND.sign); M.tube([[-0.066, m[1], m[2]], [0.066, m[1], m[2]]], 0.0075, 6, HOT, KIND.sign); }
}
export const ROYAL = { name: 'ソブリン・ノヴァ', L: 4.72, W: 1.0, H: 1.14, R: 0.36, sill: 0.13, front: 1.42, rear: -1.36, nose: 0.8, nf: 2.3, belt: [[2.36, 0.46], [2.05, 0.57], [1.42, 0.79], [0.7, 0.76], [0, 0.8], [-1.36, 0.95], [-2.05, 0.93], [-2.36, 0.82]], cab: [1.06, 0.14, -0.62, -1.9], pillar: -0.56, doors2: 0, quarter: 0, fw: 1.3, tumble: 0.52, tw: 0.31, rim: 1, tone: 0xd8a842, lean: [0.22, 0.12], face: { grille: [0.36, 1.2, 2.2], intake: [0.78, 0.2, 1.05], head: [0.5, 1.32, 3.9, 4.45], tail: [0, 1.15, 4.1, 4.5], bar: [0.5, 3.5, 3.62] }, extra: trim, speed: 400, accel: 12.5, price: 120_000_000 };
