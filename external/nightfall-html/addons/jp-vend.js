// 自動販売機: 細かい形（棚・飲み物・お金の口・取り出し口）と、貼る印刷物の場所（純ロジック）。正面 = +z、幅 1.05 × 高さ 1.86 × 奥行 0.74
// 印刷物の絵は jp-vend-art.js。k % 4 = 会社（0 赤 ほむら炭酸・1 白 しろくも乳業・2 青 さざなみ水・3 緑 わかば茶房）
import { GY } from './city-bounds.js';
import { layerOf } from './jp-layers.js';

const VG = layerOf('gloss'), VL = layerOf('glow'), VF = layerOf('flat'), VHW = 0.525, VBACK = -0.37, VEND_Z = 0.37, SHELF_Z = 0.255, VINK = 0x14171a, VMET = 0xb4babd;
export const VEND_COLOR = [0xb8161e, 0xe9edee, 0x14509c, 0x14593a];
const VROWS = [1.4, 1.175, 0.955];   // 棚 3 段の高さ
// 飲み物 [種類 b ペットボトル / c 缶 / s 細い缶, 中身の色, ラベルの色, ふた]
const VDRINK = [
  [['b', 0x3a1408, 0xc8141c, 0xc8141c], ['b', 0xd86a14, 0xf0a020, 0xffffff], ['b', 0x3a1408, 0x1c1c1e, 0xc8141c], ['c', 0xc01820, 0xf4f0e4], ['c', 0x1b1b1d, 0xd8b04a], ['s', 0x2c5cb0, 0xf2d21c], ['c', 0xe07a18, 0xffffff], ['b', 0xbfe0ea, 0x2f9a5a, 0x2f9a5a]],
  [['b', 0xf0e8dc, 0x3f86c8, 0xffffff], ['b', 0xc89468, 0x7a4a2a, 0xffffff], ['c', 0x4a2a18, 0xe8d0a0], ['c', 0xf2f2ee, 0x3f86c8], ['b', 0xe8a8b8, 0xd8486a, 0xffffff], ['c', 0x2a1a12, 0xb8904a], ['b', 0xf4ecd0, 0xe8b83a, 0xffffff], ['s', 0xd8dcde, 0xb0202a]],
  [['b', 0xbfe4f0, 0x1c6fc0, 0xffffff], ['b', 0xcfeaf2, 0x1c6fc0, 0x1c6fc0], ['b', 0xd8f0f4, 0x34b0c8, 0xffffff], ['b', 0xe8f2f4, 0x2a50a0, 0xf08a1c], ['s', 0x1c4f9c, 0xf4f4f4], ['c', 0x34b0c8, 0xffffff], ['b', 0xf0f4e0, 0xe8d02a, 0xffffff], ['c', 0xe8eef0, 0x1c6fc0]],
  [['b', 0x8aa03a, 0x1c7a3e, 0xffffff], ['b', 0x7a4a18, 0xa86a24, 0xffffff], ['b', 0xa8b84a, 0x0f5a34, 0x1c7a3e], ['b', 0x8a4a1c, 0x3a2414, 0xd8b04a], ['c', 0x1c6a3a, 0xf0e8c8], ['c', 0x4a2a18, 0xd8b04a], ['b', 0x9ab040, 0xd8d0a0, 0xffffff], ['s', 0x14503a, 0xd8e070]],
];
function drink(M, x, y, z, [t, body, label, cap]) {
  const o = { flat: false }; M.at2(x, y, z, () => {
    if (t === 'b') M.lathe([[0.031, 0, 0.75], [0.031, 0.115], [0.012, 0.16, 1.1]], 6, body, VG, o).lathe([[0.0325, 0.038], [0.0325, 0.1]], 6, label, VF, o).lathe([[0.014, 0.158], [0.014, 0.18]], 5, cap, VF, o);
    else { const r = t === 's' ? 0.026 : 0.032, h = t === 's' ? 0.135 : 0.118; M.lathe([[r, 0, 0.75], [r, h - 0.012], [r * 0.84, h]], 6, body, VG, o).lathe([[r + 0.0015, h * 0.3], [r + 0.0015, h * 0.66]], 6, label, VG, o); }
  });
}
/** 角の丸い本体（前の扉の後ろまで） */
function cabinet(M, c) {
  const R = 0.035, z1 = 0.25, ring = [[0, VBACK]]; for (const [x, z, a0] of [[VHW - R, VBACK + R, Math.PI], [VHW - R, z1, Math.PI / 2]]) for (let i = 0; i <= 3; i++) { const a = a0 - (i / 3) * (Math.PI / 2); ring.push([x + Math.sin(a) * R * (z === z1 ? 1 : 1), z + Math.cos(a) * R]); }
  const all = [...ring, [0, z1 + R], ...ring.slice(1).reverse().map(([x, z]) => [-x, z]), [0, VBACK]], ys = [[0.1, 1, 0.75], [1.8, 1, 1], [1.848, 0.985, 1.05], [1.86, 0.94, 1.08]], n = all.length - 1;
  M.sheet(n, 3, (i, j) => { const [y, f, k] = ys[j], [x, z] = all[i]; return [x * f, y, z * f, i * 0.2, y, k]; }, c, VG, true); return M.box(0, 1.852, -0.05, VHW * 1.86, 0.012, 0.56, c, VG);
}
/** 自動販売機。c = 本体の色、k = 会社と飲み物の並び */
export function vendShape(M, { c, k = 0 }) {
  const n = k % 4, trim = n === 1 ? 0x3f86c8 : 0xf0f2f2, front = (x, y, w, h, z, d, q, l, r) => M.box(x, y, z + d / 2, w, h, d, q, l, r); cabinet(M, c);
  // 前の扉: 左右の柱・上の看板・下の板。まん中は奥へくぼんだ棚
  for (const s of [-1, 1]) front(s * 0.49, 0.98, 0.07, 1.74, 0.24, VEND_Z - 0.24, c, VG).box(s * 0.452, 1.27, 0.31, 0.008, 0.7, 0.12, VMET, VG); front(0, 1.735, 0.91, 0.23, 0.24, VEND_Z - 0.244, c, VG).box(0, 0.52, 0.305, 0.91, 0.82, 0.126, c, VG).box(0, 1.735, VEND_Z - 0.002, 0.95, 0.155, 0.012, 0xdfe6e8, VL).box(0, 1.628, VEND_Z - 0.002, 0.93, 0.012, 0.014, VMET, VG).box(0, 0.925, VEND_Z - 0.002, 0.93, 0.012, 0.014, VMET, VG);
  M.box(0, 1.275, SHELF_Z, 0.9, 0.69, 0.01, 0xaebfc8, VL).box(0, 1.6, SHELF_Z + 0.04, 0.86, 0.018, 0.03, 0xf4fbff, VL);
  M.flood(true); VROWS.forEach((y, q) => { M.box(0, y - 0.012, SHELF_Z + 0.05, 0.9, 0.014, 0.1, VMET, VG).box(0, y - 0.024, SHELF_Z + 0.103, 0.9, 0.048, 0.008, 0xf2f5f5, VF); for (let i = 0; i < 8; i++) drink(M, -0.392 + i * 0.112, y - 0.004, SHELF_Z + 0.052, VDRINK[n][(i + q * 3 + (q === 2 ? 1 : 0) + (k >> 2)) % 8]); }); M.flood(false);
  // お金の口・電子マネー・返却レバー・かぎ
  front(0.35, 0.66, 0.25, 0.46, VEND_Z, 0.014, 0x23282c, VG).box(0.35, 0.845, VEND_Z + 0.015, 0.2, 0.055, 0.008, VINK, VG).box(0.35, 0.845, VEND_Z + 0.02, 0.11, 0.028, 0.004, 0x58e088, VL); front(0.35, 0.765, 0.16, 0.036, VEND_Z + 0.012, 0.016, VMET, VG).box(0.35, 0.765, VEND_Z + 0.029, 0.12, 0.008, 0.004, VINK, VF).box(0.45, 0.765, VEND_Z + 0.018, 0.014, 0.02, 0.01, 0x38c0ff, VL);
  front(0.3, 0.68, 0.075, 0.075, VEND_Z + 0.012, 0.012, VINK, VG).box(0.3, 0.68, VEND_Z + 0.026, 0.05, 0.05, 0.003, 0x2a78e8, VL).box(0.3, 0.68, VEND_Z + 0.028, 0.036, 0.036, 0.003, VINK, VG); M.tube([[0.41, 0.695, VEND_Z + 0.01], [0.41, 0.695, VEND_Z + 0.024]], 0.021, 8, VMET, VG).box(0.41, 0.695, VEND_Z + 0.025, 0.004, 0.026, 0.004, VINK, VF).tube([[0.41, 0.635, VEND_Z + 0.01], [0.41, 0.635, VEND_Z + 0.03]], 0.014, 7, VMET, VG).box(0.418, 0.63, VEND_Z + 0.034, 0.034, 0.012, 0.01, VMET, VG, [0, 0, -0.5]);
  front(0.35, 0.53, 0.15, 0.1, VEND_Z + 0.008, 0.012, VMET, VG).box(0.35, 0.525, VEND_Z + 0.02, 0.12, 0.066, 0.004, VINK, VG); M.tube([[0.49, 1.05, VEND_Z - 0.005], [0.49, 1.05, VEND_Z + 0.016]], 0.018, 8, VMET, VG).box(0.49, 0.98, VEND_Z + 0.004, 0.022, 0.07, 0.012, VMET, VG);
  // 広告の枠・取り出し口（奥が暗く、すき通った扉が少し傾く）・足もと
  front(-0.13, 0.665, 0.64, 0.42, VEND_Z, 0.008, trim, VF); front(-0.1, 0.285, 0.72, 0.25, VEND_Z - 0.004, 0.012, VMET, VG).box(-0.1, 0.285, VEND_Z + 0.009, 0.68, 0.21, 0.004, 0x07080a, VF).box(-0.1, 0.305, VEND_Z + 0.03, 0.66, 0.17, 0.008, 0x39444b, VG, [-0.16, 0, 0]).box(-0.1, 0.225, VEND_Z + 0.046, 0.62, 0.016, 0.014, VMET, VG);
  for (let i = 0; i < 4; i++) M.box(0.35, 0.22 + i * 0.045, VEND_Z + 0.002, 0.18, 0.014, 0.006, VINK, VF); M.box(0, 0.075, 0.02, 0.98, 0.1, 0.62, 0x1c1f22, VF); for (const s of [-1, 1]) { M.tube([[s * 0.44, 0, 0.26], [s * 0.44, 0.04, 0.26]], 0.035, 7, VMET, VG); for (let i = 0; i < 5; i++) M.box(s * VHW, 0.24 + i * 0.05, -0.2, 0.008, 0.016, 0.24, VINK, VF); } return M;
}
/** 貼る印刷物。p = mesh の部品 → [[絵, x, y, z, 幅, 高さ, 向き], …]（世界の座標。jp-signs.js が描く） */
export function vendPrints(p) {
  const n = (p.o.k || 0) % 4, C = Math.cos(p.yaw || 0), S = Math.sin(p.yaw || 0), at = (id, x, y, z, w, h, yaw = 0) => [id, p.x + x * C + z * S, GY + p.y + y, p.z - x * S + z * C, w, h, (p.yaw || 0) + yaw];
  return [at('jh' + n, 0, 1.735, VEND_Z + 0.012, 0.93, 0.13), at('ja' + n, -0.13, 0.665, VEND_Z + 0.016, 0.61, 0.4), ...VROWS.map((y, q) => at('jp' + ((n * 2 + q) % 8), 0, y - 0.024, SHELF_Z + 0.115, 0.89, 0.047)), at('js' + n, VHW + 0.009, 1.13, -0.05, 0.56, 1.3, Math.PI / 2), at('js' + n, -VHW - 0.009, 1.13, -0.05, 0.56, 1.3, -Math.PI / 2)];
}
