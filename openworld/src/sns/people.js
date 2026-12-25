// SNS「hitokoma」の人たち（純データ）。全部この世界の架空の人・会社
//   [id, 名前, ID 名, 体の種類（null = 会社）, フォロワー, 話すこと, 自己紹介]　話すこと = lines-*.js の見出し
import { BRANDS, BRAND_IDS } from '../world/shop/brands.js';

const JP = [
  ['hinata', 'ひなた', 'hinata_days', 'casual', 2340, ['cafe', 'self', 'city', 'item'], '星渡市 / 甘いものと散歩'], ['ren', '蓮｜街の写真', 'ren_snap', 'jacket', 18200, ['city', 'city', 'city', 'car'], 'この街を、毎日 1 枚。'], ['sakura', 'さくら', 'sakura.cafe', 'office', 5120, ['cafe', 'cafe', 'self'], 'カフェめぐり 320 軒目'],
  ['ramenbu', '星渡ラーメン部', 'hoshi_ramen', 'tee', 31000, ['meal'], '部員募集中。スープは残しません。'], ['kenichi', '山本 健一', 'yamamoto_k', 'suit', 142, ['talk', 'talk', 'meal'], '営業 / 2 児の父'], ['masu', 'ますおばあちゃんの台所', 'kitchen_masu', 'ladyC', 88000, ['home'], '80 歳。孫にスマホを習いました。'],
  ['misaki', 'RUN みさき', 'misaki.run', 'ladyA', 3870, ['run', 'self', 'city'], '川ぞい 10 km / フルマラソン 3:58'], ['kazu', 'KAZU', 'kazu_works', 'worker', 12900, ['car', 'car', 'talk'], '整備士。夜の首都…じゃなくて星渡高速。'], ['aoi', 'あおい', 'aoi_5ji', 'casual', 980, ['talk', 'cafe', 'item', 'self'], '定時で帰るのが目標'],
  ['yuto', 'ゆうと', 'yuto_0806', 'kid', 61, ['fun'], '6 年 2 組！'], ['rin', '凛 RIN', 'rin_official', 'ladyA', 214000, ['self', 'item', 'self'], 'Model / お仕事の依頼は事務所まで'], ['tetsu', '環状線まにあ', 'loop_rail', 'manA', 7450, ['train', 'city'], '1 周 12 分。今日も 3 周。'],
  ['news', '星渡ニュース', 'hoshi_news', null, 320000, ['news'], '街のできごとを、すぐに。'], ['tenki', '星渡てんき', 'hoshi_tenki', null, 96000, ['sky'], '今日の空もようをお知らせします'],
];
const US = [
  ['emily', 'Emily', 'emily.in.santaluna', 'casual', 4100, ['cafe', 'self', 'city', 'item'], 'coffee first ☕︎ / Santa Luna, CA'], ['carlos', 'Carlos Tacos', 'carlos.tacos', 'tee', 52000, ['meal'], 'Best truck on Ocean Drive. Come hungry.'], ['mike', 'Big Mike', 'bigmike.garage', 'worker', 23400, ['car', 'car', 'talk'], 'V8s & burgers'],
  ['tasha', 'Tasha', 'tasha.moves', 'sporty', 38700, ['run', 'self', 'self'], 'Dance / Run / Repeat'], ['grace', 'Grace Kim', 'gracekim', 'ladyA', 540000, ['self', 'item', 'self'], 'Model. Actress. Dog mom.'], ['dan', 'Dan (van life)', 'dan.vanlife', 'jacket', 9800, ['desert', 'desert', 'city'], '412 nights under the stars'],
  ['olivia', 'Olivia', 'olive.eats', 'ladyB', 15600, ['cafe', 'meal', 'self'], 'Eating my way down Sunset'], ['rose', 'Nana Rose', 'nana.rose', 'ladyC', 128000, ['home'], '81 years young. Recipes from my kitchen.'], ['joe', 'Joe', 'cabbie.joe', 'suit', 3300, ['talk', 'city'], '27 years behind the wheel'],
  ['sunset', 'Sunset Daily', 'sunset.daily', 'manA', 71000, ['city', 'city', 'desert'], 'One sunset. Every day.'], ['slnews', 'Santa Luna News', 'sl.news', null, 610000, ['news'], 'Your city, right now.'], ['slsky', 'SL Weather', 'sl.weather', null, 143000, ['sky'], 'Sun, mostly.'],
];
const SIZE = { tech: 4_200_000, lux: 1_800_000, norm: 640_000, low: 210_000 };
// 服の色: 人ごとに決まっている（いつ見ても同じ人だと分かる）
const lin = (c) => (c === null ? null : [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2)), COL = [0xf2ede2, 0xc84a52, 0x2f4a6e, 0xe0b04a, 0x3a3d42, 0x6a8f7a, 0xd88aa0, 0x8a6ab0, 0xb5552e, 0x4f8fc0], LOW = [0x2b3a52, 0x1d1f23, 0xb8a888, 0x5a6470], KEEP = ['suit', 'worker'], HAIR = [0x2a1c14, 0x14100d, 0x5a3a20, 0x3a2619, 0x7a5230, 0x1d1511];
const lookOf = (id, kind, i) => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return KEEP.includes(kind) ? { skin: 0.92 + (n % 13) / 100 } : { top: lin(COL[(i * 3) % COL.length]), low: lin(LOW[(n >> 4) % LOW.length]), hair: lin(kind === 'ladyC' ? 0xb4b2ac : HAIR[i % HAIR.length]), skin: 0.92 + ((n >> 6) % 13) / 100 }; };
const row = (land) => ([id, name, at, kind, fans, topics, bio], i) => ({ id, name, at, kind, look: kind ? lookOf(id, kind, i) : null, fans, topics, bio, land, ok: fans > 80000 && !!(fans > 200000 || !kind) });
export const CAST = { jp: JP.map(row('jp')), us: US.map(row('us')) };
/** ブランドの公式。どちらの国でも見える */
export const SHOPS = BRAND_IDS.map((k, i) => ({ id: 'b:' + k, name: BRANDS[k].name, at: BRANDS[k].en.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '.').replace(/\.$/, '') + '.official', kind: null, brand: k, art: i, fans: Math.round(SIZE[BRANDS[k].rank] * (1 + i * 0.07)), topics: ['brand'], bio: BRANDS[k].hi, land: '', ok: true }));
const ROMA = { 佐藤: 'sato', 鈴木: 'suzuki', 高橋: 'takahashi', 田中: 'tanaka', 伊藤: 'ito', 渡辺: 'nabe', 山本: 'yamamoto', 中村: 'naka', 小林: 'kobayashi', 加藤: 'kato', 美咲: 'misaki', 葵: 'aoi', さくら: 'sakura', 陽菜: 'hina', 結衣: 'yui', 凛: 'rin', 真由: 'mayu', 香織: 'kaori', 彩: 'aya', 千尋: 'chihiro' };
const TOPIC = { suit: ['talk', 'meal'], office: ['cafe', 'talk', 'self'], worker: ['car', 'meal'], elder: ['home', 'city'], sporty: ['run', 'self'], ladyA: ['self', 'item'], ladyB: ['cafe', 'self'], ladyC: ['cafe', 'city'], casual: ['self', 'cafe'], jacket: ['city', 'car'], tee: ['meal', 'self'], manA: ['city', 'meal'] };
/** 友だちのアカウント（連絡先を交換した街の人） */
export function friendOf(id, f) { const n = f.name.replace(/(さん|ちゃん)$/, ''), s = Math.floor((f.seed || 0.5) * 900) + 100; return { id: 'f:' + id, name: n, at: `${ROMA[n] || n.toLowerCase()}_${s}`, kind: f.kind, look: { top: f.top, low: f.low, hair: f.hair, skin: f.skin }, fans: 80 + s, topics: TOPIC[f.kind] || ['city', 'self'], bio: { jp: '星渡市', tokyo: '東京', newyork: 'New York' }[f.land] || 'Santa Luna', land: f.land, friend: 1, ok: false }; }
/** いま見える人の表 */
export function castOf(land, friends = {}) { return [...CAST[land], ...SHOPS, ...Object.entries(friends).map(([id, f]) => friendOf(id, f))]; }
export const whoIs = (id, friends = {}) => (id.startsWith('f:') ? (friends[id.slice(2)] ? friendOf(id.slice(2), friends[id.slice(2)]) : null) : SHOPS.find((p) => p.id === id) || CAST.jp.find((p) => p.id === id) || CAST.us.find((p) => p.id === id) || null);
