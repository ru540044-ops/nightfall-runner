// 目印の表（東京・ニューヨーク）。置く場所・向き・データの建物をどけるきまり・形を作る関数
//   at = [x 東, z 南]、yaw = 正面（形の +z）の向き [度]（0 = 南、90 = 東）、near = 細かい形にする距離 m、seen = 見える距離 m（無ければどこからでも）、tiny = 近くだけの小さい物、abs = 高さを海から数える（橋）
//   cut = データの建物をどけるきまり { x, z, r 半径 }。高さが無ければ全部どける。over = その高さより高い建物をどける。trim = その高さより上だけを切る
import { bigTorii, gateSolids, hondo, hozomon, kaminarimon, pagoda } from './asakusa.js';
import { angelFountain, flatRing, flatiron, grandCentral, redSteps, spiralMuseum, stepSolids, timesArts, timesTower, washingtonArch } from './city.js';
import { chrysler, empire, oneWorld } from './gotham.js';
import { frontMarks } from './fronts.js';
import { rect } from './kit.js';
import { SPANS } from './span-list.js';
import { liberty } from './statue.js';
import { budokan, clockTower, diet, dietSolids, domeSolids, hachiko, stadium, stadiumSolids, stationSolids, tokyoDome, tokyoStation } from './tokyo.js';
import { skytree, tokyoTower, towerSolids, treeSolids } from './towers.js';

export const MARKS = {
  tokyo: [
    { id: 'tower', name: '東京タワー', at: [-416, 2152], yaw: -34, near: 620, cut: [{ x: -413, z: 2153, r: 24 }], make: tokyoTower, solids: towerSolids },
    { id: 'tree', name: 'スカイツリー', at: [5495.8, -3554.8], yaw: 6, near: 620, cut: [{ x: 5543, z: -3576, r: 60, trim: 46 }], make: skytree, solids: treeSolids },
    { id: 'kaminarimon', name: '雷門', at: [4198.1, -3676.6], yaw: -4.9, near: 150, seen: 900, cut: [{ x: 4198, z: -3677, r: 5 }], make: kaminarimon, solids: gateSolids(11.4, 5.2, 4.4, 6) },
    { id: 'hozomon', name: '宝蔵門', at: [4223.4, -3987.1], yaw: -5.9, near: 190, seen: 1500, cut: [{ x: 4223, z: -3987, r: 8 }], make: hozomon, solids: gateSolids(21, 8, 9, 9) },
    { id: 'hondo', name: '浅草寺の本堂', at: [4231.9, -4073.9], yaw: -5.6, near: 230, seen: 2600, cut: [{ x: 4231, z: -4068, r: 16, over: 20 }], make: hondo, solids: () => [[rect(47, 43), -3, 3], [rect(39, 34), 3, 13], ...Array.from({ length: 9 }, (_, k) => [rect(26, 0.44, 0, 21.4 + (9 - k) * 0.42), -2, 0.33 * (k + 1)])] },
    { id: 'pagoda', name: '五重塔', at: [4085, -4046], yaw: 11.9, near: 210, seen: 4000, cut: [{ x: 4085, z: -4046, r: 6 }], make: pagoda, solids: () => [[rect(17, 17), -3, 5], [rect(10.4, 10.4), 5, 40]] },
    { id: 'station', name: '東京駅', at: [1456.2, -374.2], yaw: -107.1, near: 330, seen: 3000, cut: [{ x: 1451, z: -362, r: 30, over: 30 }], make: tokyoStation, solids: stationSolids },
    { id: 'diet', name: '国会議事堂', at: [-462, 233], yaw: 106, near: 330, cut: [{ x: -462, z: 233, r: 95 }], make: diet, solids: dietSolids },
    { id: 'dome', name: '東京ドーム', at: [171.9, -3060.4], yaw: -5.6, near: 360, cut: [{ x: 173, z: -3057, r: 14 }, { x: 220, z: -3010, r: 10 }], make: tokyoDome, solids: domeSolids },
    { id: 'stadium', name: '国立競技場', at: [-3207, 20.8], yaw: 62.7, near: 420, cut: [{ x: -3200, z: 26, r: 30, over: 40 }], make: stadium, solids: stadiumSolids },
    { id: 'budokan', name: '日本武道館', at: [-14.8, -1709], yaw: -12.9, near: 300, cut: [{ x: -18, z: -1716, r: 18, over: 25 }], make: budokan, solids: () => [[[...Array.from({ length: 8 }, (_, i) => [Math.sin(((i + 0.5) * Math.PI) / 4) * 47, -Math.cos(((i + 0.5) * Math.PI) / 4) * 47]).flat()], -4, 14]] },
    { id: 'clock', name: '銀座の時計塔', at: [1362.4, 717.6], yaw: 96, near: 170, seen: 900, cut: [{ x: 1363, z: 708, r: 6, trim: 33 }], make: clockTower },
    { id: 'torii', name: '明治神宮の大鳥居', at: [-4446, 1012], yaw: 55, near: 170, seen: 800, make: bigTorii, solids: () => [-4.8, 4.8].map((x) => [rect(1.3, 1.3, x), -1, 9]) },
    { id: 'hachi', name: 'ハチ公', at: [-4447, 2092], yaw: -50, near: 130, tiny: 1, make: hachiko, solids: () => [[rect(2.2, 1.9), -0.5, 0.36], [rect(1.5, 1.15), 0, 2.6]] },
    ...SPANS.tokyo, ...frontMarks('tokyo'),
  ],
  newyork: [
    { id: 'liberty', name: '自由の女神', at: [-5574, 10355], yaw: 33, near: 420, cut: [{ x: -5574, z: 10355, r: 22 }], make: liberty, solids: () => [[rect(76, 76), -3, 10], [rect(27.4, 27.4), 10, 14.4], [rect(21, 21), 14.4, 18.4], [rect(18, 18), 18.4, 47], [rect(10, 10), 47, 80]] },
    { id: 'empire', name: 'エンパイア・ステート・ビル', at: [-605.4, 3784.5], yaw: -29.3, near: 420, cut: [{ x: -605, z: 3784.5, r: 8, over: 256 }], make: empire, solids: () => [[rect(50, 36), 250, 320], [rect(12, 12), 330, 381]] },
    { id: 'chrysler', name: 'クライスラー・ビル', at: [267.4, 3431.2], yaw: -28.6, near: 420, cut: [{ x: 267.4, z: 3431.2, r: 26, over: 199.3 }], make: chrysler, solids: () => [[rect(22, 22), 199, 250]] },
    { id: 'wtc', name: 'ワン・ワールド・トレード・センター', at: [-2928.1, 7717.8], yaw: 62.7, near: 420, cut: [{ x: -2928, z: 7718, r: 48, over: 30 }], make: oneWorld, solids: () => [[rect(65, 65), -4, 130], [rect(50, 50), 130, 417]] },
    { id: 'flatiron', name: 'フラットアイアン・ビル', at: [-945, 4597], yaw: 0, near: 260, cut: [{ x: -941, z: 4604, r: 9, over: 60 }], make: flatiron, solids: () => [[flatRing, -4, 86.4]] },
    { id: 'gct', name: 'グランドセントラル駅', at: [102.8, 3314.5], yaw: -29.1, near: 260, seen: 1500, cut: [{ x: 92, z: 3319, r: 22 }], make: grandCentral, solids: () => [[rect(116, 104, 0, -1), -4, 29]] },
    { id: 'times', name: 'タイムズスクエアの塔', at: [-672.2, 2909.4], yaw: -29.2, near: 260, seen: 2500, cut: [{ x: -673, z: 2909, r: 7, over: 60 }], make: timesTower, arts: timesArts, solids: () => [[[-6, -12, 0, -12, 6, 11, -6, 12], -4, 110]] },
    { id: 'steps', name: '赤い大階段', at: [-548, 2618], yaw: -29.2, near: 220, tiny: 1, make: redSteps, solids: stepSolids },
    { id: 'arch', name: 'ワシントン・スクエアの門', at: [-1570.3, 5693], yaw: -32.8, near: 220, seen: 1200, cut: [{ x: -1570, z: 5693, r: 6 }], make: washingtonArch, solids: () => [[rect(4.9, 7.1, -6.65), -2, 18], [rect(4.9, 7.1, 6.65), -2, 18], [rect(18, 7), 14.6, 22]] },
    { id: 'museum', name: 'らせんの美術館', at: [1655.7, -55.8], yaw: -119, near: 240, seen: 1200, cut: [{ x: 1648, z: -49, r: 16, over: 20 }], make: spiralMuseum, solids: () => [[rect(58, 24, 6, 2), 4.4, 9.8], [rect(52, 20, 6, 1), -3, 4.4], [rect(38, 13, 6, -14), -3, 40], [rect(22, 22, 17, 3), 9, 28]] },
    { id: 'angel', name: 'ベセスダの噴水', at: [646.5, 908], yaw: 151, near: 300, tiny: 1, make: angelFountain, solids: () => [[Array.from({ length: 12 }, (_, i) => [Math.sin((i * Math.PI) / 6) * 14.6, -Math.cos((i * Math.PI) / 6) * 14.6]).flat(), -2, 0.7], [rect(3, 3), 0, 9]] },
    ...SPANS.newyork, ...frontMarks('newyork'),
  ],
};
