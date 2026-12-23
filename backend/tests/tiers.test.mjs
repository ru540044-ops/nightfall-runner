// 管理者の階級とオンライン表示の純ロジック
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, validateTier, validatePresence, pickNearby, PHRASES, PRESENCE } from '../shared/tiers.js';

const NOW = 1_800_000_000_000;
test('階級: 9 種類（弱い順）・なしに戻せる・知らない値は拒否', () => {
  assert.deepEqual(TIERS, ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator']);
  assert.deepEqual(validateTier({ tier: 'head' }), { ok: true, value: { tier: 'head' } });
  assert.equal(validateTier({ tier: null }).value.tier, null); assert.equal(validateTier({ tier: 'none' }).value.tier, null);
  assert.equal(validateTier({ tier: 'god' }).ok, false); assert.equal(validateTier(null).ok, false); assert.equal(validateTier({ tier: ['head'] }).ok, false);
});
test('位置の検証: 数値だけ・範囲内・定型文は番号だけ', () => {
  const ok = validatePresence({ x: 10, y: -20.5, z: 30, yaw: 1.2, ride: true, deep: false, say: 2 });
  assert.deepEqual(ok.value, { x: 10, y: -20.5, z: 30, yaw: 1.2, ride: 1, deep: 0, say: 2 });
  for (const bad of [{ x: 'a', y: 0, z: 0, yaw: 0 }, { x: 99999, y: 0, z: 0, yaw: 0 }, { x: 0, y: 0, z: null, yaw: 0 }, { x: 0, y: 0, z: 0, yaw: NaN }, { x: true, y: 0, z: 0, yaw: 0 }]) assert.equal(validatePresence(bad).ok, false, JSON.stringify(bad));
  assert.equal(validatePresence({ x: 0, y: 0, z: 0, yaw: 0, say: 99 }).ok, false); assert.equal(validatePresence({ x: 0, y: 0, z: 0, yaw: 0 }).value.say, null);
  assert.equal(validatePresence('x').ok, false);
  for (const x of [-2100, 2316, 5700]) assert.equal(validatePresence({ x, y: -18, z: 1500, yaw: 0 }).ok, true, '日本の街の位置も送れる ' + x);
});
const row = (id, o = {}) => ({ player_id: id + '-0000-0000-0000-000000000000', name: 'P' + id, tier: null, x: 0, y: 0, z: 0, yaw: 0, ride: 0, deep: 0, say: null, say_at: null, updated_at: NOW - 1000, ...o });
test('近くの人: 自分・古い人・遠い人・別の場所（地上/地下）を除き、近い順、上限つき', () => {
  const me = { id: 'aaaa-0000-0000-0000-000000000000', x: 0, z: 0, deep: 0 };
  const rows = [row('b', { x: 50 }), row('c', { x: 10 }), row('d', { updated_at: NOW - 60000 }), row('e', { x: 1000 }), row('f', { deep: 1 }), { ...row('a'), player_id: me.id }];
  const out = pickNearby(rows, me, NOW); assert.deepEqual(out.map((o) => o.name), ['Pc', 'Pb']);
  const many = Array.from({ length: 40 }, (_, i) => row('x' + String(i).padStart(2, '0'), { x: i + 1 }));
  assert.equal(pickNearby(many, me, NOW).length, PRESENCE.maxOthers);
});
test('近くの人: 公開するのは短い id・名前・肩書き・位置・殴れる相手かだけ。定型文は新しいものだけ。不正な肩書きは出さない', () => {
  const me = { id: 'zzzz-0000-0000-0000-000000000000', x: 0, z: 0, deep: 0 };
  const [a, b] = pickNearby([row('b', { tier: 'head', say: 1, say_at: NOW - 1000, x: 5 }), row('c', { tier: 'root', say: 0, say_at: NOW - 60000, x: 6 })], me, NOW);
  assert.equal(a.tier, 'head'); assert.equal(a.say, PHRASES[1]); assert.equal(a.id.length, 8); assert.equal(b.tier, null); assert.equal(b.say, null);
  assert.deepEqual(Object.keys(a).sort(), ['duel', 'id', 'name', 'ride', 'say', 'tier', 'x', 'y', 'yaw', 'z']);
});
