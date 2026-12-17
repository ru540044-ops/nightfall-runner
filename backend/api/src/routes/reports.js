import { json, fail } from '../../../shared/http.js';
import { validateReport } from '../../../shared/validate.js';
import { LIMITS } from '../../../shared/limits.js';
import { hit } from '../../../shared/db.js';

export async function postReport(auth, env, now, body) {
  if (!(await hit(env.DB, 'report', auth.player.id, LIMITS.reportsPerHour, 3600, now))) return fail(429, 'rate_limited');
  const v = validateReport(body);
  if (!v.ok && v.error === 'spam') return json({ ok: true, id: '--------' }, 201);   // ボットには成功したように見せて、何も保存しない
  if (!v.ok) return fail(400, v.error);
  const id = crypto.randomUUID().slice(0, 8).toUpperCase();
  const r = v.value;
  await env.DB.prepare('INSERT INTO reports(id,player_id,kind,subject,body,contact,diag_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)')
    .bind(id, auth.player.id, r.kind, r.subject, r.body, r.contact, r.diag, now, now).run();
  return json({ ok: true, id }, 201);
}
