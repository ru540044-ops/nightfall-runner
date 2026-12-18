import { json, fail } from '../../../shared/http.js';
import { validateMessage } from '../../../shared/validate.js';
import { LIMITS } from '../../../shared/limits.js';
import { audit } from '../../../shared/db.js';
import { isId } from '../../../shared/text.js';

export async function listMessages(env) {
  const rows = await env.DB.prepare(`SELECT m.id, m.player_id, m.title, m.body, m.report_id, m.expires_at, m.created_at, m.starts_at, m.new_within_days,
    (SELECT COUNT(*) FROM message_reads r WHERE r.message_id=m.id) AS reads FROM messages m ORDER BY m.created_at DESC LIMIT ?`).bind(LIMITS.listLimit).all();
  return json({ ok: true, items: rows.results });
}
// playerId が無ければ全員宛て
export async function sendMessage(env, body, now) {
  const v = validateMessage(body);
  if (!v.ok) return fail(400, v.error);
  let to = null;
  if (body.playerId !== undefined && body.playerId !== null && body.playerId !== '') {
    if (!isId(body.playerId)) return fail(400, 'bad_player');
    if (!(await env.DB.prepare('SELECT 1 FROM players WHERE id=?').bind(body.playerId).first())) return fail(404, 'player_not_found');
    to = body.playerId;
  }
  const id = crypto.randomUUID();
  const m = v.value, starts = m.startsInHours ? now + m.startsInHours * 3600_000 : null;
  await env.DB.prepare('INSERT INTO messages(id,player_id,title,body,expires_at,created_at,starts_at,new_within_days) VALUES(?,?,?,?,?,?,?,?)')
    .bind(id, to, m.title, m.body, m.expiresInDays ? now + m.expiresInDays * 86400000 : null, now, starts, to ? null : m.newWithinDays).run();
  await audit(env.DB, to ? 'message_send' : 'message_broadcast', to || 'all', v.value.title, now);
  return json({ ok: true, id }, 201);
}
export async function deleteMessage(env, id, now) {
  const r = await env.DB.batch([env.DB.prepare('DELETE FROM messages WHERE id=?').bind(id), env.DB.prepare('DELETE FROM message_reads WHERE message_id=?').bind(id)]);
  if (!r[0].meta.changes) return fail(404, 'not_found');
  await audit(env.DB, 'message_delete', id, '', now);
  return json({ ok: true });
}
