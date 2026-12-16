import test from 'node:test';
import assert from 'node:assert/strict';
import { ACESFilmicToneMapping, NeutralToneMapping } from 'three';
import { TIERS, pickTier, TierGovernor } from '../../src/gfx/quality.js';
import { createToneSwitch } from '../../src/gfx/post/tonemap.js';

const caps = { halfFloat: true };
test('AUTO: タッチ端末は MID、デスクトップは HIGH', () => {
  assert.equal(pickTier({ setting: 'auto', isTouch: true, caps }), 'mid');
  assert.equal(pickTier({ setting: 'auto', isTouch: false, caps }), 'high');
  assert.equal(pickTier({ setting: 'low', isTouch: false, caps }), 'low');
  assert.equal(pickTier({ setting: 'nonsense', isTouch: true, caps }), 'mid');
});
test('HalfFloat が使えない端末では何を指定しても LOW', () => {
  for (const s of ['auto', 'low', 'mid', 'high']) assert.equal(pickTier({ setting: s, isTouch: false, caps: { halfFloat: false } }), 'low');
});
test('ティア表: 上位ほどコストが大きい', () => {
  assert.equal(TIERS.low.composer, false);
  assert.ok(TIERS.mid.bloomScale > 0 && TIERS.high.bloomScale > TIERS.mid.bloomScale);
  assert.ok(TIERS.high.msaa > TIERS.mid.msaa && TIERS.high.tex >= TIERS.mid.tex);
});
test('TierGovernor: 24fps 未満が 8 秒続くと 1 段ずつ下がる。良好なら変わらない', () => {
  const g = new TierGovernor('high'); let r = null;
  for (let i = 0; i < 15; i++) assert.equal(g.push(20, 0.5), null);
  r = g.push(20, 0.5); assert.equal(r, 'mid');
  for (let i = 0; i < 15; i++) g.push(20, 0.5);
  assert.equal(g.push(20, 0.5), 'low');
  for (let i = 0; i < 40; i++) assert.equal(g.push(10, 0.5), null, 'LOW から先は無い');
  const ok = new TierGovernor('high'); for (let i = 0; i < 100; i++) assert.equal(ok.push(60, 0.5), null);
});
test('TierGovernor: 途中で FPS が戻ればカウントをリセットする', () => {
  const g = new TierGovernor('high');
  for (let i = 0; i < 10; i++) g.push(20, 0.5); g.push(60, 0.5);
  for (let i = 0; i < 10; i++) assert.equal(g.push(20, 0.5), null);
});
test('トーンマップ: 夜の暗い側で ACES、昼は Neutral。境目でちらつかない（ヒステリシス）', () => {
  const sw = createToneSwitch();
  assert.equal(sw(0), NeutralToneMapping); assert.equal(sw(0.5), NeutralToneMapping);
  assert.equal(sw(0.93), ACESFilmicToneMapping); assert.equal(sw(0.88), ACESFilmicToneMapping, '下がり始めはまだ ACES');
  assert.equal(sw(0.8), NeutralToneMapping);
  let flips = 0, prev = sw(0.9); for (const v of [0.9, 0.91, 0.89, 0.9, 0.92, 0.9]) { const t = sw(v); if (t !== prev) flips++; prev = t; }
  assert.ok(flips <= 1);
});
