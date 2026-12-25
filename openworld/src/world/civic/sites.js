// 公共の建物の表（純データ）: 名前・開いている時間・建てる場所・入口。名前は全部この世界の架空のもの
import { ALWAYS } from '../always.js';
import { lotOf as jpLot } from '../jp/plan.js';
import { lotOf as usLot } from '../us/plan.js';
import { quarters } from '../shop/lots.js';
import { realDoors } from '../real/doors.js';

// n = 看板の番号（civic/art.js の xn◯）。room = 中に入れる間取り（civic/plans.js）。hours = 開く時・閉まる時
export const CIVIC = {
  koban: { n: 0, name: 'さくら通り交番', en: 'KOBAN', room: 'koban', hours: [0, 24], hi: 'こんにちは。どうしましたか？' },
  police: { n: 6, name: 'サンタルナ警察 中央分署', en: 'POLICE', room: 'police', hours: [0, 24], hi: 'やあ。何か困った事でも？' },
  post: { n: 1, name: '星渡中央郵便局', en: 'POST OFFICE', room: 'post', hours: [9, 19], hi: 'こんにちは。お手紙ですか、お荷物ですか？' },
  uspost: { n: 7, name: 'サンタルナ郵便局', en: 'POST OFFICE', room: 'post', hours: [9, 19], hi: 'Next, please! お手紙ですか？' },
  hosp: { n: 2, name: '星渡中央病院', en: 'HOSPITAL', room: 'hosp', hours: [0, 24], hi: 'こちらは総合受付です。お加減は、いかがですか？' },
  ushosp: { n: 8, name: 'ルナ総合病院', en: 'LUNA GENERAL', room: 'hosp', hours: [0, 24], hi: 'こんにちは。診察なら、すぐにできますよ。' },
  fire: { n: 3, name: '星渡消防署' }, usfire: { n: 9, name: '消防署 No.7' }, hall: { n: 4, name: '星渡市役所' }, lib: { n: 5, name: '市立図書館' }, uslib: { n: 10, name: '市立図書館' }, plaza: { name: '小さな広場' }, work: { name: '工事中' },
};
/** 日本: マス (a, b) → [建物, 向き]。アメリカ: 街区 (i, j) → 4 つの土地 */
export const CIVIC_SITES = {
  jp: { '1,-1': ['koban', 0], '-2,-1': ['post', 0], '-6,-1': ['fire', 0], '-6,0': ['hosp', 2], '7,-1': ['lib', 0], '7,0': ['hall', 2], '18,4': ['koban', 2], '-18,-3': ['koban', 0], '11,-1': ['plaza', 0], '-4,3': ['plaza', 0], '-9,0': ['work', 2], '7,5': ['work', 0] },
  us: { '-1,1': ['police', 'uspost', 'usfire', 'ushosp'], '-3,1': ['uslib', 'plaza', 'work', null] },
};
/** その土地に建てる公共の建物 */
export const civicAt = (land, a, b) => { const q = CIVIC_SITES[land][a + ',' + b]; return q ? (land === 'jp' ? q[0] : q) : null; };
/** 日本の土地の向き（決まっていなければ null） */
export const civicDir = (a, b) => CIVIC_SITES.jp[a + ',' + b]?.[1] ?? null;
export const civicOpen = (id, h) => { if (ALWAYS.on) return true; const [a, b] = CIVIC[id].hours || [0, 0]; return h >= a && h < b; };
const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]], front = ([x0, x1, z0, z1], dir, out) => { const [vx, vz] = VEC[dir]; return { x: (x0 + x1) / 2 + vx * ((x1 - x0) / 2 + out), z: (z0 + z1) / 2 + vz * ((z1 - z0) / 2 + out), yaw: Math.atan2(vx, vz), dir }; };
let memo = {};
/** 入口の前の点 [{ id, x, z, yaw = 建物を背にした向き }]。中に入れない建物も入る（地図の印） */
export function civicDoors(land) {
  if (memo[land]) return memo[land]; if (!CIVIC_SITES[land]) return (memo[land] = realDoors(land, 'civic')); const out = []; for (const [k, v] of Object.entries(CIVIC_SITES[land])) { const [a, b] = k.split(',').map(Number); if (land === 'jp') out.push({ id: v[0], ...front(jpLot(a, b).r, v[1], 0.5) }); else quarters(usLot(a, b).r).forEach(([r, dir], i) => { if (v[i]) out.push({ id: v[i], ...front(r, dir, 0.6) }); }); } return (memo[land] = out);
}
/** いちばん近い、その種類の建物の入口 */
export const nearCivic = (land, ids, x, z) => civicDoors(land).filter((d) => ids.includes(d.id)).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0] || null;
