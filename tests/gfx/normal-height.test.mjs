import test from 'node:test';
import assert from 'node:assert/strict';
import { normalFromHeight } from '../../src/gfx/tex/normal-height.js';

const mk = (w, h, f) => { const a = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y), k = (y * w + x) * 4; a[k] = a[k + 1] = a[k + 2] = v; a[k + 3] = 255; } return a; };
test('平坦な高さは全ピクセルが (128,128,255)', () => {
  const out = normalFromHeight(mk(8, 8, () => 128), 8, 8, 2.4);
  assert.equal(out.length, 8 * 8 * 4);
  for (let i = 0; i < out.length; i += 4) { assert.ok(Math.abs(out[i] - 128) <= 1 && Math.abs(out[i + 1] - 128) <= 1 && out[i + 2] >= 254 && out[i + 3] === 255); }
});
test('横方向の傾斜では R が 128 から傾き方向と逆へずれる（境界で例外なし・折り返し）', () => {
  const out = normalFromHeight(mk(16, 4, (x) => x * 8), 16, 4, 2.4);
  const mid = (2 * 16 + 8) * 4; // 傾斜の中央
  assert.ok(out[mid] < 120, `R=${out[mid]}`);
  assert.ok(Math.abs(out[mid + 1] - 128) <= 1);
  assert.doesNotThrow(() => normalFromHeight(mk(1, 1, () => 0), 1, 1, 1));
});
test('強さを上げるほど傾きが大きい', () => {
  const a = normalFromHeight(mk(16, 4, (x) => x * 8), 16, 4, 1)[(2 * 16 + 8) * 4], b = normalFromHeight(mk(16, 4, (x) => x * 8), 16, 4, 4)[(2 * 16 + 8) * 4];
  assert.ok(b < a);
});
