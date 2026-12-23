// 仕事（純ロジック）: 配達・タクシー・レース。行き先と残り時間と給料を決めて、進み具合を返す
import { spotAround } from './spots.js';

export const JOBS = {
  deliver: { name: '配達', text: '荷物を受け取って、時間までに届けます。歩きでも車でも、できます。' },
  taxi: { name: 'タクシー', text: '車で客を乗せて、行き先まで運びます。ていねいに走ると、チップが増えます。', car: 1 },
  race: { name: 'タイムアタック', text: '光る輪を順番に通ります。早いほど、賞金が増えます。', car: 1 },
};
const ITEMS = ['できたてのお弁当', '花束', '大事な書類', '小さな箱', 'ケーキ', '本の包み', '楽器のケース', '温かいスープ'], WHERE = ['会社の受付', 'アパートの 3 階', '一軒家', '美容室の裏口', '待っているお客さん', '警備室'];
/** 仕事の腕前 → 給料の倍率 */
export const rate = (lv) => 1 + Math.min(20, lv) * 0.12;
/** 仕事を始める。ctx = { land, rnd, x, z, lv, from 受け取る所（店の前なら、もう受け取っている） } */
export function startJob(kind, ctx) {
  const { land, rnd, x, z, lv = 0 } = ctx, k = rate(lv), D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  if (kind === 'deliver') { const a = ctx.from || spotAround(land, rnd, x, z, 60, 190), b = spotAround(land, rnd, a.x, a.z, 260, 620), d = D(a, b), what = ITEMS[Math.floor(rnd() * ITEMS.length)], to = WHERE[Math.floor(rnd() * WHERE.length)]; return { kind, stage: ctx.from ? 'drop' : 'pick', a, b, what, to, left: ctx.from ? d / 3.1 + 55 : 240, time: d / 3.1 + 55, pay: Math.round((2600 + d * 16) * k / 10) * 10, crash: 0 }; }
  if (kind === 'taxi') { const a = spotAround(land, rnd, x, z, 80, 260), b = spotAround(land, rnd, a.x, a.z, 420, 1100), d = D(a, b); return { kind, stage: 'pick', a, b, what: 'お客さん', left: 240, time: d / 5.2 + 60, pay: Math.round((2200 + d * 15) * k / 10) * 10, crash: 0, wait: 0 }; }
  const pts = []; let p = { x, z }; for (let i = 0; i < 6; i++) { p = spotAround(land, rnd, p.x, p.z, 170, 300); const n = land.roads.nearest(p.x, p.z); pts.push({ x: n.x, z: n.z }); } let len = 0, q = { x, z }; for (const o of pts) { len += Math.abs(o.x - q.x) + Math.abs(o.z - q.z); q = o; } return { kind, stage: 'run', pts, i: 0, a: pts[0], b: pts[5], t: 0, par: len / 14, left: len / 6 + 30, pay: Math.round((22000 + len * 14) * k / 100) * 100, crash: 0 };
}
/** 今の行き先 */
export const goalOf = (j) => (j.kind === 'race' ? j.pts[j.i] : j.stage === 'pick' ? j.a : j.b);
/** 1 こま。me = { x, z, y, v 速さ, car }。戻り値: null か { ev: 'pick' | 'gate' | 'done' | 'fail', pay, text } */
export function stepJob(j, dt, me) {
  j.left -= dt; const g = goalOf(j), d = Math.hypot(g.x - me.x, g.z - me.z), low = Math.abs(me.y || 0) < 2.4; if (j.left <= 0) return { ev: 'fail', text: j.kind === 'taxi' && j.stage === 'pick' ? 'お客さんは、別の車に乗ってしまいました。' : '時間切れです。' };
  if (j.kind === 'race') { j.t += dt; if (!me.car || d > 13 || !low) return null; if (++j.i < j.pts.length) return { ev: 'gate', text: `${j.i} / ${j.pts.length}` }; const r = j.t < j.par ? 1 : j.t < j.par * 1.25 ? 0.6 : 0.3; return { ev: 'done', pay: Math.round(j.pay * r), text: `${j.t.toFixed(1)} 秒。${r === 1 ? 'すばらしい走り！' : r > 0.5 ? 'いいタイムです。' : '完走しました。'}` }; }
  if (j.kind === 'taxi' && (!me.car || me.v > 1.2 || d > 9 || !low)) { j.wait = 0; return null; } if (j.kind === 'deliver' && (d > (me.car ? 6.5 : 3.2) || me.v > 7 || !low)) return null; if (j.kind === 'taxi' && (j.wait += dt) < 1.1) return null; j.wait = 0;
  if (j.stage === 'pick') { j.stage = 'drop'; j.left = j.time; return { ev: 'pick', text: j.kind === 'taxi' ? 'お客さんが乗りました。行き先へ向かいます。' : `「${j.what}」を受け取りました。${j.to}へ届けます。` }; }
  const quick = Math.max(0, j.left / j.time), tip = Math.round((j.pay * (0.1 + quick * 0.35) * Math.max(0, 1 - j.crash * 0.34)) / 10) * 10; return { ev: 'done', pay: j.pay + tip, tip, text: j.kind === 'taxi' ? 'ありがとう。おつりは、とっておいて。' : 'お届け完了です。' };
}
/** 店番: 客 1 人分の、おつりの問題 */
export function tillQuiz(rnd, us = false) { const price = us ? 100 * (2 + Math.floor(rnd() * 24)) + 25 * Math.floor(rnd() * 4) : 10 * (18 + Math.floor(rnd() * 270)), note = us ? [500, 1000, 2000, 5000].find((v) => v >= price) || 5000 : [500, 1000, 2000, 5000].find((v) => v >= price) || 5000, ans = note - price, S = us ? (v) => '$' + (v / 100).toFixed(2) : (v) => '¥' + v.toLocaleString('ja-JP'), step = us ? 25 : 10, set = new Set([ans]); while (set.size < 3) { const w = ans + (Math.floor(rnd() * 9) - 4) * step * (rnd() < 0.5 ? 1 : 10); if (w > 0 && w !== ans) set.add(w); } const picks = [...set].sort((a, b) => a - b); return { text: `お会計 ${S(price)}、お預かり ${S(note)}。おつりは？`, picks: picks.map(S), ok: picks.indexOf(ans) }; }
/** 塾: 子どもの算数 */
export function mathQuiz(rnd) { const a = 3 + Math.floor(rnd() * 17), b = 2 + Math.floor(rnd() * 11), m = rnd(), [t, v] = m < 0.4 ? [`${a} × ${b} は？`, a * b] : m < 0.7 ? [`${a * b} ÷ ${b} は？`, a] : [`${a * 7} − ${b * 5} は？`, a * 7 - b * 5], set = new Set([v]); while (set.size < 3) { const w = v + Math.floor(rnd() * 13) - 6; if (w !== v) set.add(w); } const p = [...set].sort((x, y) => x - y); return { text: '「先生、' + t + '」', picks: p.map(String), ok: p.indexOf(v) }; }
