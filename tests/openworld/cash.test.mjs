// お金をばらまく: 金額・分け方・行き先の合計・取り合い・パトカーの遅れ・管理者
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPolice } from '../../openworld/src/life/police.js';
import { createReact } from '../../openworld/src/life/react.js';
import { createScramble } from '../../openworld/src/life/scramble.js';
import { CLIPS, poseOf } from '../../openworld/src/people/motion.js';
import { createPile } from '../../openworld/src/play/cash-pile.js';
import { CALL, GAP, HANDS, JAM, LIFE, MEN, MOST, REACH, STEPS, eventOf, levelOf, nameOf, split, stepsOf, wants } from '../../openworld/src/play/cash-rules.js';
import { ACTS, freshLive, freshRun, perform } from '../../openworld/src/play/stream-rules.js';
import { commentOf } from '../../openworld/src/play/live-chat.js';
import { fill } from '../../openworld/src/play/wallet.js';
import { parse } from '../../openworld/src/core/save.js';
import { money } from '../../openworld/src/core/money.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { run, search } from '../../openworld/src/admin/commands.js';
import { MORE } from '../../openworld/src/admin/commands-more.js';

const lcg = (s = 7) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), FLAT = { ray: () => 1, ground: () => 0 };
test('1 回の金額は、1 万円から 10 億円まで 6 段。アメリカは、ちょうどのドル', () => {
  assert.deepEqual(STEPS, [1e4, 1e5, 1e6, 1e7, 1e8, 1e9]); const us = stepsOf(true); us.forEach((y, i) => assert.equal(money(y, { money: 'usd' }), nameOf(i, true))); assert.equal(nameOf(5, false), '10 億円'); assert.equal(nameOf(4, false), '1 億円'); assert.equal(nameOf(3, false), '1000 万円');
  for (const L of [REACH, CALL, GAP]) assert.equal(L.length, 6);
});
test('分けても、合計は必ず同じ。同時に落とせる数に収まる', () => {
  const r = lcg(); for (const us of [false, true]) for (const y of [...stepsOf(us), ...Array.from({ length: 200 }, () => 10_000 + Math.floor(r() ** 4 * 999_990_000))]) { const L = split(y, us); assert.equal(L.reduce((a, q) => a + q.v, 0), y); assert.ok(L.length <= MOST && L.every((q) => q.v > 0 && Number.isInteger(q.v)), String(y)); }
  assert.equal(levelOf(999_999, false), 1); assert.equal(levelOf(1e9, false), 5); assert.ok(split(1e9).filter((q) => q.k === 'pile').length > split(1e8).filter((q) => q.k === 'pile').length);
});
test('まいた額 = 拾われた額 + 拾いなおした額 + 飛んだ額 + 残り。お金は増えない', () => {
  const P = createPile({ rnd: lcg(3) }), r = lcg(9), sum = () => P.sum.taken + P.sum.back + P.sum.lost + P.left; let out = 0; for (let n = 0; n < 60; n++) { const y = STEPS[Math.floor(r() * 6)]; out += y; P.throw(split(y), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 2, FLAT); for (const q of P.pool) if (q.on && r() < 0.1) { P.take(q, r() < 0.3); P.take(q); } P.step(r() * 6); assert.equal(P.sum.out, out); assert.equal(sum(), out); assert.ok(P.count <= MOST); assert.equal(P.count, P.pool.filter((q) => q.on).length); }
  P.step(LIFE + 9); P.step(0.1); assert.equal(P.count, 0); assert.equal(sum(), out); P.throw(split(1e6), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 2, FLAT); P.clear(); assert.equal(sum(), out + 1e6);
});
test('タダの分と、自分のお金は、混ざっても区別できる', () => { const P = createPile({ rnd: lcg(4) }); P.throw(split(1e5), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 2, FLAT); P.throw(split(1e8), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 2, FLAT, true); P.throw(split(1e4), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 2, FLAT); let own = 0, gift = 0; for (const q of P.pool) if (q.on) q.gift ? (gift += q.v) : (own += q.v); assert.equal(own, 110_000); assert.equal(gift, 1e8); });
test('手から飛んで、地面に落ちる。かべの向こうへは、行かない', () => {
  const P = createPile({ rnd: lcg(5) }), o = {}; P.throw(split(1e7), { x: 5, y: 1.7, z: 5 }, 1, 0, 4, 3, { ray: (x0, y0, z0, x1) => (x1 > 7 ? 2 / (x1 - x0) : 1), ground: () => 0 }); for (const q of P.pool) if (q.on) { assert.ok(q.x <= 7.01); P.at(q, o); assert.ok(Math.hypot(o.x - 5, o.y - 1.7, o.z - 5) < 0.01); } for (let i = 0; i < 90; i++) P.step(1 / 30); for (const q of P.pool) if (q.on) { P.at(q, o); assert.ok(P.down(q)); assert.ok(Math.hypot(o.x - q.x, o.y, o.z - q.z) < 1e-6); }
  const H = createPile({ rnd: lcg(5) }); H.throw(split(1e5), { x: 0, y: 41.7, z: 0 }, 0, 1, 3, 2, FLAT); assert.ok(H.pool.every((q) => !q.on || q.sec > 12), '高い所からは、ゆっくり落ちる');
});
const person = (o) => ({ x: 0, y: 0, z: 0, yaw: 0, v: 0, t: 0, seed: 0.5, kind: 'tee', state: 'walk', fear: 0, down: 0, clip: 'walk', mind: null, ...o });
function street(list, y, sec, { most = MEN.all, seed = 11 } = {}) {
  const rnd = lcg(seed), pile = createPile({ rnd }), said = [], react = createReact({ hit() {}, foe: () => ({ x: 0, y: 0, z: 0, ok: true }), rnd }), S = createScramble({ pile, react, say: (p, t) => said.push(t), most, rnd }), env = { walkY: () => 0, solids: null }, play = (p, c) => { assert.ok(CLIPS[c], c); p.clip = c; }; pile.throw(split(y), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 3, FLAT); let peak = 0;
  for (let i = 0; i < sec * 30; i++) { if (i % 10 === 0 && pile.count) S.call(list, 0, 3, 50, levelOf(y)); pile.step(1 / 30); S.step(1 / 30, list); for (const p of list) if (p.mind) p.mind(p, 1 / 30, play, env); peak = Math.max(peak, S.count); } return { pile, S, said, peak, react };
}
test('街の人が走ってきて、全部拾う。終わると、ふだんに戻る', () => {
  const L = Array.from({ length: 12 }, (_, i) => person({ x: Math.sin(i) * 14, z: Math.cos(i) * 14, seed: i / 12 })), R = street(L, 1e6, 38); assert.equal(R.pile.count, 0); assert.equal(R.pile.sum.taken, 1e6); assert.equal(R.S.count, 0); assert.ok(L.every((p) => !p.cash && (!p.mind || p.mind === R.react.mind))); assert.ok(R.said.length > 3); assert.ok(R.peak >= 10);
});
test('子どもは、走ってこない・拾わない', () => { const L = [person({ kind: 'kid' }), person({ kind: 'kidG', x: 2 })], R = street(L, 1e8, 20); assert.equal(R.peak, 0); assert.equal(R.pile.sum.taken, 0); assert.ok(L.every((p) => p.mind === null && p.x === (p.kind === 'kid' ? 0 : 2))); for (let i = 0; i < 6; i++) assert.ok(!wants(person({ kind: 'kid' }), i) && !wants(person({ kind: 'kidG' }), i)); });
test('来る人の数には上限がある。話している人・友だち・倒れた人は来ない', () => { const L = Array.from({ length: 60 }, (_, i) => person({ x: (i % 10) * 2, z: Math.floor(i / 10) * 2, seed: i / 60 })), R = street(L, 1e9, 6, { most: MEN.low }); assert.equal(R.peak, MEN.low); for (const o of [{ talking: true }, { follow: {} }, { down: 3 }, { dead: 1 }, { keep: 1 }, { show: {} }]) assert.ok(!wants(person(o), 5)); assert.ok(wants(person({ keep: 1, tough: 1 }), 5)); assert.ok(!wants(person({ fear: 3 }), 0) && wants(person({ fear: 3 }), 3)); assert.ok(HANDS * MEN.low >= 140, '少ない人数でも、10 億円ぶんを持てる'); });
test('なぐられたら、拾うのをやめる。ヤンキーは、終わると元の動きに戻る', () => {
  const own = () => true, p = person({ tough: 1, keep: 1, mind: own }), rnd = lcg(2), pile = createPile({ rnd }), react = createReact({ hit() {}, foe: () => ({ x: 0, y: 0, z: 0, ok: true }), rnd }), S = createScramble({ pile, react, say() {}, rnd }), env = { walkY: () => 0, solids: null }, play = (q, c) => { q.clip = c; };
  pile.throw(split(1e4), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 1, FLAT); assert.ok(S.join(p, 0, 3, 2)); assert.ok(!S.join(p, 0, 3, 2)); for (let i = 0; i < 30 * 30 && p.cash; i++) { pile.step(1 / 30); S.step(1 / 30, [p]); p.mind(p, 1 / 30, play, env); } assert.equal(p.mind, own); assert.equal(pile.sum.taken, 1e4);
  const q = person({}); pile.throw(split(1e5), { x: 0, y: 1.7, z: 0 }, 0, 1, 3, 1, FLAT); S.join(q, 0, 3, 1); react.stun(q, 0.5); q.mind(q, 1 / 30, play, env); assert.equal(q.cash, null); assert.equal(q.mind, react.mind);
});
test('人だかりの間、パトカーはほとんど進めない', () => {
  const land = LANDS.jp(), go = (jam) => { const p = createPolice(land, createSolids(() => 0), { rnd: () => 0.4 }), me = { x: land.start[0], y: 0, z: land.start[2], v: 0, car: false }; p.report(1, 0.1); for (let i = 0; i < 90; i++) p.step(1 / 30, me); const u = p.units[0]; assert.ok(u); if (jam) assert.equal(p.jam(u.x, u.z, JAM.r, JAM.sec), p.units.length); let m = 0; for (let i = 0; i < 30 * (JAM.sec - 0.5); i++) { const x = u.x, z = u.z; p.step(1 / 30, me); m += Math.hypot(u.x - x, u.z - z); } return m; }; assert.ok(go(true) < go(false) * 0.55);
});
test('配信: 1000 万円からは、もっと盛り上がる。くり返すと、あきられる', () => { assert.equal(eventOf(2), 'money'); assert.equal(eventOf(3), 'moneyBig'); assert.ok(ACTS.moneyBig.up > ACTS.money.up * 2); const L = freshLive(), R = freshRun(L), a = perform(L, R, 'money'), b = perform(L, R, 'money'); assert.ok(a > b && b > 0); assert.equal(L.heat, 0); for (const k of ['money', 'moneyBig']) assert.ok(commentOf(k, () => 0).text); });
test('古いセーブにも、金額の項目が入る。おかしな値は、直す', () => { assert.equal(fill(parse('{}')).cash, 0); for (const v of [9, -1, 1.5, 'x', null]) assert.equal(fill({ ...parse('{}'), cash: v }).cash, 0); assert.equal(fill({ ...parse('{}'), cash: 5 }).cash, 5); });
test('管理者の「お金をばらまく」: 6 つのボタン・1 万円から 10 億円まで。「お札の雨」は作り物だけ', async () => {
  const calls = [], A = { places: () => [], carName: (k) => k, bills: () => 'rain', scatter: (v) => { calls.push(v); return 'ok'; }, freeCash: (v) => { calls.push(v); return 'ok'; } }, C = (tier) => ({ tier, link: {}, A }); assert.deepEqual(MORE.scatter.quick.map(([, a]) => Number(a)), STEPS); assert.deepEqual(MORE.scatter.quick.map(([t]) => t), STEPS.map((_, i) => nameOf(i))); assert.equal(MORE.scatter.g, 'お金'); assert.equal(MORE.free.g, 'お金');
  for (const [, a] of MORE.scatter.quick) assert.equal((await run('/scatter ' + a, C('head'))).ok, true); assert.deepEqual(calls.splice(0), STEPS); for (const v of ['', '9999', '1000000001', 'abc', '1.5', '-10000']) assert.equal((await run('/scatter ' + v, C('head'))).ok, false, v); for (const t of ['petit', 'normal', 'full', null]) for (const c of ['/scatter 10000', '/free on']) assert.equal((await run(c, C(t))).ok, false, `${t} ${c}`); assert.equal(calls.length, 0);
  assert.equal((await run('/free on', C('head'))).ok, true); assert.equal((await run('/free off', C('head'))).ok, true); assert.deepEqual(calls.splice(0), [true, false]); assert.equal((await run('/free maybe', C('head'))).ok, false); assert.equal(MORE.bills.quick.length, 1); assert.equal((await run('/bills 100000', C('head'))).ok, true); assert.deepEqual(calls, [100000]); for (const w of ['ばらまき', 'おかね', 'お金をばらまく']) assert.ok(search('head', w, A).some(([k]) => k === 'scatter'), w);
});
test('まく・拾う動きと、お札の形は、数がこわれていない', async () => {
  for (const c of ['toss', 'fling', 'gather']) for (let t = 0; t <= 1; t += 0.05) for (const v of poseOf(c, t)) assert.ok(Number.isFinite(v)); const { cashGeo, SHAPES } = await import('../../openworld/src/render/cash.js'), { armGeo } = await import('../../openworld/src/render/arms.js');
  for (const g of [...Object.keys(SHAPES).map(cashGeo), armGeo('cash'), armGeo('cashus')]) { const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) { assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-3); assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))); } assert.ok(p.count < 1200); }
});
