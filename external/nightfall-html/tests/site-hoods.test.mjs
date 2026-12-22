import test from 'node:test';
import assert from 'node:assert/strict';
import { HOODS, PLOTS } from '../addons/site-list2.js';
import { SITES, generateLayout, siteBox } from '../addons/layout.js';
import { cityParts } from '../addons/city-build.js';
import { AID_KEY, AID_STAGES, aidBoxes, createAid } from '../addons/site-aid.js';
import { LUX, createLux } from '../addons/site-lux.js';
import { FOLK_LOOK, greet, smallTalk } from '../addons/site-folk.js';
import { lookOf } from '../addons/people-shape.js';
import { createLifts } from '../addons/city-lift.js';
import { GY } from '../addons/city-bounds.js';

const P = cityParts(), of = (id) => SITES.find((s) => s.id === id), MATS = new Set(['wood', 'plaster', 'tile', 'dark', 'white', 'cloth', 'glass', 'uv', 'rot', 'tin', 'sack', 'grime', 'tarp', 'marble', 'parquet', 'blue', 'gold', 'royal', 'ivory', 'crystal', 'stone', 'kawara', 'water', 'orange', 'gem', 'soil', 'leaf', 'flame']);
const inSite = (s) => { const b = siteBox(s); return (p) => Math.abs(p.x - b.x) < b.hw && Math.abs(p.z - b.z) < b.hd; };
const mem = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, o });

test('人が住む街 6 か所: 豪華 3・貧しい 3。まとめ役・商人・医者（豪華）と、台詞・服がそろう。住人は 150 人まで', () => {
  assert.deepEqual(HOODS.map((s) => s.cls), ['rich', 'rich', 'rich', 'poor', 'poor', 'poor']);
  for (const s of HOODS) {
    const L = generateLayout(s); assert.ok(s.pop <= 150 && s.pop >= 40, s.id); assert.ok(s.about.length > 20 && FOLK_LOOK[s.cls]);
    if (s.cls === 'rich') { assert.deepEqual(L.posts.map((p) => p[0]).sort(), ['cook', 'doctor', 'merchant']); assert.ok(L.store && !L.stalls.length); } else { assert.ok(!L.store); assert.ok(L.stalls.some((x) => x[0] === 'cook')); assert.equal(L.extra.length, 2); assert.ok(PLOTS[s.id]); }
    for (let k = 0; k < 30; k++) for (const role of ['leader', 'merchant', 'doctor', 'smith', 'cook', 'guard', 'farmer', 'child', 'resident', 'なぞの役']) { const p = { site: s, role, seed: k * 97 }; assert.ok(greet(p, k % 4).length > 4); const t = smallTalk(p, k % 4); assert.ok(t === null || t.length > 8); }
  }
  assert.equal(greet({ site: of('village'), role: 'leader', seed: 1 }), null, 'もとの集落の台詞は変えない'); assert.equal(smallTalk({ site: of('village') }, 0, () => 0.9), null);
});

test('建物: 門からの十字の通りと広場は、当たり判定でふさがれていない。中に立つ人は壁の中にいない', () => {
  for (const s of HOODS) {
    const b = siteBox(s), sol = P.list.filter((p) => p.t === 'solid' && inSite(s)(p) && p.y - p.h / 2 < 1.7 && p.y + p.h / 2 > 0.45), hit = (x, z, r) => sol.find((p) => Math.abs(x - p.x) < p.w / 2 + r && Math.abs(z - p.z) < p.d / 2 + r);
    assert.ok(sol.length > 30, s.id + ' ' + sol.length);
    for (let u = -b.hw + 1; u < b.hw; u += 0.5) assert.ok(!hit(b.x + u, b.z, 1.2), `${s.id} 東西の道 ${u}`); for (let v = -b.hd + 1; v < b.hd; v += 0.5) assert.ok(!hit(b.x, b.z + v, 1.2), `${s.id} 南北の道 ${v}`);
    const L = generateLayout(s); for (const [role, x, z] of [...L.posts, ...(L.extra || [])]) assert.ok(!hit(b.x + x, b.z + z, 0.3), `${s.id} ${role} が壁の中`);
  }
});

test('寄付: 段階は 3 つ。お礼は 1 回だけ。yen と食材で進み、保存され、壊れた保存でも始まる', () => {
  const store = mem(), got = [], bag = { トマト: 7, 米: 2 }; let yen = 30000, chests = 0, resets = [];
  const make = (st) => createAid({ G: { reward: (a, b) => got.push([a, b]), toast() {}, announce() {}, chest: () => chests++ }, kitchen: { get bag() { return bag; }, get() {} }, yen: () => ({ spend: (n) => (n <= yen ? ((yen -= n), true) : false) }), reset: (id) => resets.push(id), storage: st }), A = make(store);
  assert.ok(!A.has('starhill') && A.has('danchi')); assert.equal(A.stage('danchi'), 0); assert.deepEqual(A.step('aid', 'danchi').buttons.at(-1)[0], 'back');
  A.step('aid:f', 'danchi'); assert.equal(A.sum('danchi'), 500); assert.equal(bag['トマト'] + bag['米'], 4); A.step('aid:f', 'danchi'); assert.equal(bag['トマト'] + bag['米'], 0); assert.equal(A.sum('danchi'), 900); A.step('aid:f', 'danchi'); assert.equal(A.sum('danchi'), 900, '食材が無ければ増えない');
  A.step('aid:y.10000', 'danchi'); assert.equal(A.stage('danchi'), 1); assert.equal(yen, 20000); assert.deepEqual(got, [[120, 120]]); assert.deepEqual(resets, ['danchi']);
  assert.match(A.step('aid:y.100000', 'danchi').text, /足りない/); assert.equal(yen, 20000); assert.equal(A.stage('danchi'), 1); for (const bad of ['aid:y.-5', 'aid:y.x', 'aid:zz']) A.step(bad, 'danchi'); assert.equal(yen, 20000);
  assert.equal(make(store).stage('danchi'), 1, '読み直しても残る'); yen = 1e9; for (let k = 0; k < 4; k++) A.step('aid:y.100000', 'danchi'); assert.equal(A.stage('danchi'), 3); assert.equal(A.sum('danchi'), 120000); assert.equal(1e9 - yen, 120000 - 10900, '余分には受け取らない'); assert.equal(got.length, 3); assert.equal(chests, 1); assert.equal(A.step('aid', 'danchi').buttons.length, 1);
  for (const v of ['', '{', 'null', '[]', '{"danchi":"x","tinrow":-4,"riverside":1e99}']) { const B = make(mem({ [AID_KEY]: v })); assert.equal(B.stage('danchi'), 0); assert.ok(B.stage('riverside') <= 3); }
  const people = []; A.staff(of('danchi'), people); A.staff(of('danchi'), people); assert.deepEqual(people.map((p) => p.role), ['doctor', 'smith'], '2 回呼んでも増えない'); A.staff(of('tinrow'), people); assert.equal(people.length, 2);
  const D = { ...of('danchi'), x: 100, z: -50 }, T0 = { ...of('tinrow'), x: 0, z: 0 }, [px, pz] = PLOTS.danchi; assert.equal(A.inside(D, D.x + px, D.z + pz), true, '診療所の中には歩いて入らない'); assert.equal(A.inside(D, D.x, D.z), false); assert.equal(A.inside(T0, T0.x + PLOTS.tinrow[0], T0.z + PLOTS.tinrow[1]), false, '建つ前は通れる');
});

test('寄付で増える物: 材質は本体にある物だけ。門前の道をふさがない。数は軽い範囲', () => {
  for (const s of HOODS) for (let n = 0; n <= 3; n++) {
    const l = aidBoxes(s.id, n), b = siteBox(s); if (s.cls === 'rich') { assert.equal(l.length, 0); continue; } assert.ok(l.length > 5 && l.length < 1100, `${s.id} ${n}: ${l.length}`);
    for (const q of l) { assert.ok(q.slice(0, 6).every(Number.isFinite) && q[3] > 0 && q[4] > 0 && q[5] > 0, JSON.stringify(q)); assert.ok(MATS.has(q[6]), q[6]); assert.ok(Math.abs(q[0]) + q[3] / 2 < b.hw + 0.1 && Math.abs(q[2]) + q[5] / 2 < b.hd + 0.1, `${s.id} はみ出し ${q}`); if (q[7]) assert.ok(Math.abs(q[0]) - q[3] / 2 > 3.4 && Math.abs(q[2]) - q[5] / 2 > 3.4 || Math.max(Math.abs(q[0]) - q[3] / 2, Math.abs(q[2]) - q[5] / 2) > 3.4 && Math.min(Math.abs(q[0]) - q[3] / 2, Math.abs(q[2]) - q[5] / 2) > 3.4, `${s.id} 道をふさぐ ${q}`); }
  }
  assert.equal(AID_STAGES.length, 3);
});

test('高級店: 豪華な街だけ。レベルとお金が足りないと売らない。最強の武器は無い', () => {
  assert.deepEqual(Object.keys(LUX), HOODS.filter((s) => s.cls === 'rich').map((s) => s.id));
  for (const l of Object.values(LUX)) for (const g of l) { assert.ok(g.price > 0 && ['yen', 'usd', 'gold'].includes(g.cur)); if (g.tier) { assert.ok(g.tier <= 6); assert.ok(g.lv >= [0, 0, 0, 0, 3, 8, 12][g.tier]); } }
  const own = { usd: 0, gold: 13 }, gear = { weapons: [], bandages: 1 }, bag = {}; let y = 9000, rope = 0; const G = { level: { lv: 1 }, hp: 5, maxHp: 100, toast() {}, gear: { data: () => ({ ...gear, weapons: [...gear.weapons] }), load: (d) => Object.assign(gear, d) } };
  const S = createLux({ G, X: { tiers: () => ['a', 'b'], dur: () => 50, wname: (t) => t, tierName: () => '強い' }, yen: () => ({ get balance() { return y; }, spend: (n) => (n <= y ? ((y -= n), true) : false) }), coin: () => ({ wallet: { have: (c) => own[c], spend: (c, n) => (own[c] >= n ? ((own[c] -= n), true) : false) } }), kitchen: { get: (n, c) => { bag[n] = (bag[n] || 0) + c; } }, foods: () => [{ name: '肉', grade: 5 }, { name: '戦利品', grade: 5, loot: 1 }, { name: '草', grade: 1 }], rope: () => ({ add: (n) => { rope += n; } }) });
  assert.ok(!S.has('danchi') && S.has('starhill')); assert.match(S.step('lux:w5', 'starhill').text, /Lv 8/); assert.equal(own.gold, 13); G.level.lv = 9; S.step('lux:w5', 'starhill'); assert.equal(own.gold, 0); assert.equal(gear.weapons.length, 1); assert.match(S.step('lux:w5', 'starhill').text, /足りない/); assert.equal(gear.weapons.length, 1);
  S.step('lux:dish', 'starhill'); assert.deepEqual(bag, { 肉: 6 }); assert.equal(y, 0); y = 6000; S.step('lux:med', 'lakeside'); assert.equal(gear.bandages, 31); assert.equal(rope, 10); assert.equal(G.hp, 100);
  gear.weapons = Array(20).fill({}); own.usd = 1e6; assert.match(S.step('lux:w4', 'bayside').text, /いっぱい/); assert.equal(own.usd, 1e6);
});

test('服: 豪華な街と貧しい街で色が違う。もとの集落の人は変わらない', () => {
  const have = Object.fromEntries(['suit', 'jacket', 'elder', 'ladyA', 'ladyB', 'ladyC', 'manA', 'worker', 'child'].map((k) => [k, 1])), man = (site, seed) => lookOf({ name: 'ケン', role: 'resident', seed, site }, have);
  for (let k = 1; k < 60; k++) { const r = man(of('starhill'), k * 131), q = man(of('tinrow'), k * 131); assert.ok(FOLK_LOOK.rich.tops.includes(r.top) && FOLK_LOOK.poor.tops.includes(q.top)); assert.ok(have[r.kind] && have[q.kind]); assert.deepEqual(man(of('village'), k * 131), man(undefined, k * 131)); }
});

test('エレベーター: 1 秒立つと移り、離れるまで戻らない。着く床の上に立てる', () => {
  assert.ok(P.lifts.length >= 3); const l = P.lifts[0], moves = [], E = createLifts({ lifts: P.lifts, move: (...a) => moves.push(a) }), at = (q) => ({ x: q[0], y: GY + q[1], z: q[2] });
  assert.equal(E.step(at(l.a), 0.5), null); assert.equal(E.step(at(l.a), 0.6), l.name[1]); for (let k = 0; k < 20; k++) assert.equal(E.step(at(l.b), 0.2), null); E.step({ x: 0, y: 0, z: 0 }, 0.2); E.step(at(l.b), 0.6); assert.equal(E.step(at(l.b), 0.6), l.name[0]); assert.equal(moves.length, 2);
  E.step({ x: 0, y: 0, z: 0 }, 0.2); E.step(at(l.a), 0.6); E.step({ x: 0, y: 0, z: 0 }, 0.2); assert.equal(E.step(at(l.a), 0.6), null, '途中で離れたら、はじめから数える');
  for (const q of P.lifts) for (const e of [q.a, q.b]) { const under = P.list.some((p) => p.t === 'solid' && Math.abs(p.x - e[0]) < p.w / 2 && Math.abs(p.z - e[2]) < p.d / 2 && Math.abs(p.y + p.h / 2 - e[1]) < 0.35); assert.ok(under || e[1] < 0.4, `床が無い ${q.name} ${e}`); assert.ok(!P.list.some((p) => p.t === 'solid' && Math.abs(p.x - e[0]) < p.w / 2 + 0.35 && Math.abs(p.z - e[2]) < p.d / 2 + 0.35 && p.y - p.h / 2 < e[1] + 1.7 && p.y + p.h / 2 > e[1] + 0.45), `壁の中 ${q.name}`); }
});
