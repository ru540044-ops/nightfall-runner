// 交番・郵便局・病院の決まり（純ロジック）: 手紙・落とし物・診察。お金は円
export const freshCivic = () => ({ mail: {}, back: [], found: 0, kept: 0, check: 0, visit: 0 });
export const COST = { letter: 110, card: 320, see: 3200, check: 8800, bed: 5400 };
/** 手紙の書き出し [選ぶ文字, 仲よしの上がり方, 値段] */
export const LETTERS = [['近況を書く', 5, 'letter'], ['ありがとうを書く', 7, 'letter'], ['きれいな絵はがきで送る', 9, 'card']];
const BACK = ['手紙、届いたよ！ 何回も読んじゃった。', '字、きれいなんだね。うれしかった！', '返事、おそくなってごめんね。また会おう！', '手紙っていいね。大切にするよ。'];
/** 手紙を出す。1 人に 1 日 1 通。戻り値 = 出せたか */
export function mail(s, id, day) { const c = s.civic; if (c.mail[id] === day) return false; c.mail[id] = day; c.back.push([id, day + 1]); return true; }
/** その日に届く返事 [友だち, 文] */
export function replies(s, day, rnd = Math.random) { const c = s.civic, now = c.back.filter((q) => q[1] <= day); c.back = c.back.filter((q) => q[1] > day); return now.filter(([id]) => s.friends[id]).map(([id]) => [id, BACK[Math.floor(rnd() * BACK.length)]]); }
/** 落ちている財布: 中のお金 */
export const walletYen = (rnd = Math.random) => Math.round((3000 + rnd() * rnd() * 42000) / 100) * 100;
/** 届けた時のお礼（1〜2 割） */
export const reward = (yen, rnd = Math.random) => Math.round((yen * (0.1 + rnd() * 0.1)) / 10) * 10;
/** 自首すると、罰金は半分 */
export const half = (fine) => Math.round(fine / 2 / 100) * 100;
/** 健康診断の結果。hp = 0〜1 */
export function checkup(s, hp = 1) {
  const L = [], n = (v, a, b) => (v < a ? 0 : v < b ? 1 : 2), f = n(s.food, 25, 60), m = n(s.mood, 25, 60), t = n(s.fit, 3, 10), h = n(hp * 100, 50, 95);
  L.push(['おなか', ['空っぽです。すぐに食べましょう', '少し減っています', '良好です'][f]], ['元気', ['疲れがたまっています。よく寝ましょう', 'ふつうです', 'とても元気です'][m]], ['体力', ['運動が足りません。歩きましょう', '平均くらいです', 'きたえられています'][t]], ['けが', ['手当てが要ります', '軽いすり傷です', 'ありません'][h]]);
  const p = f + m + t + h; return { lines: L, grade: p >= 7 ? 'A' : p >= 5 ? 'B' : p >= 3 ? 'C' : 'D' };
}
/** 病院のベッドで休む: 2 時間で、元気が 35 もどる */
export const rest = (s) => { s.mood = Math.min(100, s.mood + 35); return 2; };
