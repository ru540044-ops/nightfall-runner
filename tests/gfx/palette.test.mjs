import test from 'node:test';
import assert from 'node:assert/strict';
import { skyColors, makeSkyColors, fogDensity, exposure } from '../../src/gfx/sky/palette.js';

const ch = (c) => [c.r, c.g, c.b];
test('昼夜の全色が有限で 0〜1、隣り合う nf で跳ばない', () => {
  const o = makeSkyColors(); let prev = null;
  for (let i = 0; i <= 100; i++) {
    skyColors(i / 100, o);
    const cur = Object.values(o).flatMap(ch);
    for (const v of cur) { assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, `nf=${i / 100} v=${v}`); }
    if (prev) cur.forEach((v, k) => assert.ok(Math.abs(v - prev[k]) <= 0.08, `jump nf=${i / 100}`));
    prev = cur;
  }
});
test('夜は暗く昼は明るい。夕方は地平線が橙寄り（赤 > 青）', () => {
  const day = makeSkyColors(), night = makeSkyColors(), dusk = makeSkyColors();
  skyColors(0, day); skyColors(1, night); skyColors(0.5, dusk);
  assert.ok(day.horizon.g > night.horizon.g * 3);
  assert.ok(dusk.horizon.r > dusk.horizon.b, '夕方の地平線は暖色');
});
test('フォグ濃度は単調で、夜でも見通し 60m を割らない。露出は 0.8〜1.6', () => {
  let prev = fogDensity(0);
  for (let i = 1; i <= 100; i++) { const d = fogDensity(i / 100); assert.ok(d >= prev - 1e-9); prev = d; }
  assert.ok(1.65 / fogDensity(1) >= 60);
  for (const nf of [0, 0.5, 1]) assert.ok(exposure(nf) >= 0.8 && exposure(nf) <= 1.6);
});
