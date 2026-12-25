// お金をばらまく決まり（純ロジック）: 1 回の金額・何枚に分けるか・どこまで飛ぶか・何人来るか。子どもは、拾いに来ない
import { RATE } from '../core/money.js';
import { isKid } from './fight-rules.js';

/** 1 回の金額（円）。アメリカは、ちょうど $100 〜 $10,000,000 になる額 */
export const STEPS = [10_000, 100_000, 1_000_000, 10_000_000, 100_000_000, 1_000_000_000];
export const stepsOf = (us) => (us ? STEPS.map((y) => (y / 100) * RATE) : STEPS);
const NAME = ['1 万円', '10 万円', '100 万円', '1000 万円', '1 億円', '10 億円'];
export const nameOf = (i, us) => (us ? '$' + (100 * 10 ** i).toLocaleString('en-US') : NAME[i]);
/** 金額 y は、何段目か（0〜5） */
export const levelOf = (y, us) => { const S = stepsOf(us); let i = 0; while (i < S.length - 1 && y >= S[i + 1]) i++; return i; };

/** 分け方 [形, 数, 全体のうちの割合]。one = 1 枚、fan = ひとつかみ、wad = 帯つきの札束、pile = 札束の山 */
const SPLIT = [
  [['one', 10, 1]], [['one', 20, 1]], [['one', 20, 0.2], ['fan', 16, 0.8]], [['fan', 40, 0.4], ['wad', 6, 0.6]],
  [['fan', 40, 0.1], ['wad', 40, 0.4], ['pile', 5, 0.5]], [['fan', 40, 0.02], ['wad', 60, 0.18], ['pile', 40, 0.8]],
];
/** 金額 y を、地面に落ちる物に分ける。合計は必ず y */
export function split(y, us = false) {
  const out = []; let left = Math.round(y); for (const [k, n, r] of SPLIT[levelOf(y, us)]) { const v = Math.round((y * r) / n); for (let i = 0; i < n; i++) { out.push({ k, v }); left -= v; } } out[out.length - 1].v += left; return out;
}
/** どこまで飛ぶか: far = 手からまん中まで、wide = 広がり（m） */
export const REACH = [[2.6, 1.5], [3, 2], [3.6, 2.7], [4.2, 3.6], [5, 4.8], [6, 6.4]];
/** 空に舞う、かざりのお札の数 */
export const AIR = [8, 18, 50, 120, 240, 420];
/** 気づく遠さ（m）と、集まって来る人の数（ふだんより多く） */
export const CALL = [[15, 2], [24, 5], [36, 10], [50, 16], [66, 22], [84, 28]];
export const MEN = { low: 14, all: 26 };
/** 次にまけるまでの秒と、押しつづけて続けてまける段（1000 万からは、1 回ずつ） */
export const GAP = [0.42, 0.42, 0.5, 0.7, 0.9, 1.1], AUTO = 2;
/** 地面に残る秒・1 人が持てる数・同時に落ちている数 */
export const LIFE = 40, HANDS = 12, MOST = 240;
/** パトカーが人だかりで遅れる: 半径 m・秒・次に効くまでの秒。10 万円から */
export const JAM = { from: 1, r: 60, sec: 6, rest: 20 };
export const MOOD = [1, 2, 4, 6, 9, 12], SUBS = [1, 4, 15, 60, 240, 900];
export const eventOf = (i) => (i >= 3 ? 'moneyBig' : 'money');
/** 拾いに来るか。i = 段。こわがっている人は、100 万円からは来る */
export const wants = (p, i) => !isKid(p) && !p.follow && !p.dead && !(p.down > 0) && !p.talking && !p.show && !(p.up > 0) && !(p.duck > 0) && (!(p.fear > 0) || i >= 2) && (!p.keep || !!p.tough);
