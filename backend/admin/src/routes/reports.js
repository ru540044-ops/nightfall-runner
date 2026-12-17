import { json, fail } from '../../../shared/http.js';
import { validateReportPatch, validateMessage } from '../../../shared/validate.js';
import { LIMITS, REPORT_STATUS } from '../../../shared/limits.js';
import { audit } from '../../../shared/db.js';
import { clean } from '../../../shared/text.js';
import { sortSql } from '../../../shared/bulk.js';

export async function listReports(url, env) {
  const q = url.searchParams, where = [], args = [];
  const status = q.get('status'), kind = q.get('kind'), text = clean(q.get('q') || '', 60);
  if (REPORT_STATUS.includes(status)) { where.push('r.status=?'); args.push(status); }
  if (kind === 'bug' || kind === 'inquiry') { where.push('r.kind=?'); args.push(kind); }
  if (text) { where.push("(r.subject LIKE ? ESCAPE '\\' OR r.body LIKE ? ESCAPE '\\' OR r.id LIKE ? ESCAPE '\\' OR r.player_id LIKE ? ESCAPE '\\')"); const like = `%${text.replace(/[\\%_]/g, '\\$&')}%`; args.push(like, like, like, like); }
  const offset = Math.max(0, Number(q.get('offset')) || 0);
  const rows = await env.DB.prepare(`SELECT r.id, r.player_id, r.kind, r.subject, r.status, r.created_at, r.updated_at, p.name AS player_name, p.banned
    FROM reports r LEFT JOIN players p ON p.id=r.player_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY ${sortSql(q.get('sort'))} LIMIT ? OFFSET ?`).bind(...args, LIMITS.listLimit, offset).all();
  const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM reports r ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).bind(...args).first('n');
  return json({ ok: true, items: rows.results, total, nextOffset: rows.results.length === LIMITS.listLimit ? offset + LIMITS.listLimit : null });
}
export async function getReport(env, id) {
  const r = await env.DB.prepare('SELECT r.*, p.name AS player_name, p.banned FROM reports r LEFT JOIN players p ON p.id=r.player_id WHERE r.id=?').bind(id).first();
  if (!r) return fail(404, 'not_found');
  const replies = await env.DB.prepare('SELECT id, title, body, created_at FROM messages WHERE report_id=? ORDER BY created_at').bind(id).all();
  const gifts = await env.DB.prepare('SELECT id, item_json, status, created_at, claimed_at FROM gifts WHERE report_id=? ORDER BY created_at').bind(id).all();
  return json({ ok: true, report: { ...r, diag: r.diag_json ? JSON.parse(r.diag_json) : null, diag_json: undefined }, replies: replies.results, gifts: gifts.results.map((g) => ({ ...g, item: JSON.parse(g.item_json), item_json: undefined })) });
}
export async function patchReport(env, id, body, now) {
  const v = validateReportPatch(body);
  if (!v.ok) return fail(400, v.error);
  const sets = [], args = [];
  for (const [k, val] of Object.entries(v.value)) { sets.push(`${k}=?`); args.push(val); }
  const r = await env.DB.prepare(`UPDATE reports SET ${sets.join(',')}, updated_at=? WHERE id=?`).bind(...args, now, id).run();
  if (!r.meta.changes) return fail(404, 'not_found');
  await audit(env.DB, 'report_update', id, JSON.stringify(v.value), now);
  return json({ ok: true });
}
// 返信 = その報告者の受信箱に届くメッセージ。新着なら「対応中」にする
export async function reply(env, id, body, now) {
  const rep = await env.DB.prepare('SELECT player_id, subject, status FROM reports WHERE id=?').bind(id).first();
  if (!rep) return fail(404, 'not_found');
  const v = validateMessage({ title: `Re: ${rep.subject}`.slice(0, LIMITS.msgTitle), body: body.body, expiresInDays: body.expiresInDays });
  if (!v.ok) return fail(400, v.error);
  const mid = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO messages(id,player_id,title,body,report_id,expires_at,created_at) VALUES(?,?,?,?,?,?,?)').bind(mid, rep.player_id, v.value.title, v.value.body, id, v.value.expiresInDays ? now + v.value.expiresInDays * 86400000 : null, now),
    env.DB.prepare("UPDATE reports SET status=CASE WHEN status='new' THEN 'open' ELSE status END, updated_at=? WHERE id=?").bind(now, id),
  ]);
  await audit(env.DB, 'report_reply', id, v.value.body.slice(0, 80), now);
  return json({ ok: true, id: mid }, 201);
}
export async function deleteReport(env, id, now) {
  const r = await env.DB.prepare('DELETE FROM reports WHERE id=?').bind(id).run();
  if (!r.meta.changes) return fail(404, 'not_found');
  await audit(env.DB, 'report_delete', id, '', now);
  return json({ ok: true });
}
