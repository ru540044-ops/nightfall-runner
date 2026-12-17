// エクスポート（CSV / JSON）。連絡先・診断情報は含めない（個人情報を持ち出さない）
import { fail } from '../../../shared/http.js';
import { toCsv } from '../../../shared/csv.js';
import { audit } from '../../../shared/db.js';

const iso = (t) => (t ? new Date(t).toISOString() : '');
const SETS = {
  reports: { sql: 'SELECT id, player_id, kind, subject, status, created_at, updated_at FROM reports ORDER BY created_at DESC LIMIT 5000',
    cols: [['受付番号', (r) => r.id], ['プレイヤー', (r) => r.player_id], ['種類', (r) => r.kind], ['件名', (r) => r.subject], ['状態', (r) => r.status], ['受付日時', (r) => iso(r.created_at)], ['更新日時', (r) => iso(r.updated_at)]] },
  players: { sql: 'SELECT id, name, first_seen, last_seen, banned, banned_until, ban_reason FROM players ORDER BY last_seen DESC LIMIT 5000',
    cols: [['ID', (r) => r.id], ['名前', (r) => r.name], ['初回', (r) => iso(r.first_seen)], ['最終', (r) => iso(r.last_seen)], ['BAN', (r) => (r.banned ? 'yes' : '')], ['BAN期限', (r) => (r.banned ? (r.banned_until ? iso(r.banned_until) : '無期限') : '')], ['理由', (r) => r.ban_reason]] },
  audit: { sql: 'SELECT action, target, detail, created_at FROM audit_log ORDER BY created_at DESC LIMIT 5000',
    cols: [['日時', (r) => iso(r.created_at)], ['操作', (r) => r.action], ['対象', (r) => r.target], ['内容', (r) => r.detail]] },
};
export async function exportData(url, env, now) {
  const type = url.searchParams.get('type'), fmt = url.searchParams.get('format') === 'json' ? 'json' : 'csv', set = SETS[type];
  if (!set) return fail(400, 'bad_type');
  const rows = (await env.DB.prepare(set.sql).all()).results;
  await audit(env.DB, 'export', type, `${fmt} ${rows.length} 件`, now);
  const name = `nightfall-${type}-${iso(now).slice(0, 10)}.${fmt}`;
  const body = fmt === 'json' ? JSON.stringify(rows.map((r) => Object.fromEntries(set.cols.map(([h, f]) => [h, f(r)]))), null, 1) : toCsv(set.cols, rows);
  return new Response(body, { headers: { 'content-type': fmt === 'json' ? 'application/json; charset=utf-8' : 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' } });
}
