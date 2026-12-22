// 豪華な家の部屋づくり（純ロジック）。部屋の種類ごとに、家具（lux-parts）を実際の部屋らしく並べる。
// F = 部屋の枠（奥の壁＝窓側の中央が原点、+z が戸口）。F.w F.d = 広さ、F.l F.r F.far = 左・右・奥の壁の厚みのぶん、H = 天井の高さ
import { THEMES, bed, bedside, wardrobe, sofa, tvWall, bookcase, desk, curtains, rug, art, pendant, spots, floorLamp, nook } from './lux-parts.js';
import { tub, vanity, washSpot, towels, saunaBench, stove, lockers, cabinets, pipes, pantry, freezer } from './lux-parts2.js';

const left = (F, z) => F.at(-F.w / 2 + F.l, 0, z, 1), right = (F, z) => F.at(F.w / 2 - F.r, 0, z, 3), back = (F, x) => F.at(x, 0, F.d - 0.1, 2);
/** 天井のふちを一段下げて、間接照明を入れる */
export function cove(F, H, x0 = -F.w / 2 + F.l, x1 = F.w / 2 - F.r, z0 = F.far, z1 = F.d - 0.1) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, e = 0.42;
  F.box(cx, H - 0.14, z0 + e / 2, W, 0.12, e, 'ceil').box(cx, H - 0.14, z1 - e / 2, W, 0.12, e, 'ceil').box(x0 + e / 2, H - 0.14, cz, e, 0.12, D - e * 2, 'ceil').box(x1 - e / 2, H - 0.14, cz, e, 0.12, D - e * 2, 'ceil');
  F.box(cx, H - 0.045, z0 + e - 0.05, W - e * 2, 0.02, 0.03, 'strip').box(cx, H - 0.045, z1 - e + 0.05, W - e * 2, 0.02, 0.03, 'strip').box(x0 + e - 0.05, H - 0.045, cz, 0.03, 0.02, D - e * 2, 'strip').box(x1 - e + 0.05, H - 0.045, cz, 0.03, 0.02, D - e * 2, 'strip');
}

function bedroom(F, H, win, n) {
  const { w, d } = F, t = THEMES[n % THEMES.length], long = d > 9, bz = long ? 3.3 : 2.75, L = left(F, bz), R = right(F, bz);
  const FW = F.at(0, 0, F.far); if (win) curtains(FW, win.w, 3.3, t.cur); else { for (const s of [-1, 0, 1]) FW.box(s * 1.35, 0.7, 0.02, 1.2, 1.9, 0.03, 'sky').box(s * 1.35, 0.66, 0.015, 1.3, 1.98, 0.02, 'black'); curtains(FW, 4, 2.9, t.cur, 0.6); }
  L.box(0, 0, 0.012, long ? 5.6 : 4.9, H, 0.024, t.wall); bed(L, t); bedside(L, -1.42, n); bedside(L, 1.42, n + 1); rug(F, -w / 2 + F.l + 1.9, bz, 2.6, 3.4, t.rug); art(L, 0, 1.75, 1.5, 0.95, n % 3 === 0 ? 0 : n % 4);
  L.put('ottoman', -0.42, 0, 2.62, 0, 0.95).put('ottoman', 0.42, 0, 2.62, 0, 0.95);
  cove(F, H); spots(F, H, long ? [[-1, 2], [1, 2], [-1, d - 3.5], [1, d - 3.5], [0, d - 1]] : [[0, 1.4], [0, d - 1.2], [w * 0.3, 1.4], [w * 0.3, d - 1.2]]);
  if (w > 9) {   // 横に広い部屋: 右に書斎と衣装棚、窓ぎわにくつろぎの椅子
    tvWall(right(F, 2.0), 3.0, t.cab, 1.15); wardrobe(right(F, d - 1.55), 2.6, t.cab); nook(F, 1.6, 1.3); rug(F, 1.6, 1.6, 2.8, 2.2, t.rug); desk(back(F, 2.6), 1.6, t.cab); bookcase(back(F, -3.4), 1.9, 2.2, t.cab, n); F.put('plant', -1.6, 0, 0.75).put('plant', w / 2 - 0.75, 0, d - 3.4, 1.2, 0.9); pendant(F, 1.6, H, 2.2);
  } else {
    tvWall(R, Math.min(3.2, d - 3), t.cab, 0.95); F.put('plant', w / 2 - 0.7, 0, F.far + 0.65);
    if (long) {   // 奥に長い部屋: 手前にソファと本棚と机、戸口の横に衣装棚
      sofa(left(F, 7.2), 2.3, t); bookcase(right(F, 6.9), Math.min(2.8, w - 2.6), 2.4, t.cab, n); rug(F, -w / 2 + 2.0, 7.2, 2.4, 2.8, t.rug); F.put('coffeeR', -w / 2 + 2.05, 0, 7.2, 0, 0.8); F.put('bowl', -w / 2 + 2.05, 0.34, 7.2); floorLamp(F, -w / 2 + 0.5, 8.75);
      wardrobe(right(F, d - 1.75), 2.9, t.cab); desk(left(F, d - 1.6), 1.7, t.cab); art(left(F, 7.2), 0, 1.35, 1.2, 0.8, (n + 1) % 4); pendant(F, 0, H, 5.3);
    } else { wardrobe(right(F, d - 1.3), 2.2, t.cab); pendant(F, 0.4, H, bz); }
  }
}
function bath(F, H, win) {
  const { w, d } = F, tz = d > 9 ? 3.0 : 2.15, tw = Math.min(w - 2.4, 5), long = d > 9;
  for (const S of [left(F, d / 2), right(F, d / 2)]) S.box(0, 0, 0.012, d - 0.4, 2.7, 0.022, 'tile').box(0, 2.7, 0.015, d - 0.4, 0.03, 0.03, 'brass');
  F.at(0, 0, F.far).box(0, 0, 0.015, w - 0.5, win ? 0.86 : 3.0, 0.03, 'marble'); if (!win) F.at(0, 0, F.far).box(0, 0.8, 0.04, w - 2, 1.5, 0.02, 'sky').box(0, 0.76, 0.035, w - 1.9, 1.58, 0.02, 'brass');
  tub(F.at(0, 0, tz), tw, long ? 3.2 : 2.3); F.box(0, 0.46, tz - (long ? 1.6 : 1.15) - 0.14, 0.5, 0.42, 0.14, 'brass').box(0, 0.74, tz - (long ? 1.6 : 1.15) + 0.06, 0.46, 0.03, 0.3, 'brass');   // 湯口
  const wz = long ? 7.2 : d - 1.5; for (let i = 0; i < (long ? 4 : 2); i++) washSpot(left(F, wz + (i - (long ? 1.5 : 0.5)) * 1.15), 0);
  vanity(right(F, long ? 7.4 : d - 1.45), long ? 2.6 : 2.0, 2); towels(right(F, long ? 9.6 : 3.4), 0, 0.46, 0.3); right(F, long ? 9.6 : 3.4).box(0, 0, 0.3, 1.3, 0.46, 0.42, 'plank');
  F.put('plant', -w / 2 + 0.75, 0, F.far + 0.7, 0.4).put('plant', w / 2 - 0.75, 0, F.far + 0.7, 2).put('plantS', tw / 2 + 0.14, 0.46, tz + 0.9, 0, 1.1); cove(F, H); spots(F, H, [[-w * 0.25, tz], [w * 0.25, tz], [0, d - 1.4], [0, tz + 2.4]]); pendant(F, 0, H, tz + (long ? 3 : 1.9), 0.9);
}
function sauna(F, H) {
  const { w, d } = F, h = 2.7; F.at(0, 0, F.far).box(0, 0, 0.02, w - F.l - F.r, h, 0.04, 'plank'); left(F, d / 2).box(0, 0, 0.02, d - 0.3, h, 0.04, 'plank'); right(F, d / 2).box(0, 0, 0.02, d - 0.3, h, 0.04, 'plank'); for (const s of [-1, 1]) back(F, (s * (w / 2 + 0.8)) / 2).box(0, 0, 0.02, w / 2 - 0.85, h, 0.04, 'plank');
  F.box(0, h, d / 2, w - 0.2, 0.06, d - 0.2, 'plank'); for (let i = 0; i < 9; i++) F.box(-w / 2 + 0.6 + (i * (w - 1.2)) / 8, 0.0, d / 2 + 0.9, 0.12, 0.035, d - 3.4, 'deckw');
  saunaBench(F.at(0, 0, F.far + 0.04), w - 0.5); stove(F, w / 2 - 0.85, d - 1.5); F.put('bucket', w / 2 - 1.6, 0, d - 1.2).put('bucket', -w * 0.2, 0.92, 1.15, 0.5, 0.8); F.box(-w / 2 + F.l + 0.06, 1.55, d - 1.6, 0.04, 0.3, 0.2, 'black').box(-w / 2 + F.l + 0.085, 1.6, d - 1.6, 0.01, 0.2, 0.12, 'yellow');
  for (const s of [-1, 1]) F.box(s * (w / 2 - 0.35), 2.1, d * 0.45, 0.14, 0.3, 0.14, 'lampW').box(s * (w / 2 - 0.35), 2.04, d * 0.45, 0.24, 0.42, 0.05, 'plank');
}
function changing(F, H) {
  const { w, d } = F, len = Math.min(d - 1.9, 4.4), z = d > 9 ? 3.0 : len / 2 + 0.5; lockers(left(F, z), len); vanity(right(F, d > 9 ? 3.4 : 2.4), Math.min(2.6, len), 2, 'oakv');
  F.put('ottoman', 0, 0, F.far + 0.75, 0, 0.95).put('mirror', 0, 1.35, F.far + 0.01, 0, 1.2).put('plantS', w / 2 - 0.4, 0, F.far + 0.4, 0, 2.2); if (d > 9) { lockers(left(F, 7.8), 3.4); F.box(0.2, 0.42, 7.6, 0.5, 0.06, 2.6, 'oakv').box(0.2, 0, 6.6, 0.4, 0.42, 0.06, 'iron').box(0.2, 0, 8.6, 0.4, 0.42, 0.06, 'iron').wallOf(0.2, 0, 7.6, 0.5, 0.48, 2.6); towels(right(F, 7), 0, 0.9, 0.3); right(F, 7).box(0, 0, 0.3, 1.6, 0.9, 0.5, 'oakv', true); }
  cove(F, H); spots(F, H, [[0, 1.6], [0, d / 2], [0, d - 1.2]]); pendant(F, 0, H, d / 2, 0.8);
}
function power(F, H) {
  const { w, d } = F; cabinets(F.at(0, 0, F.far), Math.floor((w - 0.8) / 0.74)); pipes(left(F, d / 2), d - 1, 2.6); pipes(right(F, d / 2), d - 1, 2.9);
  for (const [i, z] of [[0, 3.0], [1, d > 9 ? 5.6 : 4.6]]) F.box(-w / 2 + 1.35, 0, z, 1.7, 0.1, 1.2, 'concreteD').put('generator', -w / 2 + 1.35, 0.1, z, 0.03 * i).wallOf(-w / 2 + 1.35, 0, z, 1.5, 0.95, 1.0).box(-w / 2 + 1.35, 1.05, z, 0.12, 1.6, 0.12, 'chrome');
  right(F, 3.2).put('breaker', 0, 1.5, 0.01); right(F, d - 1.6).put('tools', 0, 0, 0.3); right(F, 4.3).put('breaker', 0.1, 1.5, 0.01);
  for (const s of [-1, 1]) F.box(s * 0.95 + 0.25, 0.004, d / 2 + 0.6, 0.09, 0.006, d - 3.2, 'yellow'); F.box(0, H - 0.5, d / 2, 0.5, 0.05, d - 0.6, 'iron').box(-0.1, H - 0.45, d / 2, 0.1, 0.06, d - 0.6, 'black').box(0.1, H - 0.45, d / 2, 0.08, 0.05, d - 0.6, 'red');
  for (const z of [d * 0.35, d * 0.75]) F.box(0.9, H - 0.3, z, 0.12, 0.05, 1.4, 'ledW'); pendant(F, -0.6, H, d * 0.55, 0.7);
}
function food(F, H) {
  const { w, d } = F, n = Math.floor((d - 2.3) / 1.14); freezer(F.at(0, 0, F.far), -Math.floor((w - 1.4) / 0.98 - 1) * 0.49, Math.floor((w - 1.4) / 0.98)); pantry(left(F, 1.2 + (n * 1.14) / 2), n, 0); pantry(right(F, 1.2 + (n * 1.14) / 2), n, 2);
  F.put('crate', -0.3, 0, d - 2.6, 1.57, 1.0).put('crate', -0.3, 0.38, d - 2.6, 1.5, 0.9).put('carton', w > 5.5 ? 0.6 : 0.4, 0, d - 2.4, 0.3); if (d > 9) { F.box(0, 0.86, 5.6, 0.9, 0.05, 2.4, 'steel').box(0, 0, 5.6, 0.7, 0.86, 2.1, 'white').wallOf(0, 0, 5.6, 0.9, 0.9, 2.4).put('bowl', 0, 0.91, 5.2).put('pot', 0, 0.91, 6.1).put('wine', 0, 0.91, 5.6, 1.57); }
  for (const z of [d * 0.3, d * 0.7]) F.box(0, H - 0.3, z, 0.12, 0.05, 1.5, 'ledW'); pendant(F, 0, H, d * 0.5, 0.7);
}
function hall(F, H) {
  const { w, d } = F, long = d > 9; F.box(0, 0.001, d / 2, Math.min(4.6, w - 2), 0.004, d - 1.6, 'brass').box(0, 0.002, d / 2, Math.min(4.5, w - 2.1), 0.006, d - 1.7, 'marbleD').box(0, 0.003, d / 2, Math.min(4.0, w - 2.6), 0.008, d - 2.2, 'marble');
  F.put('chandelier', 0, H, long ? d * 0.35 : d * 0.5); F.box(0, H - 1.1, long ? d * 0.35 : d * 0.5, 0.1, 0.1, 0.1, 'lampW'); if (long) { F.put('chandelier', 0, H, d * 0.72); F.box(0, H - 1.1, d * 0.72, 0.1, 0.1, 0.1, 'lampW'); }
  const z1 = long ? 3.4 : 2.7, A = left(F, z1), C = right(F, z1);
  A.box(0, 0, 0.012, 3.4, H, 0.024, 'walnut').put('console', 0, 0, 0.32).put('mirror', 0, 1.65, 0.03, 0, 1.15).put('vaseB', -0.8, 0.67, 0.32).put('plantS', 0.85, 0.67, 0.32, 0, 1.2).wallOf(0, 0, 0.32, 2.4, 0.68, 0.5);
  if (w > 7) { C.put('sofaC', 0, 0, 0.55).wallOf(0, 0, 0.5, 2.0, 0.6, 0.7); C.put('side', 1.3, 0, 0.45).put('vase', 1.3, 0.5, 0.45); } else C.put('drawers', 0, 0, 0.3, 0, 1); art(C, 0, 1.6, 1.9, 1.2, 0);
  for (const s of [-1, 1]) { F.box(s * (w / 2 - 0.85), 0, d - 1.4, 0.42, 0.95, 0.42, 'marbleG').put('bust', s * (w / 2 - 0.85), 0.95, d - 1.4, s * -1.3).wallOf(s * (w / 2 - 0.85), 0, d - 1.4, 0.42, 1.5, 0.42).put('plant', s * (w / 2 - 0.85), 0, 0.95, s, 1.15); }
  if (long) { sofa(left(F, 8), 2.6, THEMES[1]); F.put('coffee', -w / 2 + 2.0, 0, 8); art(left(F, 8), 0, 1.4, 1.8, 1.0, 2); right(F, 8).put('console', 0, 0, 0.32).put('vaseB', 0.5, 0.67, 0.32); art(right(F, 8), 0, 1.3, 1.8, 1.1, 3); }
  cove(F, H); spots(F, H, [[-w * 0.3, 1.5], [w * 0.3, 1.5], [-w * 0.3, d - 1.6], [w * 0.3, d - 1.6]]);
}
/** 小さな談話室（壁のある部屋） */
function salon(F, H, win) {
  const { w, d } = F, t = THEMES[3]; if (win) curtains(F.at(0, 0, F.far), win.w, 3.3, t.cur); right(F, 2.9).box(0, 0, 0.012, 4.6, H, 0.024, 'wallN'); left(F, 2.9).put('sofa', 0, 0, 0.55).wallOf(0, 0, 0.5, 2.1, 0.7, 0.9); art(left(F, 2.9), 0, 1.4, 1.8, 1.1, 0);
  rug(F, -0.2, 2.9, 2.6, 3.2, 'rugT'); F.put('coffee', 0, 0, 2.9).put('wine', 0, 0.43, 2.7, 1.57); bookcase(right(F, 2.9), 2.6, 2.4, 'ebony', 5); F.put('lounger', 0.7, 0, 1.0, -0.2).put('plant', -w / 2 + 0.75, 0, 0.8); floorLamp(F, -w / 2 + 0.5, 4.4); cove(F, H); pendant(F, 0, H, 2.9);
}
const ROOMS = { bedroom, bath, sauna, changing, power, food, hall, lounge: salon };
export function furnishRoom(kind, F, H, win, n) { (ROOMS[kind] || salon)(F, H, win, n); }
