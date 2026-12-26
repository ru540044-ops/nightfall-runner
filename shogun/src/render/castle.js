// 城の守り: 石垣・塀（まっすぐ / 腕 / 柱 の 3 つを組んでつなぐ）・門・やぐら
import { Shape, L, rgb } from './kit.js';
import { skirt, irimoya } from './roof.js';
const FOOT = [0.62, 0.6, 0.56], WALL = [1, 1, 1], BLACK = [0.55, 0.52, 0.5], RIDGE = rgb('#8d949c'), HOLE = rgb('#17130f'), IRON = rgb('#2b2c30');
/** 塀の断面（下から順に [まん中からの幅, 高さ, 質感, 色]）を、x0→x1 へのばす */
function run(S, x0, x1, base, ends = false) {
  const strip = (w0, y0, w1, y1, layer, tint, low) => {
    S.quad([x0, y0, w0], [x1, y0, w0], [x1, y1, w1], [x0, y1, w1], layer, tint, low);
    S.quad([x1, y0, -w0], [x0, y0, -w0], [x0, y1, -w1], [x1, y1, -w1], layer, tint, low);
  };
  if (base) { strip(0.44, 0, 0.36, 0.3, L.stone, WALL, FOOT); strip(0.36, 0.3, 0.31, 0.62, L.stone, WALL); S.quad([x0, 0.62, 0.31], [x1, 0.62, 0.31], [x1, 0.62, -0.31], [x0, 0.62, -0.31], L.dirt); } else strip(0.09, 0, 0.08, 0.1, L.stone, WALL, FOOT);
  const y = base ? 0.62 : 0.1, h = base ? 0.36 : 0.46;
  strip(0.05, y, 0.05, y + h * 0.38, L.dark, WALL); strip(0.045, y + h * 0.38, 0.045, y + h, L.plaster, WALL);
  // 瓦の小屋根
  const e = y + h, up = 0.075;
  S.quad([x0, e - 0.012, 0.14], [x1, e - 0.012, 0.14], [x1, e + up, 0], [x0, e + up, 0], L.tile);
  S.quad([x1, e - 0.012, -0.14], [x0, e - 0.012, -0.14], [x0, e + up, 0], [x1, e + up, 0], L.tile);
  S.quad([x1, e - 0.014, 0.14], [x0, e - 0.014, 0.14], [x0, e - 0.014, -0.14], [x1, e - 0.014, -0.14], L.dark);
  S.bar([x0, e + up, 0], [x1, e + up, 0], 0.018, L.plain, RIDGE);
  // 狭間（矢を射る穴）と控えの柱
  for (let x = Math.ceil((x0 + 0.13) * 4) / 4; x < x1 - 0.05; x += 0.25) for (const s of [1, -1]) S.box(x, y + h * 0.55, s * 0.045, 0.035, 0.07, 0.008, L.plain, HOLE);
  if (ends) S.quad([x1, y, 0.05], [x1, y, -0.05], [x1, e, -0.05], [x1, e, 0.05], L.plaster);
}
function post(S, base) {
  const y = base ? 0.62 : 0, r = base ? 0.1 : 0.085, h = base ? 0.42 : 0.62;
  if (base) { S.frustum(0, 0, 0, 0.46, 0.46, 0.375, 0.375, 0.31, L.stone, WALL, FOOT); S.frustum(0, 0.31, 0, 0.375, 0.375, 0.325, 0.325, 0.325, L.stone, WALL); }
  S.box(0, y, 0, r * 2, h * 0.4, r * 2, L.dark, WALL); S.box(0, y + h * 0.4, 0, r * 1.9, h * 0.6, r * 1.9, L.plaster, WALL);
  skirt(S, y + h, r + 0.09, r + 0.09, 0.01, 0.01, 0.12, { lift: 0.015, seg: 2, thick: 0.02 });
}
const make = (f) => { const S = new Shape(); f(S); return S.geometry(); };
export const wallParts = (base) => ({ I: make((S) => run(S, -0.5, 0.5, base)), arm: make((S) => run(S, 0, 0.5, base, true)), post: make((S) => post(S, base)) });

/** 櫓門。通り道は z の向き */
export const gate = () => make((S) => {
  for (const s of [1, -1]) {
    S.frustum(s * 0.46, 0, 0, 0.17, 0.46, 0.12, 0.38, 0.68, L.stone, WALL, FOOT);
    S.box(s * 0.29, 0, 0.12, 0.07, 0.68, 0.09, L.wood, BLACK); S.box(s * 0.29, 0, -0.2, 0.06, 0.68, 0.07, L.wood, BLACK);
    // 開いた扉（鉄の帯つき）
    S.at(s * 0.255, 0, 0.1, s * -0.9 + (s < 0 ? Math.PI : 0)).box(-0.12, 0.02, 0, 0.24, 0.58, 0.03, L.dark, WALL);
    for (const y of [0.12, 0.3, 0.48]) S.box(-0.12, y, 0, 0.25, 0.03, 0.036, L.plain, IRON);
    S.at();
  }
  S.box(0, 0.6, 0.12, 0.66, 0.08, 0.1, L.wood, BLACK);
  S.box(0, 0.68, 0, 1.12, 0.06, 0.62, L.dark, WALL); S.box(0, 0.74, 0, 1.04, 0.13, 0.54, L.dark, WALL); S.box(0, 0.87, 0, 1.02, 0.2, 0.52, L.plaster, WALL);
  for (const s of [1, -1]) for (const x of [-0.32, 0, 0.32]) { S.box(x, 0.9, s * 0.26, 0.17, 0.11, 0.012, L.plain, HOLE); for (const k of [-0.05, 0, 0.05]) S.box(x + k, 0.9, s * 0.267, 0.014, 0.11, 0.012, L.wood, WALL); }
  irimoya(S, 1.08, 0.68, 0.42, 0.42, { lift: 0.07 });
});
/** 二重の櫓 */
export const tower = () => make((S) => {
  S.frustum(0, 0, 0, 0.49, 0.49, 0.42, 0.42, 0.3, L.stone, WALL, FOOT); S.frustum(0, 0.3, 0, 0.42, 0.42, 0.38, 0.38, 0.34, L.stone, WALL);
  storey(S, 0.64, 0.35, 0.35, 0.42);
  skirt(S, 1.06, 0.5, 0.5, 0.25, 0.25, 0.17, { lift: 0.05 });
  storey(S, 1.16, 0.25, 0.25, 0.4);
  irimoya(S, 1.56, 0.4, 0.38, 0.4, { lift: 0.06 });
});
/** 白壁の階（下は黒い板、上は漆喰、格子の窓） */
export function storey(S, y, w, d, h, { board = 0.36, win = 3 } = {}) {
  S.box(0, y, 0, w * 2 + 0.02, h * board, d * 2 + 0.02, L.dark, WALL); S.box(0, y + h * board, 0, w * 2, h * (1 - board), d * 2, L.plaster, WALL);
  for (let f = 0; f < 4; f++) {
    const [a, b] = f % 2 ? [d, w] : [w, d], ry = (f * Math.PI) / 2, keep = S.m.clone();
    S.m.multiply(keep.clone().makeRotationY(ry));
    for (let i = 0; i < win; i++) {
      const x = ((i + 0.5) / win - 0.5) * a * 1.75, ww = Math.min(0.17, (a * 1.2) / win), wh = h * 0.3, wy = y + h * 0.5;
      S.box(x, wy, b, ww, wh, 0.014, L.plain, HOLE);
      for (let k = -1; k <= 1; k++) S.box(x + (k * ww) / 3.2, wy, b + 0.008, 0.012, wh, 0.012, L.wood, WALL);
      S.box(x, wy - 0.012, b + 0.01, ww + 0.03, 0.014, 0.02, L.wood, BLACK);
    }
    S.m.copy(keep);
  }
}
