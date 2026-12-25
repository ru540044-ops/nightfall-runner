// 中に入れる店の表（純データ）: 会社・紙袋の色・建てる場所・入口。会社名と商品名は、全部この世界の架空のもの
import { BACK, HALF, lotOf as jpLot } from '../jp/plan.js';
import { lotOf as usLot } from '../us/plan.js';
import { funAt } from '../fun/sites.js';
import { civicAt } from '../civic/sites.js';
import { realDoors } from '../real/doors.js';
import { quarters } from './lots.js';

// rank: 'lux' 高級・'norm' ふつう・'low' 手ごろ・'tech' 端末。bag = 紙袋 [紙の色, 印の色, ひもの色, 0 紙・1 つやのある紙・2 茶色い紙]
export const BRANDS = {
  orca: { n: 0, name: 'オルカ・ストア', en: 'ORCA', rank: 'tech', bag: [0xf4f5f6, 0x8a9096, 0xd8dadc, 1], hi: 'いらっしゃいませ。どれでも、さわって試せます。' },
  aurelle: { n: 1, name: 'メゾン・オレル', en: 'MAISON AURELLE', rank: 'lux', bag: [0x4a2c1a, 0xd9ad5c, 0xd9ad5c, 1], hi: 'ようこそ、メゾン・オレルへ。どうぞ、ごゆっくり。' },
  helvion: { n: 2, name: 'ヘルヴィオン', en: 'HELVION', rank: 'lux', bag: [0x14284a, 0xdcc48a, 0xdcc48a, 1], hi: 'お待ちしておりました。時計は、すべて手作りです。' },
  celiane: { n: 3, name: 'セリアーヌ', en: 'Céliane', rank: 'lux', bag: [0x101012, 0xf4f2ec, 0xf4f2ec, 1], hi: 'ボンジュール。新しい香りが届いています。' },
  serra: { n: 4, name: 'ヴィットリオ・セラ', en: 'VITTORIO SERRA', rank: 'lux', bag: [0x5a1626, 0xf0dfc0, 0xf0dfc0, 1], hi: 'ようこそ。革は、使うほど美しくなります。' },
  kinari: { n: 5, name: 'キナリ', en: 'KINARI', rank: 'norm', wear: 1, bag: [0xf6f2e8, 0x2f4a7a, 0xb8a888, 0], hi: 'いらっしゃいませ。毎日の服、そろっています。' },
  patto: { n: 6, name: 'パット', en: 'PATTO!', rank: 'low', wear: 1, bag: [0xb98c58, 0xf2c417, 0x8a6236, 2], hi: 'いらっしゃいませー！ 全品、お買い得です！' },
};
export const BRAND_IDS = Object.keys(BRANDS);
/** 日本: マス (a, b) → 店。アメリカ: 街区 (i, j) → 4 つの土地の店 */
export const SITES = { jp: { '2,0': 'orca', '3,-1': 'helvion', '4,-1': 'aurelle', '5,-1': 'celiane', '6,-1': 'serra', '5,0': 'kinari', '6,0': 'patto' }, us: { '1,0': ['aurelle', 'orca', 'celiane', 'helvion'], '2,0': ['serra', 'kinari', 'patto', null] } };
/** その土地に建てる、決まった店（ブランドの店・遊び場・公共の建物） */
export const siteAt = (land, a, b) => SITES[land][a + ',' + b] || funAt(land, a, b) || civicAt(land, a, b);
const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]], front = ([x0, x1, z0, z1], dir, out) => { const [vx, vz] = VEC[dir]; return { x: (x0 + x1) / 2 + vx * ((x1 - x0) / 2 + out), z: (z0 + z1) / 2 + vz * ((z1 - z0) / 2 + out), yaw: Math.atan2(vx, vz), dir }; };
/** 入口の前の点。{ id, x, z, yaw = 店を背にした向き } */
export function brandDoors(land) {
  if (!SITES[land]) return realDoors(land, 'shop').map((d) => ({ ...d, name: `${BRANDS[d.id].name} ${d.name}` })); const out = []; for (const [k, v] of Object.entries(SITES[land])) { const [a, b] = k.split(',').map(Number); if (land === 'jp') out.push({ id: v, ...front(jpLot(a, b).r, b < 0 ? 0 : 2, 0.5) }); else quarters(usLot(a, b).r).forEach(([r, dir], i) => { if (v[i]) out.push({ id: v[i], ...front(r, dir, 0.6) }); }); } void BACK; void HALF; return out;
}
