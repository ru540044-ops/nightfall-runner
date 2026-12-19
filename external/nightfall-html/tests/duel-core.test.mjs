import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REACH, SLACK, MAX_DY, GAP_MS, CLOSE_KINDS, TIER_ORDER, TITLE_NAME, reachOf, pickTarget, risingEdge, canFire, loadTitles, hitText, killLines } from '../addons/duel-core.js';
import { REACH as SERVER_REACH, DUEL, TITLE_NAMES } from '../../../backend/shared/duel.js';
import { TIERS } from '../../../backend/shared/tiers.js';
import { labelText, colorOf, TIER_LABEL, TIER_COLOR } from '../addons/presence-core.js';

const me = { x: 0, y: 0, z: 0 };
const o = (id, x, z, extra = {}) => ({ id, x, y: 0, z, duel: 1, tier: 'creator', name: id, ...extra });
// yaw=0 のとき前は -z（元ゲームの向き）
test('サーバーと同じ値: 届く距離・余裕・間隔・階級の順・称号名', () => {
  assert.deepEqual({ ...REACH }, { ...SERVER_REACH }); assert.equal(SLACK, DUEL.slack); assert.equal(MAX_DY, DUEL.maxDy); assert.equal(GAP_MS, DUEL.hitGapMs);
  assert.deepEqual(TIER_ORDER, TIERS); assert.deepEqual({ ...TITLE_NAME }, { ...TITLE_NAMES });
  assert.equal(reachOf('xxx'), REACH.melee);
});
test('狙う相手: 殴れる印・前方・届く距離・高さ。いちばん近い人', () => {
  assert.equal(pickTarget([o('a', 0, -3)], me, 0, 'melee').id, 'a');
  assert.equal(pickTarget([o('a', 0, 3)], me, 0, 'melee'), null, '後ろは狙えない');
  assert.equal(pickTarget([o('a', 0, -3)], me, Math.PI, 'melee'), null, '向きを変えると外れる');
  assert.equal(pickTarget([o('a', 0, -3, { duel: 0 })], me, 0, 'melee'), null, '殴れる印がない人は狙わない');
  assert.equal(pickTarget([o('a', 0, -(REACH.melee + SLACK + 0.5))], me, 0, 'melee'), null, '遠い');
  assert.equal(pickTarget([o('a', 0, -(REACH.melee + SLACK - 0.1))], me, 0, 'melee').id, 'a', '余裕の内側');
  assert.equal(pickTarget([o('a', 0, -3, { y: 10 })], me, 0, 'melee'), null, '高さが違う');
  assert.equal(pickTarget([o('far', 0, -6), o('near', 0, -2), o('mid', 0, -4)], me, 0, 'melee').id, 'near');
  assert.equal(pickTarget([o('g', 20, -40)], me, 0, 'gun'), null, '銃は細い正面だけ（斜めは外れる）'); assert.equal(pickTarget([o('g', 0, -40)], me, 0, 'gun').id, 'g');
  assert.equal(pickTarget([o('g', 0, -(REACH.gun + SLACK + 1))], me, 0, 'gun'), null);
  assert.equal(pickTarget([o('a', 0, 0)], me, 0, 'melee').id, 'a', '重なっていても狙える');
  assert.equal(pickTarget(null, me, 0, 'melee'), null); assert.equal(pickTarget([null, { id: 5 }, { id: 'x', duel: 1, x: NaN, z: 0 }], me, 0, 'melee'), null, '壊れた項目は無視');
  assert.ok(CLOSE_KINDS.has('sweep') && CLOSE_KINDS.has('saw') && !CLOSE_KINDS.has('gun'));
});
test('攻撃の検出と間隔', () => {
  assert.equal(risingEdge(false, true), true); assert.equal(risingEdge(true, true), false); assert.equal(risingEdge(true, false), false); assert.equal(risingEdge(false, false), false);
  assert.equal(canFire(1000, 1000 - GAP_MS), true); assert.equal(canFire(1000, 1000 - GAP_MS + 1), false);
});
test('称号の読み込み: 壊れていても落ちない・順序は弱い順・知らない値は捨てる', () => {
  assert.deepEqual(loadTitles(null), []); assert.deepEqual(loadTitles('{{'), []); assert.deepEqual(loadTitles('"x"'), []);
  assert.deepEqual(loadTitles(JSON.stringify(['creator', 'petit', 'nope'])), ['petit', 'creator']);
});
test('表示の文', () => {
  assert.equal(hitText({ target: 'つくる', hpPct: 82.4 }), '「つくる」にヒット！ 残り 82%'); assert.equal(hitText({ target: 'x', hpPct: -3 }), '「x」にヒット！ 残り 0%');
  assert.deepEqual(killLines({ prize: { tierName: '管理者', name: '核ミサイル' } }), ['報酬: 【管理者】核ミサイル']);
  assert.deepEqual(killLines({ title: { first: true, stageUp: true } }), ['称号を獲得']); assert.deepEqual(killLines({ title: { first: false, stageUp: true } }), ['称号が上がった']); assert.deepEqual(killLines({ title: { first: false, stageUp: false } }), []);
  assert.match(killLines({ repeat: true })[0], /続けて/);
});
test('名札: admin・Creator の札と色・殴れる印', () => {
  assert.equal(TIER_LABEL.creator, 'Creator'); assert.equal(TIER_LABEL.admin, 'admin'); assert.ok(TIER_COLOR.creator && TIER_COLOR.admin);
  assert.equal(labelText({ name: 'つくる', tier: 'creator', duel: 1 }), '【Creator】つくる ⚔'); assert.equal(labelText({ name: 'つくる', tier: 'creator', duel: 0 }), '【Creator】つくる');
  assert.equal(labelText({ name: 'ふつう' }), 'ふつう'); assert.equal(colorOf({ tier: 'creator' }), TIER_COLOR.creator);
});
