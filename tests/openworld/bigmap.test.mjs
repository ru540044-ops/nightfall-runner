// 大きな地図の動き: 拡大の中心・端で止まる・名前の重なり
import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, hold, pickLabels, zoomAt } from '../../openworld/src/ui/bigmap.js';

const w = 3072, h = 2600, W = 844, H = 390;
test('つまんで拡大しても、指の下の場所は動かない', () => { const v = { x: 1500, y: 1200, k: 0.3 }, at = (px, py) => [v.x + (px - W / 2) / v.k, v.y + (py - H / 2) / v.k], a = at(600, 100); zoomAt(v, 2.5, 600, 100, W, H, 0.1, 4); const b = at(600, 100); assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9); assert.equal(v.k, 0.75); });
test('いちばん小さくすると、全体が入って、まん中に来る', () => { const v = hold({ x: 0, y: 0, k: 0 }, w, h, W, H, 4); assert.equal(v.k, fit(w, h, W, H)); assert.ok(h * v.k <= H && w * v.k <= W); assert.deepEqual([v.x, v.y], [w / 2, h / 2]); });
test('地図の外までは動かない', () => { const v = hold({ x: -900, y: 9999, k: 2 }, w, h, W, H, 4); assert.equal(v.x, W / 4); assert.equal(v.y, h - H / 4); assert.equal(hold({ x: 0, y: 0, k: 99 }, w, h, W, H, 4).k, 4); });
test('重なる名前は、ずらすか、出さない', () => { const q = (t, x, y) => ({ t, x, y, w: 60, h: 13 }); assert.deepEqual(pickLabels([q('a', 100, 100), q('b', 130, 104), q('c', 100, 130), q('d', 200, 100)]).map((e) => e.t), ['a', 'b', 'c', 'd']); const five = pickLabels(Array.from({ length: 5 }, (_, i) => q(String(i), 100, 100 + i))); assert.equal(five.length, 3); const m = pickLabels([q('a', 100, 100)], [{ x: 100, y: 100, w: 14, h: 15 }]); assert.ok(m.length === 1 && Math.abs(m[0].y - 100) > 14); });
