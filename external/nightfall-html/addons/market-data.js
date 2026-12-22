// 通貨と会社の表（純データ）。会社・値段・ナイトコインはすべて架空で、本物のお金とは関係ない。
// base = もとの値段（yen）、fv = 本当の値打ちの揺れ（10 秒ごと）、grow = 何倍まで育つか、div = 1 日（ゲームの中）ごとの配当の割合、tags = ゲームの出来事と結びつく印
export const CURRENCIES = [
  { id: 'usd', name: 'ドル', sym: '$', base: 150, fv: 0.002, dec: 1, how: '軍の箱・ボス', use: '高架下の闇市で使える' },
  { id: 'eur', name: 'ユーロ', sym: '€', base: 165, fv: 0.002, dec: 1, how: '町の頼みごとのお礼', use: '白夜の城塞都市で使える' },
  { id: 'gold', name: '金', sym: 'g', base: 12000, fv: 0.0012, dec: 0, how: '宝箱', use: '値動きが小さい。ためておく用' },
  { id: 'nc', name: 'ナイトコイン', sym: 'NC', base: 800, fv: 0.018, dec: 0, how: '夜の敵（まれに）', use: '値動きがとても大きい、架空の暗号通貨' },
];
export const COMPANIES = [
  { id: 'super', code: 'SUP', name: 'スーパー SUPER', what: '街のスーパー', base: 1200, fv: 0.003, div: 0.005, tags: ['shop'] },
  { id: 'burger', code: 'BGB', name: 'ビッグバーガー', what: 'ハンバーガー', base: 850, fv: 0.005, div: 0.005, tags: ['shop'] },
  { id: 'pizza', code: 'PZP', name: 'ピザ・ポルト', what: '宅配ピザ', base: 620, fv: 0.006, grow: 2.5, tags: ['shop'] },
  { id: 'iron', code: 'IRN', name: 'くろがね鉄工', what: '壁と武器の材料', base: 2400, fv: 0.005, div: 0.005, tags: ['guard'] },
  { id: 'pharma', code: 'DWN', name: '夜明け製薬', what: '感染の薬', base: 5200, fv: 0.01, grow: 3, tags: ['cure'] },
  { id: 'power', code: 'PW4', name: '第4電力', what: '発電所', base: 1800, fv: 0.003, div: 0.005, tags: ['power'] },
  { id: 'uv', code: 'UVL', name: 'パープルライト工業', what: 'UV ライト', base: 3100, fv: 0.009, grow: 3, tags: ['night'] },
  { id: 'guard', code: 'NGT', name: 'ナイト警備', what: '警備と護衛', base: 2700, fv: 0.006, grow: 2.5, tags: ['night', 'boss'] },
  { id: 'mall', code: 'HKR', name: 'ヒカリ・モール', what: '買い物ビル', base: 980, fv: 0.005, div: 0.005, tags: ['shop'] },
  { id: 'road', code: 'RNG', name: '環状ハイウェイ', what: '高速道路', base: 1500, fv: 0.003, div: 0.005, tags: ['road'] },
  { id: 'farm', code: 'MNR', name: 'みのり農場', what: '野菜と米', base: 740, fv: 0.003, div: 0.005, tags: ['food'] },
  { id: 'tour', code: 'DRM', name: '夢の跡観光', what: '遊園地と旅行', base: 310, fv: 0.01, grow: 3, tags: ['boss'] },
];
export const ASSETS = [...CURRENCIES.map((c) => ({ ...c, kind: 'cur' })), ...COMPANIES.map((c) => ({ ...c, kind: 'st', dec: 0 }))];
export const assetOf = (id) => ASSETS.find((a) => a.id === id) || null;
// その通貨が使える町の品物。at = 集落の id
export const GOODS = [
  { id: 'med', cur: 'usd', at: 'market', price: 6, name: '軍の救急セット（包帯 10・縄 10）', give: { bandages: 10, rope: 10 } },
  { id: 'parts', cur: 'usd', at: 'market', price: 10, name: '軍のネジ箱（ネジ 4,000）', give: { scrap: 4000 } },
  { id: 'arms', cur: 'usd', at: 'market', price: 60, name: '軍の武器箱（豪華な宝箱と同じ中身）', give: { chest: 1 } },
  { id: 'food', cur: 'eur', at: 'whitenight', price: 4, name: '城の食材かご（食材 8 個）', give: { food: 8 } },
  { id: 'cure', cur: 'eur', at: 'whitenight', price: 9, name: '城の医療箱（包帯 15 と、HP 全回復）', give: { bandages: 15, heal: 1 } },
];
