import test from 'node:test';
import assert from 'node:assert/strict';
import { floraPlan, sporePos, pillarOpacity } from '../addons/deep-look.js';

test('苔・キノコの置き場所: 同じ値なら同じ結果、範囲の中、避ける場所に置かない', () => {
  const a = floraPlan({ count: 100 }), b = floraPlan({ count: 100 });
  assert.deepEqual(a, b); assert.equal(a.length, 100);
  for (const p of a) { assert.ok(Math.abs(p.x) <= 106 && Math.abs(p.z - 50) <= 106); assert.ok(p.s >= 0.6 && p.s <= 1.7); }
  const avoid = [[0, 50, 30]], c = floraPlan({ count: 100, avoid });
  assert.ok(c.every((p) => Math.hypot(p.x, p.z - 50) >= 30));
  assert.ok(c.some((p) => p.mush) && c.some((p) => !p.mush));
});
test('苔・キノコ: 避ける場所だらけでも止まらず、数が足りないだけ', () => {
  const r = floraPlan({ count: 50, avoid: [[0, 50, 500]] }); assert.equal(r.length, 0);
});
test('胞子: プレイヤーの周り 14m 以内、上へ漂う、明るさは 0〜1', () => {
  for (let i = 0; i < 70; i++) for (const t of [0, 10, 33.3]) {
    const s = sporePos(i, t, 5, -60, 7); assert.ok(Math.hypot(s.x - 5, s.z - 7) <= 14.001); assert.ok(s.y >= -62 && s.y <= -52); assert.ok(s.a >= 0 && s.a <= 1);
  }
});
test('光の柱: 点いていない根は 0、点いた根は脈打つが 0 以上、倍率 0 で消える', () => {
  assert.equal(pillarOpacity(false, 3, 1), 0); assert.equal(pillarOpacity(true, 3, 0), 0);
  for (const t of [0, 1, 2.2, 9]) { const o = pillarOpacity(true, t, 1); assert.ok(o > 0.1 && o < 0.25); }
});
