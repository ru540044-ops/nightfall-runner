// ライブ設定とイベント（遊んでいる全員のゲームに反映される）。変更はすべて監査ログに残す
import { json, fail } from '../../../shared/http.js';
import { audit } from '../../../shared/db.js';
import { isId } from '../../../shared/text.js';
import { LIVE_DEFAULT, LIVE_RANGE, LIVE_LABELS, EVENT_KINDS, normalizeConfig, validateEvent, eventActive, effectiveLive } from '../../../shared/live-config.js';
import { readConfig, readEvents } from '../../../shared/live-db.js';

const meta = () => ({
  range: LIVE_RANGE, defaults: LIVE_DEFAULT, labels: LIVE_LABELS,
  kinds: Object.fromEntries(Object.entries(EVENT_KINDS).map(([k, v]) => [k, { title: v.title, mul: v.mul || {}, lynelRush: !!v.lynelRush }])),
});
export async function getLive(env, now) {
  const [config, events] = await Promise.all([readConfig(env.DB), readEvents(env.DB, now)]);
  const items = events.map((e) => ({ ...e, active: eventActive(e, now, e.target_player) }));
  return json({ ok: true, config, events: items, effective: effectiveLive(config, events, now, null), meta: meta() });
}
export async function putConfig(env, body, now) {
  if (!body || typeof body !== 'object' || typeof body.config !== 'object' || !body.config) return fail(400, 'bad_config');
  const config = normalizeConfig(body.config);
  await env.DB.prepare('INSERT INTO live_config(id,json,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json, updated_at=excluded.updated_at')
    .bind(JSON.stringify(config), now).run();
  await audit(env.DB, 'live_config', 'all', JSON.stringify(config), now);
  return json({ ok: true, config });
}
export async function addEvent(env, body, now) {
  const v = validateEvent(body, now);
  if (!v.ok) return fail(400, v.error);
  if (v.value.target_player && !(await env.DB.prepare('SELECT 1 FROM players WHERE id=?').bind(v.value.target_player).first())) return fail(404, 'player_not_found');
  const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM live_events WHERE ends_at>?').bind(now).first()).n;
  if (count >= 20) return fail(400, 'too_many_events');
  const id = crypto.randomUUID(), e = v.value;
  await env.DB.prepare('INSERT INTO live_events(id,kind,title,starts_at,ends_at,target_player,created_at) VALUES(?,?,?,?,?,?,?)')
    .bind(id, e.kind, e.title, e.starts_at, e.ends_at, e.target_player, now).run();
  await audit(env.DB, 'live_event_add', e.target_player || 'all', `${e.kind} ${e.title}`, now);
  return json({ ok: true, id }, 201);
}
// 止める（終了時刻を今にする。履歴は 1 日残る）
export async function stopEvent(env, id, now) {
  if (!isId(id)) return fail(400, 'bad_id');
  const r = await env.DB.prepare('UPDATE live_events SET ends_at=? WHERE id=? AND ends_at>?').bind(now, id, now).run();
  if (!r.meta.changes) return fail(404, 'not_found');
  await audit(env.DB, 'live_event_stop', id, '', now);
  return json({ ok: true });
}
