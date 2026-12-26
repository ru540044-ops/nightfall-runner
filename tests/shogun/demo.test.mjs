import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemo, tickDemo } from '../../shogun/src/play/demo.js';
import { foeMen } from '../../shogun/src/play/enemies.js';

test('タイトルの戦い: 5 分流しても落城せず、敵が何度も来る', () => {
  const s = createDemo(), keep = s.buildings.length;
  let most = 0, quiet = 0;
  for (let t = 0; t < 300; t += 0.05) { tickDemo(s, 0.05); most = Math.max(most, foeMen(s)); if (t > 30 && foeMen(s) === 0) quiet += 0.05; }
  assert.ok(!s.over);
  assert.equal(s.buildings.length, keep);
  assert.ok(most > 80, `いちばん多い時の敵 ${most} 人`);
  assert.ok(quiet < 60, `敵がいない時間 ${quiet} 秒`);
  assert.equal(s.captives.length, 0);
});
