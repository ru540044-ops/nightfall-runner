// 通貨 yen（純ロジック）。増減・上限・死亡時の減り・保存・壊れた値
import test from 'node:test';
import assert from 'node:assert/strict';
import { createYen, killYen, clampYen, MAX, YEN_KEY, DEATH_LOSS, CATALOG, fmt } from '../addons/yen-core.js';

const mem = (init) => { const m = new Map(init ? [[YEN_KEY, init]] : []); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

test('倒した敵の yen: 経験値の 1/4（最低 2）・大型は 30 以上・ボスは 300・未知は 4', () => {
  assert.equal(killYen('walker', 12), 3); assert.equal(killYen('walker', 1), 2); assert.equal(killYen('walker', undefined), 4);
  assert.ok(killYen('giant', 8) >= 30); assert.equal(killYen('boss', 5), 300); assert.equal(killYen('lynel', 5), 300); assert.equal(killYen('adm_x', 5), 300);
  assert.equal(killYen(undefined, NaN), 4);
});
test('残高は 0〜999,999,999 に丸める。負・NaN・文字は 0', () => {
  assert.equal(MAX, 99999999999, '30 億円の家を買える上限'); assert.equal(clampYen(-5), 0); assert.equal(clampYen(NaN), 0); assert.equal(clampYen(1e12), MAX); assert.equal(clampYen(12.9), 12);
  const y = createYen(mem()); assert.equal(y.balance, 0);
  assert.equal(y.add(500), 500); assert.equal(y.add(-3), 0); assert.equal(y.add('x'), 0); assert.equal(y.balance, 500);
  assert.equal(y.add(MAX), MAX - 500, '上限をこえて増えない'); assert.equal(y.balance, MAX);
});
test('使う: 足りなければ失敗して残高は変わらない・負は使えない', () => {
  const y = createYen(mem('100')); assert.equal(y.balance, 100);
  assert.equal(y.spend(101), false); assert.equal(y.balance, 100); assert.equal(y.spend(-1), false); assert.equal(y.spend(NaN), false);
  assert.equal(y.spend(40), true); assert.equal(y.balance, 60); assert.equal(y.canSpend(60), true); assert.equal(y.canSpend(61), false);
});
test('死ぬと 10% を失う（端数は切り捨て・10 円未満は失わない）', () => {
  const y = createYen(mem('1000')); assert.equal(DEATH_LOSS, 0.1); assert.equal(y.loseOnDeath(), 100); assert.equal(y.balance, 900);
  const z = createYen(mem('9')); assert.equal(z.loseOnDeath(), 0); assert.equal(z.balance, 9);
});
test('保存と復元・壊れた保存値は 0・set は丸める・変更通知', () => {
  const s = mem(); const y = createYen(s); y.add(777); assert.equal(s.m.get(YEN_KEY), '777'); assert.equal(createYen(s).balance, 777);
  for (const bad of ['abc', '-5', 'null', '1e99', '']) assert.ok(createYen(mem(bad)).balance >= 0 && createYen(mem(bad)).balance <= MAX, bad);
  assert.equal(createYen(mem('abc')).balance, 0);
  const log = []; const w = createYen(mem()); w.onChange((b, d) => log.push([b, d])); w.add(5); w.spend(2); w.set(-9); assert.deepEqual(log, [[5, 5], [3, -2], [0, 0]]);
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } }; const q = createYen(broken); assert.equal(q.add(3), 3, '保存できなくても動く');
});
test('品物の表と表示', () => {
  assert.ok(CATALOG.length >= 3 && CATALOG.every((c) => c.price > 0 && c.give)); assert.equal(fmt(12345), '¥12,345');
});
