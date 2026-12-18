// ライブ設定・イベントの純ロジック（管理サイトとゲームの両方が同じ規則を使う）
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVE_DEFAULT, LIVE_RANGE, EVENT_KINDS, normalizeConfig, validateEvent, eventActive, effectiveLive } from '../shared/live-config.js';

const NOW = 1_800_000_000_000, H = 3600_000;

test('既定値は全部 1 倍で、範囲の中に入っている', () => {
  assert.deepEqual(LIVE_DEFAULT, { enemy: 1, drop: 1, exp: 1, screws: 1 });
  for (const k of Object.keys(LIVE_DEFAULT)) {
    assert.ok(LIVE_RANGE[k][0] <= 1 && 1 <= LIVE_RANGE[k][1], k);
  }
});
test('設定は範囲に丸め、変な値は既定に戻す', () => {
  assert.deepEqual(normalizeConfig(null), LIVE_DEFAULT);
  assert.deepEqual(normalizeConfig('x'), LIVE_DEFAULT);
  const c = normalizeConfig({ enemy: 99, drop: -3, exp: 'abc', screws: 2.5, extra: 1 });
  assert.equal(c.enemy, LIVE_RANGE.enemy[1]);
  assert.equal(c.drop, LIVE_RANGE.drop[0]);
  assert.equal(c.exp, 1);
  assert.equal(c.screws, 2.5);
  assert.equal('extra' in c, false);
});
test('小数は 2 桁に丸める', () => {
  assert.equal(normalizeConfig({ enemy: 1.23456 }).enemy, 1.23);
});
test('イベントの検証: 種類・期間・対象', () => {
  const ok = validateEvent({ kind: 'screws2', hours: 3 }, NOW);
  assert.equal(ok.ok, true);
  assert.equal(ok.value.starts_at, NOW);
  assert.equal(ok.value.ends_at, NOW + 3 * H);
  assert.equal(ok.value.target_player, null);
  assert.equal(ok.value.title, EVENT_KINDS.screws2.title);
  assert.equal(validateEvent({ kind: 'nope', hours: 1 }, NOW).error, 'bad_kind');
  assert.equal(validateEvent({ kind: 'exp2', hours: 0 }, NOW).error, 'bad_hours');
  assert.equal(validateEvent({ kind: 'exp2', hours: 999 }, NOW).error, 'bad_hours');
  assert.equal(validateEvent({ kind: 'exp2', hours: 1, target: 'zzz' }, NOW).error, 'bad_target');
  const id = '11111111-2222-3333-4444-555555555555';
  assert.equal(validateEvent({ kind: 'exp2', hours: 1, target: id }, NOW).value.target_player, id);
  assert.equal(validateEvent({ kind: 'exp2', hours: 1, title: '  週末だ  ' }, NOW).value.title, '週末だ');
});
test('イベントは期間内で、対象が合うときだけ有効', () => {
  const ev = { starts_at: NOW - H, ends_at: NOW + H, target_player: null };
  assert.equal(eventActive(ev, NOW, 'p1'), true);
  assert.equal(eventActive({ ...ev, ends_at: NOW - 1 }, NOW, 'p1'), false);
  assert.equal(eventActive({ ...ev, starts_at: NOW + 1 }, NOW, 'p1'), false);
  assert.equal(eventActive({ ...ev, target_player: 'p2' }, NOW, 'p1'), false);
  assert.equal(eventActive({ ...ev, target_player: 'p1' }, NOW, 'p1'), true);
});
test('設定とイベントを掛け合わせた最終値（範囲に収める）', () => {
  const none = effectiveLive({}, [], NOW, 'p1');
  assert.deepEqual(none.mul, LIVE_DEFAULT);
  assert.equal(none.lynelRush, false);
  assert.deepEqual(none.events, []);
  const evs = [
    { id: 'a', kind: 'screws2', title: 'ネジ2倍', starts_at: NOW - H, ends_at: NOW + H, target_player: null },
    { id: 'b', kind: 'exp2', title: '経験値2倍', starts_at: NOW - H, ends_at: NOW + H, target_player: 'p2' },
    { id: 'c', kind: 'lynel', title: 'ライネル大量', starts_at: NOW - H, ends_at: NOW + 2 * H, target_player: null },
    { id: 'd', kind: 'drop2', title: '終了済み', starts_at: NOW - 3 * H, ends_at: NOW - 2 * H, target_player: null },
  ];
  const r = effectiveLive({ screws: 1.2, exp: 1.5 }, evs, NOW, 'p1');
  assert.equal(r.mul.screws, 3.6);          // 設定 1.2 × ネジ2倍 × ライネル大量(1.5)
  assert.equal(r.mul.exp, 1.5);             // 別の人向けのイベントは効かない
  assert.equal(r.mul.drop, 1);              // 終了済みは効かない
  assert.equal(r.lynelRush, true);
  assert.deepEqual(r.events.map((e) => e.id), ['a', 'c']);
  assert.equal(r.events[0].ends_at, NOW + H);
  // 掛け算で範囲を超えるときは上限で止める
  const big = effectiveLive({ screws: LIVE_RANGE.screws[1] }, evs, NOW, 'p1');
  assert.equal(big.mul.screws, LIVE_RANGE.screws[1]);
});
test('種類ごとの効果は範囲内の倍率だけ', () => {
  for (const [k, e] of Object.entries(EVENT_KINDS)) {
    assert.ok(e.title && e.title.length <= 40, k);
    for (const [m, v] of Object.entries(e.mul || {})) {
      assert.ok(m in LIVE_DEFAULT, `${k}.${m}`);
      assert.ok(v >= LIVE_RANGE[m][0] && v <= LIVE_RANGE[m][1], `${k}.${m}`);
    }
  }
});

import { validateMessage } from '../shared/validate.js';
test('お知らせ: 開始までの時間と「登録から N 日以内」を指定できる', () => {
  const base = { title: 'a', body: 'b' };
  const plain = validateMessage(base);
  assert.equal(plain.ok, true);
  assert.equal(plain.value.startsInHours, null);
  assert.equal(plain.value.newWithinDays, null);
  const v = validateMessage({ ...base, startsInHours: 6, newWithinDays: 7, expiresInDays: 3 });
  assert.equal(v.value.startsInHours, 6);
  assert.equal(v.value.newWithinDays, 7);
  assert.equal(validateMessage({ ...base, startsInHours: -1 }).error, 'bad_start');
  assert.equal(validateMessage({ ...base, startsInHours: 9999 }).error, 'bad_start');
  assert.equal(validateMessage({ ...base, newWithinDays: 0 }).error, 'bad_new_within');
  assert.equal(validateMessage({ ...base, newWithinDays: 'x' }).error, 'bad_new_within');
});
