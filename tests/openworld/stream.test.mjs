// 生配信の決まり: 人・投げ銭・あきられる・炎上・配信停止・あやまる
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, BAN_AT, banDay, canLive, commentOf, cool, freshLive, freshRun, moodOf, perform, prime, rankOf, sorry, stageOf, tick } from '../../openworld/src/play/stream-rules.js';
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
