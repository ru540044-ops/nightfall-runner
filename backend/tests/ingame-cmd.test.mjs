// ゲーム内コマンドの権限・相手の指定・期間（サーバー側の純ロジック）
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS } from '../shared/tiers.js';
import { rankOf, canUse, canActOn, parseTarget, resolveDays, validReason, pickByName, NEED, MAX_DAYS, DAYS, ERRORS } from '../shared/ingame-cmd.js';

test('権限の表: /who と /ban はヘッドadmin 以上、/unban は Creator だけ（階級なしは何も使えない）', () => {
  for (const cmd of ['who', 'ban', 'unban']) assert.equal(canUse(null, cmd), false, `階級なしは ${cmd} 不可`);
  for (const t of TIERS) {
    const r = rankOf(t);
    assert.equal(canUse(t, 'who'), r >= 4, `${t} who`); assert.equal(canUse(t, 'ban'), r >= 4, `${t} ban`); assert.equal(canUse(t, 'unban'), t === 'creator', `${t} unban`);
  }
  assert.equal(canUse('creator', 'kick'), false, '知らないコマンドは誰も使えない'); assert.equal(canUse('creator', '__proto__'), false);
  assert.deepEqual(NEED, { who: 'head', ban: 'head', unban: 'creator' });
});
test('自分より低い階級にだけ使える（同じ・上・階級なし同士は不可）', () => {
  for (const a of [null, ...TIERS]) for (const b of [null, ...TIERS]) assert.equal(canActOn(a, b), rankOf(a) > rankOf(b), `${a}→${b}`);
  assert.equal(canActOn('head', 'head'), false); assert.equal(canActOn('head', 'full'), true); assert.equal(canActOn('head', null), true); assert.equal(canActOn('creator', 'creator'), false); assert.equal(canActOn('head', 'creator'), false);
});
test('相手の指定: ID（8 文字以上の 16 進数・ハイフン可）か名前（20 文字まで）。変な入力は断る', () => {
  assert.deepEqual(parseTarget('3f2a9c1d'), { kind: 'id', prefix: '3f2a9c1d' });
  assert.deepEqual(parseTarget('3F2A9C1D-0000'), { kind: 'id', prefix: '3f2a9c1d0000' });
  assert.deepEqual(parseTarget('たろう'), { kind: 'name', name: 'たろう' });
  assert.deepEqual(parseTarget('abc'), { kind: 'name', name: 'abc' }, '8 文字未満の 16 進数は名前として扱う（先頭一致の ID にはしない）');
  for (const bad of [null, undefined, 5, '', '   ', 'x'.repeat(21), 'a<b', 'a\nb']) assert.equal(parseTarget(bad), null, String(bad));
  assert.equal(parseTarget("1'; DROP").kind, 'name', '記号は名前の文字として扱うだけ（SQL は結合しない）');
});
test('BAN の期間: 1・3・7・30 と自動。永久は Creator だけ。自動が無期限になるときも Creator 以外は 30 日まで', () => {
  for (const d of DAYS) assert.deepEqual(resolveDays('head', d, 7), { ok: true, days: d });
  assert.deepEqual(resolveDays('head', 'auto', 3), { ok: true, days: 3 }); assert.deepEqual(resolveDays('head', undefined, 7), { ok: true, days: 7 });
  assert.deepEqual(resolveDays('head', 'auto', null), { ok: true, days: MAX_DAYS }, '自動が無期限でも 30 日に丸める');
  assert.deepEqual(resolveDays('creator', 'auto', null), { ok: true, days: null }, 'Creator は無期限のまま');
  assert.deepEqual(resolveDays('creator', 'perm', 1), { ok: true, days: null });
  for (const t of TIERS.filter((x) => x !== 'creator')) assert.deepEqual(resolveDays(t, 'perm', 1), { ok: false, error: 'perm_creator_only' }, t);
  for (const bad of [0, 2, 31, 365, -1, 'x', 'PERM', {}, NaN]) assert.equal(resolveDays('creator', bad, 1).ok, false, String(bad));
});
test('理由は 4 種だけ（省略は abuse）', () => {
  assert.equal(validReason(undefined), 'abuse'); for (const r of ['spam', 'abuse', 'exploit', 'severe']) assert.equal(validReason(r), r); for (const bad of ['x', '', 5, '__proto__', 'constructor']) assert.equal(validReason(bad), null, String(bad));
});
test('名前で探す: 近い・新しい・自分以外・同名が 1 人のときだけ', () => {
  const now = 100000, me = { id: 'me', x: 0, z: 0 }, row = (id, name, x = 10, z = 0, age = 1000) => ({ player_id: id, name, x, z, updated_at: now - age });
  assert.deepEqual(pickByName([row('a', 'たろう')], 'たろう', me, now), { ok: true, id: 'a' });
  assert.equal(pickByName([row('a', 'たろう'), row('b', 'たろう')], 'たろう', me, now).error, 'ambiguous', '同名が 2 人');
  assert.equal(pickByName([row('a', 'たろう', 400)], 'たろう', me, now).error, 'not_found', '遠い');
  assert.equal(pickByName([row('a', 'たろう', 10, 0, 9000)], 'たろう', me, now).error, 'not_found', '古い');
  assert.equal(pickByName([row('me', 'たろう')], 'たろう', me, now).error, 'not_found', '自分は除く');
  assert.equal(pickByName([row('a', 'じろう')], 'たろう', me, now).error, 'not_found');
});
test('断る理由には、すべて日本語の説明がある', () => {
  for (const e of ['forbidden', 'rate_limited', 'bad_command', 'bad_target', 'not_found', 'ambiguous', 'self', 'not_lower', 'perm_creator_only', 'bad_days', 'bad_reason', 'not_banned', 'banned']) assert.ok(ERRORS[e] && /[ぁ-ん]/.test(ERRORS[e]), e);
});
