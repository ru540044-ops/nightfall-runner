// バイクの形（純ロジック）。正面 = +z、地面 = 0
import { createMesher } from '../world/jp/mesh.js';
import { KIND, wheel } from './body.js';
import { lampRound, lump as blob } from './parts.js';

export function bikeBody(o, fine = true) {
  const M = createMesher(0, 0), { R, front, rear } = o, K = KIND, q = { na: fine ? 14 : 7, nb: fine ? 9 : 5 }, t = (p, r, c, l, n = fine ? 7 : 4) => M.tube(p, r, n, c, l);
  // 骨組みとエンジン
  for (const s of [1, -1]) { t([[s * 0.13, 0.86, 0.36], [s * 0.15, 0.62, 0.06], [s * 0.13, 0.36, -0.2]], 0.026, 0x1a1c1f, K.matte); t([[s * 0.1, 0.42, -0.16], [s * 0.11, R, rear]], 0.032, 0x3a3d41, K.rim); t([[s * 0.1, R, front], [s * 0.1, 0.96, front - 0.32]], [0.03, 0.026], 0xb8a060, K.chrome); t([[s * 0.12, 0.72, -0.12], [s * 0.1, 0.86, -0.72]], 0.018, 0x1a1c1f, K.matte); }
  M.box(0, 0.44, 0.08, 0.3, 0.3, 0.4, 0x2a2d30, K.rim).box(0, 0.64, 0.14, 0.24, 0.2, 0.26, 0x3a3e42, K.rim); if (fine) for (let k = 0; k < 5; k++) M.box(0, 0.56 + k * 0.042, 0.16, 0.29, 0.012, 0.3, 0x6a6e72, K.rim);
  t([[0.13, 0.52, 0.26], [0.15, 0.24, 0.2], [0.17, 0.24, -0.2], [0.2, 0.4, -0.62]], [0.03, 0.03, 0.05, 0.058], 0xb4b8bc, K.chrome, 8);
  // タンク・座席・後ろ
  blob(M, 0, 0.88, 0.16, 0.165, 0.135, 0.3, 0xffffff, K.paint, { ...q, sq: 0.85 }); blob(M, 0, 0.82, -0.34, 0.15, 0.06, 0.4, 0x141517, K.matte, { ...q, sq: 0.8 }); blob(M, 0, 0.84, -0.72, 0.1, 0.055, 0.24, 0xffffff, K.paint, q); M.box(0, 0.86, -0.95, 0.15, 0.05, 0.02, 0xff1c12, K.tail).box(0, 0.62, -0.98, 0.21, 0.15, 0.012, 0xf2f2ec, K.matte);
  // 前: ライト・メーター・ハンドル・泥よけ
  blob(M, 0, 0.9, 0.5, 0.115, 0.115, 0.1, 0x15181a, K.dark, q); M.at2(0, 0.9, 0.598, () => M.sheet(12, 1, (i, j) => { const a = (i / 12) * 6.28319; return [Math.cos(a) * 0.092 * (1 - j), Math.sin(a) * 0.092 * (1 - j), 0.006, 0, 0, 1]; }, 0xf4f8ff, K.head, false)); M.box(0, 1.03, 0.42, 0.16, 0.08, 0.05, 0x15181a, K.dark);
  t([[-0.36, 1.04, 0.22], [-0.2, 1.06, 0.34], [0.2, 1.06, 0.34], [0.36, 1.04, 0.22]], 0.014, 0x1a1c1f, K.matte); for (const s of [1, -1]) { t([[s * 0.36, 1.04, 0.22], [s * 0.26, 1.055, 0.29]], 0.02, 0x0b0c0d, K.rubber); t([[s * 0.24, 1.06, 0.32], [s * 0.32, 1.2, 0.3]], 0.008, 0x1a1c1f, K.matte, 4); blob(M, s * 0.33, 1.22, 0.3, 0.06, 0.036, 0.014, 0x2a2d30, K.chrome, { na: 8, nb: 4 }); blob(M, s * 0.17, 0.86, 0.47, 0.03, 0.02, 0.03, 0xff9a20, s > 0 ? K.left : K.right, { na: 6, nb: 4 }); blob(M, s * 0.13, 0.76, -0.9, 0.03, 0.02, 0.03, 0xff9a20, s > 0 ? K.left : K.right, { na: 6, nb: 4 }); }
  M.sheet(6, 8, (i, j) => { const a = 0.35 + (j / 8) * 1.9, b = (i / 6 - 0.5) * 0.15; return [b, R + Math.sin(a) * (R + 0.03 - Math.abs(b) * 0.2), front + Math.cos(a) * (R + 0.03), 0, 0, 1]; }, 0xffffff, K.paint, false);
  return finish(M, o, fine);
}
/** 前後の車輪を付けて、回る頂点に印をつける。w = [前, 後ろ] のタイヤの幅 */
function finish(M, { R, front, rear }, fine, w = [0.13, 0.17], style = 1, tone = 0) {
  const body = M.verts; for (const a of [front, rear]) for (const s of [1, -1]) wheel(M, s * 0.012, R, a, R, a === rear ? w[1] : w[0], s, fine, style, tone);
  const g = M.done(); g.uv.fill(0); const per = (g.verts - body) / 4; for (let k = 0; k < 4; k++) for (let i = 0; i < per; i++) { const v = body + k * per + i; g.uv[v * 2] = k < 2 ? front : rear; g.uv[v * 2 + 1] = k < 2 ? 2 : 1; } return { ...g, R };
}
/** 泥よけ: 車輪にそって a0 → a1（ラジアン。0 = 前、π/2 = 上） */
const fender = (M, R, z, a0, a1, w, c, l) => M.sheet(6, 8, (i, j) => { const a = a0 + (j / 8) * (a1 - a0), b = (i / 6 - 0.5) * w; return [b, R + Math.sin(a) * (R + 0.035 - Math.abs(b) * 0.25), z + Math.cos(a) * (R + 0.035), 0, 0, 1]; }, c, l, false);
const signals = (M, x, y, z, K) => { for (const s of [1, -1]) blob(M, s * x, y, z, 0.032, 0.022, 0.03, 0xff9a20, s > 0 ? K.left : K.right, { na: 6, nb: 4 }); };
/** スクーター: 足を置く床と、丸い前と後ろ */
export function scooterBody(o, fine = true) {
  const M = createMesher(0, 0), { R, front, rear } = o, K = KIND, q = { na: fine ? 14 : 7, nb: fine ? 9 : 5 }, t = (p, r, c, l, n = fine ? 7 : 4) => M.tube(p, r, n, c, l), P = 0xffffff;
  blob(M, 0, 0.6, -0.5, 0.17, 0.2, 0.42, P, K.paint, { ...q, sq: 0.8 }); blob(M, 0, 0.36, -0.42, 0.13, 0.13, 0.3, 0x2a2d30, K.rim, { ...q, sq: 0.8 }); blob(M, 0, 0.8, -0.42, 0.15, 0.055, 0.38, 0x1a1512, K.matte, { ...q, sq: 0.7 }); M.box(0, 0.29, 0.1, 0.32, 0.07, 0.52, 0x26282b, K.matte); for (const s of [1, -1]) M.box(s * 0.155, 0.31, 0.08, 0.03, 0.07, 0.54, P, K.paint);
  M.at2(0, 0.62, 0.42, () => M.sheet(8, 6, (i, j) => { const u = (i / 8) * 2 - 1, v = j / 6; return [u * (0.21 - 0.05 * Math.abs(v - 0.45)), -0.32 + v * 0.66, 0.05 - u * u * 0.09 - v * 0.17 + 0.02, 0, 0, 1]; }, P, K.paint, false).sheet(8, 6, (i, j) => { const u = (i / 8) * 2 - 1, v = j / 6; return [u * (0.21 - 0.05 * Math.abs(v - 0.45)), -0.32 + v * 0.66, 0.04 - u * u * 0.09 - v * 0.17, 0, 0, 0.8]; }, 0x3a3d40, K.matte, true));
  blob(M, 0, 0.98, 0.3, 0.13, 0.1, 0.11, P, K.paint, q); lampRound(M, 0, 0.98, 0.395, 0.072, { n: fine ? 14 : 8 }); t([[0, 0.94, 0.26], [0, 0.6, 0.44], [0, R + 0.02, front - 0.04]], 0.032, 0x2a2d30, K.matte); t([[-0.33, 1.03, 0.14], [-0.14, 1.04, 0.25], [0.14, 1.04, 0.25], [0.33, 1.03, 0.14]], 0.014, 0x1a1c1f, K.matte); fender(M, R, front, 0.3, 2.5, 0.17, P, K.paint);
  for (const s of [1, -1]) { t([[s * 0.34, 1.03, 0.13], [s * 0.23, 1.035, 0.2]], 0.02, 0x0b0c0d, K.rubber); t([[s * 0.2, 1.04, 0.24], [s * 0.27, 1.22, 0.24]], 0.007, 0xb8bcc0, K.chrome, 4); blob(M, s * 0.28, 1.25, 0.24, 0.055, 0.05, 0.014, 0x9fb4c0, K.chrome, { na: 10, nb: 4 }); } signals(M, 0.17, 0.72, 0.42, K); signals(M, 0.15, 0.66, -0.86, K);
  M.box(0, 0.72, -0.925, 0.13, 0.07, 0.03, 0xff1c12, K.tail).box(0, 0.5, -0.9, 0.2, 0.14, 0.012, 0xf2f2ec, K.matte).box(0, 0.89, -0.9, 0.3, 0.02, 0.24, 0x2a2d30, K.matte).box(0, 1.04, -0.92, 0.36, 0.28, 0.32, 0x26282b, K.second).box(0, 1.06, -0.92, 0.365, 0.02, 0.325, 0x0c0d0e, K.dark); t([[0.15, 0.27, -0.3], [0.17, 0.27, -0.8]], 0.045, 0x8a8e92, K.chrome, 8);
  return finish(M, o, fine, [0.1, 0.12], 0);
}
/** 大きなバイク: 低い座席・長い前足・2 つの筒のエンジン・荷物入れ */
export function cruiserBody(o, fine = true) {
  const M = createMesher(0, 0), { R, front, rear } = o, K = KIND, q = { na: fine ? 14 : 7, nb: fine ? 9 : 5 }, t = (p, r, c, l, n = fine ? 7 : 4) => M.tube(p, r, n, c, l), P = 0xffffff, C = 0xd2d6da;
  for (const s of [1, -1]) { t([[s * 0.11, R, front], [s * 0.1, 0.98, front - 0.42]], [0.034, 0.028], C, K.chrome); t([[s * 0.12, 0.78, 0.36], [s * 0.14, 0.24, 0.24], [s * 0.14, 0.22, -0.4], [s * 0.12, R, rear]], 0.026, 0x15171a, K.matte); t([[s * 0.13, 0.6, -0.4], [s * 0.13, R + 0.02, rear]], 0.03, C, K.chrome); M.box(s * 0.3, 0.26, 0.42, 0.2, 0.03, 0.12, 0x15171a, K.matte); }
  // エンジン: V の形の 2 つの筒
  M.box(0, 0.36, 0, 0.26, 0.24, 0.44, 0x2a2d30, K.rim); for (const s of [1, -1]) { const a = s * 0.4; for (let k = 0; k < (fine ? 7 : 2); k++) { const h = fine ? 0.05 + k * 0.034 : 0.08 + k * 0.12; M.at2(0, 0.46 + Math.cos(a) * h, Math.sin(a) * h * 1.2, () => blob(M, 0, 0, 0, 0.1, fine ? 0.012 : 0.07, 0.095, 0xb4b8bc, K.rim, { na: fine ? 10 : 6, nb: 4, sq: 0.6 })); } M.at2(0, 0.46 + Math.cos(a) * 0.31, Math.sin(a) * 0.36, () => blob(M, 0, 0, 0, 0.1, 0.05, 0.1, C, K.chrome, { ...q, sq: 0.7 })); } if (fine) blob(M, 0.17, 0.52, 0, 0.05, 0.09, 0.12, C, K.chrome, q);
  for (const y of [0.3, 0.2]) t([[0.13, 0.5, y === 0.3 ? 0.14 : -0.12], [0.2, y, 0.02], [0.21, y, -0.5], [0.22, y + 0.02, -1.0]], [0.028, 0.03, 0.04, 0.046], C, K.chrome, 8);
  blob(M, 0, 0.86, 0.2, 0.17, 0.13, 0.32, P, K.paint, { ...q, sq: 0.85 }); if (fine) blob(M, 0, 0.99, 0.2, 0.05, 0.02, 0.06, C, K.chrome, { na: 8, nb: 4 }); blob(M, 0, 0.7, -0.32, 0.17, 0.07, 0.26, 0x1a1412, K.matte, { ...q, sq: 0.8 }); blob(M, 0, 0.8, -0.7, 0.13, 0.06, 0.2, 0x1a1412, K.matte, { ...q, sq: 0.8 }); t([[-0.1, 0.8, -0.86], [-0.08, 1.16, -0.98], [0.08, 1.16, -0.98], [0.1, 0.8, -0.86]], 0.013, C, K.chrome); fender(M, R, rear, 0.7, 3.0, 0.22, P, K.paint); fender(M, R, front, 0.5, 2.5, 0.16, P, K.paint);
  if (fine) for (const s of [1, -1]) blob(M, s * 0.26, 0.58, -0.78, 0.085, 0.15, 0.26, 0x1a1412, K.matte, { ...q, sq: 0.5 });
  lampRound(M, 0, 0.94, front - 0.26, 0.1, { n: fine ? 16 : 8 }); blob(M, 0, 0.94, front - 0.33, 0.1, 0.1, 0.1, C, K.chrome, q); t([[-0.42, 1.12, 0.06], [-0.3, 1.16, 0.2], [-0.1, 1.04, 0.36], [0.1, 1.04, 0.36], [0.3, 1.16, 0.2], [0.42, 1.12, 0.06]], 0.015, C, K.chrome); for (const s of [1, -1]) { t([[s * 0.43, 1.118, 0.05], [s * 0.35, 1.145, 0.14]], 0.021, 0x0b0c0d, K.rubber); t([[s * 0.33, 1.15, 0.17], [s * 0.36, 1.3, 0.16]], 0.007, C, K.chrome, 4); blob(M, s * 0.37, 1.33, 0.16, 0.06, 0.045, 0.014, 0x9fb4c0, K.chrome, { na: 10, nb: 4 }); } signals(M, 0.2, 0.86, front - 0.34, K); signals(M, 0.16, 0.7, rear - 0.34, K);
  M.box(0, 0.7, rear - 0.36, 0.12, 0.06, 0.03, 0xff1c12, K.tail).box(0, 0.5, rear - 0.35, 0.2, 0.14, 0.012, 0xf2f2ec, K.matte);
  return finish(M, o, fine, [0.13, 0.2], 1, 0xd2d6da);
}
