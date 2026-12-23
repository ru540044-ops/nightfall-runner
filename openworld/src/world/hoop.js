// バスケットのゴール（日本とアメリカで共通）。原点 = 柱の足もと、正面 = +z。輪のまん中は z = 1.62・高さ 3.05
import { layerOf } from './jp/layers.js';

export const RIM = { z: 1.62, y: 3.05, r: 0.23 };
const L = { gloss: layerOf('gloss'), flat: layerOf('flat') };
export function hoop(M) {
  const g = 0x4a5258, w = 0xf4f5f3, red = 0xc8281c, o = 0xe8641c, ring = (y, r, t, c, n = 14) => { for (let k = 0; k < n; k++) { const a = (k / n) * 6.28319, b = ((k + 1) / n) * 6.28319; M.tube([[Math.cos(a) * r, y, RIM.z + Math.sin(a) * r], [Math.cos(b) * r, y, RIM.z + Math.sin(b) * r]], t, 5, c, L.gloss); } };
  M.lathe([[0.16, 0], [0.16, 0.12], [0.095, 0.14], [0.085, 2.7]], 12, g, L.gloss, { flat: false }).tube([[0, 2.55, 0], [0, 3.05, 0.35], [0, 3.35, 1.1]], 0.07, 8, g, L.gloss).tube([[0, 2.2, 0], [0, 2.95, 1.1]], 0.035, 6, g, L.gloss).box(0, 1, 0, 0.3, 1.7, 0.3, 0x2a4a7a, L.flat);
  M.box(0, 3.45, 1.18, 1.8, 1.08, 0.05, w, L.gloss); for (const s of [-1, 1]) M.box(s * 0.88, 3.45, 1.21, 0.05, 1.08, 0.02, red, L.flat).box(0, 3.45 + s * 0.52, 1.21, 1.8, 0.05, 0.02, red, L.flat).box(s * 0.28, 3.37, 1.21, 0.04, 0.45, 0.02, red, L.flat).box(0, 3.37 + s * 0.21, 1.21, 0.6, 0.04, 0.02, red, L.flat);
  M.box(0, RIM.y, 1.29, 0.16, 0.12, 0.2, o, L.gloss); ring(RIM.y, RIM.r, 0.013, o);
  // 網
  for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const a = (k / 12) * 6.28319, p = [0, 0.4, 0.8, 1.2].map((t, i) => { const b = a + s * t * 0.62, r = [0.228, 0.185, 0.155, 0.14][i]; return [Math.cos(b) * r, RIM.y - 0.02 - i * 0.145, RIM.z + Math.sin(b) * r]; }); M.tube(p, 0.005, 3, 0xf0f0ec, L.flat); }
  return M;
}
