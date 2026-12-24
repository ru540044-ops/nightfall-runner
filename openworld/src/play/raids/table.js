// 強盗の表と決まり（純ロジック）: 11 種の説明・時間・道具・もうけ、下見と仲間のきき目。子どもには何も起きない。逃げ切れば自分の物、つかまると取り上げ
const hundred = (v) => Math.round(v / 100) * 100;
/** lv 手配の重さ・hours できる時間（24 をこえたら次の朝）・need いる道具・land 片方の国だけ・own 新しい 7 種（raids/ の中で動く） */
export const RAIDS = {
  shop: { n: '街の店', lv: 2, hours: null, need: [], gain: '2 万〜19 万円', text: '店員に「強盗をする」。レジのお金をねらいます。' },
  atm: { n: 'ATM', lv: 2, hours: null, need: ['bar'], own: 1, gain: '9 万〜38 万円', text: '街かどの ATM を、バールでこじあけます。やり始めると、すぐに警報が鳴ります。' },
  home: { n: '豪邸の空き巣', lv: 2, hours: null, need: [], own: 1, gain: '宝石と現金 20 万〜150 万円', text: '家の人が帰る前に、部屋を探します。走ると音がして、早く帰ってきます。' },
  cargo: { n: '港の荷物', lv: 3, hours: [19, 29], need: [], own: 1, gain: '70 万〜160 万円', text: '夜の港から、荷物をトラックごと運び出します。取引場所まで、こわさずに運びます。' },
  lux: { n: '高級店', lv: 3, hours: [10.5, 20], need: [], gain: '盗品 3〜7 点', text: '店員に「強盗をする」。警報まで、棚の商品をかばんに入れます。' },
  sneak: { n: '高級店の夜の忍び込み', lv: 3, hours: [21, 29], need: ['pick'], own: 1, gain: '盗品 3〜7 点', text: '閉店の後、裏口から。赤い光の線にふれると、警報が鳴ります。' },
  van: { n: '現金輸送車', lv: 4, hours: [9, 17], need: [], own: 1, gain: '140 万〜300 万円', text: '街を走る輸送車に、車を 3 回ぶつけて止めます。銃を持っていれば、前に立って止める事もできます。' },
  day: { n: '銀行の窓口', lv: 4, hours: [9, 18], need: [], gain: '16 万〜100 万円', text: '昼の銀行で「強盗をする」。警察がたくさん来ます。' },
  bank: { n: '銀行の金庫（夜）', lv: 4, hours: [18, 33], need: ['pick'], gain: '140 万〜420 万円', text: '夜、裏口から入って、番号を合わせます。' },
  museum: { n: '美術館の絵', lv: 4, hours: [21, 29], need: ['pick'], own: 1, gain: '絵と宝物 4〜8 点', text: '警備員の灯りをさけて、絵を外します。盗難商が高く買います。' },
  vault: { n: 'カジノの金庫', lv: 5, hours: null, need: ['pick'], own: 1, land: 'us', gain: '400 万〜900 万円', text: '①カードキーをすり取る ②裏の通路の光の線をぬける ③金庫を開ける。いちばん大きな仕事です。' },
};
export const NEW_RAIDS = Object.keys(RAIDS).filter((k) => RAIDS[k].own);
/** 店や銀行の強盗（heist.js）の種類 → この表の名前 */
export const ID_OF = { shop: 'shop', lux: 'lux', day: 'day', night: 'bank' };
export const openAt = (id, h) => { const q = RAIDS[id].hours; return !q || (h >= q[0] && h < q[1]) || (h + 24 >= q[0] && h + 24 < q[1]); };
export const hoursText = (id) => { const q = RAIDS[id].hours, t = (h) => `${h >= 24 ? '朝 ' + (h - 24) : Math.floor(h)}${h % 1 ? ' 時半' : ' 時'}`; return q ? `${t(q[0])}〜${t(q[1])}` : 'いつでも'; };
/** 仲間。yen = 前金・cut = 盗んだ現金から渡す分 */
export const CREW = { rei: { n: 'レイ', job: 'ハッカー', yen: 80_000, cut: 0.1, text: '警報を 10 秒おくらせ、光の線が消える時間を長くします。' }, jin: { n: 'ジン', job: '運転手', yen: 60_000, cut: 0.08, text: '出口の前に、速い車を用意します。警察も早くまけます。' }, go: { n: 'ゴウ', job: '力持ち', yen: 50_000, cut: 0.08, text: 'かばんに 4 点多く入ります。こじあけるのも楽になります。' } };
export const freshPlan = () => ({ scout: {}, crew: [], did: {}, now: '' });
/** 下見と仲間のきき目。wide = 目もりの広さに足す、late = 警報がおくれる秒、bag = かばん、dark = 光の線が消える時間に足す秒 */
export function edge(plan, id, tools = {}) { const c = plan.crew, s = plan.scout[id] ? 1 : 0; return { wide: s * 0.05 + (c.includes('go') ? 0.05 : 0) + (tools.bar && (id === 'atm' || id === 'van') ? 0.04 : 0), late: s * 4 + (c.includes('rei') ? 10 : 0), bag: c.includes('go') ? 4 : 0, dark: s * 0.2 + (c.includes('rei') ? 0.7 : 0), cut: c.reduce((a, k) => a + CREW[k].cut, 0), car: c.includes('jin') }; }
/** 仲間の取り分を引いた、自分の分 */
export const share = (yen, cut) => hundred(yen * (1 - cut));
/* もうけ。hits / of = 目もりの当たり */
export const atmTake = (hits, of, rnd = Math.random) => (hits ? hundred((180_000 + 200_000 * rnd()) * (0.3 + 0.7 * (hits / of))) : 0);
export const vanTake = (hits, of, rnd = Math.random) => hundred((2_300_000 + 700_000 * rnd()) * (0.55 + 0.45 * (hits / of)));
export const vaultTake = (hits, of, rnd = Math.random) => (hits < 2 ? 0 : hundred((7_000_000 + 2_000_000 * rnd()) * (0.4 + 0.6 * (hits / of))));
/** 荷物の値段。hp = トラックの傷（100 = 無傷） */
export const cargoTake = (hp, k = 0.5) => hundred((900_000 + 700_000 * k) * (0.35 + 0.65 * Math.max(0, Math.min(1, hp / 100))));
/** 豪邸で見つかる物。順番は毎回まぜる。[種類, 値] cash 円・hot 盗品の名前・code 金庫の番号・none */
export function lootOf(n, rnd = Math.random) { const L = [['code'], ['hot', 'ring'], ['cash', hundred(30_000 + rnd() * 70_000)], ['hot', rnd() < 0.5 ? 'pearl' : 'coin'], ['none'], ['cash', hundred(15_000 + rnd() * 40_000)], ['none'], ['hot', 'pearl']].slice(0, n); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
export const safeTake = (hits, of, rnd = Math.random) => (hits ? hundred((250_000 + 750_000 * rnd()) * (hits / of)) : 0);
/** 家の人が帰るまでの秒 */
export const HOME_SEC = 80, NOISE = 1.6;
/** 同じ種類の仕事を、次にできるまでの日数 */
export const REST = { atm: 2, home: 3, cargo: 1, sneak: 1, van: 1, museum: 5, vault: 5 };
