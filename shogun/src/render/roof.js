// 日本の屋根: 反った軒、入母屋、千鳥破風、鯱
import { L, rgb } from './kit.js';
const WHITE = [1, 1, 1], RIDGE = rgb('#8d949c'), WOOD = rgb('#6a5442'), GOLD = rgb('#e0a92e');
/** 四方へ広がる屋根（軒 w×d → 上 w2×d2、まん中からの長さ）。lift = すみの反り */
export function skirt(S, y, w, d, w2, d2, h, { lift = 0.1, layer = L.tile, seg = 8, thick = 0.05, tint = WHITE, bow = 0.5 } = {}) {
  const slope = (v) => h * v * (1 - bow + bow * v), up = (u, v) => lift * Math.abs(u) ** 3 * (1 - v) ** 2;
  for (let f = 0; f < 4; f++) {
    const [a, b, a2, b2] = f % 2 ? [d, w, d2, w2] : [w, d, w2, d2], cs = [1, 0, -1, 0][f], sn = [0, 1, 0, -1][f];
    // 横へ s、外へ o だけ進んだ点を、4 つの向きに回す
    const fix = (u, v, dy = 0) => { const t = u * 2 - 1, s = t * (a + (a2 - a) * v), o = b + (b2 - b) * v; return [s * cs + o * sn, y + slope(v) + up(t, v) + dy, -s * sn + o * cs]; };
    S.grid(fix, seg, 4, layer, a * 2, Math.hypot(b - b2, h), tint);
    // 軒の厚みと、軒の裏
    S.grid((u, v) => fix(u, 0, -thick * (1 - v)), seg, 1, layer === L.thatch ? L.thatch : L.plaster, a * 2, thick, layer === L.thatch ? [0.7, 0.7, 0.7] : [0.75, 0.75, 0.75]);
    S.grid((u, v) => { const p = fix(u, (1 - v) * 0.92, 0); return [p[0], y - thick + up(u * 2 - 1, (1 - v) * 0.92), p[2]]; }, seg, 1, L.dark, a * 2, b - b2, [0.8, 0.8, 0.8]);
    // すみ棟
    if (layer === L.tile) for (let i = 0; i < 3; i++) S.bar(fix(1, i / 3, 0.02), fix(1, (i + 1) / 3, 0.02), 0.022, L.plain, RIDGE);
  }
}
/** 入母屋の屋根。むねは x の向き。w, d = 軒のまん中からの長さ */
export function irimoya(S, y, w, d, h, { lift = 0.1, layer = L.tile, gold = false, tint = WHITE, thick = 0.05 } = {}) {
  const gw = w * 0.66, gd = d * 0.55, h1 = h * 0.4, h2 = h - h1, bow = 0.35;
  skirt(S, y, w, d, gw, gd, h1, { lift, layer, tint, thick });
  const over = gw * 1.12, yy = (v) => y + h1 + h2 * v * (1 - bow + bow * v);
  for (const s of [1, -1]) {
    S.grid((u, v) => [s * (u * 2 - 1) * over, yy(v), s * gd * (1 - v)], 4, 4, layer, over * 2, Math.hypot(gd, h2), tint);
    // 妻の壁と破風の板
    const x = s * gw * 0.97;
    S.grid((u, v) => { const z = (u * 2 - 1) * gd * (1 - v) * -s; return [x, yy(v), z]; }, 2, 4, layer === L.thatch ? L.wood : L.plaster, gd * 2, h2, [0.92, 0.92, 0.92]);
    for (const q of [1, -1]) for (let i = 0; i < 3; i++) S.bar([s * over, yy(i / 3) - 0.01, q * gd * (1 - i / 3)], [s * over, yy((i + 1) / 3) - 0.01, q * gd * (1 - (i + 1) / 3)], 0.026, L.dark, WOOD);
    if (layer === L.tile) S.box(s * over * 0.99, y + h - 0.02, 0, 0.05, 0.12, 0.1, L.plain, RIDGE);
    if (gold) shachi(S, s * over * 0.92, y + h + 0.05, s);
  }
  S.box(0, y + h - 0.03, 0, over * 2, 0.085, 0.07, layer === L.thatch ? L.thatch : L.plain, layer === L.thatch ? [0.8, 0.8, 0.8] : RIDGE);
}
function shachi(S, x, y, s) {
  let p = [x, y, 0];
  for (const [dx, dy, r] of [[-0.03, 0.09, 0.035], [0.0, 0.1, 0.028], [0.05, 0.08, 0.018], [0.06, 0.03, 0.01]]) { const q = [p[0] + dx * s, p[1] + dy, 0]; S.bar(p, q, r, L.plain, GOLD); p = q; }
}
/** 千鳥破風（屋根の面から出る三角の飾り）。f = 向き（0:+z 1:+x 2:-z 3:-x）、o = まん中からの距離 */
export function gable(S, f, o, y, w, h, deep, side = 0) {
  const old = S.m.clone();
  S.at(0, 0, 0, (f * Math.PI) / 2);
  const line = (v) => h * v * (0.6 + 0.4 * v);
  for (const s of [1, -1]) {
    S.grid((u, v) => [side + s * w * (1 - v), y + line(v), o - deep * (s > 0 ? u : 1 - u)], 1, 4, L.tile, deep, Math.hypot(w, h));
    for (let i = 0; i < 3; i++) S.bar([side + s * w * (1 - i / 3), y + line(i / 3), o + 0.01], [side + s * w * (1 - (i + 1) / 3), y + line((i + 1) / 3), o + 0.01], 0.022, L.plaster, [0.95, 0.95, 0.95]);
  }
  S.grid((u, v) => [side + (u * 2 - 1) * w * (1 - v) * 0.94, y + line(v), o - 0.03], 2, 4, L.dark, w * 2, h, [1, 1, 1]);
  S.box(side, y + h * 0.35, o - 0.02, 0.05, h * 0.3, 0.03, L.plain, GOLD);
  S.bar([side, y + h + 0.01, o + 0.03], [side, y + h + 0.01, o - deep], 0.025, L.plain, RIDGE);
  S.m.copy(old);
}
