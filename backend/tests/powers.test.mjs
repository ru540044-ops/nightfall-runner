// 階級の能力: 9 段階・足し算・上限・知らない階級は 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_NAMES, validateTier } from '../shared/tiers.js';
import { powersOf, powerTable, POWER_CAPS, POWER_KEYS, NO_POWERS } from '../shared/powers.js';
import { MAX_HP, TITLE_STAGES, titleStage, titleName, TITLE_NAMES } from '../shared/duel.js';

test('階級は 9 段階。名前・体力の表がそろっている', () => {
  assert.deepEqual(TIERS, ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator']);
  for (const t of TIERS) { assert.ok(TIER_NAMES[t], t); assert.ok(MAX_HP[t] > 0, t); assert.ok(TITLE_NAMES[t], t); assert.equal(validateTier({ tier: t }).ok, true); }
  for (let i = 1; i < TIERS.length; i++) assert.ok(MAX_HP[TIERS[i]] > MAX_HP[TIERS[i - 1]], '上の階級ほど体力が多い');
  assert.equal(validateTier({ tier: 'god' }).ok, false);
});
test('能力: 上の階級は下の階級の能力をすべて持つ（どの項目も減らない）', () => {
  for (let i = 1; i < TIERS.length; i++) for (const k of POWER_KEYS) assert.ok(powersOf(TIERS[i])[k] >= powersOf(TIERS[i - 1])[k], `${TIERS[i]}.${k}`);
  assert.deepEqual(powersOf('petit'), { ...NO_POWERS, speed: 0.08, stamina: 0.1 });
  assert.equal(powersOf('normal').speed, 0.08); assert.equal(powersOf('normal').jump, 0.1); assert.equal(powersOf('normal').fall, 0.3);
});
test('能力: 上限を超えない・なし / 知らない階級は 0', () => {
  for (const t of TIERS) for (const k of POWER_KEYS) assert.ok(powersOf(t)[k] <= POWER_CAPS[k], `${t}.${k}`);
  assert.equal(powersOf('creator').fall, 0.9, '落下の軽減は上限で止まる'); assert.deepEqual(powersOf(null), NO_POWERS); assert.deepEqual(powersOf('xx'), NO_POWERS);
  assert.equal(powerTable().length, 9);
});
test('称号の段階: 1 回 / 10 回 / 50 回', () => {
  assert.deepEqual(TITLE_STAGES, [1, 10, 50]); assert.equal(titleStage(0), 0); assert.equal(titleStage(1), 1); assert.equal(titleStage(9), 1); assert.equal(titleStage(10), 2); assert.equal(titleStage(49), 2); assert.equal(titleStage(50), 3);
  assert.equal(titleName('petit', 1), 'プチ管理者を倒した者'); assert.equal(titleName('petit', 2), 'プチ管理者を10回倒した者'); assert.equal(titleName('creator', 3), 'Creatorを50回倒した者'); assert.equal(titleName('zz', 1), '');
});
