import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDS, GROUPS, run, search, usable } from '../../openworld/src/admin/commands.js';
import { AWAY, YOMI } from '../../openworld/src/admin/commands-more.js';
import { ASK, CHAT, GIFT, RUMOR, SNS, SNS_AWAY, rivalOf, wordOf } from '../../openworld/src/admin/commands-sns.js';
import { createSnsAct } from '../../openworld/src/admin/act-sns.js';
import { TALK } from '../../openworld/src/play/live-lines.js';
import { ASKS, askOf } from '../../openworld/src/play/live-asks.js';
import { RIVALS, placeOf } from '../../openworld/src/play/live-grow.js';
import { freshLive, freshRun, pretend } from '../../openworld/src/play/stream-rules.js';
import { createFeed, freshSns } from '../../openworld/src/sns/feed.js';
import { trendsOf } from '../../openworld/src/sns/trend.js';
import * as JP from '../../openworld/src/sns/lines-jp.js';
import * as US from '../../openworld/src/sns/lines-us.js';

const spy = () => new Proxy({ calls: [] }, { get: (o, k) => (k === 'calls' ? o.calls : k === 'places' ? () => ['駅前'] : k === 'carName' ? (n) => n : (...a) => { o.calls.push([k, ...a]); return 'ok'; }) });
const world = (land = 'jp') => {
  const save = { live: freshLive(), sns: null, yen: 0 }, S = (save.sns = { ...freshSns(), time: 50 }), clock = { day: 3, hour: 12 }, said = [], G = { land: { id: land, base: land } }, F = createFeed(S, { now: () => S.time, land: () => land, hour: () => 12, rain: () => 0, friends: () => ({}), day: () => 3, burn: () => 0 }), log = [];
  const P = { $: (y) => '¥' + y, sns: { S, F, start() { if (!S.on) { F.fill(); F.join('てすと', 'test'); } } }, stream: { on: false, check: (k) => log.push(['check', k]), desk: { hold: (n) => log.push(['hold', n]), chat: (k) => log.push(['chat', k]), gift: (y) => log.push(['gift', y]), ask: (k) => k !== 'drift', raid: () => 120 } }, watch: { on: false, no: () => '', open(i) { this.on = true; log.push(['watch', i]); } } };
  return { save, S, F, P, clock, said, log, A: createSnsAct({ G, save, clock }, P) };
};
test('SNS と配信のコマンドは 16 個。読み方・ボタン・組が全部ある', async () => {
  const n = Object.keys(SNS); assert.equal(n.length, 16); assert.ok(Object.keys(COMMANDS).length >= 80); for (const k of n) { assert.equal(COMMANDS[k], SNS[k]); assert.ok(YOMI[k] && GROUPS.includes(SNS[k].g) && SNS[k].use.startsWith('/' + k), k); const A = spy(), Q = typeof SNS[k].quick === 'function' ? SNS[k].quick(A) : SNS[k].quick; assert.ok(Q.length, k); for (const [t, a] of Q) { assert.ok(t); const r = await run(`/${k} ${a}`, { tier: 'creator', link: {}, A }); assert.ok(r.ok, `/${k} ${a} ${r.text}`); } assert.equal(A.calls.length, Q.length); }
  for (const k of SNS_AWAY) assert.ok(AWAY.has(k) && SNS[k]); assert.ok(usable('creator', 'SNS').length >= 7); assert.ok(search('creator', 'とれんど').some(([k]) => k === 'trend')); assert.ok(search('creator', 'KAGE', spy()).some(([k]) => k === 'watch'));
});
test('変な入力と、階級の足りない人は断る', async () => {
  const A = spy(), C = { tier: 'creator', link: {}, A }; for (const s of ['/follower', '/follower -1', '/follower 1.5', '/trend', '/trend ###', '/rumor kill', '/rumor __proto__', '/viewers 9999999', '/chat kill', '/chat constructor', '/gift gold', '/ask go', '/ask tease', '/watch', '/watch だれか', '/collab', '/burn 100']) { const r = await run(s, C); assert.equal(r.ok, false, s); assert.ok(r.text.length > 2); } assert.equal(A.calls.length, 0);
  for (const [t, ok] of [[null, 0], ['petit', ['watch', 'chat', 'ask']], ['normal', ['rumor', 'praise', 'harsh', 'crowdin', 'burn']], ['full', ['follower', 'buzz', 'trend', 'brand', 'viewers', 'collab']], ['head', ['gift']], ['super', ['top']]]) if (ok) for (const k of ok) assert.ok(usable(t).some(([n]) => n === k), `${t} ${k}`); else assert.equal(usable(t).length, 0); assert.ok(!usable('full').some(([k]) => k === 'gift')); assert.ok(!usable('admin').some(([k]) => k === 'top'));
});
test('出す文と種類は、ゲームに本当にある。人が死ぬ話は選べない', () => {
  for (const k in CHAT) assert.ok(TALK[k], k); for (const k in RUMOR) assert.ok(JP.EVENT[k] && US.EVENT[k], k); for (const k in ASK) assert.ok(ASKS[k] && !ASKS[k].bad, k); assert.equal(Object.keys(GIFT).length, 4); assert.ok(!CHAT.kill && !RUMOR.kill && !RUMOR.hurt); assert.equal(rivalOf('ピアノ'), 9); assert.equal(rivalOf('kage'), 6); assert.equal(rivalOf(''), -1); assert.equal(wordOf(['# 深夜の', 'ラーメン！<b>']), '深夜のラーメンb'); assert.equal([...wordOf(['あ'.repeat(40)])].length, 16);
});
test('SNS: フォロワー・トレンド 1 位・うわさ・依頼', () => {
  for (const land of ['jp', 'us']) { const { A, S, F } = world(land); A.follower(5000); assert.ok(S.fans >= 5000 && S.on); for (const w of ['今日はいい日', '伝説の配信']) { A.trend(w); assert.equal(trendsOf(S, land, 3, S.time)[0].tag, '#' + w); const L = F.about(trendsOf(S, land, 3, S.time)[0]); assert.ok(L.length === 8 && L.every((q) => q.text.includes('#' + w))); } for (let i = 0; i < 12; i++) A.trend('ことば' + i); assert.ok(S.hot.length <= 8); const n = F.list.length; A.rumor('money'); S.time += 1; F.step(0.01, true); assert.ok(F.list.filter((q) => q.hot).length >= 1, `${land} ${n}`); A.brand(); assert.ok(S.deal && S.dm['b:' + S.deal.brand].length); assert.throws(() => A.brand(), /依頼/); }
});
test('SNS: 投稿が広まる・コメントが付く。投稿が無い時は断る', () => {
  const { A, S, F } = world(); assert.throws(() => A.buzz(), /投稿/); assert.throws(() => A.praise(), /投稿/); F.post({ text: 'こんにちは', kind: 'city', score: 40, sc: ['sea'] }); const q = S.posts[0], g = q.goal; A.praise(); assert.ok(q.cm.length >= 3 && new Set(q.cm.map((c) => c.who)).size === q.cm.length); const n = q.cm.length; A.harsh(); assert.ok(q.cm.length > n); A.buzz(); assert.ok(q.goal > g * 10); for (let i = 0; i < 30; i++) { S.time += 0.3; F.step(0.3, false); } assert.ok(q.likes > 2000, String(q.likes)); assert.ok(S.fans > 100);
});
test('配信: 配信していない時は断る。見せかけの人数では、登録者・お金・点が増えない', () => {
  const { A, P, save, log } = world(); for (const f of [() => A.viewers(10), () => A.chat('up'), () => A.gift('whale'), () => A.ask('dance'), () => A.crowdin()]) assert.throws(f, /配信中/); P.stream.on = true; A.viewers(10_000); A.chat('up'); A.gift('whale'); assert.match(A.ask('dance'), /リクエスト/); assert.throws(() => A.ask('drift'), /場所/); A.crowdin(); assert.deepEqual(log, [['hold', 10_000], ['chat', 'up'], ['gift', 10_000]]);
  const L = freshLive(), R = freshRun(L, 'talk', 0); R.hold = { n: 1e6, left: 180 }; const s = [L.subs, R.got, R.sum, R.tips]; let t = 0; for (; R.hold; t += 0.1) { assert.equal(pretend(L, R, 0.1, 21), 0); if (t > 11 && R.hold) assert.equal(R.v, 1e6); } assert.ok(t > 179 && t < 181); assert.deepEqual([L.subs, R.got, R.sum, R.tips], s); assert.ok(R.top < 1000);
  A.burn(90); assert.equal(save.live.heat, 90); save.live.ban = 9; A.burn(0); assert.equal(save.live.ban, 0); A.collab(4); assert.deepEqual(save.live.col, { i: 4, day: 3, ok: 0 }); A.top(); for (const d of [3, 5, 7.99]) assert.equal(placeOf(save.live, d), 1, String(d));
});
test('配信: 今の場所でできないリクエストは作らない', () => { const R = freshRun(freshLive(), 'talk', 0), c = { mode: 'walk', seat: false, room: false, people: 3, day: true }; assert.equal(askOf(R, 'dance', c).k, 'dance'); assert.equal(askOf(R, 'drift', c), null); assert.equal(askOf(R, 'dance', { ...c, mode: 'car' }), null); });
test('見る: 見られない理由があれば、そのまま伝える', () => { const { A, P, log } = world(); assert.match(A.watch(9), /ピアノ/); assert.deepEqual(log, [['watch', 9]]); P.watch.on = false; P.watch.no = () => '警察に追われている間は、見られません。'; assert.throws(() => A.watch(1), /警察/); assert.equal(RIVALS.length, 12); });
