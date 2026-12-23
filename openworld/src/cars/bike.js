// バイクの形（純ロジック）。正面 = +z、地面 = 0
import { createMesher } from '../world/jp/mesh.js';
import { KIND, wheel } from './body.js';

/** 丸いかたまり。p(a, b) で形を少し変えられる */
export function blob(M, x, y, z, rx, ry, rz, c, l, { na = 12, nb = 8, sq = 1 } = {}) { const f = (v) => Math.sign(v) * Math.abs(v) ** sq; return M.sheet(na, nb, (i, j) => { const a = (i / na) * 6.28319, b = (j / nb - 0.5) * 3.14159; return [x + f(Math.cos(a)) * f(Math.cos(b)) * rx, y + f(Math.sin(a)) * f(Math.cos(b)) * ry, z + f(Math.sin(b)) * rz, 0, 0, 0.8 + 0.2 * Math.sin(a)]; }, c, l, false); }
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
  const body = M.verts; for (const a of [front, rear]) for (const s of [1, -1]) wheel(M, s * 0.012, R, a, R, a === rear ? 0.17 : 0.13, s, fine, 1);
  const g = M.done(); g.uv.fill(0); const per = (g.verts - body) / 4; for (let k = 0; k < 4; k++) for (let i = 0; i < per; i++) { const v = body + k * per + i; g.uv[v * 2] = k < 2 ? front : rear; g.uv[v * 2 + 1] = k < 2 ? 2 : 1; } return { ...g, R };
}
