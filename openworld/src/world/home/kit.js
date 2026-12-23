// 家具を作る道具（純ロジック）: 箱・角の丸いやわらかい箱・棒・ろくろ。座標は家具のまん中の床から、正面 = +z
import { layerOf } from '../jp/layers.js';

const L = (n) => (typeof n === 'number' ? n : layerOf(n)), RAD = Math.PI / 180, LAT = [-90, -58, -28, 0, 0, 28, 58, 90], LON = [0, 30, 60, 90];
/** 角の丸い箱（クッション・ふとん・陶器）。r = 角の丸み */
export function soft(M, x, y, z, w, h, d, r, c, l, size = 0.9) {
  r = Math.min(r, w / 2, h / 2, d / 2); const id = []; for (let i = 0; i < 8; i++) { const p = LAT[i] * RAD, sy = i < 4 ? -1 : 1, ny = Math.sin(p), q = Math.cos(p), row = []; for (let j = 0; j <= 16; j++) { const t = ((j >> 2) % 4) * 90 + LON[j & 3], a = t * RAD, k = (j >> 2) % 4, sx = k < 2 ? 1 : -1, sz = k === 0 || k === 3 ? 1 : -1, nx = q * Math.sin(a), nz = q * Math.cos(a), px = sx * (w / 2 - r) + nx * r, py = sy * (h / 2 - r) + ny * r, pz = sz * (d / 2 - r) + nz * r, [u, v] = Math.abs(ny) > 0.7 ? [px, pz] : Math.abs(nx) > Math.abs(nz) ? [pz, -py] : [px, -py]; row.push(M.vert(x + px, y + py, z + pz, nx, ny, nz, (u + x) / size, (v + y) / size, c, l, 0.7 + 0.3 * Math.min(1, (py + h / 2) / Math.max(0.12, h * 0.7)))); } id.push(row); }
  for (let i = 0; i < 7; i++) for (let j = 0; j < 16; j++) { if (i === 3 && h / 2 <= r + 1e-4) continue; const a = id[i][j], b = id[i][j + 1], e = id[i + 1][j + 1], f = id[i + 1][j]; M.tri(a, b, e).tri(a, e, f); }
  { const X = w / 2 - r, Z = d / 2 - r, u = (q) => [(x + q[0]) / size, (z + q[2]) / size]; if (X > 1e-3 && Z > 1e-3) for (const s of [1, -1]) { const p = [[-X, 0, s * Z], [X, 0, s * Z], [X, 0, -s * Z], [-X, 0, -s * Z]]; M.quad(p.map((q) => [x + q[0], y + (s * h) / 2, z + q[2]]), p.map(u), c, l, s > 0 ? 0.7 + 0.3 * Math.min(1, h / Math.max(0.12, h * 0.7)) : 0.6); } } return M;
}
/** K = その家具の置き場所での道具 */
export function createKit(M, F, tone, rnd) {
  const K = {
    M, F, T: tone, rnd, b(x, y, z, w, h, d, c, l = 'flat', r = null) { M.box(x, y + h / 2, z, w, h, d, c, L(l), r); return K; }, s(x, y, z, w, h, d, c, r = 0.06, l = 'cloth') { soft(M, x, y + h / 2, z, w, h, d, r, c, L(l)); return K; },
    t(pts, r, c, l = 'flat', n = 7) { M.tube(pts, r, n, c, L(l)); return K; }, l(x, y, z, prof, c, l = 'flat', n = 14, flat = false) { M.at2(x, y, z, () => M.lathe(prof, n, c, L(l), { flat })); return K; },
    /** 4 本の脚 */ legs(w, d, h, r, c, l = 'floor') { for (const a of [-1, 1]) for (const b of [-1, 1]) K.b((a * w) / 2, 0, (b * d) / 2, r, h, r, c, l); return K; },
    /** 本を並べる */ books(x0, x1, y, z, h) { let x = x0; while (x < x1 - 0.03) { const w = 0.018 + rnd() * 0.034, q = h * (0.68 + rnd() * 0.3); if (rnd() < 0.06) { x += 0.05; continue; } K.b(x + w / 2, y, z, w * 0.94, q, 0.15 + rnd() * 0.03, [0x8a3a2e, 0x2f4a66, 0xd8cdb4, 0x3f5a46, 0xb08a3a, 0x5a4a68, 0xe8e4da, 0x23272c][Math.floor(rnd() * 8)], 'flat'); x += w; } return K; },
  }; return K;
}
