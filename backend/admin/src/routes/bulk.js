import { json, fail } from '../../../shared/http.js';
import { validateBulk } from '../../../shared/bulk.js';
import { audit } from '../../../shared/db.js';

// 報告の状態をまとめて変更する。元の状態を返す（画面の「元に戻す」で使う）
export async function bulkReports(env, body, now) {
  const v = validateBulk(body);
  if (!v.ok) return fail(400, v.error);
  const { ids, status } = v.value, ph = ids.map(() => '?').join(',');
  const prev = await env.DB.prepare(`SELECT id, status FROM reports WHERE id IN (${ph})`).bind(...ids).all();
  const found = prev.results.map((r) => r.id);
  if (!found.length) return fail(404, 'not_found');
  await env.DB.batch(found.map((id) => env.DB.prepare('UPDATE reports SET status=?, updated_at=? WHERE id=?').bind(status, now, id)));
  await audit(env.DB, 'report_bulk', status, `${found.length} 件`, now);
  return json({ ok: true, changed: found.length, prev: Object.fromEntries(prev.results.map((r) => [r.id, r.status])) });
}
// 元に戻す: id ごとの元の状態へ戻す（件数上限・状態の検証は同じ）
export async function bulkRestore(env, body, now) {
  const prev = body && typeof body.prev === 'object' && body.prev ? body.prev : null;
  if (!prev) return fail(400, 'no_ids');
  const entries = Object.entries(prev).slice(0, 100);
  const bad = entries.find(([id, s]) => !validateBulk({ ids: [id], status: s }).ok);
  if (!entries.length || bad) return fail(400, 'bad_status');
  await env.DB.batch(entries.map(([id, s]) => env.DB.prepare('UPDATE reports SET status=?, updated_at=? WHERE id=?').bind(s, now, id)));
  await audit(env.DB, 'report_bulk_undo', '', `${entries.length} 件`, now);
  return json({ ok: true, changed: entries.length });
}
