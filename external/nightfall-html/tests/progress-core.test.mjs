import test from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, emptyStats, addStats, dailyGoals, dailyProgress, ACHIEVEMENTS, newlyUnlocked, loadProgress, claimable, updateBest, STAT_KEYS } from '../addons/progress-core.js';

test('日付キー: 年-月-日', () => assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05'));
test('日替わり目標: 同じ日は同じ 3 つ、種類は重ならない、日が変われば（多くの日で）変わる', () => {
  const a = dailyGoals('2026-12-18'), b = dailyGoals('2026-12-18');
  assert.deepEqual(a, b); assert.equal(a.length, 3); assert.equal(new Set(a.map((g) => g.stat)).size, 3);
  const days = new Set(Array.from({ length: 20 }, (_, i) => dailyGoals(`2026-12-${String(i + 1).padStart(2, '0')}`).map((g) => g.id).join()));
  assert.ok(days.size >= 10);
});
test('統計: 数値だけ足す。負・NaN・未知の項目は無視', () => {
  const s = addStats(emptyStats(), { kills: 3, nights: -1, deepSeconds: NaN, evil: 99, screws: 10 });
  assert.equal(s.kills, 3); assert.equal(s.nights, 0); assert.equal(s.deepSeconds, 0); assert.equal(s.screws, 10); assert.equal(s.evil, undefined);
});
test('実績 30 個: id は重複しない・stat は有効・ポイントは正', () => {
  assert.equal(ACHIEVEMENTS.length, 30); assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 30);
  for (const a of ACHIEVEMENTS) { assert.ok(STAT_KEYS.includes(a.stat), a.id); assert.ok(a.goal > 0 && a.pts > 0); }
});
test('実績の解放: 条件を満たしたものだけ、持っているものは出さない', () => {
  const s = addStats(emptyStats(), { kills: 120, nights: 1 });
  assert.deepEqual(newlyUnlocked(s, []).map((a) => a.id).sort(), ['k10', 'k100', 'n1']);
  assert.deepEqual(newlyUnlocked(s, ['k10', 'k100']).map((a) => a.id), ['n1']);
});
test('保存の読み込み: 壊れた値でも空から始まる・知らない実績は捨てる・日が変われば基準を作り直す', () => {
  assert.equal(loadProgress('xxx{', 'd1').points, 0);
  const p = loadProgress(JSON.stringify({ stats: { kills: 50 }, owned: ['k10', 'zzz'], points: 12.7, day: { key: 'old', base: { kills: 1 }, claimed: ['a'] } }), 'd2');
  assert.deepEqual(p.owned, ['k10']); assert.equal(p.points, 12); assert.equal(p.day.key, 'd2'); assert.equal(p.day.base.kills, 50); assert.deepEqual(p.day.claimed, []);
});
test('日替わりの受け取り: 達成かつ未受け取りだけ。進み具合は目標を超えない', () => {
  const p = loadProgress(null, '2026-12-18'); const goals = dailyGoals(p.day.key);
  for (const g of goals) p.stats[g.stat] += g.goal * 3;
  assert.equal(claimable(p).length, 3); p.day.claimed.push(goals[0].id); assert.equal(claimable(p).length, 2);
  assert.ok(dailyProgress(goals, p.day.base, p.stats).every((g) => g.have === g.goal));
});
test('自己ベスト: 大きいほうだけ残す', () => assert.deepEqual(updateBest({ kills: 10 }, { kills: 5, depth: 70 }), { kills: 10, depth: 70 }));
