// 飛行機の席の決まり（純ロジック）: 3 つのクラスの値段・食事・疲れ方と、空の上の時間の進み方
export const CLASSES = {
  eco: { name: 'エコノミークラス', short: 'エコノミー', yen: 24_800, seat: '42A', rank: 0, text: '3 席ずつ並んだ席。前の席の背中に、小さな画面があります。', perk: '機内食 2 回・映画', tired: 34, sleep: 5, rest: 14, film: 7, desk: 1 },
  biz: { name: 'ビジネスクラス', short: 'ビジネス', yen: 86_800, seat: '5A', rank: 1, text: 'まっすぐ倒れてベッドになる席。となりとの間に壁があります。', perk: '専用ラウンジ・和食か洋食・ベッドになる席', tired: 16, sleep: 7, rest: 18, film: 11, desk: 1.1 },
  first: { name: 'ファーストクラス', short: 'ファースト', yen: 198_400, seat: '2A', rank: 2, text: '扉のついた、自分だけの部屋。本物のベッドと、大きな画面があります。', perk: '専用ラウンジ・コース料理・個室とベッド', tired: 6, sleep: 8, rest: 22, film: 16, desk: 1.2 },
};
export const CLASS_IDS = Object.keys(CLASSES);
/** 食事: [名前, おなか, 元気, 説明]。1 回目と、着陸の前の 2 回目 */
export const MEALS = {
  eco: [[['照り焼きチキンのごはん', 38, 4, 'アルミの器をあけると、湯気が出ました。'], ['トマトのパスタ', 36, 4, '丸いパンと、小さなサラダがついています。']], [['あたたかいサンドイッチ', 20, 3, '紙の箱に入っています。コーヒーもどうぞ。']]],
  biz: [[['和食の御膳', 60, 14, '焼き魚・小鉢・炊きたてのごはん。お椀は、だしのいい香りです。'], ['牛ひれ肉のステーキ', 66, 14, '白い布をしいた机に、ナイフとフォークが並びます。']], [['具だくさんのうどん', 30, 8, '好きな時に頼めます。'], ['卵料理と焼きたてのパン', 34, 8, '卵の焼き加減まで、選べました。']]],
  first: [[['懐石のコース', 80, 26, '八寸・お造り・椀物・和牛の炭火焼き。器も、季節に合わせてあります。'], ['フランス料理のコース', 86, 26, 'キャビア・オマールえび・和牛のロースト。料理長が、席まで来てくれました。']], [['鯛茶漬け', 36, 14, 'だしをかけると、ふわっと香ります。'], ['トリュフのオムレツ', 40, 14, '目の前で、切り分けてくれます。']]],
};
/** 1 回の旅。hours = 飛んでいる時間 */
export function createTrip(cls, hours) {
  const C = CLASSES[cls]; let left = hours, tired = C.tired, served = 0, slept = 0; const T = {
    cls, C, hours, get left() { return left; }, get done() { return left <= 0.01; }, get k() { return 1 - left / hours; }, get served() { return served; }, get slept() { return slept; }, get tired() { return Math.max(0, tired); },
    /** 次の食事（無ければ null）。2 回目は、半分より後 */
    get menu() { return served === 0 ? MEALS[cls][0] : served === 1 && left <= hours * 0.5 ? MEALS[cls][1] : null; },
    spend(h) { const d = Math.min(left, h); left -= d; return d; }, eat() { served++; return T.spend(1); }, film() { return T.spend(2); },
    /** 眠る。よく眠れる席ほど、疲れが取れる */
    sleep() { const d = T.spend(C.sleep); slept += d; tired -= C.rest * (d / C.sleep); return d; },
    /** 着いた時の、元気の増減 */
    arrive() { return -Math.round(Math.max(0, tired)) + (cls === 'first' ? 12 : 0); },
  }; return T;
}
export const pad2 = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} 時間${m % 60 ? ` ${m % 60} 分` : ''}`; };
