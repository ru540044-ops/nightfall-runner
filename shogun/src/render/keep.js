// 本陣: 0 陣屋（幕と茅葺き）/ 1 館 / 2 天守（五重）
import { Shape, L, rgb } from './kit.js';
import { skirt, irimoya, gable } from './roof.js';
import { storey } from './castle.js';
import { curtain } from './homes.js';
const FOOT = [0.6, 0.58, 0.54], W = [1, 1, 1], RED = rgb('#8e2f22'), GOLD = rgb('#e0a92e'), BLACK = [0.55, 0.52, 0.5];
function camp(S) {
  S.box(0, 0, 0, 2.9, 0.05, 2.9, L.dirt, W);
  S.at(0, 0.05, -0.35); S.box(0, 0, 0, 1.5, 0.1, 1.0, L.stone, W, FOOT); S.box(0, 0.1, 0, 1.36, 0.42, 0.86, L.wood, W);
  for (const x of [-0.68, -0.23, 0.23, 0.68]) for (const z of [0.44, -0.44]) S.box(x, 0.1, z, 0.06, 0.42, 0.05, L.dark, W);
  for (const x of [-0.45, 0, 0.45]) S.box(x, 0.14, 0.435, 0.34, 0.33, 0.01, L.plaster, [0.95, 0.92, 0.84]);
  irimoya(S, 0.52, 0.95, 0.7, 0.75, { layer: L.thatch, thick: 0.1, lift: 0.03 });
  S.at(); curtain(S, 1.38, '#20408c', 1.35);
}
function hall(S) {
  S.frustum(0, 0, 0, 1.55, 1.5, 1.42, 1.37, 0.42, L.stone, W, FOOT); S.box(0, 0.42, 0, 2.75, 0.015, 2.65, L.pebble, W);
  const house = (x, z, w, d, h, r) => {
    S.at(x, 0.43, z); S.box(0, 0, 0, w * 2 + 0.2, 0.07, d * 2 + 0.2, L.wood, BLACK);
    storey(S, 0.07, w, d, h, { board: 0.42, win: Math.round(w * 6) });
    irimoya(S, 0.07 + h, w + 0.2, d + 0.2, r, { lift: 0.09 }); S.at();
  };
  house(-0.1, -0.35, 0.95, 0.58, 0.44, 0.68); house(0.82, 0.62, 0.38, 0.42, 0.34, 0.42); house(-0.75, 0.68, 0.42, 0.3, 0.32, 0.36);
  S.at(0.1, 0.43, 0.38); S.box(0, 0, 0, 0.5, 0.05, 0.5, L.stone, W); for (const x of [-0.2, 0.2]) S.box(x, 0, 0.2, 0.05, 0.42, 0.05, L.wood, W);
  irimoya(S, 0.42, 0.36, 0.34, 0.26, { lift: 0.06 }); S.at();
}
function tenshu(S) {
  // 反りのある高い石垣
  let y = 0, w = 1.78;
  for (const [h, to] of [[0.34, 1.62], [0.34, 1.5], [0.36, 1.42], [0.32, 1.38]]) { S.frustum(0, y, 0, w, w * 0.95, to, to * 0.95, h, L.stone, W, y ? W : FOOT); y += h; w = to; }
  const floors = [[1.24, 1.14, 0.62, 5], [1.04, 0.94, 0.52, 4], [0.84, 0.75, 0.5, 4], [0.64, 0.56, 0.46, 3]];
  floors.forEach(([fw, fd, h, win], i) => {
    storey(S, y, fw, fd, h, { win, board: i === 0 ? 0.5 : 0.36 });
    y += h;
    const n = floors[i + 1] || [0.5, 0.42];
    skirt(S, y, fw + 0.24, fd + 0.24, n[0], n[1], 0.32, { lift: 0.13, seg: 10 });
    if (i === 0) { gable(S, 0, fd + 0.17, y + 0.06, 0.46, 0.46, 0.6, -0.55); gable(S, 0, fd + 0.17, y + 0.06, 0.46, 0.46, 0.6, 0.55); gable(S, 2, fd + 0.17, y + 0.06, 0.62, 0.56, 0.6); gable(S, 1, fw + 0.17, y + 0.06, 0.55, 0.52, 0.6); gable(S, 3, fw + 0.17, y + 0.06, 0.55, 0.52, 0.6); }
    if (i === 1) { gable(S, 0, fd + 0.17, y + 0.06, 0.55, 0.5, 0.55); gable(S, 2, fd + 0.17, y + 0.06, 0.55, 0.5, 0.55); }
    if (i === 2) { gable(S, 1, fw + 0.17, y + 0.06, 0.4, 0.38, 0.45); gable(S, 3, fw + 0.17, y + 0.06, 0.4, 0.38, 0.45); }
    y += 0.24;
  });
  // 最上階: 朱の手すりをめぐらせた望楼
  S.box(0, y, 0, 1.24, 0.05, 1.08, L.wood, BLACK);
  for (const s of [1, -1]) { S.box(0, y + 0.17, s * 0.53, 1.24, 0.025, 0.025, L.plain, RED); S.box(s * 0.61, y + 0.17, 0, 0.025, 0.025, 1.08, L.plain, RED); for (let i = -4; i <= 4; i++) { S.box(i * 0.15, y + 0.05, s * 0.53, 0.02, 0.13, 0.02, L.plain, RED); S.box(s * 0.61, y + 0.05, i * 0.13, 0.02, 0.13, 0.02, L.plain, RED); } }
  storey(S, y + 0.05, 0.46, 0.38, 0.5, { win: 3, board: 0.3 });
  for (const x of [-0.46, 0.46]) for (const z of [-0.38, 0.38]) S.box(x, y + 0.05, z, 0.05, 0.5, 0.05, L.dark, W);
  for (const s of [1, -1]) S.box(0, y + 0.44, s * 0.385, 0.07, 0.07, 0.02, L.plain, GOLD);
  irimoya(S, y + 0.55, 0.78, 0.68, 0.72, { lift: 0.14, gold: true });
}
export const KEEP_HEIGHT = [1.4, 1.7, 6.2];
export function keepModel(level) { const S = new Shape(); [camp, hall, tenshu][level](S); return S.geometry(); }
