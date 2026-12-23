// 街の人のせりふ（純データ + 選び方）。国・時間・天気・その人の服（仕事）で変わる
import { US } from './talk-us.js';

const NAMES = { jp: { m: ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤'], f: ['美咲', '葵', 'さくら', '陽菜', '結衣', '凛', '真由', '香織', '彩', '千尋'] }, us: { m: ['Mike', 'James', 'Carlos', 'Tyrone', 'Kevin', 'Ben', 'Luis', 'Dan', 'Marcus', 'Joe'], f: ['Emily', 'Ashley', 'Maria', 'Grace', 'Kim', 'Olivia', 'Tasha', 'Zoe', 'Nina', 'Kate'] } };
export const WOMEN = new Set(['ladyA', 'ladyB', 'ladyC', 'office', 'casual', 'sporty', 'kidG']);
const JOB = {
  suit: ['次の会議まで、あと 5 分しかないんです。', '部長のおごりで、今夜は焼き鳥です。', '終電までには帰りたいですね…。'], office: ['お昼、どこにしようかな。駅前は、いつも並ぶんですよね。', '今日は定時で帰ると決めました。', 'この通りのパン屋、朝 7 時から開いていますよ。'],
  worker: ['道路工事は夜が本番だよ。車には気をつけてな。', '配達の仕事なら、いつでも人が足りないらしいぞ。', 'この街の下水は、昭和のころのままなんだ。'], elder: ['昔は、この辺りは一面の田んぼだったんだよ。', '川ぞいの桜は、春に見に行くといい。', '若い人は、歩くのが速いねえ。'], sporty: ['川ぞいを走ると、信号が無くて気持ちいいですよ。', '今日は 10 キロ走りました！', '公園のバスケットコート、夜でも明るいですよ。'],
  kid: ['ねえねえ、電車の運転手さんになりたいんだ！', 'お城のてっぺん、のぼったことある？', 'ゲームセンター行きたいなあ。'], kidG: ['今日、学校で絵をほめられたの。', 'あっちの神社に、ねこがいるよ。', '大きくなったら、パイロットになるの！'],
};
const ANY = ['いい天気ですね。', 'この街、夜の看板がきれいですよ。大交差点を見てください。', '環状線は 1 周 12 分くらいです。', 'あさひ空港から、アメリカ行きの飛行機が出ていますよ。', '車を借りるなら、ちゃんと返してくださいね。', '赤と白の塔、展望台まで上がれますよ。'];
const TIME = { morning: ['おはようございます。電車、混んでいますね。', '朝のコーヒーがないと、動けないんです。'], noon: ['こんにちは。お昼はもう食べました？', 'お昼どきは、どこも並んでいますね。'], evening: ['お疲れさまです。もう帰るところです。', '夕焼け、きれいですね。'], night: ['こんばんは。帰り道、気をつけて。', '夜のラーメンは、どうしてこんなにおいしいんでしょう。'], late: ['もう電車がないので、歩いて帰るところです。', 'こんな時間に、どうしました？'] };
const RAIN = ['急に降ってきましたね。傘、持っていますか？', '雨の日は、道がすべるので運転に気をつけて。', 'コンビニの傘、売り切れていました…。'], HI = ['え、私ですか？', 'はい、何でしょう？', 'どうも、こんにちは。'];
export const partOf = (h) => (h < 5 ? 'late' : h < 10.5 ? 'morning' : h < 15.5 ? 'noon' : h < 19 ? 'evening' : h < 23 ? 'night' : 'late');
/** 人ごとに決まった名前 */
export function nameOf(p, land = 'jp') { const s = NAMES[land] || NAMES.jp, a = WOMEN.has(p.kind) ? s.f : s.m, n = a[Math.floor((p.seed || 0) * 997) % a.length]; return land === 'jp' ? n + (p.kind.startsWith('kid') ? 'ちゃん' : 'さん') : n; }
/** ひとこと。n = 話した回数 */
export function lineOf(p, { hour = 12, rain = 0, n = 0, land = 'jp' } = {}) {
  const L = LINES[land] || LINES.jp, HI = L.HI, pool = [...(L.JOB[p.kind] || []), ...(L.JOB[p.kind] || []), ...(rain > 0.4 ? [...L.RAIN, ...L.RAIN] : []), ...L.TIME[partOf(hour)], ...L.ANY].filter((t) => !(rain > 0.4 && t.startsWith('いい天気'))); if (n === 0 && p.seed > 0.72) return HI[Math.floor(p.seed * 100) % HI.length]; return pool[Math.floor((p.seed * 131 + n * 7.13) % 1 * pool.length) % pool.length];
}
export const LINES = { jp: { JOB, ANY, TIME, RAIN, HI }, us: US };
