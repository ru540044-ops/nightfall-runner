// レベルの進み方: 式・既存セーブの換算・強化ポイント・山場まで待たせる・ひらめき・山場の判定・配線（偽の画面とレベルで）
import test from 'node:test';
import assert from 'node:assert/strict';
import { needOld, needNew, need, levelOf, totalFor, migrateTotal, loadTotal, perkPoints, perksOnLevel, holdPlan, flashRoll, nearState, peakOf, CAP, CURVE_KEY } from '../addons/level-pace.js';
import { createPace } from '../addons/level-pace-main.js';

const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };

test('必要経験値: 元の式は変えず、新しい式は単調に重くなる', () => {
  assert.equal(needOld(1), 30); assert.equal(needOld(10), 210);
  assert.equal(needNew(1), 30); assert.equal(needNew(10), 310); assert.equal(needNew(30), 3628);
  for (let n = 1; n < CAP; n++) { assert.ok(needNew(n) >= needOld(n)); assert.ok(needNew(n + 1) > needNew(n)); }
  assert.equal(need(10, true), needOld(10)); assert.equal(need(10, false), needNew(10));
});

test('レベルと総経験値の往復・最大レベルで止まる', () => {
  for (const [lv, into] of [[1, 0], [1, 29], [7, 100], [30, 5]]) assert.deepEqual(levelOf(totalFor(lv, into)), { lv, into });
  assert.equal(levelOf(1e9).lv, CAP);
});

test('既存セーブの換算: 同じレベル・ほぼ同じ進み具合になる（レベルは下がらない）', () => {
  for (const old of [0, 29, 30, 500, 4000, 12000, 24989, 24990, 99999]) {
    const a = levelOf(old, true), b = levelOf(migrateTotal(old), false);
    assert.equal(b.lv, a.lv, `old=${old}`);
    if (a.lv < CAP) assert.ok(Math.abs(b.into / needNew(b.lv) - a.into / needOld(a.lv)) < 1 / needOld(a.lv) + 0.01, `old=${old}`);
  }
});

test('保存の読み込み: 1 回だけ換算し、2 回目は触らない。classic は触らない', () => {
  const s = mem({ 'nr-exp': '5000' }); const t1 = loadTotal(s);
  assert.equal(levelOf(t1).lv, levelOf(5000, true).lv); assert.equal(s.m[CURVE_KEY], 'v2'); assert.equal(s.m['nr-exp'], String(t1));
  assert.equal(loadTotal(s), t1);
  const c = mem({ 'nr-exp': '5000' }); assert.equal(loadTotal(c, true), 5000); assert.equal(c.m[CURVE_KEY], undefined);
  assert.equal(loadTotal(mem()), 0); assert.equal(loadTotal({ getItem() { throw new Error('x'); }, setItem() {} }), 0);
});

test('強化ポイント: 2 レベルごと。classic は毎レベル', () => {
  assert.equal(perkPoints(1), 0); assert.equal(perkPoints(2), 0); assert.equal(perkPoints(3), 1); assert.equal(perkPoints(5), 2); assert.equal(perkPoints(50), 24);
  assert.equal(perksOnLevel(1, 2), 0); assert.equal(perksOnLevel(2, 3), 1); assert.equal(perksOnLevel(1, 5), 2); assert.equal(perksOnLevel(4, 5), 1);
  assert.equal(perksOnLevel(1, 2, true), 1); assert.equal(perkPoints(10, true), 9);
});

test('山場まで待たせる: 上がる直前（あと 1）で止め、残りは貯める。経験値は失わない', () => {
  const base = { t: 3, e: 10, held: 0, peak: false };
  const n3 = needNew(3);
  let r = holdPlan({ ...base, c: 5 }); assert.deepEqual(r, { add: 5, held: 0 });
  r = holdPlan({ ...base, c: 1000 }); assert.equal(r.add, n3 - 10 - 1); assert.equal(r.held, 1000 - r.add); assert.equal(r.add + r.held, 1000);
  r = holdPlan({ t: 3, e: n3 - 1, held: 40, c: 7, peak: false }); assert.deepEqual(r, { add: 0, held: 47 });
  r = holdPlan({ t: 3, e: n3 - 1, held: 40, c: 7, peak: true }); assert.deepEqual(r, { add: 47, held: 0 });
  r = holdPlan({ ...base, c: 1000, peak: true }); assert.deepEqual(r, { add: 1000, held: 0 });
  r = holdPlan({ t: CAP, e: 0, held: 0, c: 1000, peak: false }); assert.deepEqual(r, { add: 1000, held: 0 });
  r = holdPlan({ ...base, c: 1000, classic: true }); assert.deepEqual(r, { add: 1000, held: 0 });
  r = holdPlan({ ...base, c: -50 }); assert.deepEqual(r, { add: -50, held: 0 }, '減らすときはそのまま通す');
});

test('ひらめきの確率・あと少し・山場の判定', () => {
  assert.equal(flashRoll(() => 0.05, false), true); assert.equal(flashRoll(() => 0.07, false), false);
  assert.equal(flashRoll(() => 0.2, true), true); assert.equal(flashRoll(() => 0.4, true), false);
  assert.deepEqual(nearState(79, 100), { near: false, show: false, left: 21 }); assert.deepEqual(nearState(80, 100), { near: true, show: false, left: 20 });
  assert.deepEqual(nearState(95, 100), { near: true, show: true, left: 5 });
  const p = { combo: 0, chased: false, day: 0.2, hp: 1 };
  assert.equal(peakOf(null, p), null); assert.equal(peakOf(p, p), null);
  assert.equal(peakOf({ ...p, combo: 9 }, { ...p, combo: 10 }), 'combo'); assert.equal(peakOf({ ...p, combo: 24 }, { ...p, combo: 26 }), 'combo'); assert.equal(peakOf({ ...p, combo: 11 }, { ...p, combo: 12 }), null);
  assert.equal(peakOf({ ...p, chased: true }, p), 'chase'); assert.equal(peakOf({ ...p, day: 0.5 }, { ...p, day: 0.7 }), 'dawn'); assert.equal(peakOf(p, { ...p, hp: 0.2 }), 'lowhp');
});

// 偽の画面と、元のレベル（Le.earn）の動きを真似た偽物で、配線を確かめる
const el = () => ({ classList: { toggle() {}, remove() {}, add() {} }, style: {}, append() {}, remove() {}, addEventListener() {}, setAttribute() {}, textContent: '', offsetWidth: 0 });
const doc = { createElement: el, head: { append() {} }, body: { append() {} }, getElementById: () => null };
function rig({ classic = false, rnd = () => 0.99, total = 0 } = {}) {
  let n = total; const log = []; let pace;
  const G = {
    hp: 100, maxHp: 100, chased: false, spree: { combo: 0, pending: 0, choosing: false, jolt() {} }, toast: (m) => log.push(m), sound() {},
    level: { get lv() { return levelOf(n, classic).lv; }, get total() { return n; } },
    reward(s, c) { const u = levelOf(n, classic).lv; const { lv, into } = levelOf(n, classic); const add = pace.hold(c, { t: lv, e: into, cap: CAP }); n += add; if (levelOf(n, classic).lv > u) log.push('LEVEL'); },
  };
  const X = { active: () => true, ls: () => 0.2 };
  pace = createPace({ G, X, doc, storage: mem(), rnd, classic });
  return { G, pace, log, total: () => n };
}

test('配線: 大量の経験値でもレベルは山場まで上がらず、山場（追跡の終わり）で出る', () => {
  const r = rig({ total: totalFor(3, 0) }); const lv0 = r.G.level.lv;
  r.pace.tick(0.016);                                  // 基準の状態
  r.G.reward(0, 5000);
  assert.equal(r.G.level.lv, lv0, '待たせている間は上がらない'); assert.ok(r.pace.held > 0);
  r.G.chased = true; r.pace.tick(0.016); assert.equal(r.G.level.lv, lv0);
  r.G.chased = false; r.pace.tick(0.016);              // 追跡の終わり = 山場
  assert.ok(r.G.level.lv > lv0, '山場で上がる'); assert.equal(r.pace.held, 0); assert.ok(r.log.includes('LEVEL'));
  assert.equal(r.total(), totalFor(3, 0) + 5000, '経験値は 1 も失わない');
});

test('配線: 20 秒たてば山場がなくても出る。体力が低いときは待たせない', () => {
  const r = rig({ total: totalFor(2, 0) }); r.pace.tick(0.016); const lv0 = r.G.level.lv;
  r.G.reward(0, 5000); assert.equal(r.G.level.lv, lv0);
  for (let i = 0; i < 19; i++) r.pace.tick(1); assert.equal(r.G.level.lv, lv0, '19 秒はまだ待つ');
  r.pace.tick(1.2); assert.ok(r.G.level.lv > lv0, '20 秒で出る');
  const low = rig({ total: totalFor(2, 0) }); low.G.hp = 20; const l0 = low.G.level.lv; low.G.reward(0, 5000);
  assert.ok(low.G.level.lv > l0, '体力が低いときは、すぐ上がる（回復の安心）'); assert.equal(low.pace.held, 0);
});

test('配線: ひらめき（3 倍）は倒した 1 回につき 1 回。ボスは山場', () => {
  const r = rig({ rnd: () => 0.01 }); const k = { boss: false };
  assert.equal(r.pace.exp(k, 10), 30); assert.equal(r.pace.exp(k, 10), 30, '同じ敵の 2 回目も同じ結果'); assert.ok(r.log.some((m) => /ひらめき/.test(m)));
  const none = rig({ rnd: () => 0.9 }); assert.equal(none.pace.exp({}, 10), 10);
  const b = rig({ total: totalFor(2, 0), rnd: () => 0.99 }); b.pace.tick(0.016); const lv0 = b.G.level.lv;
  const boss = { boss: true }; const amt = b.pace.exp(boss, 5000); b.G.reward(0, amt);
  assert.ok(b.G.level.lv > lv0, 'ボスを倒したときは待たせない');
});

test('配線: classic は何も変えない（待たせない・ひらめかない・強化は毎レベル）', () => {
  const r = rig({ classic: true, total: 0 }); r.pace.tick(0.016);
  assert.equal(r.pace.exp({}, 10), 10); r.G.reward(0, 5000); assert.ok(r.G.level.lv > 1); assert.equal(r.pace.held, 0);
  assert.equal(r.pace.perksOnLevel(2), 1); assert.equal(r.pace.perksOnLevel(3), 1);
});

test('配線: 待たせている経験値は保存され、次に開いたとき出る', () => {
  const s = mem(); const r1 = rig({ total: totalFor(2, 0) }); r1.pace.tick(0.016);
  // 別の保存先で作り直し（r1 の保存先は rig の中なので、ここでは直接確かめる）
  const G = r1.G, X = { active: () => true, ls: () => 0.2 };
  const p = createPace({ G, X, doc, storage: s, rnd: () => 0.99 }); G.reward = (sc, c) => { p.hold(c, { t: 2, e: 0, cap: CAP }); };
  p.hold(5000, { t: 2, e: 0, cap: CAP }); assert.ok(Number(s.m['nr-exp-held']) > 0);
  const p2 = createPace({ G, X, doc, storage: s, rnd: () => 0.99 }); assert.equal(p2.held, Number(s.m['nr-exp-held']));
});
