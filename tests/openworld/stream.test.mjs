// 生配信の決まり: 人・投げ銭・あきられる・炎上・配信停止・あやまる
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, BAN_AT, banDay, canLive, cool, freshLive, freshRun, moodOf, perform, prime, rankOf, sorry, stageOf, tick } from '../../openworld/src/play/stream-rules.js';
import { commentOf } from '../../openworld/src/play/live-chat.js';
import { FULL, fill } from '../../openworld/src/play/wallet.js';
import { CLIPS, poseOf } from '../../openworld/src/people/motion.js';

const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
/** sec 秒の配信。plan(t) = その時にやる事 */
const live = (L, sec, plan, hour = 20, r = lcg(3)) => { const R = freshRun(L); for (let t = 0; t < sec; t += 0.1) { const k = plan(+t.toFixed(1)); if (k) perform(L, R, k); tick(L, R, 0.1, hour, r); } return R; };
const every = (n, L) => (t) => (Math.abs(t % n) < 0.05 && t > 1 ? L[Math.round(t / n) % L.length] : '');

test('迷惑な事をするほど、人と投げ銭が増える', () => {
  const run = (L) => { let v = 0, y = 0, h = 0; for (let s = 1; s < 9; s++) { const l = freshLive(), R = live(l, 180, L.length ? every(20, L) : () => '', 20, lcg(s)); v += R.top; y += R.tips; h += l.heat; } return [v / 8, y / 8, h / 8]; };
  const calm = run([]), nice = run(['tour', 'dance']), bad = run(['tease', 'sing', 'road', 'fight']); assert.ok(nice[0] > calm[0] * 1.3, `${calm} ${nice}`); assert.ok(bad[0] > nice[0] * 1.5, `${nice} ${bad}`); assert.ok(bad[1] > nice[1]); assert.ok(bad[2] > 40 && nice[2] < 10);
  assert.ok(bad[1] > 1500 && bad[1] < 40_000, `はじめての 3 分の投げ銭 ${bad[1]}`);
});
test('人気者の配信は、もうかるが、働くのをこわさない', () => { let y = 0; for (let s = 1; s < 7; s++) { const l = { ...freshLive(), subs: 30_000 }; y += live(l, 180, every(20, ['tease', 'win', 'sing', 'chase']), 21, lcg(s)).tips; } y /= 6; assert.ok(y > 15_000 && y < 160_000, String(y)); });
test('同じ事ばかりだと、あきられる。時間がたつと、もどる', () => { const L = freshLive(), R = freshRun(L), a = perform(L, R, 'dance'), b = perform(L, R, 'dance'), c = perform(L, R, 'dance'); assert.ok(a > b && b > c && c < a * 0.4); for (let t = 0; t < 260; t += 0.5) tick(L, R, 0.5, 12, () => 0.9); assert.equal(perform(L, R, 'dance'), a); });
test('炎上: 段階が上がり、いっぱいで配信停止。次の日いっぱい', () => {
  assert.deepEqual([0, 24, 25, 50, 75, 99.9, 100].map(stageOf), [0, 0, 1, 2, 3, 3, 4]); const L = freshLive(), R = freshRun(L); let n = 0; while (L.heat < BAN_AT) { perform(L, R, ['shoot', 'shop', 'mug'][n++ % 3]); assert.ok(n < 20); } assert.ok(n >= 6 && L.heat === BAN_AT);
  L.ban = banDay(5); assert.ok(!canLive(L, 5) && !canLive(L, 6) && canLive(L, 7)); assert.ok(canLive(freshLive(), 1));
  L.heat = 80; L.subs = 1000; sorry(L, 0, 7); assert.equal(L.heat, 68); sorry(L, 3, 8); assert.equal(L.heat, 18); assert.ok(L.subs < 1000 && L.subs > 900 && L.sorry === 8); cool(L); cool(L); assert.equal(L.heat, 0); perform(L, R, 'tour'); assert.equal(L.heat, 0);
});
test('数字がこわれない・時間帯・よび名・コメント', () => {
  const L = { ...freshLive(), subs: 5e6, heat: 99 }, R = live(L, 600, every(7, Object.keys(ACTS)), 22); for (const v of [R.v, R.top, R.tips, R.got, R.hype, L.subs, L.heat]) assert.ok(Number.isFinite(v) && v >= 0); assert.ok(L.heat <= BAN_AT && R.hype <= 1.5 && Number.isInteger(R.tips)); assert.equal(perform(L, R, 'なし'), 0);
  assert.ok(prime(21) > prime(12) && prime(12) > prime(4)); assert.equal(new Set([0, 500, 5000, 50_000, 5e5].map(rankOf)).size, 5); const r = lcg(8); for (const k of [...Object.keys(ACTS), 'start', 'calm', 'up', 'hot', 'tip', 'x']) for (let i = 0; i < 9; i++) { const c = commentOf(k, r); assert.ok(c.who && c.text && c.text.length < 24, k); } for (let t = 0; t < 40; t++) assert.ok(commentOf(moodOf(L, { ...R, t }, r), r).text);
});
test('セーブ: 前のセーブに、配信の項目が足される', () => { const s = fill({ homes: [], live: { subs: 12 } }); assert.deepEqual(s.live, { ...freshLive(), subs: 12 }); assert.deepEqual(fill({ homes: [] }).live, FULL.live); });
test('配信の体の動きが、こわれない・つながる', () => { for (const k of ['film', 'filmWalk', 'dance', 'sing', 'tease', 'floor']) { assert.ok(CLIPS[k], k); const a = poseOf(k, 0).slice(), b = poseOf(k, 0.9999).slice(); assert.ok(a.every(Number.isFinite)); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.02, `${k} ${i}`)); } });

// ---- 見ている人とのやり取り・機材・順位 ----
import { ASKS, GIFTS, QS, TITLES, answer, askFor, askPay, dearGain, doneAsk, fitOf, giftOf, lateAsk, metAsk, stepAsk, stepTroll, talkFor, thank, tierOf, tipBy, topOf } from '../../openworld/src/play/live-asks.js';
import { GEAR, MEMBER_AT, PRIZE, RIVALS, board, boost, buzzOf, closeWeek, collabFor, memberPay, membersOf, placeOf, raidFor, rivalPt, score, weekOf } from '../../openworld/src/play/live-grow.js';
import { fameOf } from '../../openworld/src/play/live-fans.js';
import { FRAMES, cropOf, orderOf } from '../../openworld/src/play/clips.js';
import { pathOf } from '../../openworld/src/ui/live-result.js';

const place = (o = {}) => ({ mode: 'walk', seat: false, room: false, self: false, speed: 0, kmh: 0, bike: false, jumps: 0, busy: false, x: 0, z: 0, people: 4, day: true, spot: { x: 300, z: 0, name: '駅' }, ...o });
test('題: 合う事をすると、盛り上がりやすい。題の名前は実在のネタだけ', () => { for (const [k, T] of Object.entries(TITLES)) { assert.ok(T.n && T.sub && T.like.length >= 2, k); for (const q of T.like) assert.ok(ACTS[q] || ['reply', 'thank', 'self', 'go', 'drive', 'jump'].includes(q), `${k} ${q}`); } const L = freshLive(), a = perform(L, freshRun(L, 'show'), 'dance'), b = perform(L, freshRun(L, 'food'), 'dance'); assert.ok(a > b * 1.3); assert.equal(fitOf('', 'dance'), 1); });
test('リクエスト: 今できる事だけ。悪いノリは、突撃か炎上中だけ', () => {
  const r = lcg(5), L = freshLive(), seen = new Set(); for (let i = 0; i < 400; i++) { const R = freshRun(L, 'talk'), q = askFor(L, R, place(), r); seen.add(q.k); assert.ok(!ASKS[q.k].bad && !['drive', 'drift'].includes(q.k) && q.text && !q.text.includes('%')); } assert.ok(seen.size >= 10, [...seen].join());
  const bad = new Set(); for (let i = 0; i < 300; i++) bad.add(askFor(L, freshRun(L, 'raid'), place(), r).k); assert.ok(bad.has('tease') && bad.has('road')); for (let i = 0; i < 100; i++) assert.ok(['drive', 'drift', 'go'].includes(askFor(L, freshRun(L, 'drive'), place({ mode: 'car' }), r).k));
  for (let i = 0; i < 100; i++) assert.ok(!['tease', 'road', 'go', 'run', 'photo', 'talkto', 'self'].includes(askFor(L, freshRun(L, 'raid'), place({ room: true }), r).k)); const R = freshRun(L, 'talk'), order = Array.from({ length: 5 }, () => askFor(L, R, place(), r).k); assert.equal(new Set(order.slice(0, 5)).size, 5, '同じ物が続かない');
});
test('リクエスト: できた・時間切れ', () => {
  const make = (k, o) => ({ k, who: 'a', left: ASKS[k].sec, on: 0, ...o }), run = (q, f, sec) => { for (let t = 0; t < sec; t += 0.1) { const e = stepAsk(q, f(t), 0.1); if (e) return e + Math.round(t); } return ''; };
  assert.equal(run(make('jump'), (t) => place({ jumps: 2 + Math.floor(t) }), 20), 'done3'); assert.match(run(make('run'), () => place({ speed: 6 }), 20), /^done[56]$/); assert.match(run(make('still'), () => place(), 30), /^done(9|10)$/); assert.match(run(make('still'), (t) => place({ speed: t % 5 < 0.2 ? 2 : 0 }), 60), /^late/); assert.match(run(make('self'), () => place({ self: true }), 20), /^done[34]$/); assert.match(run(make('drive'), () => place({ mode: 'car', kmh: 95 }), 20), /^done[12]$/);
  const q = make('go', { at: { x: 300, z: 0 }, far: 300 }); assert.match(run(q, (t) => place({ x: t * 6 }), 260), /^done4[67]$/); assert.match(run(make('dance'), () => place(), 90), /^late3[45]$/); assert.ok(metAsk(make('dance'), 'dance') && !metAsk(make('dance'), 'sing') && !metAsk(null, 'x'));
  const L = freshLive(), R = freshRun(L), h = R.hype, y = doneAsk(L, R, make('eat'), lcg(2)); assert.ok(y >= 1000 && R.tips === y && R.hype > h && L.subs > 0 && R.asks === 1); const h2 = R.hype; lateAsk(R, true); assert.ok(R.hype < h2 && R.hype > h2 - 0.05); R.kills = 1; assert.equal(doneAsk(L, R, make('eat')), 0); assert.ok(askPay({ subs: 1e5 }, make('eat'), () => 0.5) > askPay({ subs: 0 }, make('eat'), () => 0.5) * 2);
});
test('返事・荒らし・お礼・贈り物', () => {
  const r = lcg(9); for (const q of QS) assert.equal(q[1].length, 3); const L = freshLive(), R = freshRun(L, 'talk'); let q = null; for (let i = 0; i < 40 && q?.kind !== 'q'; i++) q = talkFor(L, R, r); const h = R.hype; answer(L, R, q, 0, r); assert.ok(R.hype > h); L.heat = 10; answer(L, R, q, 2, r); assert.ok(L.heat > 12); L.heat = 98; for (let i = 0; i < 9; i++) answer(L, R, q, 2, r); assert.ok(L.heat < BAN_AT, '返事だけで配信停止にならない');
  L.heat = 60; R.troll = null; let t = null; for (let i = 0; i < 200 && t?.kind !== 'troll'; i++) t = talkFor(L, R, r); assert.equal(t.kind, 'troll'); const h1 = R.hype; for (let i = 0; i < 100; i++) stepTroll(R, 0.1, r); assert.ok(R.hype < h1); answer(L, R, t, 0, r); assert.equal(R.troll, null); assert.equal(stepTroll(R, 0.1, r), false);
  const d0 = dearGain(R); thank(R, 'x'); thank(R, 'y'); assert.ok(dearGain(R) > d0 && dearGain({ dear: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i, 1])) }) <= 1.6); tipBy(R, 'x', 500); tipBy(R, 'x', 700); tipBy(R, 'y', 900); assert.deepEqual(topOf(R, 1), [['x', 1200]]);
  assert.deepEqual([100, 300, 1000, 3000, 10_000].map((y) => giftOf(y)?.[1] || ''), ['', 'flower', 'fire', 'rocket', 'whale']); assert.deepEqual([100, 500, 2000, 5000, 10_000].map(tierOf), [0, 1, 2, 3, 4]); assert.equal(GIFTS.length, 4);
});
test('機材: 買うと効く。何も無ければ 1 倍', () => { const L = freshLive(); assert.deepEqual(boost(L, { night: true, speed: 5 }), { tip: 1, batt: 1, view: 1, subs: 1 }); for (const k in GEAR) L.gear[k] = 1; const b = boost(L, { night: true, speed: 5 }); assert.ok(b.tip > 1 && b.batt < 1 && b.view > 1.9 && b.subs > 1); assert.ok(boost(L, {}).view < b.view); const run = (K) => { const l = { ...freshLive(), subs: 3000 }, R = freshRun(l); for (let i = 0; i < 1800; i++) tick(l, R, 0.1, 20, lcg(i + 3), { ...K, dear: 1 }); return R; }; assert.ok(run(b).top > run(boost(freshLive())).top * 1.4); });
test('メンバー: 1,000 人から。炎上で半分、配信停止で 0', () => { const L = freshLive(); L.subs = MEMBER_AT - 1; assert.equal(memberPay(L, 3), 0); L.subs = 10_000; const a = memberPay(L, 3); assert.ok(a > 3000 && a < 20_000, a); L.heat = 60; assert.equal(memberPay(L, 3), a / 2); L.ban = 4; assert.equal(memberPay(L, 3), 0); L.subs = 1e9; assert.ok(membersOf(L) <= 3000); });
test('週の順位: 強い人ほど上・途中でもふえる・しめ切りで賞金', () => {
  for (let i = 0; i < RIVALS.length; i++) for (let d = 1.1; d < 7.8; d += 0.7) assert.ok(rivalPt(i, d + 0.1) >= rivalPt(i, d)); const L = freshLive(), B = board(L, 7.9); assert.equal(B.length, RIVALS.length + 1); assert.equal(B[B.length - 1].me, 1); for (let i = 1; i < B.length; i++) assert.ok(B[i - 1].pt >= B[i].pt);
  score(L, { sum: 60 * 5000 }, 3); score(L, { sum: 60 * 1000 }, 4); assert.equal(Math.round(L.week.pt), 6000); assert.ok(placeOf(L, 7) < 11); assert.equal(closeWeek(L, 7), null); const w = closeWeek(L, 8); assert.ok(w.place >= 5 && w.place <= 9 && w.yen === (PRIZE[w.place - 1] || 0)); assert.equal(L.week.n, weekOf(8)); assert.equal(closeWeek(L, 8), null); assert.equal(closeWeek(freshLive(), 30), null); L.week = { n: 1, pt: 1e9 }; assert.deepEqual(closeWeek(L, 40), { place: 1, yen: PRIZE[0] });
});
test('コラボ・レイド・切り抜き・ファン', () => {
  const r = lcg(4), L = { ...freshLive(), subs: 2000 }; let c = null; for (let i = 0; i < 20 && !c; i++) c = collabFor(L, 5, r); assert.ok(RIVALS[c.i] && c.ok === 0); L.col = c; assert.equal(collabFor(L, 6, () => 0), null); assert.equal(collabFor({ ...freshLive(), subs: 10 }, 6, () => 0), null); assert.equal(collabFor({ ...freshLive(), subs: 1e4, heat: 70 }, 6, () => 0), null);
  const R = { ...freshRun(L), t: 100, hype: 1, v: 200 }; const q = raidFor(L, R, 1, () => 0.001); assert.ok(q.n > 50 && q.name); assert.equal(raidFor(L, { ...R, hype: 0.2 }, 1, () => 0), null); assert.equal(raidFor(L, { ...R, raids: 2 }, 1, () => 0), null); const b = buzzOf(L, 0.4, 100); assert.ok(b > 10 && b < 100, b); assert.ok(buzzOf({ ...L, gear: { crew: 1 } }, 0.4, 100) === b * 2); assert.ok(freshRun(L, 'talk', 80).v > freshRun(L, 'talk').v + 70);
  assert.equal(fameOf(0, 0), 0); assert.ok(fameOf(500, 0) > 0.1 && fameOf(1e7, 1e7) <= 0.8);
});
test('動画: たて長に切り取る・古い順に並ぶ・グラフの点', () => { const [x, y, w, h] = cropOf(1600, 900); assert.ok(Math.abs(w / h - 9 / 16) < 1e-9 && h === 900 && y === 0 && Math.abs(x + w / 2 - 800) < 1e-9); const p = cropOf(390, 844); assert.ok(p[2] <= 390.001 && p[3] <= 844.001); assert.deepEqual(orderOf(3), [0, 1, 2]); const o = orderOf(FRAMES + 5); assert.equal(o.length, FRAMES); assert.equal(o[0], 5); assert.equal(o[FRAMES - 1], 4); const P = pathOf([1, 5, 3], 300, 90); assert.equal(P[0][0], 0); assert.equal(P[2][0], 300); assert.ok(P[1][1] < P[2][1] && P[1][1] >= 14); });
test('セーブ: 配信の新しい項目が、前のセーブに足される。入れ物は共有しない', () => { const a = fill({ homes: [], live: { subs: 5, heat: 3 } }), b = fill({ homes: [] }); a.live.gear.mic = 1; assert.deepEqual(b.live.gear, {}); assert.equal(FULL.live.gear.mic, undefined); assert.equal(a.live.title, 'talk'); });
