// 環状線の電車 1 両の形（純ロジック）。レールの上の面 = 0、長さの向き = z。o.end = 運転席のある先頭車
import { createMesher } from '../world/jp/mesh.js';
import { KIND } from './body.js';

export const TRAIN_L = 19.5;
export function trainBody(o, fine = true) {
  const M = createMesher(0, 0), K = KIND, L = TRAIN_L, W = 1.42, Y0 = 0.98, H = 3.62, z1 = L / 2 - 0.1, z0 = -z1, STEEL = 0xc9ccd0, seg = fine ? 5 : 2;
  const P = [[W - 0.1, Y0 - 0.2], [W, Y0 + 0.05], [W + 0.03, 2.1], [W - 0.04, 3]]; for (let i = 1; i <= seg; i++) { const a = (i / seg) * 1.5708; P.push([Math.cos(a) * 0.66 + W - 0.7, 3 + Math.sin(a) * (H - 3)]); } P.push([0, H + 0.05]); const n = P.length - 1, at = (i) => (i <= n ? P[i] : [-P[2 * n - i][0], P[2 * n - i][1]]);
  M.sheet(n * 2, 1, (i, j) => { const [x, y] = at(i); return [x, y, j ? z0 : z1, 0, 0, 0.75 + 0.25 * Math.min(1, (y - 0.7) / 1)]; }, STEEL, K.chrome, true); for (const s of [1, -1]) { const z = s > 0 ? z1 : z0; for (let i = 0; i < n * 2; i++) { const a = at(i), b = at(i + 1), c = [0, 2]; const q = [[a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [c[0], c[1], z]]; M.quad(s > 0 ? q : [q[1], q[0], q[2], q[3]], [[0, 0], [0, 0], [0, 0], [0, 0]], s > 0 && o.end ? 0x16181b : 0x8a8e92, s > 0 && o.end ? K.dark : K.matte); } }
  // 帯（色は、路線ごとに c.color）・ドア・窓（夜は中の灯りが見える）
  for (const s of [1, -1]) {
    const x = s * (W + 0.035), door = (k) => z1 - 2.45 - k * 4.86; M.box(x, 2.86, 0, 0.02, 0.16, L - 0.3, 0xffffff, K.paint).box(x - s * 0.01, 1.42, 0, 0.02, 0.1, L - 0.3, 0xffffff, K.paint);
    for (let k = 0; k < 4; k++) { const z = door(k); for (const q of [-0.34, 0.34]) { M.box(x, 1.95, z + q, 0.03, 1.86, 0.62, 0xdfe2e5, K.chrome).box(x + s * 0.012, 2.24, z + q, 0.02, 0.92, 0.44, 0xffe9c4, K.cabin); } if (fine) M.box(x + s * 0.01, 1.95, z, 0.02, 1.9, 0.03, 0x15181a, K.dark); }
    for (let k = 0; k < 3; k++) M.box(x - s * 0.004, 2.22, (door(k) + door(k + 1)) / 2, 0.02, 0.86, 3.1, 0xffe9c4, K.cabin); M.box(x - s * 0.004, 2.22, z0 + 1.02, 0.02, 0.86, 1, 0xffe9c4, K.cabin); if (!o.end) M.box(x - s * 0.004, 2.22, z1 - 1.02, 0.02, 0.86, 1, 0xffe9c4, K.cabin); else M.box(x - s * 0.004, 2.22, z1 - 0.95, 0.02, 0.8, 0.8, 0x101418, K.glass);
  }
  if (o.end) { const f = z1 + 0.02; M.box(0, 2.42, f, 2.3, 1.1, 0.04, 0x0c1013, K.glass).box(0, 1.35, f, 2.6, 0.5, 0.05, 0xffffff, K.paint).box(0, 3.2, f + 0.02, 1.2, 0.28, 0.04, 0xffb347, K.sign); for (const s of [1, -1]) M.box(s * 0.95, 1.36, f + 0.04, 0.34, 0.16, 0.03, 0xf6f8ff, K.head).box(s * 0.6, 1.36, f + 0.04, 0.2, 0.12, 0.03, 0xff1c12, K.tail); M.box(0, 0.62, z1 - 0.1, 2.5, 0.5, 0.2, 0x3a3e42, K.matte); }
  else M.box(0, 2, z1 + 0.12, 1.5, 2.1, 0.34, 0x1a1c1e, K.dark);
  // 床下・台車・屋根の上
  M.box(0, 0.72, 0, 2.3, 0.4, L - 7, 0x33373a, K.matte); for (const z of [z1 - 3, z0 + 3]) { M.box(0, 0.5, z, 2.2, 0.3, 2.9, 0x26292c, K.matte); for (const q of [-1.05, 1.05]) for (const s of [1, -1]) M.tube([[s * 0.66, 0.43, z + q], [s * 0.8, 0.43, z + q]], 0.43, fine ? 14 : 7, 0x4a4e52, K.rim); }
  for (const z of [5, -5]) M.box(0, H + 0.14, z, 1.9, 0.26, 3, 0xb4b8bb, K.matte); if (!o.end) { for (const s of [1, -1]) M.tube([[s * 0.5, H + 0.1, 0.5], [s * 0.55, H + 0.7, -0.4], [s * 0.5, H + 1.12, 0.4]], 0.03, 5, 0x4a4e52, K.matte); M.tube([[-0.9, H + 1.14, 0.4], [0.9, H + 1.14, 0.4]], 0.03, 5, 0x4a4e52, K.matte); }
  const g = M.done(); g.uv.fill(0); return { ...g, R: 0.43 };
}
