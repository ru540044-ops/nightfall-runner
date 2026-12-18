// 管理サイトの強化 A: プレイヤーの時系列・運営メモ・監査ログの絞り込み・集計の純ロジック
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, TIMELINE_LABEL } from '../shared/timeline.js';
import { auditQuery, AUDIT_RANGE_DAYS } from '../shared/audit-filter.js';
import { claimRate, pct, summarize } from '../shared/summary.js';
import { validateNote } from '../shared/validate.js';

const NOW = 1_800_000_000_000, D = 86400000;

test('時系列: 報告・BAN・プレゼント・メッセージを新しい順に 1 本へまとめる', () => {
  const t = buildTimeline({
    reports: [{ id: 'r1', kind: 'bug', subject: '落ちる', status: 'new', created_at: NOW - 3 * D }],
    bans: [{ action: 'ban', reason: 'spam', days: 1, created_at: NOW - D }, { action: 'unban', reason: '', created_at: NOW }],
    gifts: [{ id: 'g1', item: { name: '核ミサイル' }, status: 'claimed', created_at: NOW - 2 * D, claimed_at: NOW - D + 10 }],
    messages: [{ id: 'm1', title: 'こんにちは', created_at: NOW - 4 * D }],
  });
  assert.deepEqual(t.map((x) => x.type), ['unban', 'gift_claimed', 'ban', 'gift', 'report', 'message']);
  assert.equal(t[0].at, NOW);
  assert.match(t.find((x) => x.type === 'report').text, /落ちる/);
  assert.match(t.find((x) => x.type === 'gift').text, /核ミサイル/);
  assert.ok(Object.keys(TIMELINE_LABEL).every((k) => TIMELINE_LABEL[k]));
});
test('時系列: 空でも壊れない。多すぎるときは件数を絞る', () => {
  assert.deepEqual(buildTimeline({}), []);
  const many = Array.from({ length: 300 }, (_, i) => ({ id: 'r' + i, kind: 'bug', subject: 's', status: 'new', created_at: i }));
  assert.equal(buildTimeline({ reports: many }).length, 100);
});
test('運営メモ: 長さを制限し、制御文字を落とす', () => {
  assert.equal(validateNote({ note: '  メモ  ' }).value.note, 'メモ');
  assert.equal(validateNote({ note: '' }).ok, true);
  assert.equal(validateNote({}).error, 'bad_note');
  assert.equal(validateNote({ note: 'a'.repeat(5000) }).value.note.length, 1000);
});
test('監査ログの絞り込み: 種類・対象・期間を安全な SQL にする', () => {
  const q = auditQuery(new URLSearchParams('action=ban&target=abc&days=7'), NOW);
  assert.match(q.sql, /action = \?/);
  assert.match(q.sql, /created_at >= \?/);
  assert.deepEqual(q.args.slice(0, 1), ['ban']);
  assert.ok(q.args.includes(NOW - 7 * D));
  assert.ok(q.args.some((a) => String(a).includes('abc')));   // 対象は部分一致（LIKE）
  const none = auditQuery(new URLSearchParams(''), NOW);
  assert.equal(none.args.length, 1);                          // 件数の上限だけ
  assert.ok(AUDIT_RANGE_DAYS.includes(30));
  // 注入の試み: 値は必ず ? で渡る。種類は英小文字と _ だけ
  const evil = auditQuery(new URLSearchParams("action=ban' OR 1=1 --&target=%25&days=999"), NOW);
  assert.ok(!evil.sql.includes('OR 1=1'));
  assert.ok(!evil.args.includes("ban' OR 1=1 --"));
  assert.ok(evil.args.includes(NOW - 365 * D));               // 期間は 365 日まで
  assert.ok(evil.args.some((a) => a === '%\\%%'));            // LIKE の記号はエスケープ
});
test('集計: 受け取り率・割合の計算（0 割りをしない）', () => {
  assert.equal(claimRate({ total: 0, claimed: 0 }), null);
  assert.equal(claimRate({ total: 4, claimed: 3 }), 75);
  assert.equal(pct(1, 3), 33);
  assert.equal(pct(0, 0), 0);
  const s = summarize({
    kinds: [{ kind: 'bug', n: 6 }, { kind: 'inquiry', n: 2 }], statuses: [{ status: 'new', n: 3 }, { status: 'resolved', n: 5 }],
    gifts: { total: 10, claimed: 7, pending: 2, revoked: 1 }, bansActive: 2, bansTotal: 5, players: 40, active7: 12, new7: 6,
  });
  assert.equal(s.kinds.bug.pct, 75);
  assert.equal(s.gifts.rate, 70);
  assert.equal(s.active7Pct, 30);
  assert.equal(s.bansActive, 2);
});

import { readFileSync } from 'node:fs';
test('画面の出来事の名前は shared/timeline.js と同じ', () => {
  const ui = readFileSync(new URL('../admin/public/js/timeline-labels.js', import.meta.url), 'utf8');
  for (const [k, v] of Object.entries(TIMELINE_LABEL)) assert.ok(ui.includes(`${k}: '${v}'`), k);
});
