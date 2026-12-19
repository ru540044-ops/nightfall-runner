// 地下の第 2 層（深層）: 配置が正しい・決まった結果になる・管理サイトの命令の検証
import test from 'node:test';
import assert from 'node:assert/strict';
import { layerPlan2, planProblems, LAYER2, ROOTS_N, BOUND, syncFacade } from '../addons/deep-layer.js';
import { validate } from '../addons/admin-bridge-core.js';
import { SPEC } from '../addons/tuning.js';

test('第 2 層の配置: 根 16・溶岩 14・丘 22。問題なし', () => {
  assert.equal(LAYER2.roots.length, ROOTS_N); assert.equal(LAYER2.lava.length, 14); assert.equal(LAYER2.hills.length, 22);
  assert.deepEqual(planProblems(LAYER2), []);
});
test('第 2 層の配置は、いつも同じ結果。第 1 層の配置とは違う', () => {
  assert.deepEqual(layerPlan2(), layerPlan2()); assert.notDeepEqual(layerPlan2(1), layerPlan2(2));
  const first = new Set(['0,4', '-26,-29', '26,-26', '-58,-52', '60,-55', '-60,52', '58,44']);   // もとの地下の根
  assert.ok(LAYER2.roots.every((r) => !first.has(r.join(','))));
});
test('第 2 層: 範囲の中・根どうしが離れている・入口が空いている', () => {
  for (const [x, z] of LAYER2.roots) assert.ok(Math.abs(x) <= BOUND && Math.abs(z) <= BOUND);
  for (let i = 0; i < LAYER2.roots.length; i++) for (let j = i + 1; j < LAYER2.roots.length; j++) assert.ok(Math.hypot(LAYER2.roots[i][0] - LAYER2.roots[j][0], LAYER2.roots[i][1] - LAYER2.roots[j][1]) > 30, `根 ${i} と ${j}`);
  assert.ok(planProblems({ ...LAYER2, lava: [[0, 10, 8, 6]] }).includes('入口の近くに溶岩'), '入口の近くに溶岩があれば見つかる');
  assert.ok(planProblems({ ...LAYER2, roots: LAYER2.roots.slice(1) }).length > 0, '根が足りなければ見つかる');
});
test('入口から「いまの層の同期」へ回す窓口', () => {
  let cur = { cool: 3, enterVia(g) { return `a:${g}`; } }; const f = syncFacade(() => cur);
  assert.equal(f.cool, 3); assert.equal(f.enterVia('x'), 'a:x'); cur = { cool: 0, enterVia(g) { return `b:${g}`; } }; assert.equal(f.cool, 0); assert.equal(f.enterVia('y'), 'b:y');
});
test('管理サイトの命令: deep に層（1 か 2）を付けられる。範囲外は断る', () => {
  assert.deepEqual(validate({ nr: 'admin', cmd: 'deep', on: true, layer: 2 }, SPEC).cmd, { type: 'deep', on: true, layer: 2 });
  assert.deepEqual(validate({ nr: 'admin', cmd: 'deep', on: true }, SPEC).cmd, { type: 'deep', on: true });
  assert.equal(validate({ nr: 'admin', cmd: 'deep', on: true, layer: 'x' }, SPEC).ok, false); assert.equal(validate({ nr: 'admin', cmd: 'deep', on: true, layer: 9 }, SPEC).cmd.layer, 2);
});
