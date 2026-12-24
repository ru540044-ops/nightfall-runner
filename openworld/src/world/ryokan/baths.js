// お風呂の間取り（純ロジック）: 旅館の内湯・露天風呂、街の銭湯。貸し切りなので、人は出さない（folk を持たない）
import { INNS } from './plans.js';

const S = 0, E = Math.PI / 2, N = Math.PI, W = -Math.PI / 2;
/** 内湯: 大きな窓の前の湯ぶね・洗い場・サウナ・水風呂・ととのいいす。左の戸から露天へ */
function uchi(k) {
  const I = INNS[k], big = k === 1 ? 1.2 : k === 2 ? 0.9 : 1, w = 10 * big, d = 8, tub = 4.6 * big, tx = 0.7 + tub / 2, water = [0x86b8a4, 0x9cc0b8, 0xb4b88a][k], wood = k === 1 ? { c: 0x7c7a74, lay: 'granite' } : { c: 0xd8b47c, lay: 'oak' }, sx = w - 1.5;
  return { w, d, h: 3.3, shop: 1, view: 5, tone: { ...I.tone, wall: k === 1 ? 0x9a9488 : 0xb08c5e, wl: k === 1 ? 'ishi' : 'ita', cl: 'ita', floor: 0x6e6c66 }, door: [w * 0.52, d - 0.7, N],
    walls: [[0, 0, w, 0, ['w', tx, tub - 0.1, 0.7, 2.8]], [0, 0, 0, d, ['d', 6.3, 1.1, 0, 2.06]], [w, 0, w, d], [0, d, w, d, ['d', w * 0.52, 1.1]], [w - 3, 0, w - 3, 3.1, { c: 0xc89a62, l: 'ita' }, ['d', 2.35, 0.8]], [w - 3, 3.1, w, 3.1, { c: 0xc89a62, l: 'ita' }]],
    floors: [[0, w, 0, d, 'ishidatami', 0x7c7a74], [w - 3, w, 0, 3.1, 'floor', 0xc89a62]],
    items: [['yubune', tx, 2, S, { w: tub, d: 2.7, water, ...wood }], ['sbench', sx, 0.75, S, { w: 2.7 }], ['stove', w - 0.62, 2.45, W], ['yubune', w - 1.25, 4.3, S, { w: 2, d: 1.5, h: 0.62, water: 0x4a8ab0, c: 0x8a8f92, lay: 'granite', spout: 0 }], ['arai', w - 0.12, 5.95, W], ['arai', w - 0.12, 7.0, W], ['arai', w * 0.8, d - 0.12, N], ['okes', 0.9, d - 0.45, S], ['totonoi', 3, 5.6, N], ['totonoi', 4.1, 5.6, N], ['nophoto', w * 0.52 + 1.0, d - 0.12, N, {}, 1.3], ['andon', 0.4, 3.75, S, { h: 0.7 }], ['take', 0.4, 0.35, S, { n: 0 }], ['beam', w / 2, 3.7, S, { w, y: 2.98, t: 0.22 }]],
    spots: [['yu', tx, 3.75, 'お湯に入る'], ['sauna', w - 3.5, 2.35, 'サウナに入る'], ['mizu', w - 2.7, 4.6, '水風呂に入る'], ['rest', 3.55, 6.6, 'いすで、ひと休み'], ['wash', w - 1.15, 6.5, '体を洗う'], ['roten', 0.8, 6.3, '露天風呂へ']],
    /** つかる所 [x, z, 向き, 目の高さ] */ sit: { yu: [tx, 2.55, N, 0.82], sauna: [sx, 0.95, S, 1.24], mizu: [w - 1.25, 4.4, W, 0.98], rest: [3, 5.45, N, 0.98], wash: [w - 0.95, 6.0, E, 0.86] },
    steam: [[tx, 0.75, 1.5, 2.6], [tx - 1.4, 0.7, 2.3, 2.2], [tx + 1.4, 0.7, 2.2, 2.2], [tx, 1.5, 2, 3], [tx + 0.8, 1.9, 1.2, 2.6], [tx - 0.9, 2.2, 1.8, 2.8], [w * 0.5, 2.4, 4.6, 3], [2.4, 2.4, 4.8, 3]],
    bulbs: [[tx, 2.7, 2.6, 2.5], [w * 0.55, 2.8, 5.4, 2.1], [sx, 1.9, 1.7, 1.1], [w - 1.4, 2.7, 5.2, 1.5], [2, 2.7, 6.2, 1.4], [w - 0.7, 0.5, 2.4, 0.4, 1]] };
}
/** 露天風呂: 岩風呂・あずまや・竹・もみじ・灯ろう。へいの上は、本物の外の景色 */
function roten(k) {
  const I = INNS[k], w = k === 1 ? 14 : 12, d = 10.5, px = w * 0.5, pw = k === 1 ? 7 : 5.8, water = [0x3f6e60, 0x4a7674, 0x6e7448][k], F = { c: 0x7a5a38, l: 'ita' };
  return { w, d, h: 9, open: 1, view: 12, tone: { ...I.tone, wall: 0x8a6a48, wl: 'ita' }, door: [w - 1.0, d - 0.9, N],
    walls: [[0, 0, w, 0, F, ['o', w / 2, w + 0.3, 1.25]], [0, 0, 0, d, F, ['o', d / 2, d + 0.3, 1.6]], [w, 0, w, d, F, ['o', d / 2, d + 0.3, 1.9]], [0, d, w, d, F, ['o', w / 2, w + 0.3, 2.4]]],
    floors: [[0, w, 0, d, 'jari', 0x6e6a60], [px - pw / 2 - 0.7, px + pw / 2 + 0.7, 6.4, 8, 'ishidatami', 0x8f8c84], [w - 2.6, w, 6.4, d, 'ishidatami', 0x8f8c84], [0, w, 0, 1.4, 'kusa', 0x5f7038]],
    items: [['iwaburo', px, 4, S, { w: pw, d: 3.8, water }], ['azumaya', px + pw * 0.2, 4.3, S, { w: pw * 0.62, d: 4.7, h: 2.5 }], ['take', 0.9, 0.7, S, { n: 13, w: 1.9, h: 5.4 }], ['take', w - 0.95, 0.65, S, { n: 13, w: 1.9, h: 5.2 }], ['take', 0.75, d - 2.2, E, { n: 9, w: 1.5, h: 4.6 }], ['take', 0.7, 7.4, E, { n: 7, w: 1.8, h: 4 }], ['momiji', 1.5, 3.6, S, { h: 3.4 }], ['momiji', w - 0.9, 3.3, S, { h: 2.9, c: k === 2 ? 0x6a9a3a : 0xb83a1e }], ['ishidoro', px - pw / 2 - 0.9, 2.2, S], ['ishidoro', w - 0.7, 5.7, S], ['ishidoro', 1.6, d - 0.8, S], ['totonoi', 3.1, 8.3, N, { c: 0x9a7a50 }], ['totonoi', 4.2, 8.3, N, { c: 0x9a7a50 }], ['okes', w - 3.6, 8.9, S], ['nophoto', w - 2.2, d - 0.12, N, {}, 1.3], ['andon', w - 1.9, d - 0.45, S, { h: 0.7 }]],
    spots: [['yu', px + 0.4, 6.75, '露天風呂に入る'], ['rest', 3.65, 9.2, 'いすで、ひと休み'], ['uchi', w - 1.0, d - 0.9, '中のお風呂へもどる']], sit: { yu: [px + 0.2, 4.9, N, 0.8], rest: [3.1, 8.15, N, 0.98] },
    steam: [[px, 0.8, 3.4, 3], [px - 1.8, 0.7, 4.2, 2.6], [px + 1.8, 0.7, 4, 2.6], [px, 1.7, 2.6, 3.4], [px - 1.2, 2.4, 3.2, 3.2], [px + 1.4, 2.8, 2.9, 3.4], [px, 3.6, 3, 4]],
    bulbs: [[px + pw * 0.2, 2.0, 4.3, 2.6], [px - pw / 2 - 0.9, 0.95, 2.3, 1.3, 1], [w - 0.7, 0.95, 5.8, 1.2, 1], [1.6, 0.95, d - 0.8, 1, 1], [w - 1.9, 0.6, d - 0.5, 1, 1], [px - 1.4, 0.6, 1.4, 1.1, 1], [px, 2.2, 8.6, 1.1]] };
}
/** 街の銭湯の浴室: 富士山の絵・湯ぶね 2 つ・洗い場 */
const sento = () => ({ w: 10, d: 9, h: 4.8, shop: 1, view: 6, tone: { a: 0x2f6a8a, b: 0xe8e4d8, wood: 0xb08a5e, wall: 0xf0f4f2, cab: 0xf0f0ea, top: 0xd8dcd8, tile: 0xffffff, rug: 0x8a9aa0, curtain: 0xffffff, dark: 0x4a5a60, ceil: 0xf2f5f4, floor: 0xb8d0d4, bath: 0xb8d0d4, wl: 'tile', cl: 'flat', metal: 0xa8b0b2 }, door: [5, 8.3, N],
  walls: [[0, 0, 10, 0], [0, 0, 0, 9, ['w', 4.5, 7, 3.4, 4.4]], [10, 0, 10, 9, ['w', 4.5, 7, 3.4, 4.4]], [0, 9, 10, 9, ['d', 5, 1.3]]], floors: [[0, 10, 0, 9, 'tile', 0xa8c4ca]],
  items: [['fuji', 5, 0.14, S, { w: 9.2, h: 2.9 }, 1.25], ['yubune', 3.3, 1.75, S, { w: 5.6, d: 2.7, h: 0.5, c: 0xdce8e8, lay: 'tile', water: 0x6ac0cc }], ['yubune', 8.1, 1.75, S, { w: 2.9, d: 2.7, h: 0.5, c: 0xdce8e8, lay: 'tile', water: 0x8ab46a, spout: 0 }], ...[4.7, 5.8, 6.9].flatMap((z) => [['arai', 0.12, z, E, { c: 0xdce8e8, lay: 'tile' }], ['arai', 9.88, z, W, { c: 0xdce8e8, lay: 'tile' }]]), ...[4.9, 6].flatMap((z) => [['arai', 5.06, z, E, { c: 0xdce8e8, lay: 'tile' }], ['arai', 4.94, z, W, { c: 0xdce8e8, lay: 'tile' }]]), ['okes', 1.2, 8.5, S], ['okes', 8.8, 8.5, S], ['nophoto', 6.3, 8.88, N, {}, 1.4]],
  spots: [['yu', 3.3, 3.55, '大きな湯ぶねに入る'], ['herb', 8.1, 3.55, 'くすり湯に入る'], ['wash', 1.3, 5.8, '体を洗う'], ['wash', 8.7, 5.8, '体を洗う']], sit: { yu: [3.3, 2.3, S, 0.86], herb: [8.1, 2.3, S, 0.86], wash: [0.95, 5.8, W, 0.86] },
  steam: [[2, 0.9, 1.6, 2.6], [4.4, 0.9, 1.8, 2.6], [8, 0.9, 1.7, 2.6], [3, 2.2, 1.9, 3.4], [7, 2.6, 2.2, 3.6], [5, 3.4, 4, 4]], bulbs: [[2.6, 4.3, 2.4, 3], [7.4, 4.3, 2.4, 3], [2.6, 4.3, 6.4, 3], [7.4, 4.3, 6.4, 3]] });
/** kind = 'uchi'・'roten'・'sento'、k = 宿の番号 */
export const bathPlan = (kind, k = 0) => (kind === 'sento' ? sento() : kind === 'roten' ? roten(k) : uchi(k));
