// 遊び場の表（純データ）: 名前・開いている時間・建てる場所・入口。名前は全部この世界の架空のもの
import { lotOf as jpLot } from '../jp/plan.js';
import { lotOf as usLot } from '../us/plan.js';
import { quarters } from '../shop/lots.js';

// n = 看板の番号（art.js）。hours = 開く時・閉まる時（24 をこえたら、次の日の朝まで）
export const FUN = {
  bowl: { n: 0, name: 'スターボウル', en: 'STAR BOWL', hours: [10, 26], hi: 'いらっしゃいませ！ ボウリング、ダーツ、ビリヤードがあります。' },
  cinema: { n: 1, name: 'シネマ銀河', en: 'CINEMA GINGA', hours: [9, 25], hi: 'いらっしゃいませ。上映中の映画は、3 本です。' },
  bat: { n: 2, name: 'かっとばしセンター', en: 'BATTING CAGE', hours: [10, 24], hi: 'いらっしゃい！ 80 キロから 160 キロまで、選べるよ。' },
  live: { n: 3, name: 'ライブハウス 月光', en: 'LIVE HOUSE GEKKO', hours: [16, 28], hi: 'ようこそ、月光へ。今夜も、熱いですよ。' },
};
export const FUN_IDS = Object.keys(FUN);
/** 日本: マス (a, b) → 遊び場。アメリカ: 街区 (i, j) → 4 つの土地 */
export const FUN_SITES = { jp: { '-3,-1': 'bowl', '-4,-1': 'cinema', '-5,-1': 'live', '-3,0': 'bat' }, us: { '0,1': ['bowl', 'cinema', 'live', 'bat'] } };
export const funAt = (land, a, b) => FUN_SITES[land][a + ',' + b] || null;
export const funOpen = (id, h) => { const [a, b] = FUN[id].hours; return (h >= a && h < b) || h + 24 < b; };
const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]], front = ([x0, x1, z0, z1], dir, out) => { const [vx, vz] = VEC[dir]; return { x: (x0 + x1) / 2 + vx * ((x1 - x0) / 2 + out), z: (z0 + z1) / 2 + vz * ((z1 - z0) / 2 + out), yaw: Math.atan2(vx, vz), dir }; };
/** 入口の前の点。{ id, x, z, yaw = 建物を背にした向き } */
export function funDoors(land) {
  const out = []; for (const [k, v] of Object.entries(FUN_SITES[land])) { const [a, b] = k.split(',').map(Number); if (land === 'jp') out.push({ id: v, ...front(jpLot(a, b).r, b < 0 ? 0 : 2, 0.5) }); else quarters(usLot(a, b).r).forEach(([r, dir], i) => { if (v[i]) out.push({ id: v[i], ...front(r, dir, 0.6) }); }); } return out;
}
