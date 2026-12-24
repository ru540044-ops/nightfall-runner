import { LUXE } from './goods.js';

// 店の表（純データ）: 看板の絵の番号 → 店の種類。種類 → 売り物・できる事。値段は円（アメリカではドルに直して見せる）
export const KIND_OF = {
  jp: ['izakaya', 'ramen', 'karaoke', 'drug', 'cafe', 'gyudon', 'sushi', 'arcade', 'electro', 'books', 'yakiniku', 'clinic', 'mahjong', 'rest', 'hotel', 'estate', 'takoyaki', 'variety', 'phone', 'fortune', 'grocery', 'fish', 'bakery', 'laundry', 'bath', 'chinese', 'soba', 'bank', 'cafe', 'toys', 'curry', 'tutor'],
  us: ['diner', 'mart', 'burger', 'pizza', 'mart', 'laundry', 'bank', 'donut', 'taco', 'pawn', 'music', 'cafe', 'tattoo', 'drug', 'flower', 'gym', 'books', 'deli', 'barber', 'surf', 'grill', 'italian', 'phone', 'hardware', 'chinese', 'grocery', 'hotel', 'variety', 'pizza', 'bar', 'auto', 'icecream'],
};
const f = (t, yen, food, mood = 4) => ({ t, yen, food, mood }), g = (t, yen, id) => ({ t, yen, gift: id });
/** t = 品名、food / mood = おなか・元気の回復、gift = 持ち物になる物、act = 特別な事 */
export const SHOP = {
  izakaya: { hi: 'いらっしゃい！ 空いてる席にどうぞ。', items: [f('焼き鳥の盛り合わせ', 980, 40, 14), f('からあげ定食', 1100, 60, 10), f('ウーロン茶', 380, 5, 4)], job: 'till' },
  ramen: { hi: 'へい、いらっしゃい！', items: [f('しょうゆラーメン', 880, 60, 10), f('チャーシューめん', 1280, 80, 14), f('ギョーザ', 420, 25, 6)], job: 'till' },
  gyudon: { hi: 'いらっしゃいませ。食券をどうぞ。', items: [f('牛めし 並', 480, 50, 5), f('牛めし 大盛', 680, 72, 6), f('朝ごはん定食', 450, 45, 8)], job: 'till' },
  sushi: { hi: 'らっしゃい！ 今日はまぐろがいいよ。', items: [f('おまかせ十貫', 3200, 65, 26), f('まぐろづくし', 2400, 50, 20), f('ちらし寿司', 1400, 60, 12)] },
  yakiniku: { hi: 'いらっしゃいませ。炭に火が入ってます。', items: [f('カルビ定食', 1580, 80, 18), f('食べ放題コース', 3980, 100, 30)] },
  takoyaki: { hi: '焼きたて、熱いで！', items: [f('たこ焼き 8 個', 480, 30, 8)] }, curry: { hi: 'カレーのいい香りがします。', items: [f('ビーフカレー', 950, 65, 9), f('カツカレー', 1250, 85, 12)] }, soba: { hi: '手打ち、始めました。', items: [f('もりそば', 780, 45, 8), f('天ぷらそば', 1380, 65, 13)] },
  chinese: { hi: 'いらっしゃいませ。', items: [f('チャーハン', 780, 60, 7), f('麻婆豆腐の定食', 1080, 70, 11), f('小籠包', 680, 30, 9)] }, bakery: { hi: '焼きたてが並んでいます。', items: [f('クロワッサン', 260, 14, 5), f('カレーパン', 280, 20, 5), g('食パン（おみやげ）', 420, 'bread')] },
  cafe: { hi: 'いらっしゃいませ。お好きな席へどうぞ。', items: [f('ブレンドコーヒー', 480, 4, 16), f('ホットケーキ', 780, 35, 14), f('ナポリタン', 950, 55, 12)], job: 'till' },
  diner: { hi: 'Hi honey, コーヒーでいい？', items: [f('パンケーキとベーコン', 1650, 70, 14), f('ミートローフの皿', 2100, 85, 14), f('コーヒー（おかわり自由）', 380, 4, 14)], job: 'till' },
  burger: { hi: 'ルナ・バーガーへようこそ！', items: [f('ルナ・バーガー', 748, 45, 8), f('ダブル・セット', 1500, 80, 12), f('シェイク', 598, 18, 10)], job: 'till' },
  pizza: { hi: 'ひと切れから、どうぞ。', items: [f('チーズピザ ひと切れ', 525, 30, 7), f('ペパロニ 1 枚', 2850, 95, 20)], job: 'till' }, taco: { hi: '¡Hola! 辛いのは平気？', items: [f('タコス 3 個', 1125, 55, 13), f('ブリトー', 1350, 75, 12)] },
  donut: { hi: '揚げたてだよ。', items: [f('グレーズド・ドーナツ', 270, 16, 8), g('ドーナツ 1 ダース', 1950, 'donuts')] }, deli: { hi: 'Next! 何にする？', items: [f('パストラミ・サンド', 1950, 75, 13), f('ベーグル', 600, 30, 6)] }, grill: { hi: 'ご予約は？ …お席をご用意します。', items: [f('サーロイン・ステーキ', 6300, 100, 34), f('クラムチャウダー', 1500, 40, 14)] },
  italian: { hi: 'ママ・ローザの店へ、ようこそ。', items: [f('スパゲッティ・ミートボール', 2100, 80, 18), f('ティラミス', 1050, 20, 18)] }, icecream: { hi: 'いくつ乗せる？', items: [f('ダブルのアイス', 825, 18, 18)] }, bar: { hi: '今夜は、ピアノの生演奏です。', items: [f('ジンジャーエールと生演奏', 1200, 6, 30)] },
  mart: { hi: 'いらっしゃいませー。', items: [f('おにぎり・サンドイッチ', 180, 18, 2), f('温かいコーヒー', 130, 2, 7), f('お弁当', 620, 48, 5), g('お菓子の袋', 320, 'snack')], job: 'till' },
  grocery: { hi: '今日は野菜が安いよ！', items: [f('りんご', 180, 12, 3), g('果物の盛り合わせ', 2400, 'fruit')] }, fish: { hi: 'へい、らっしゃい！ 釣った魚も買い取るよ。', items: [f('海鮮丼', 1480, 65, 16)], sell: 'fish' },
  drug: { hi: 'お大事にどうぞ。', items: [f('栄養ドリンク', 320, 2, 22), f('ビタミン剤', 980, 0, 34)] }, clinic: { hi: '今日はどうされましたか？', items: [f('健診を受ける', 3500, 0, 60)] },
  karaoke: { hi: 'お部屋、空いています。', items: [], play: 'karaoke' }, arcade: { hi: '電子音がにぎやかです。', items: [], play: 'crane' }, mahjong: { hi: 'いらっしゃい、一卓空いてるよ。', items: [f('お茶とせんべい', 300, 8, 6)] },
  electro: { hi: '最新機種、そろってます。', items: [g('ワイヤレスイヤホン', 9800, 'phones'), g('ゲーム機', 39800, 'console')] }, phone: { hi: '画面割れ、すぐ直ります。', items: [g('スマホケース', 2400, 'case')] },
  books: { hi: '紙のにおいがします。', items: [g('小説', 880, 'novel'), g('旅の写真集', 3200, 'photo')] }, toys: { hi: 'B1 から 8 階まで、ぜんぶ玩具です。', items: [g('ロボットの模型', 4800, 'robot'), g('ぬいぐるみ', 2200, 'plush')] }, music: { hi: '好きなの、聴いてって。', items: [g('ジャズのレコード', 3600, 'record')] }, flower: { hi: 'どんな方への花束ですか？', items: [g('バラの花束', 4500, 'rose'), g('ひまわり', 1500, 'sunflower')] },
  variety: { hi: '驚きの安さ！ 何でもそろいます。', items: [g('パーティーセット', 1980, 'party')], wear: 1, job: 'till' }, surf: { hi: 'いい波、来てるよ！', items: [g('サングラス', 3900, 'shades')], wear: 1 },
  bath: { hi: '番台でお金を払ってください。', items: [f('ひと風呂あびる', 520, 0, 45), f('風呂あがりの牛乳', 150, 8, 12)] }, rest: { hi: '個室、3 時間パックがお得です。', items: [f('個室で休む', 1500, 0, 40)] }, hotel: { hi: 'ようこそお越しくださいました。', items: [], sleep: 9800 },
  estate: { hi: 'お部屋探しですか？', items: [], homes: 1 }, bank: { hi: 'ご用件を伺います。', items: [], bank: 1 }, fortune: { hi: '…あなたが来ることは、分かっていました。', items: [], play: 'fortune' }, laundry: { hi: '洗濯機が回っています。', items: [f('服を洗って、さっぱり', 700, 0, 14)] }, tutor: { hi: '見学ですか？', items: [], job: 'quiz' },
  gym: { hi: 'NO EXCUSES!', items: [], play: 'gym' }, barber: { hi: 'どうします？', items: [], hair: 1 }, tattoo: { hi: '予約はある？', items: [g('ステッカー', 600, 'sticker')] }, pawn: { hi: '何でも買うよ。', items: [g('古いギター', 18000, 'guitar')], sell: 'any' }, hardware: { hi: '工具なら任せな。', items: [g('工具セット', 5400, 'tools')] }, auto: { hi: 'どこの部品だい？', items: [], paint: 1 },
};
/** 持ち物の名前と、売った時の値段 */
export const GOODS = { ...LUXE, bento: ['手作りのお弁当', 400], bread: ['食パン', 100], donuts: ['ドーナツ 1 ダース', 500], snack: ['お菓子の袋', 80], fruit: ['果物の盛り合わせ', 700], phones: ['ワイヤレスイヤホン', 4900], console: ['ゲーム機', 20000], case: ['スマホケース', 600], novel: ['小説', 200], photo: ['旅の写真集', 900], robot: ['ロボットの模型', 2200], plush: ['ぬいぐるみ', 700], record: ['ジャズのレコード', 1500], rose: ['バラの花束', 900], sunflower: ['ひまわり', 300], party: ['パーティーセット', 500], shades: ['サングラス', 1600], sticker: ['ステッカー', 100], guitar: ['古いギター', 11000], tools: ['工具セット', 2400], aji: ['アジ', 600], tai: ['タイ', 3800], hirame: ['ヒラメ', 6500], maguro: ['マグロ', 48000], boot: ['古い長靴', 10] };
export const FISH = ['aji', 'tai', 'hirame', 'maguro', 'boot'];
/** 看板 id → 店の種類（店でなければ null） */
export function shopOf(land, id) { if (id === 'mart' || id === 'mart2') return 'mart'; if (id[0] !== 'h' || id.length > 3) return null; return KIND_OF[land]?.[+id.slice(1)] || null; }
/** 開いている時間。夜中に開いている店は限られる */
export function isOpen(kind, hour) { const ALL = ['mart', 'gyudon', 'rest', 'hotel', 'diner', 'karaoke', 'variety', 'arcade'], NIGHT = ['izakaya', 'bar', 'ramen', 'mahjong', 'fortune']; if (ALL.includes(kind)) return true; if (NIGHT.includes(kind)) return hour >= 11 || hour < 3; if (kind === 'bank') return hour >= 9 && hour < 18; return hour >= (kind === 'bakery' || kind === 'donut' || kind === 'cafe' || kind === 'fish' ? 6 : 9) && hour < 22; }
/** 近くの店の看板。signs = [[id, x, y, z, w, h, yaw]…]。正面に立っている物だけ */
export function nearShop(land, signs, x, z, y = 0) {
  let b = null, d = 3.4; for (const s of signs) { if (s[7] || s[2] - y > 6.4 || s[2] - y < 1.2) continue; const k = shopOf(land, s[0]); if (!k) continue; const S = Math.sin(s[6]), C = Math.cos(s[6]), dx = x - s[1], dz = z - s[3], f = dx * S + dz * C, a = Math.abs(dx * C - dz * S); if (f < -0.3 || a > s[4] * 0.6 + 0.6) continue; const q = f + a * 0.3; if (q < d) { d = q; b = { kind: k, id: s[0], x: s[1], z: s[3], yaw: s[6] }; } } return b;
}
