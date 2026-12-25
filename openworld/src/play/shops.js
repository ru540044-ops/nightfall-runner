import { ALWAYS } from '../world/always.js';
import { LUXE } from './goods.js';
import { menuOf } from './menus.js';

// 店の表（純データ）: 看板の絵の番号 → 店の種類。種類 → 売り物・できる事。値段は円（アメリカではドルに直して見せる）
export const KIND_OF = {
  jp: ['izakaya', 'ramen', 'karaoke', 'drug', 'cafe', 'gyudon', 'sushi', 'arcade', 'electro', 'books', 'yakiniku', 'clinic', 'mahjong', 'rest', 'hotel', 'estate', 'takoyaki', 'variety', 'phone', 'fortune', 'grocery', 'fish', 'bakery', 'laundry', 'bath', 'chinese', 'soba', 'bank', 'cafe', 'toys', 'curry', 'tutor'],
  us: ['diner', 'mart', 'burger', 'pizza', 'mart', 'laundry', 'bank', 'donut', 'taco', 'pawn', 'music', 'cafe', 'tattoo', 'drug', 'flower', 'gym', 'books', 'deli', 'barber', 'surf', 'grill', 'italian', 'phone', 'hardware', 'chinese', 'grocery', 'hotel', 'variety', 'pizza', 'bar', 'auto', 'icecream'],
};
const f = (t, yen, food, mood = 4) => ({ t, yen, food, mood }), g = (t, yen, id) => ({ t, yen, gift: id });
/** t = 品名、food / mood = おなか・元気の回復、gift = 持ち物になる物、act = 特別な事 */
export const SHOP = {
  izakaya: { hi: 'いらっしゃい！ 空いてる席にどうぞ。', items: [...menuOf('izakaya')], job: 'till' },
  ramen: { hi: 'へい、いらっしゃい！', items: [...menuOf('ramen')], job: 'till' },
  gyudon: { hi: 'いらっしゃいませ。食券をどうぞ。', items: [...menuOf('gyudon')], job: 'till' },
  sushi: { hi: 'らっしゃい！ 今日はまぐろがいいよ。', items: [...menuOf('sushi')] },
  yakiniku: { hi: 'いらっしゃいませ。炭に火が入ってます。', items: [...menuOf('yakiniku')] },
  takoyaki: { hi: '焼きたて、熱いで！', items: [...menuOf('takoyaki')] }, curry: { hi: 'カレーのいい香りがします。', items: [...menuOf('curry')] }, soba: { hi: '手打ち、始めました。', items: [...menuOf('soba')] },
  chinese: { hi: 'いらっしゃいませ。', items: [...menuOf('chinese')] }, bakery: { hi: '焼きたてが並んでいます。', items: [...menuOf('bakery'), g('食パン（おみやげ）', 420, 'bread')] },
  cafe: { hi: 'いらっしゃいませ。お好きな席へどうぞ。', items: [...menuOf('cafe')], job: 'till' },
  diner: { hi: 'Hi honey, コーヒーでいい？', items: [...menuOf('diner')], job: 'till' },
  burger: { hi: 'ルナ・バーガーへようこそ！', items: [...menuOf('burger')], job: 'till' },
  pizza: { hi: 'ひと切れから、どうぞ。', items: [...menuOf('pizza')], job: 'till' }, taco: { hi: '¡Hola! 辛いのは平気？', items: [...menuOf('taco')] },
  donut: { hi: '揚げたてだよ。', items: [...menuOf('donut'), g('ドーナツ 1 ダース', 1950, 'donuts')] }, deli: { hi: 'Next! 何にする？', items: [...menuOf('deli')] }, grill: { hi: 'ご予約は？ …お席をご用意します。', items: [...menuOf('grill')] },
  italian: { hi: 'ママ・ローザの店へ、ようこそ。', items: [...menuOf('italian')] }, icecream: { hi: 'いくつ乗せる？', items: [...menuOf('icecream')] }, bar: { hi: '今夜は、ピアノの生演奏です。', items: [...menuOf('bar')] },
  mart: { hi: 'いらっしゃいませー。', items: [...menuOf('mart'), g('お菓子の袋', 320, 'snack')], job: 'till', foods: 1 },
  grocery: { hi: '今日は野菜が安いよ！', items: [f('りんご', 180, 12, 3), g('果物の盛り合わせ', 2400, 'fruit')], foods: 2 }, fish: { hi: 'へい、らっしゃい！ 釣った魚も買い取るよ。', items: [...menuOf('fish'), g('アジ（料理用）', 980, 'aji'), g('タイ（料理用）', 5400, 'tai')], sell: 'fish' },
  drug: { hi: 'お大事にどうぞ。', items: [f('栄養ドリンク', 320, 2, 22), f('ビタミン剤', 980, 0, 34)] }, clinic: { hi: '今日はどうされましたか？', items: [f('健診を受ける', 3500, 0, 60)] },
  karaoke: { hi: 'お部屋、空いています。', items: [], play: 'karaoke' }, arcade: { hi: '電子音がにぎやかです。', items: [], play: 'crane' }, mahjong: { hi: 'いらっしゃい、一卓空いてるよ。', items: [f('お茶とせんべい', 300, 8, 6)] },
  electro: { hi: '最新機種、そろってます。', items: [g('ワイヤレスイヤホン', 9800, 'phones'), g('ゲーム機', 39800, 'console')] }, phone: { hi: '画面割れ、すぐ直ります。', items: [g('スマホケース', 2400, 'case')] },
  books: { hi: '紙のにおいがします。', items: [g('小説', 880, 'novel'), g('旅の写真集', 3200, 'photo')] }, toys: { hi: 'B1 から 8 階まで、ぜんぶ玩具です。', items: [g('ロボットの模型', 4800, 'robot'), g('ぬいぐるみ', 2200, 'plush')] }, music: { hi: '好きなの、聴いてって。', items: [g('ジャズのレコード', 3600, 'record')] }, flower: { hi: 'どんな方への花束ですか？', items: [g('バラの花束', 4500, 'rose'), g('ひまわり', 1500, 'sunflower')] },
  variety: { hi: '驚きの安さ！ 何でもそろいます。', items: [g('パーティーセット', 1980, 'party')], wear: 1, job: 'till' }, surf: { hi: 'いい波、来てるよ！', items: [g('サングラス', 3900, 'shades')], wear: 1 },
  bath: { hi: '番台でお金を払ってください。', items: [f('風呂あがりの牛乳', 150, 8, 12)] }, rest: { hi: '個室、3 時間パックがお得です。', items: [f('個室で休む', 1500, 0, 40)] }, hotel: { hi: 'ようこそお越しくださいました。', items: [], sleep: 9800 },
  estate: { hi: 'お部屋探しですか？', items: [], homes: 1 }, bank: { hi: 'ご用件を伺います。', items: [], bank: 1 }, fortune: { hi: '…あなたが来ることは、分かっていました。', items: [], play: 'fortune' }, laundry: { hi: '洗濯機が回っています。', items: [f('服を洗って、さっぱり', 700, 0, 14)] }, tutor: { hi: '見学ですか？', items: [], job: 'quiz' },
  gym: { hi: 'NO EXCUSES!', items: [], play: 'gym' }, barber: { hi: 'どうします？', items: [], hair: 1 }, tattoo: { hi: '予約はある？', items: [g('ステッカー', 600, 'sticker')] }, pawn: { hi: '何でも買うよ。', items: [g('古いギター', 18000, 'guitar')], sell: 'any' }, hardware: { hi: '工具なら任せな。', items: [g('工具セット', 5400, 'tools')] }, auto: { hi: 'どこの部品だい？', items: [], paint: 1 },
};
/** 持ち物の名前と、売った時の値段 */
export const GOODS = { ...LUXE, bento: ['手作りのお弁当', 400], manju: ['温泉まんじゅう', 300], kokeshi: ['こけし', 1100], yunohana: ['湯の花（入浴剤）', 400], bread: ['食パン', 100], donuts: ['ドーナツ 1 ダース', 500], snack: ['お菓子の袋', 80], fruit: ['果物の盛り合わせ', 700], phones: ['ワイヤレスイヤホン', 4900], console: ['ゲーム機', 20000], case: ['スマホケース', 600], novel: ['小説', 200], photo: ['旅の写真集', 900], robot: ['ロボットの模型', 2200], plush: ['ぬいぐるみ', 700], record: ['ジャズのレコード', 1500], rose: ['バラの花束', 900], sunflower: ['ひまわり', 300], party: ['パーティーセット', 500], shades: ['サングラス', 1600], sticker: ['ステッカー', 100], guitar: ['古いギター', 11000], tools: ['工具セット', 2400], aji: ['アジ', 600], tai: ['タイ', 3800], hirame: ['ヒラメ', 6500], maguro: ['マグロ', 48000], boot: ['古い長靴', 10] };
export const FISH = ['aji', 'tai', 'hirame', 'maguro', 'boot'];
/** 看板 id → 店の種類（店でなければ null） */
export function shopOf(land, id) { if (id === 'mart' || id === 'mart2') return 'mart'; if (id[0] !== 'h' || id.length > 3) return null; return KIND_OF[land]?.[+id.slice(1)] || null; }
/** 開いている時間。夜中に開いている店は限られる */
export function isOpen(kind, hour) { if (ALWAYS.on) return true; const ALL = ['mart', 'gyudon', 'rest', 'hotel', 'diner', 'karaoke', 'variety', 'arcade'], NIGHT = ['izakaya', 'bar', 'ramen', 'mahjong', 'fortune']; if (ALL.includes(kind)) return true; if (NIGHT.includes(kind)) return hour >= 11 || hour < 3; if (kind === 'bank') return hour >= 9 && hour < 18; return hour >= (kind === 'bakery' || kind === 'donut' || kind === 'cafe' || kind === 'fish' ? 6 : 9) && hour < 22; }
/** 近くの店の看板。signs = [[id, x, y, z, w, h, yaw]…]。正面に立っている物だけ */
export function nearShop(land, signs, x, z, y = 0) {
  let b = null, d = 3.4; for (const s of signs) { if (s[7] || s[2] - y > 6.4 || s[2] - y < 1.2) continue; const k = shopOf(land, s[0]); if (!k) continue; const S = Math.sin(s[6]), C = Math.cos(s[6]), dx = x - s[1], dz = z - s[3], f = dx * S + dz * C, a = Math.abs(dx * C - dz * S); if (f < -0.3 || a > s[4] * 0.6 + 0.6) continue; const q = f + a * 0.3; if (q < d) { d = q; b = { kind: k, id: s[0], x: s[1], z: s[3], yaw: s[6] }; } } return b;
}
