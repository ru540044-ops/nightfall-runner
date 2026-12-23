// 人気の決まり（純ロジック）: 写真の点数・いいねの伸び・フォロワー・お店からの依頼
import { BRANDS, BRAND_IDS } from '../world/shop/brands.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** 写真の点数 0..100。cam 電話のカメラ 1..5、chic おしゃれ度、night 夜、self 自撮り、fresh 新しい場所、hour 時刻 */
export function scoreOf({ cam = 1, chic = 0, night = 0, self = 0, fresh = 1, hour = 12, kind = 'city' }) {
  let s = 18 + cam * 9; s -= night > 0.4 ? (5 - cam) * 5 : 0; s += self ? 6 + chic * 0.22 : chic * 0.06; s += fresh ? 10 : -6; if (hour > 16.3 && hour < 18.8) s += 9; if (hour > 5 && hour < 6.8) s += 6; if (kind === 'plane') s += 8; if (kind === 'food') s += 4; return Math.round(clamp(s, 4, 100));
}
/** 見てもらいやすい時間: 朝・昼休み・夜が多い */
export const prime = (h) => 0.55 + 0.45 * Math.max(Math.exp(-((h - 7.8) ** 2) / 1.6), Math.exp(-((h - 12.4) ** 2) / 1.2), Math.exp(-((h - 21) ** 2) / 6));
/** この投稿が、さいごにもらういいねの数。luck 0..1（0.94 より上は、急に広まる） */
export function likesFor(fans, score, hour, friends = 0, luck = 0.5) { const q = (score / 100) ** 1.4, core = fans * (0.05 + 0.13 * q), find = 5 + 70 * q * (0.4 + luck), boom = luck > 0.94 ? 1 + ((luck - 0.94) / 0.06) * 14 * q : 1; return Math.round((core + find) * prime(hour) * boom + friends * 1.6 + 1); }
/** t 時間後に、何割まで伸びたか */
export const grown = (t) => 1 - Math.exp(-Math.max(0, t) / 2.6);
/** いいねの数から、増えるフォロワー */
export const fansFrom = (likes, score) => likes * (0.035 + 0.09 * (score / 100) ** 2);
/** 数の書き方: 1,234 → 1,234 ／ 12,300 → 1.2万 */
export function many(n) { n = Math.floor(n); return n < 10000 ? n.toLocaleString('ja-JP') : n < 1e6 ? (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万' : Math.round(n / 1e4).toLocaleString('ja-JP') + '万'; }
export const agoOf = (h) => (h < 1 / 30 ? 'たった今' : h < 1 ? Math.max(1, Math.round(h * 60)) + ' 分前' : h < 24 ? Math.floor(h) + ' 時間前' : Math.floor(h / 24) + ' 日前');
/** 段階。みんなに知られていく */
export const LEVELS = [[0, 'はじめたばかり'], [100, '友だちの間で人気'], [1000, '街で話題'], [10000, '有名人'], [100000, 'スター'], [1000000, '世界のスター']];
export const levelOf = (fans) => LEVELS.reduce((a, l) => (fans >= l[0] ? l : a))[1];
const NEED = { low: 200, norm: 500, tech: 3000, lux: 10000 };
/** お店からの依頼。フォロワーが多いほど、高い店から来る */
export function dealFor(fans, rnd = Math.random) { const L = BRAND_IDS.filter((k) => fans >= NEED[BRANDS[k].rank]); if (!L.length) return null; const k = L[Math.floor(rnd() * L.length)], rate = { low: 3, norm: 4, tech: 6, lux: 9 }[BRANDS[k].rank]; return { brand: k, pay: Math.round(clamp(2000 + fans * rate, 3000, 3_000_000) / 100) * 100 }; }
