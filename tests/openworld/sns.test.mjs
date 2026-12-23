// SNS: 投稿・人気・依頼・人の表・文の整合
import assert from 'node:assert/strict';
import test from 'node:test';
import * as JP from '../../openworld/src/sns/lines-jp.js';
import * as US from '../../openworld/src/sns/lines-us.js';
import { CAST, SHOPS, castOf, friendOf, whoIs } from '../../openworld/src/sns/people.js';
import { createFeed, freshSns } from '../../openworld/src/sns/feed.js';
import { agoOf, dealFor, grown, likesFor, many, scoreOf } from '../../openworld/src/sns/fame.js';
import { STOCK } from '../../openworld/src/play/goods.js';
import { DISHES } from '../../openworld/src/world/shop/dishes.js';
import { createKit } from '../../openworld/src/world/home/kit.js';
import { createMesher } from '../../openworld/src/world/jp/mesh.js';

const rng = (s = 7) => () => ((s = (s * 16807) % 2147483647) / 2147483647), FR = { jp5: { name: '佐藤さん', kind: 'manA', land: 'jp', seed: 0.4, v: 20 } };
function rig(land = 'jp', friends = FR, fans = 0) { const w = { t: 100, now: () => w.t, land: () => land, hour: () => w.t % 24, rain: () => 0, friends: () => friends, rnd: rng() }, S = freshSns(); S.fans = fans; return { w, S, F: createFeed(S, w) }; }
test('人の表: ID が重ならず、話すことに文があり、写真の名前が本当にある', () => {
  const all = [...CAST.jp, ...CAST.us, ...SHOPS]; assert.equal(new Set(all.map((p) => p.id)).size, all.length); assert.equal(new Set(all.map((p) => p.at)).size, all.length); for (const p of all) { assert.match(p.at, /^[a-z0-9._]+$/); for (const t of p.topics) if (t !== 'brand') assert.ok((p.land === 'us' ? US : JP).POSTS[t]?.a?.length, p.id + t); if (p.brand) assert.equal(JP.BRAND[p.brand].length, 2); }
  for (const [D, i] of [[JP, 1], [US, 2]]) for (const [t, G] of Object.entries(D.POSTS)) for (const l of Object.values(G).flat()) { const food = ['cafe', 'meal', 'home'].includes(t); if (food) assert.ok(DISHES[l[i]], t + l[0]); else if (t === 'item') assert.ok(STOCK[l[i]], l[0]); else assert.equal(l[i], undefined); if (D === US) assert.ok(l[1]); }
  assert.equal(friendOf('jp5', FR.jp5).name, '佐藤'); assert.equal(whoIs('f:jp5', FR).friend, 1); assert.equal(whoIs('f:x', {}), null); assert.ok(castOf('jp', FR).length > 20);
});
test('人気: よいカメラ・よい服・フォロワーで、いいねが増える', () => {
  assert.ok(scoreOf({ cam: 5, chic: 80, self: 1 }) > scoreOf({ cam: 1, chic: 80, self: 1 }) + 25); assert.ok(scoreOf({ cam: 1, night: 1 }) < scoreOf({ cam: 1, night: 0 }) - 10); assert.ok(scoreOf({ cam: 5, fresh: 1 }) > scoreOf({ cam: 5, fresh: 0 })); assert.ok(likesFor(1000, 80, 21) > likesFor(1000, 30, 21) * 1.8); assert.ok(likesFor(1000, 80, 21) > likesFor(1000, 80, 3)); assert.ok(likesFor(100, 90, 21, 0, 1) > likesFor(100, 90, 21, 0, 0.5) * 5); assert.equal(grown(0), 0); assert.ok(grown(20) > 0.99);
  assert.equal(many(1234), '1,234'); assert.equal(many(12300), '1.2万'); assert.equal(many(4200000), '420万'); assert.equal(agoOf(0), 'たった今'); assert.equal(agoOf(0.5), '30 分前'); assert.equal(agoOf(50), '2 日前'); assert.equal(dealFor(50), null); assert.ok(dealFor(20000).pay >= 3000);
});
test('流れる投稿: 用意すると 12 個、同じ文が続かず、時間がたつと増える', () => { for (const land of ['jp', 'us']) { const { w, F, S } = rig(land); F.fill(); F.join('テスト', 'test'); assert.equal(F.list.length, 12); assert.ok(new Set(F.list.map((q) => q.text)).size >= 10); assert.ok(F.list.every((q) => q.shot && q.likes >= 0 && F.known(q.who))); assert.ok(F.stories.length > 4 && F.shorts.length === 4); if (land === 'us') assert.ok(F.list.filter((q) => q.shot.k !== 'poster' && !F.known(q.who).friend).every((q) => q.ja)); const n = F.list[0].id; for (let i = 0; i < 40; i++) { w.t += 0.1; F.step(0.1, true); } assert.notEqual(F.list[0].id, n); assert.ok(F.list.length <= 34); assert.ok(S.unread >= 1); assert.equal(F.wall('b:orca').length >= 6, true); } });
test('自分の投稿: いいね・コメント・フォロワー・お知らせが、少しずつ増えて止まる', () => {
  const { w, F, S } = rig('jp', FR, 500); F.fill(); F.join('自分', 'me'); const { q } = F.post({ img: 1, text: '夕日', place: '星渡駅', kind: 'city', score: 80 }), f0 = S.fans; let last = 0; for (let i = 0; i < 300; i++) { w.t += 0.1; F.step(0.1, false); assert.ok(q.likes >= last); last = q.likes; } assert.ok(q.likes >= q.goal * 0.98, q.likes + '/' + q.goal); assert.ok(q.cm.length >= 2); assert.ok(S.fans > f0); assert.ok(S.fans < f0 + q.goal); assert.ok(S.notes.some((n) => n.k === 'like')); const f1 = S.fans; for (let i = 0; i < 50; i++) { w.t += 1; F.step(1, false); } assert.ok(S.fans - f1 < 5);
  for (let i = 0; i < 30; i++) F.post({ img: 10 + i, text: '', place: 'x' + i, score: 20 }); assert.equal(S.posts.length, 24); assert.equal(JSON.parse(JSON.stringify(S)).posts.length, 24); assert.ok(JSON.stringify(S).length < 30000);
});
test('いいね・コメント・フォロー・メッセージ', () => { const { w, F, S } = rig(); F.fill(); F.join('自分', 'me'); const q = F.list[0], n = q.likes; F.like(q); assert.equal(q.likes, n + 1); F.like(q, true); assert.equal(q.likes, n + 1); F.like(q); assert.equal(q.likes, n); assert.equal(F.comment(q, '   '), false); assert.ok(F.comment(q, 'すごい')); assert.equal(q.cm.at(-1).who, 'me'); assert.equal(F.follow('ren'), true); assert.equal(F.follow('ren'), false); F.send('f:jp5', '元気？'); for (let i = 0; i < 20; i++) { w.t += 0.02; F.step(0.02, true); } assert.equal(S.dm['f:jp5'].length, 2); assert.equal(S.dm['f:jp5'][1].me, 0); F.event('chase'); for (let i = 0; i < 20; i++) { w.t += 0.05; F.step(0.05, true); } assert.ok(F.list.some((p) => p.hot)); });
test('お店の依頼: 受けて、店で撮った写真を投稿すると報酬。期限が過ぎると消える', () => { const { w, F, S } = rig('jp', {}, 20000); F.fill(); F.join('自分', 'me'); for (let i = 0; i < 9 && !S.deal; i++) F.day(); assert.ok(S.deal); const b = S.deal.brand, pay = S.deal.pay; assert.equal(F.post({ img: 1, score: 50, brand: b }).paid, 0); F.deal(true); assert.equal(F.post({ img: 2, score: 50, brand: '' }).paid, 0); assert.equal(F.post({ img: 3, score: 50, brand: b }).paid, pay); assert.equal(S.deal, null); for (let i = 0; i < 9 && !S.deal; i++) F.day(); F.deal(true); w.t += 49; F.step(0.1, false); assert.equal(S.deal, null); });
test('料理の形は、全部作れて軽い', () => { for (const [k, f] of Object.entries(DISHES)) { const M = createMesher(0, 0); M.at(0, 0, 0); f(createKit(M, M, { wood: 1, dark: 1 }, rng())); assert.ok(M.tris > 60 && M.tris < 24000, k + ' ' + M.tris); } });
