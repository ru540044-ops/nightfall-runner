// 管理者限定アイテム 6 種（全体回復の杖・分身の護符・重力球・天候の笛・縄の無限束・全知の眼鏡）の純ロジック
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMS2, decoyMoves, gravityPull, gravityBlast, scanSummary, dirName, whistleHour, passives2, KEYS2 } from '../addons/arms-extra.js';
import { passives } from '../addons/arms-logic.js';
import { typeNames } from '../addons/weapons-model.js';

const ag = (x, z, o = {}) => ({ p: { x, y: 0, z }, hp: 10, full: 10, dead: false, gone: false, type: 'walker', ...o });
const extra = JSON.parse(readFileSync(new URL('../addons/weapons-extra.json', import.meta.url), 'utf8'));

test('6 種が武器表に入っていて、管理者限定（階級 8）で、見た目の型がある', () => {
  assert.deepEqual([...KEYS2].sort(), ['decoy', 'gravorb', 'healrod', 'lens', 'ropes', 'whistle']);
  for (const k of KEYS2) {
    const w = extra.find((x) => x.key === k);
    assert.ok(w, k); assert.equal(w.tier, 8, k); assert.equal(w.opts.admin, true, k); assert.equal(w.opts.arms, k);
    assert.ok(typeNames().includes(w.look.a), k + ' の見た目');
    assert.equal(w.dur, 0, k);
  }
});
test('分身: 範囲内の雑魚だけが分身へ寄る。ボス級・範囲外・死んだ敵は動かない', () => {
  const c = { x: 0, z: 0 };
  const moves = decoyMoves([ag(10, 0), ag(ARMS2.decoy.range + 5, 0), ag(5, 5, { dead: true }), ag(8, 0, { boss: true }), ag(0, 0.5)], c, 0.5);
  assert.equal(moves.length, 1);                                  // 近すぎる敵（保持距離の内側）も動かさない
  const m = moves[0]; assert.ok(m.x < 10 && m.x > 10 - ARMS2.decoy.speed * 0.5 - 1e-9);
  assert.equal(m.z, 0);
});
test('重力球: 中心へ引き寄せ、終わりに爆ぜる（ボス級は体力の一部だけ）', () => {
  const c = { x: 0, z: 0 }, near = ag(10, 0), far = ag(ARMS2.gravity.radius + 3, 0), boss = ag(5, 0, { boss: true, full: 400, hp: 400 });
  const pulls = gravityPull([near, far, boss], c, 0.5);
  assert.deepEqual(pulls.map((x) => x.a), [near, boss]);
  assert.ok(pulls[0].x < 10);
  const b = gravityBlast([near, far, boss], c);
  assert.deepEqual(b.map((x) => x.a), [near, boss]);
  assert.equal(b[0].dmg, ARMS2.gravity.dmg);
  assert.equal(b[1].dmg, Math.round(400 * ARMS2.gravity.bossFrac));
});
test('全知の眼鏡: 種類別の数と、いちばん近いボス級の方角・距離', () => {
  const s = scanSummary([ag(10, 0), ag(0, -20, { type: 'runner' }), ag(0, -30, { type: 'runner' }), ag(300, 0), ag(0, -90, { type: 'lynel', full: 500, hp: 500 }), ag(5, 5, { dead: true })], { x: 0, z: 0 }, ARMS2.lens.range);
  assert.equal(s.total, 4); assert.equal(s.byType.runner, 2); assert.equal(s.byType.walker, 1); assert.equal(s.byType.lynel, 1);
  assert.equal(s.boss.type, 'lynel'); assert.equal(s.boss.dir, '北'); assert.equal(s.boss.dist, 90);
  assert.equal(scanSummary([], { x: 0, z: 0 }, 50).boss, null);
});
test('方角: 北は -z、東は +x（ゲームの座標）', () => {
  assert.equal(dirName(0, -5), '北'); assert.equal(dirName(5, 0), '東'); assert.equal(dirName(0, 5), '南'); assert.equal(dirName(-5, 0), '西'); assert.equal(dirName(5, -5), '北東'); assert.equal(dirName(-5, 5), '南西');
});
test('天候の笛: 夜なら昼、昼なら夜へ', () => {
  assert.equal(whistleHour(true), 12); assert.equal(whistleHour(false), 0);
});
test('縄の無限束は持っているだけで効く。既存の護符・靴の効果は変わらない', () => {
  assert.equal(passives2(['ropes']).infRope, true); assert.equal(passives2(['spear']).infRope, false);
  assert.equal(passives(['amulet']).god, true); assert.equal(passives(['boots']).speed, 3);
});
test('使用間隔は秒で決まり、数値が壊れていない', () => {
  for (const [k, v] of Object.entries(ARMS2)) for (const [n, x] of Object.entries(v)) assert.ok(Number.isFinite(x) && x >= 0, `${k}.${n}`);
  assert.ok(ARMS2.healrod.cool >= 5 && ARMS2.whistle.cool >= 30 && ARMS2.gravity.cool >= 10 && ARMS2.decoy.cool >= 20);
});
