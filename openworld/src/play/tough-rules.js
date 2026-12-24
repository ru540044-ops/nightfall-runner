// 繁華街のヤンキーと、アメリカのギャングの決まり（純ロジック）: いる場所・人数・見た目・持ち物・せりふ。組や国の名前、組の色は使わない。いろいろな人が混ざる
import { HP } from './fight-rules.js';

export const SIGHT = 14, CHANCE = 0.7, MOST = 12;
const hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2), LOOK = {
  jp: { kinds: ['jacket', 'tee', 'manA', 'jacket', 'sporty'], tops: [0x17171b, 0x3a2450, 0x5c1c22, 0xd9d4c8, 0x24303c, 0x7a6a3a], lows: [0x101114, 0x2a2c33, 0x4a4238, 0x1c2430], hair: [0xc9a04a, 0xb8863a, 0x7a3a1c, 0x14100d, 0xd8c48a, 0x8a2a24] },
  us: { kinds: ['tee', 'jacket', 'manA', 'worker', 'casual', 'jacket'], tops: [0x1a1b1e, 0x5b5f63, 0xd6d3ca, 0x4a4f38, 0x6b5a44, 0x2c2f36], lows: [0x23272e, 0x3a4658, 0x5a4c3c, 0x15171a], hair: [0x120d0a, 0x2b1c12, 0x5a3b20, 0x8a6a3a, 0x3a3634] },
};
/** その場所に、どのくらい出るか 0..1。0 = 出ない */
export const roughness = (land, zone) => ({ jp: { downtown: 1, denki: 0.7 }, us: { brick: 1, downtown: 0.55, strip: 0.6, harbor: 0.5, casino: 0.5, industry: 0.7 } })[land]?.[zone] || 0;
export const isNight = (h) => h >= 19 || h < 5;
/** 近くに、いくつの組がいるか */
export const groupsAt = (land, zone, hour) => { const r = roughness(land, zone); return !r ? 0 : isNight(hour) ? (r > 0.9 ? 3 : 2) : hour >= 11 ? (r > 0.9 ? 2 : 1) : r > 0.9 ? 1 : 0; };
/** 1 つの組: 2〜4 人。初めの人が頭 */
export function crewOf(land, hour, rnd = Math.random) {
  const L = LOOK[land], pick = (a) => a[Math.floor(rnd() * a.length)], n = 2 + (rnd() < (isNight(hour) ? 0.6 : 0.3) ? 1 : 0) + (isNight(hour) && rnd() < 0.3 ? 1 : 0), out = [];
  for (let i = 0; i < n; i++) { const boss = i === 0 && n > 2 && rnd() < 0.35, r = rnd(), arm = i > 1 ? '' : land === 'us' ? (i === 0 && r < (isNight(hour) ? 0.45 : 0.15) ? 'pistol' : r > 0.8 ? 'bat' : '') : r < 0.22 ? 'bat' : r < 0.4 ? 'sword' : ''; out.push({ kind: pick(L.kinds), top: hex(pick(L.tops)), low: hex(pick(L.lows)), hair: hex(pick(L.hair)), skin: 0.8 + rnd() * 0.32, size: 0.97 + rnd() * (boss ? 0.12 : 0.08), arm, max: boss ? HP.boss : HP.tough, boss, seed: rnd() }); } return out;
}
/** 倒した時に、落とすお金 */
export const dropOf = (land, boss, rnd = Math.random) => Math.round(((land === 'us' ? 3000 : 1500) + rnd() * (land === 'us' ? 9000 : 5000)) * (boss ? 2.5 : 1) / 100) * 100;
/** 断った時: 'fight' けんか・'leave' あきらめる */
export const refuse = (rnd = Math.random) => (rnd() < 0.68 ? 'fight' : 'leave');
/** 銃を見せた時: 頭が銃を持っていると、引かない事がある */
export const showGun = (armed, rnd = Math.random) => (rnd() < (armed ? 0.5 : 0.9) ? 'run' : 'fight');
/** 弾が当たる見こみ。遠いほど・走っているほど、当たらない */
export const shotChance = (d, v) => Math.max(0.06, 0.58 - d * 0.028) * (v > 4 ? 0.45 : v > 1.5 ? 0.7 : 1);
const SAY = {
  jp: { name: 'ヤンキー', look: ['なに見てんだよ。', 'あ？', 'お、いいカモ来たな。'], stop: ['おい、ちょっと待てよ。', 'そこのあんた、ちょっといい？', 'おいおい、無視すんなって。'], ask: ['なあ、金貸してくれよ。{y} でいいからさ。', 'ここ通るなら、通行料 {y} な。', '財布見せてみ？ {y} で許してやるよ。'], paid: ['話が分かるじゃん。気をつけて帰んな。', 'サンキュー。また頼むわ。'], poor: ['これだけ？ しけてんなあ…。'], leave: ['ちっ、つまんねえ。行こうぜ。', '覚えとけよ。'], fight: ['上等だ、やっちまえ！', '痛い目見たいらしいな！'], run: ['や、やべえ！ 逃げろ！', '悪かったって！'], chase: ['待てコラ！', '逃げんな！'], win: ['弱えな。財布はもらってくぜ。'] },
  us: { name: 'ギャング', look: ['何か用か？', '見ねえ顔だな。', 'ここは俺たちの通りだぜ。'], stop: ['Hey！ そこのあんた、止まれ。', 'Yo、ちょっと話そうぜ。', 'おい、どこ行くんだ？'], ask: ['財布を出しな。{y} で見逃してやる。', 'この通りを歩くには、{y} いるんだ。', '{y} 出せば、だれもけがしない。いいな？'], paid: ['いい取引だったぜ、相棒。', 'OK、行っていいぞ。'], poor: ['おいおい、これで全部かよ。'], leave: ['ふん、今日は見逃してやる。', 'もう来るなよ。'], fight: ['やっちまえ！', '後悔させてやる！'], run: ['落ち着けって！ 撃つな！', 'ずらかれ！'], chase: ['止まれって言ってんだ！', '逃がすな！'], win: ['言わんこっちゃない。もらっていくぜ。'] },
};
export const lineFor = (land, k, rnd = Math.random) => { const a = SAY[land][k]; return typeof a === 'string' ? a : a[Math.floor(rnd() * a.length)]; };
