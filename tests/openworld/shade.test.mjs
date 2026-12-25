// 街全体の長い影（world/shade.js）
import assert from 'node:assert/strict';
import test from 'node:test';
import { TOP, createShade } from '../../openworld/src/world/shade.js';

const box = (...list) => ({ n: list.length, at: Float32Array.from(list.flatMap(([x, y, z, , , , yaw]) => [x, y, z, yaw || 0])), size: Float32Array.from(list.flatMap(([, , , w, h, d]) => [w, h, d, 1])), info: Float32Array.from(list.flatMap(() => [0, 0, 0, 1])) });
const N = 96, at = (S, x, z) => { const [a, b] = S.origin, i = Math.floor((x - a) / 8), j = Math.floor((z - b) / 8); return (S.out[j * N + i] / 255) * TOP; };
const run = (b, sun) => { const S = createShade(N, 8); S.start(b, 0, 0, sun); let k = 0; while (!S.step(5)) assert.ok(++k < 500); return S; };
test('影は太陽の反対がわへ、高さ ÷ 傾き の長さだけ伸びる', () => {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.8, 0.6], [-0.6, 0.8]]) { const S = run(box([0, 0, 0, 40, 100, 40]), [dx * 0.7071, 0.7071, dz * 0.7071]); assert.ok(Math.abs(at(S, 0, 0) - 100) < 3); const p = at(S, -dx * 70, -dz * 70); assert.ok(p > 28 && p < 62, `${dx} ${dz} 影の中 ${p}`); assert.ok(at(S, -dx * 150, -dz * 150) < 4); assert.ok(at(S, dx * 60, dz * 60) < 4, '太陽の側は日なた'); }
});
test('何回に分けても同じ答え。斜めの箱・地面の高さ・表の外の箱でも壊れない', () => {
  const b = box([-60, 20, 30, 60, 80, 20, 0.6], [5000, 0, 0, 50, 300, 50], [90, 0, -80, 6, 30, 6]), a = run(b, [0.5, 0.4, 0.77]), c = createShade(N, 8); c.start(b, 0, 0, [0.5, 0.4, 0.77]); assert.equal(c.step(1e6), true); assert.deepEqual(a.out, c.out); assert.ok(Math.abs(at(a, -60, 30) - 100) < 3); assert.ok(at(a, 90, -80) > 26, '小さい家も入る');
  c.start(b, 0, 0, [0, 0.5, 1], true); assert.equal(c.busy, true); c.step(1e6); assert.equal(c.busy, false); assert.notDeepEqual(a.out, c.out);
});
