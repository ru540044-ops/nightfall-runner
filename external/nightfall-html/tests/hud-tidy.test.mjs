import test from 'node:test';
import assert from 'node:assert/strict';
import { topGoal, parseGoal } from '../addons/hud-tidy.js';

test('目標: いちばん達成に近い、まだ終わっていない物を選ぶ', () => {
  const L = (...a) => a.map(parseGoal);
  assert.equal(topGoal(L('0/2', '0/6', '0/10')), 0); assert.equal(topGoal(L('0/2', '3/6', '9/10')), 2); assert.equal(topGoal(L('2/2', '1/6')), 1); assert.equal(topGoal(L('2/2')), 0); assert.equal(topGoal([]), -1);
  assert.deepEqual(parseGoal('こわれた文'), { have: 0, need: 1 }); assert.deepEqual(parseGoal(undefined), { have: 0, need: 1 });
});
