// 広いリビングの使い分け（純ロジック）: 居間・台所・食堂・書斎・映画・酒場・運動・遊び。
// F = 区画の枠（窓側の中央が原点、+z が廊下）。side = 外壁に接する側（-1 左 / 1 右 / 0 なし。なければ仕切り壁を立てる）
import { THEMES, sofa, tvWall, bookcase, desk, dining, rug, art, pendant, spots, floorLamp, nook, divider } from './lux-parts.js';
import { kitchen, island, bigScreen, barCounter, wineWall, billiard, treadmill, dumbbells, benchPress } from './lux-parts2.js';

/** 壁に付ける家具の枠。壁がない側には仕切り壁を立てる（len = 仕切りの長さ） */
function anchor(F, side, z, len, mat, prefer = 1) {
  const s = side || prefer, x = s * (F.w / 2 - (side ? F.inset : 0.0)); if (!side) divider(F.at(s * (F.w / 2 - 0.08), 0, z, 1), len, 2.75, mat);
  return { s, K: F.at(side ? x : x - s * 0.17, 0, z, s > 0 ? 3 : 1) };
}
const more = (F, zc) => F.d > 9 && zc < F.d - 6;   // 奥行きに余りがある
const Z = {
  living(F, H, t, side) {
    const zc = F.d > 9 ? 4.3 : 3.0, { s, K } = anchor(F, side, zc, 4.4, 'walnut'); tvWall(K, 3.8, 'walnut', 1.3); const sx = -s * (F.w / 2 - (F.w > 8.8 ? 1.7 : 1.2)), S = F.at(sx, 0, zc, s > 0 ? 1 : 3); sofa(S, 3.4, t, 1);
    rug(F, sx + s * 2.2, zc, 3.2, 4.0, t.rug); F.put('coffee', sx + s * 2.1, 0, zc, 0, 1).put('bowl', sx + s * 2.1, 0.43, zc - 0.2).put('plantS', sx + s * 2.1, 0.43, zc + 0.35, 0, 0.8).put('armchair', sx + s * 2.3, 0, zc - 2.15, 0.12 * s).put('armchair', sx + s * 1.1, 0, zc - 2.25, 0.3 * s); floorLamp(F, sx + s * 0.3, zc - 2.1);
    F.put('plant', s * (F.w / 2 - 0.75), 0, 0.8, 0.5, 1.1); pendant(F, sx + s * 2.1, H, zc, 1.15); if (more(F, zc)) { nook(F, 0, 9.0); rug(F, 0, 9.3, 3.4, 2.6, 'rugW'); F.put('plant', -s * (F.w / 2 - 0.9), 0, 9.2); pendant(F, 0, H, 9.4); }
  },
  lounge2(F, H, t) { const z = F.d > 9 ? 5 : 3.0; nook(F, 0, z - 0.4); rug(F, 0, z - 0.1, 3.4, 2.8, 'rugW'); F.put('plant', -F.w / 2 + 0.7, 0, 0.8).put('plant', F.w / 2 - 0.7, 0, 0.8, 2).put('sofaC', 0, 0, z + 2.2, Math.PI); floorLamp(F, 1.7, z + 1.6); pendant(F, 0, H, z); },
  kitchen(F, H, t, side) {
    const len = Math.min(F.d - 1.2, 6.2), zc = F.d > 9 ? 4.0 : 0.45 + len / 2, { K } = anchor(F, side, zc, len, 'wallG', -1); kitchen(K, len, 'navy'); island(K.at(0, 0, 2.35), Math.min(3.0, len - 1.6), 'oakv'); for (const x of [-0.85, 0, 0.85]) pendant(K, x, H, 2.35, 0.85);
    if (more(F, zc)) { F.put('tableR', 0, 0, 9.6).wallOf(0, 0, 9.6, 1.2, 0.95, 1.2); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; F.put('stool', Math.sin(a) * 1.05, 0, 9.6 + Math.cos(a) * 1.05, a + Math.PI); } pendant(F, 0, H, 9.6); }
  },
  dining(F, H, t) {
    const zc = F.d > 9 ? 4.4 : 3.1, n = F.w > 6.2 ? 5 : 4; rug(F, 0, zc, F.w - 1.1, 3.3, t.rug); dining(F.at(0, 0, zc), n, 'walnut'); for (const x of [-1.1, 0, 1.1]) pendant(F, x, H, zc, 0.95); F.put('plant', -F.w / 2 + 0.7, 0, 0.8, 1).put('plant', F.w / 2 - 0.7, 0, 0.8, 2.4);
    if (more(F, zc)) { divider(F.at(0, 0, 8.6), 3.6, 2.5, 'wallG'); const K = F.at(0, 0, 8.7); K.put('console', 0, 0, 0.34).put('vaseB', -0.7, 0.67, 0.34).put('plantS', 0.7, 0.67, 0.34); art(K, 0, 1.2, 1.7, 1.0, 1); art(F.at(0, 0, 8.5, 2), 0, 1.2, 2.0, 1.1, 0); }
  },
  study(F, H, t, side) {
    const zc = 3.0, { s, K } = anchor(F, side, zc, 4.6, 'ebony'); bookcase(K, 4.6, 2.7, 'walnut', 3); rug(F, s * 0.4, zc, 3.4, 3.4, 'rugT'); desk(F.at(s * 0.2, 0, zc, s > 0 ? 3 : 1), 2.0, 'walnut'); F.put('lounger', -s * (F.w / 2 - 1.3), 0, 1.4, 0.7 * s).put('ottoman', -s * (F.w / 2 - 1.9), 0, 2.2, 0.7 * s).put('plant', s * (F.w / 2 - 1.0), 0, 0.7).put('bust', -s * (F.w / 2 - 0.7), 0.9, F.d - 1.2, -0.8 * s);
    F.box(-s * (F.w / 2 - 0.7), 0, F.d - 1.2, 0.4, 0.9, 0.4, 'marbleG', true); floorLamp(F, -s * (F.w / 2 - 0.6), 0.9); pendant(F, s * 0.2, H, zc);
  },
  theatre(F, H, t, side) {
    const zc = F.d > 9 ? 4.6 : 3.2, { s, K } = anchor(F, side, zc, 5.4, 'acoustic'), sw = Math.min(4.6, F.d - 2.2); bigScreen(K, sw); F.box(0, 0.002, zc, F.w - 0.5, 0.012, F.d > 9 ? 8 : 5.8, 'acoustic');
    const D = { ...THEMES[2], sofa: 'softD', throwc: 'softT', accent: 'softN' }; const x1 = -s * (F.w / 2 - Math.min(5.2, F.w * 0.52)); sofa(F.at(x1, 0, zc, s > 0 ? 1 : 3), 3.6, D); if (F.w > 10) { F.box(x1 - s * 2.4, 0, zc, 2.0, 0.24, 4.6, 'ebony', true); sofa(F.at(x1 - s * 2.9, 0.24, zc, s > 0 ? 1 : 3), 3.6, D); F.box(x1 - s * 1.42, 0.1, zc, 0.012, 0.02, 4.5, 'strip'); }
    F.put('side', x1 + s * 0.4, 0, zc + 2.2).put('side', x1 + s * 0.4, 0, zc - 2.2); for (const z of [zc - 2.6, zc + 2.6]) K.box(z - zc, 0.4, 0.13, 0.03, 2.2, 0.02, 'strip'); spots(F, H, [[-1, zc], [1, zc]]); pendant(F, x1, H, zc + 2.4, 0.6);
  },
  bar(F, H, t, side) {
    const zc = F.d > 9 ? 4.0 : 3.0, len = Math.min(4.6, F.d - 2.2), { s, K } = anchor(F, side, zc, len + 0.2, 'ebony'); wineWall(K, len); barCounter(K.at(0, 0, 1.75), len - 0.6); for (const x of [-1.2, 0, 1.2]) pendant(K, x, H, 1.8, 0.8);
    for (const [x, z] of F.w > 9 ? [[-s * 1.6, zc - 1.2], [-s * 3.8, zc + 1.0]] : [[-s * (F.w / 2 - 1.5), zc]]) { F.put('tableR', x, 0, z, 0, 0.8).wallOf(x, 0, z, 0.9, 0.8, 0.9).put('armchair', x - 1.1, 0, z, Math.PI / 2).put('armchair', x + 1.1, 0, z, -Math.PI / 2).put('wine', x, 0.8, z, 0.5, 0.8); rug(F, x, z, 3.2, 2.4, 'rugN'); pendant(F, x, H, z, 0.8); } F.put('plant', -s * (F.w / 2 - 0.7), 0, 0.8);
    if (more(F, zc)) nook(F, 0, 9.4);
  },
  gym(F, H, t, side) {
    const { s, K } = anchor(F, side, 3.0, 5, 'wallD'); F.box(0, 0.002, 3.0, F.w - 0.6, 0.014, 5.4, 'rubber'); K.box(0, 0.35, 0.02, 5.0, 2.2, 0.02, 'mirror').box(0, 2.56, 0.03, 5.0, 0.03, 0.03, 'strip'); dumbbells(K.at(0, 0, 0.08), 2.6); for (let i = 0; i < 3; i++) treadmill(F, -s * (F.w / 2 - 1.2 - i * 1.5), 1.7); benchPress(F, s * (F.w / 2 - 2.6), 1.7); benchPress(F, s * (F.w / 2 - 2.6), 4.5);
    F.box(-s * (F.w / 2 - 1.8), 0.02, 4.7, 0.7, 0.03, 1.8, 'navy').box(-s * (F.w / 2 - 2.9), 0.02, 4.7, 0.7, 0.03, 1.8, 'sage').box(-s * 0.4, 0.95, 4.6, 0.4, 1.3, 0.4, 'softD').box(-s * 0.4, 2.2, 4.6, 0.03, 1.4, 0.03, 'chrome').put('plant', -s * (F.w / 2 - 0.6), 0, F.d - 0.9); for (const x of [-2.4, 0, 2.4]) F.box(x, H - 0.25, 3, 0.1, 0.05, 3.6, 'ledW'); pendant(F, 0, H, 3, 0.6);
  },
  game(F, H, t, side) {
    const { s, K } = anchor(F, side, 3.1, 4.8, 'walnut'); rug(F, -s * 0.6, 3.1, 4.6, 3.4, 'rugN'); billiard(F.at(-s * 0.6, 0, 3.1)); F.box(-s * 0.6, H - 1.5, 3.1, 1.9, 0.1, 0.3, 'black').box(-s * 0.6, H - 1.52, 3.1, 1.8, 0.03, 0.22, 'strip'); for (const x of [-0.7, 0.7]) F.box(-s * 0.6 + x, H - 1.4, 3.1, 0.015, 1.4, 0.015, 'iron'); pendant(F, -s * 3.4, H, 3.1, 0.7);
    sofa(K, 3.0, THEMES[1]); art(K, 0, 1.25, 2.0, 1.1, 1); F.put('coffeeR', s * (F.w / 2 - 1.9), 0, 3.1); const A = F.at(-s * (F.w / 2 - 1.2), 0, 0.5); for (const [i, c] of [[0, 'navy'], [1, 'red']]) A.box(i * -s * -0.95, 0, 0.35, 0.72, 1.85, 0.8, c).box(i * -s * -0.95, 1.08, 0.755, 0.56, 0.46, 0.02, 'tv').box(i * -s * -0.95, 0.86, 0.84, 0.68, 0.06, 0.3, 'black').box(i * -s * -0.95, 1.62, 0.755, 0.64, 0.16, 0.02, 'strip'); F.put('plant', s * (F.w / 2 - 0.7), 0, 0.8);
  },
};
export function furnishZone(kind, F, H, n, side) { const f = Z[kind] || Z.living; f(F, H, THEMES[n % THEMES.length], side); }
