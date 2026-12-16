import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldRebake } from '../../src/gfx/sky/env-schedule.js';
import { nextWet, rainsTonight } from '../../src/gfx/weather/rain-schedule.js';

test('shouldRebake: 初回は真、差 0.03 は偽、0.05 は真', () => {
  assert.equal(shouldRebake(null, 0.5, 99, true), true);
  assert.equal(shouldRebake(0.5, 0.53, 5, true), false);
  assert.equal(shouldRebake(0.5, 0.55, 5, true), true);
  assert.equal(shouldRebake(0.55, 0.5, 5, true), true, '減る方向も');
});
test('shouldRebake: 1 秒以内の連続は偽、無効(LOW)なら常に偽', () => {
  assert.equal(shouldRebake(0, 1, 0.5, true), false);
  assert.equal(shouldRebake(0, 1, 1.0, true), true);
  assert.equal(shouldRebake(null, 1, 99, false), false);
  assert.equal(shouldRebake(0, 1, 99, false), false);
});
test('nextWet: 0..1 に収まり、上りは速く下りは遅い', () => {
  assert.ok(nextWet(0, 1, 1) > 0 && nextWet(0, 1, 1) <= 1);
  assert.equal(nextWet(0.99, 1, 10), 1);
  assert.equal(nextWet(0.01, 0, 100), 0);
  assert.ok(nextWet(0, 1, 1) - 0 > 1 - nextWet(1, 0, 1), '上り(0.2/s) > 下り(0.06/s)');
});
test('rainsTonight: 決定的で、夜によって降る/降らない', () => {
  const a = Array.from({ length: 40 }, (_, i) => rainsTonight(i));
  assert.deepEqual(a, Array.from({ length: 40 }, (_, i) => rainsTonight(i)));
  assert.ok(a.some(Boolean) && a.some((x) => !x));
  const rate = a.filter(Boolean).length / a.length; assert.ok(rate > 0.35 && rate < 0.85, `rate ${rate}`);
});
