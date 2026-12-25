// 大きな橋の表（純データ）。deck = 路面の高さ [橋にそった位置, 海からの高さ]（tools/city のデータから写した）
import { rect } from './kit.js';
import { suspension, truss } from './spans.js';

const span = (id, name, at, yaw, m, make = suspension) => ({ id, name, at, yaw, abs: 1, near: 700, make, ...m, solids: m.kind ? () => m.towers.flatMap((x) => [-1, 1].map((s) => [rect(11, 9, x, s * (m.half + 1.8)), -6, m.top])) : null });
export const SPANS = {
  tokyo: [span('rainbow', 'レインボーブリッジ', [1244.7, 4616.6], -21, { deck: [[-415, 42], [415, 45]], half: 15, cables: [-15.4, 15.4], towers: [-285, 285], ends: [-400, 400], top: 124, kind: 'white', c: 0xeef1f2, cable: 0xe6eaec, low: 3 })],
  newyork: [
    span('brooklyn', 'ブルックリン橋', [-1506, 8530], -46.3, { deck: [[-543, 20], [-340, 36], [204, 37.2], [340, 31], [543, 25]], half: 14.8, cables: [-13.6, -0.8, 1.2, 14.4], towers: [-243.5, 243.5], ends: [-527, 527], top: 85, pylon: 12, stone: 1, c: 0xb9a98e, cable: 0xa8a08e, bulb: 0xfff0d0, glow: 0xffe8c8 }),
    span('manhattan', 'マンハッタン橋', [-1009.5, 8388.5], -67.2, { deck: [[-463, 37.4], [463, 40.9]], half: 18, cables: [-17.6, -6, 6, 18.2], towers: [-223, 223], ends: [-444, 444], top: 104, c: 0x5c7486, cable: 0x5c7486, bulb: 0xe6f0ff }),
    span('williamsburg', 'ウィリアムズバーグ橋', [534, 7654], -21.7, { deck: [[-446, 37.9], [446, 37]], half: 20.5, cables: [-20, 20.6], towers: [-243.6, 243.6], ends: [-425, 425], top: 96, bare: 1, c: 0x6d7a84, cable: 0x7a868e }),
    span('gwb', 'ジョージ・ワシントン橋', [2152, -7679], -15.1, { deck: [[-659, 71], [-283, 82], [0, 76], [377, 66], [659, 56]], half: 18.5, cables: [-12, 27.6], towers: [-533.5, 533.5], ends: [-720, 731], top: 186, kind: 'lattice', c: 0x98a2a8, cable: 0xa2acb2, low: 6 }),
    span('triborough', 'トライボロー橋', [4373, 314], -59.8, { deck: [[-431, 26.4], [431, 30]], half: 14, cables: [-14.6, 14.6], towers: [-210.5, 210.5], ends: [-425, 425], top: 97, c: 0x5c7486, cable: 0x7a8a96 }),
    span('queensboro', 'クイーンズボロ橋', [2005.5, 2834.5], -29.7, { deck: [[-587, 29.8], [-293, 35], [293, 31.2], [587, 28]], half: 17.4, towers: [-427, -65, 125, 427], ends: [-570, 570], top: 110, c: 0x7a746a }, truss),
  ],
};
