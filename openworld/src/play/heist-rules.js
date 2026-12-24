// 強盗と盗難商の決まり（純ロジック）: もうけ・手配の重さ・店に入れない日・取り上げ・買い値。血やけがの表現は無い
import { MODELS } from '../cars/models.js';
import { STOCK } from './goods.js';
import { RELICS } from './raids/relics.js';
import { freshPlan } from './raids/table.js';
import { alleyAround } from './spots.js';

export const freshHeist = () => ({ cash: 0, lv: 0, hot: {}, shut: {}, mask: 0, bar: 0, pick: 0, sack: 0, deals: 0, met: 0, bank: 0, done: 0, night: 0, cars: 0, plan: freshPlan(), rest: {} });
/** 盗品の名前と値段（店の商品・美術品・宝石） */
export const goodOf = (k) => STOCK[k] || RELICS[k];
/** レジに入っているお金 [少なくて, 多くて] */
const TILL = { mart: [18000, 42000], grocery: [18000, 42000], drug: [30000, 72000], variety: [60000, 140000], cafe: [16000, 40000], bakery: [16000, 36000], donut: [16000, 36000], icecream: [14000, 30000], bar: [50000, 120000], izakaya: [50000, 110000], grill: [80000, 190000], italian: [50000, 120000], yakiniku: [60000, 130000], sushi: [60000, 140000], arcade: [70000, 150000] }, PLAIN = [24000, 62000];
export const LEVEL = { shop: 2, lux: 3, day: 4, night: 4, atm: 2, home: 2, cargo: 3, sneak: 3, van: 4, museum: 4, vault: 5 }, SIEGE = 24, FACE_DAYS = 3, BANK_DAYS = 4;
const hundred = (v) => Math.round(v / 100) * 100;
/** 街の店。hits = 目もり 3 回のうち当たった数 */
export const tillTake = (kind, hits, rnd = Math.random) => { const [a, b] = TILL[kind] || PLAIN; return hundred((a + (b - a) * rnd()) * (0.35 + 0.65 * (Math.min(3, hits) / 3))); };
/** 銀行。昼 = 窓口（4 回）、夜 = 金庫（5 回） */
export const bankTake = (night, hits, rnd = Math.random) => hundred(night ? (hits < 3 ? 0 : (2_400_000 + 1_800_000 * rnd()) * (hits / 5)) : (520_000 + 480_000 * rnd()) * (0.3 + 0.7 * (hits / 4)));
/** 通報されるまでの秒。うまくおどせるほど遅い */
export const alarmIn = (hits, of) => 6 + Math.round((hits / of) * 16);
export const bagRoom = (h) => (h.sack ? 7 : 3) + (h.plan?.crew.includes('go') ? 4 : 0);
export const hotCount = (h) => Object.values(h.hot).reduce((a, b) => a + b, 0);
export const placeKey = (land, x, z) => `${land}:${Math.round(x / 4)}:${Math.round(z / 4)}`;
/** 店に入れない理由。null = 入れる */
export const shutText = (h, key, day) => { const q = h.shut[key]; return !q || day >= q[0] ? null : q[1] === 2 ? '店で騒いだので、出入り禁止です。明日まで入れません。' : q[1] ? 'ここの人に、顔を覚えられています。しばらく近づけません。' : '警察が調べています。今日は入れません。'; };
/** 強盗の後、その店を閉める。顔を見られたら 3 日、覆面なら次の日まで */
export function shutFor(h, key, day, masked) { for (const k in h.shut) if (h.shut[k][0] <= day) delete h.shut[k]; h.shut[key] = masked ? [day + 1, 0] : [day + FACE_DAYS, 1]; h.done++; }
/** つかまった: かばんの中のお金と盗品を、取り上げられる。戻り値 = 取り上げられた物の説明 */
export function seize(h) { const n = hotCount(h), c = h.cash; h.cash = h.lv = 0; h.hot = {}; return [c ? '盗んだお金' : '', n ? `盗品 ${n} 点` : ''].filter(Boolean).join('と'); }
/** 逃げ切った: かばんの中のお金が、自分の物になる */
export function pocket(s) { const c = s.heist.cash; s.yen += c; s.heist.cash = s.heist.lv = 0; return c; }

/* 盗難商 */
export const TOOLS = [['mask', '覆面', 3000, '顔を覚えられなくなります。'], ['bar', 'バール', 9800, 'ショーケースが早く開き、街かどの ATM もこじあけられます。'], ['sack', '大きなかばん', 28000, '盗品が 7 点まで入ります。'], ['pick', '金庫やぶりの道具', 88000, '夜の銀行・高級店・美術館に、裏口から入れます。']];
export const CATS = ['時計', 'かばん', '服', '端末', '小物', '車', '美術品', '宝石'];
export const catOf = (id) => { const g = STOCK[id]; return RELICS[id] ? RELICS[id].cat : !g ? '小物' : g.dev ? '端末' : g.wear ? '服' : g.by === 'helvion' ? '時計' : g.bag ? 'かばん' : '小物'; };
const mix = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f); return (h ^ (h >>> 15)) >>> 0; };
const seeded = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** その夜の場所。夜 8 時〜朝 5 時（朝までは、前の日の場所のまま） */
export const fenceOpen = (hour) => hour >= 20 || hour < 5;
export const nightOf = (day, hour) => (hour < 12 ? day - 1 : day);
export function fenceAt(land, night) { const s = land.start; return alleyAround(land, seeded(mix(night, land.id === 'us' ? 5 : 9)), s[0], s[2], 90, 420); }
/** 今夜ほしい物 */
export const wantOf = (night) => CATS[mix(night, 31) % CATS.length];
/** 買い値の割合。取引を重ねると 0.35 → 0.6。ほしい物は 1.3 倍 */
export const rateOf = (deals, cat, night, nego = 1) => Math.min(0.6, 0.35 + deals * 0.012) * (cat === wantOf(night) ? 1.3 : 1) * nego;
/** とても高い物は足がつきやすいので、80 万円をこえた分は 3 割だけ見る */
const street = (yen) => Math.min(yen, 800_000) + Math.max(0, yen - 800_000) * 0.3;
const coin = (v) => (v < 1000 ? Math.round(v / 10) * 10 : hundred(v));
export const hotPrice = (id, deals, night, nego = 1) => coin(street(goodOf(id)?.yen || 0) * rateOf(deals, catOf(id), night, nego));
export const carPrice = (kind, deals, night, nego = 1) => hundred((MODELS[kind]?.price || 1_200_000) * 0.06 * rateOf(deals, '車', night, nego));
