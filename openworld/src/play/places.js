// 地図の「場所の表」（純ロジック）: 名前で探す・種類で絞る・行った場所・お気に入りの元になる一覧
import { ALWAYS } from '../world/always.js';
import { BRANDS, brandDoors } from '../world/shop/brands.js';
import { stations } from '../world/charge.js';
import { CIVIC, civicDoors } from '../world/civic/sites.js';
import { FUN, funDoors } from '../world/fun/sites.js';
import { FAIR_GATE } from '../world/fun/outside.js';
import { WHEELS } from '../world/fun/coaster.js';
import { STADIUM_GATE } from '../world/fun/stadium.js';
import { course } from './fun/golf-rules.js';
import { WHEEL } from '../world/us/marks.js';
import { MUSEUM, museumDoors } from '../world/raid/sites.js';
import { SHOP, isOpen, shopOf } from './shops.js';

/** 種類 [名前, 印の文字, 色] */
export const CATS = { food: ['食べる', '食', '#ff9d6b'], shop: ['買う', '買', '#ffd36b'], fun: ['遊ぶ', '遊', '#ffb14a'], work: ['仕事', '仕', '#ffc24a'], ride: ['乗り物', '乗', '#9ad0ff'], life: ['くらし', '公', '#c9d6e8'], home: ['家と車', '家', '#7cc7ff'], charge: ['充電', '電', '#58f0a0'], area: ['街', '街', '#c8b6ff'] };
const FOOD = new Set(['izakaya', 'ramen', 'gyudon', 'sushi', 'yakiniku', 'takoyaki', 'curry', 'soba', 'chinese', 'bakery', 'cafe', 'diner', 'burger', 'pizza', 'taco', 'donut', 'deli', 'grill', 'italian', 'bar', 'icecream', 'rest']);
const PLAY = new Set(['karaoke', 'arcade', 'mahjong', 'fortune', 'bath', 'gym']), LIVE = new Set(['clinic', 'bank', 'laundry', 'estate', 'tutor', 'barber']);
/** 広い所のまん中。水の上なら、いちばん近い陸 */
function dry(land, a) { const X = (a.x0 + a.x1) / 2, Z = (a.z0 + a.z1) / 2; if (!land.water?.(X, Z)) return [X, Z]; let b = [X, Z], m = 1e9; for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const x = a.x0 + ((a.x1 - a.x0) * i) / 12, z = a.z0 + ((a.z1 - a.z0) * j) / 12, d = Math.hypot(x - X, z - Z); if (d < m && !land.water(x, z)) { m = d; b = [x, z]; } } return b; }
/** 動かない場所。buses = 停留所 [{ name, px, pz }] */
export function placesOf(land, buses = []) {
  const id = land.id, L = [], add = (cat, name, x, z, o = {}) => L.push({ id: `${id}:${name}`, name, cat, cats: [cat], x, z, mark: CATS[cat][1], color: CATS[cat][2], hours: null, ...o });
  for (const d of brandDoors(id)) add('shop', d.name || BRANDS[d.id].name, d.x, d.z, { hours: BRANDS[d.id].hours || null });
  for (const d of funDoors(id)) add('fun', d.name || FUN[d.id].name, d.x, d.z, { hours: FUN[d.id].hours });
  if (!land.real) { add('fun', MUSEUM[id].name, museumDoors(id).front.x, museumDoors(id).front.z, { hours: [9, 18] }); add('fun', id === 'jp' ? 'ほしぞら遊園地' : 'LUNA COASTER（遊園地）', ...FAIR_GATE[id], { hours: [9, 23] });
  if (id === 'jp') { add('fun', 'みなとスタジアム', ...STADIUM_GATE, { hours: [9, 22] }); add('fun', 'さくら台ゴルフの受付', ...course()[0].tee, { hours: [6, 18.5] }); add('fun', '観覧車', WHEELS.jp.x, WHEELS.jp.z + 14, { hours: [9, 23] }); } else { add('fun', '桟橋の観覧車', WHEEL.x + 12, WHEEL.z, { hours: [9, 23] }); add('fun', 'カジノ街', 2848, 56, { hours: [0, 24] }); } }
  for (const d of civicDoors(id)) if (CIVIC[d.id].n !== undefined) add('life', d.name || CIVIC[d.id].name, d.x, d.z, { hours: CIVIC[d.id].hours || null });
  for (const s of stations(id)) add('charge', land.real ? `充電スタンド（${s.name}）` : s.name, s.x, s.z);
  const A = land.air; if (A) add('ride', A.stop ? `空港行きの電車（${A.stop}）` : A.name, A.out[0], A.out[2]); for (const [x, z, name] of [...(land.stations || []), ...(land.lines || []).flatMap((l) => l.stations)]) add('ride', name, x, z); for (const b of buses) add('ride', `バス停 ${b.name}`, b.px, b.pz, { mark: 'バ', minor: 1 });
  const seen = new Set(L.map((q) => q.id)); for (const a of land.areas) { if (!a.name || seen.has(`${id}:${a.name}`)) continue; seen.add(`${id}:${a.name}`); const [x, z] = dry(land, a); add('area', a.name, x, z, { box: [a.x0, a.x1, a.z0, a.z1] }); }
  const u = new Map(); for (const q of L) { if (u.has(q.id)) q.id += '#' + Math.round(q.x) + ',' + Math.round(q.z); u.set(q.id, q); } return L;
}
/** 今いる所のまわりの、街の店（看板から）。title = 種類 → 店の呼び名 */
export function shopsNear(land, signs, title) {
  const L = []; for (const s of signs) { const k = shopOf(land.base, s[0]); if (!k || !title[k]) continue; const x = s[1] + Math.sin(s[6]) * 1.4, z = s[3] + Math.cos(s[6]) * 1.4; if (L.some((q) => q.kind === k && Math.hypot(q.x - x, q.z - z) < 9)) continue; const cat = FOOD.has(k) ? 'food' : PLAY.has(k) ? 'fun' : LIVE.has(k) ? 'life' : 'shop'; L.push({ id: '', name: title[k], kind: k, cat, cats: SHOP[k]?.job ? [cat, 'work'] : [cat], x, z, mark: CATS[cat][1], color: CATS[cat][2], hours: null, near: 1 }); } return L;
}
/** 開いているか: true / false / null（時間が決まっていない） */
export function openNow(q, h) { if (q.kind) return isOpen(q.kind, h); if (!q.hours) return null; if (ALWAYS.on) return true; const [a, b] = q.hours; return (h >= a && h < b) || h + 24 < b; }
/** 平仮名と片仮名・大文字と小文字・空白のちがいを無くす */
export const plain = (s) => s.normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・･ー\-（）()]/g, '');
const WORDS = { food: 'ごはん 飯 レストラン 食事 めし', shop: '店 買い物 ショップ', fun: '遊び 娯楽 ゲーム', work: 'バイト しごと', ride: '駅 バス 電車 空港', life: '役所 公共', charge: '充電 電気 ev', area: '地名 町', home: '家 車 マイホーム' };
/** 探す。cat = 種類（'' 全部・'fav' お気に入り・'seen' 行った所）。近い順 */
export function findPlaces(list, { text = '', cat = '', x = 0, z = 0, fav = [], seen = {}, max = 60 } = {}) {
  const t = plain(text), hit = (q) => !t || plain(q.name).includes(t) || q.cats.some((c) => plain(CATS[c][0]).includes(t) || WORDS[c].split(' ').some((w) => plain(w) === t)), of = (q) => (cat === 'fav' ? fav.includes(q.id) : cat === 'seen' ? !!seen[q.id] : !cat || q.cats.includes(cat));
  const L = list.filter((q) => of(q) && hit(q) && (t || cat || !q.minor)).map((q) => ({ q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d), n = {};
  /* 同じ種類の街の店は、近い 2 軒だけ */ return L.filter(({ q }) => !q.kind || (n[q.kind] = (n[q.kind] || 0) + 1) <= 2).slice(0, max);
}
/** 今いる場所（はじめて来た所の記録に使う） */
export function placeAt(list, x, z) { let b = null, m = 16; for (const q of list) { if (q.near || q.minor) continue; if (q.box) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; b = q; } } return b || list.find((q) => q.box && x > q.box[0] && x < q.box[1] && z > q.box[2] && z < q.box[3]) || null; }
/** 数える場所（バス停と、近くの店は入れない） */
export const counted = (list) => list.filter((q) => !q.near && !q.minor && q.cat !== 'home');
export const far = (d) => (d < 995 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1)} km`);
