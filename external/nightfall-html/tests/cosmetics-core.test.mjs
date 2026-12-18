import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, emptyCos, sanitizeCos, buy, equip, applyTint, item } from '../addons/cosmetics-core.js';

test('カタログ: id は重複しない・無料の標準がある・課金枠は買えない（価格なし）', () => {
  assert.equal(new Set(CATALOG.map((c) => c.id)).size, CATALOG.length); assert.equal(item('tint-none').price, 0);
  assert.ok(CATALOG.filter((c) => c.premium).every((c) => c.price === null));
});
test('買う: 足りなければ買えない・買ったら引かれる・二重に買えない・課金枠は買えない', () => {
  const c = emptyCos(); assert.equal(buy(c, 50, 'tint-dawn').why, 'poor');
  const r = buy(c, 130, 'tint-dawn'); assert.ok(r.ok); assert.equal(r.points, 30); assert.ok(c.owned.includes('tint-dawn'));
  assert.equal(buy(c, 999, 'tint-dawn').why, 'owned'); assert.equal(buy(c, 999, 'tint-premium-1').why, 'premium'); assert.equal(buy(c, 999, 'zzz').why, 'unknown');
});
test('装備: 持っているものだけ', () => { const c = emptyCos(); assert.equal(equip(c, 'tint-volt'), false); buy(c, 999, 'tint-volt'); assert.ok(equip(c, 'tint-volt')); assert.equal(c.eq.tint, 'tint-volt'); });
test('保存の読み込み: 壊れた値・知らない id・課金枠の勝手な付与を捨てる', () => {
  assert.deepEqual(sanitizeCos(null), emptyCos()); assert.deepEqual(sanitizeCos('x'), emptyCos());
  const c = sanitizeCos({ owned: ['tint-dawn', 'tint-premium-1', 'nope', 'tint-dawn'], eq: { tint: 'tint-premium-1' } });
  assert.deepEqual(c.owned, ['tint-none', 'tint-dawn']); assert.equal(c.eq.tint, 'tint-none');
});
test('色合い: 掛ける・標準に戻せる・光る材質は触らない', () => {
  const memo = new WeakMap(), mk = (r, g, b, ei = 0, e = [0, 0, 0]) => ({ color: { r, g, b, setRGB(x, y, z) { this.r = x; this.g = y; this.b = z; } }, emissive: { r: e[0], g: e[1], b: e[2] }, emissiveIntensity: ei });
  const steel = mk(0.5, 0.5, 0.5), glow = mk(1, 1, 1, 2, [1, 1, 1]);
  assert.equal(applyTint([steel, glow], [2, 1, 0.5], memo), 1); assert.deepEqual([steel.color.r, steel.color.g, steel.color.b], [1, 0.5, 0.25]); assert.equal(glow.color.r, 1);
  applyTint([steel], [3, 3, 3], memo); assert.equal(steel.color.r, 1.5);   // 重ねがけにならない（元の色が基準）
  applyTint([steel], null, memo); assert.deepEqual([steel.color.r, steel.color.g, steel.color.b], [0.5, 0.5, 0.5]);
});
