// 遊び場の表（純データ）: 名前・開いている時間・建てる場所・入口。名前は全部この世界の架空のもの
import { ALWAYS } from '../always.js';
import { lotOf as jpLot } from '../jp/plan.js';
import { lotOf as usLot } from '../us/plan.js';
import { quarters } from '../shop/lots.js';
import { realDoors } from '../real/doors.js';
import { AQUA } from './aqua-at.js';
import { AQUA_US } from './aqua-us.js';

// n = 看板の番号（art.js）。hours = 開く時・閉まる時（24 をこえたら、次の日の朝まで）
export const FUN = {
  bowl: { n: 0, name: 'スターボウル', en: 'STAR BOWL', hours: [10, 26], hi: 'いらっしゃいませ！ ボウリング、ダーツ、ビリヤードがあります。' },
  cinema: { n: 1, name: 'シネマ銀河', en: 'CINEMA GINGA', hours: [9, 25], hi: 'いらっしゃいませ。上映中の映画は、3 本です。' },
  bat: { n: 2, name: 'かっとばしセンター', en: 'BATTING CAGE', hours: [10, 24], hi: 'いらっしゃい！ 80 キロから 160 キロまで、選べるよ。' },
  /** 片方の国だけにある所 */ casino: { n: 4, name: 'カジノ・ネオンメサ', en: 'CASINO NEON MESA', hours: [0, 24], hi: 'ようこそ。スロット、ブラックジャック、ルーレットがございます。' },
  aqua: { n: 5, name: '星渡アクアリウム', en: 'HOSHIWATARI AQUARIUM', hours: [9, 21], hi: 'ようこそ、海の中へ。大水そうは、まっすぐ奥です。' },
  live: { n: 3, name: 'ライブハウス 月光', en: 'LIVE HOUSE GEKKO', hours: [16, 28], hi: 'ようこそ、月光へ。今夜も、熱いですよ。' },
};
/** 両方の国にある遊び場 */
export const FUN_IDS = ['bowl', 'cinema', 'bat', 'live'];
/** アメリカのカジノ街: 看板 b12〜b19 の建物すべてに入れる。看板の前から、奥へ 11 m の所が扉 */
export const CASINO_NAMES = ['ザ・ファラオ', 'スター・ニードル', 'キングスゲート', 'ラバ・ラグーン', 'ジ・オーブ', 'クレセント', 'ゴールド・ラッシュ', 'ベラ・ラグーナ'];
export const casinoOf = (s) => { const n = s[0][0] === 'b' ? +s[0].slice(1) - 12 : -1; return n >= 0 && n < 8 && s[2] < 12 ? { id: 'casino', name: CASINO_NAMES[n], x: s[1] - Math.sin(s[6]) * 11.2, z: s[3] - Math.cos(s[6]) * 11.2, yaw: s[6] } : null; };
/** 日本: マス (a, b) → 遊び場。アメリカ: 街区 (i, j) → 4 つの土地 */
export const FUN_SITES = { jp: { '-3,-1': 'bowl', '-4,-1': 'cinema', '-5,-1': 'live', '-3,0': 'bat' }, us: { '0,1': ['bowl', 'cinema', 'live', 'bat'] } };
export const funAt = (land, a, b) => FUN_SITES[land][a + ',' + b] || null;
export const funOpen = (id, h) => { if (ALWAYS.on) return true; const [a, b] = FUN[id].hours; return (h >= a && h < b) || h + 24 < b; };
const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]], front = ([x0, x1, z0, z1], dir, out) => { const [vx, vz] = VEC[dir]; return { x: (x0 + x1) / 2 + vx * ((x1 - x0) / 2 + out), z: (z0 + z1) / 2 + vz * ((z1 - z0) / 2 + out), yaw: Math.atan2(vx, vz), dir }; };
/** 入口の前の点。{ id, x, z, yaw = 建物を背にした向き } */
export function funDoors(land) {
  if (!FUN_SITES[land]) return realDoors(land, 'fun'); const out = []; for (const [k, v] of Object.entries(FUN_SITES[land])) { const [a, b] = k.split(',').map(Number); if (land === 'jp') out.push({ id: v, ...front(jpLot(a, b).r, b < 0 ? 0 : 2, 0.5) }); else quarters(usLot(a, b).r).forEach(([r, dir], i) => { if (v[i]) out.push({ id: v[i], ...front(r, dir, 0.6) }); }); } if (land === 'jp') out.push({ id: 'aqua', x: AQUA.x, z: AQUA.z + AQUA.d / 2 + 0.9, yaw: 0 }); else out.push({ id: 'aqua', name: 'ルナ・ベイ水族館', en: 'LUNA BAY AQUARIUM', x: AQUA_US.x, z: AQUA_US.z + AQUA_US.d / 2 + 0.9, yaw: 0 }); return out;
}
