import { json, fail } from '../../../shared/http.js';
import { validateBan } from '../../../shared/validate.js';
import { LIMITS } from '../../../shared/limits.js';
import { audit, expireBan, playerBanStrikes } from '../../../shared/db.js';
import { autoDuration, countStrikes, banUntil, banState, describeDuration, REASONS } from '../../../shared/ban-policy.js';
import { clean } from '../../../shared/text.js';
import { validateNote } from '../../../shared/validate.js';
import { validateTier, TIER_NAMES } from '../../../shared/tiers.js';
import { powersOf } from '../../../shared/powers.js';
import { titleStage, titleName } from '../../../shared/duel.js';
import { buildTimeline } from '../../../shared/timeline.js';

export async function listPlayers(url, env) {
  const text = clean(url.searchParams.get('q') || '', 40), onlyBanned = url.searchParams.get('banned') === '1';
  const where = [], args = [];
  if (text) { where.push("(id LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\')"); const like = `%${text.replace(/[\\%_]/g, '\\$&')}%`; args.push(like, like); }
  if (onlyBanned) where.push('banned=1');
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
  const rows = await env.DB.prepare(`SELECT id, name, first_seen, last_seen, banned, banned_until, ban_reason,
    (SELECT COUNT(*) FROM reports r WHERE r.player_id=players.id) AS reports FROM players ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY last_seen DESC LIMIT ? OFFSET ?`).bind(...args, LIMITS.listLimit, offset).all();
  const now = Date.now();
  return json({ ok: true, items: rows.results.map((p) => ({ ...p, ban: banState(p, now) })), nextOffset: rows.results.length === LIMITS.listLimit ? offset + LIMITS.listLimit : null });
}
export async function getPlayer(env, id, now) {
  let p = await env.DB.prepare('SELECT id, name, tier, duel_on, first_seen, last_seen, banned, banned_until, ban_reason FROM players WHERE id=?').bind(id).first();
  if (!p) return fail(404, 'not_found');
  p = await expireBan(env.DB, { ...p }, now);
  const [reports, bans, gifts, msgs, noteRow] = await Promise.all([
    env.DB.prepare('SELECT id, kind, subject, status, created_at FROM reports WHERE player_id=? ORDER BY created_at DESC LIMIT 30').bind(id).all(),
    env.DB.prepare('SELECT action, reason, note, days, auto, created_at FROM ban_log WHERE player_id=? ORDER BY created_at DESC LIMIT 30').bind(id).all(),
    env.DB.prepare('SELECT id, item_json, status, reason, created_at, claimed_at FROM gifts WHERE player_id=? ORDER BY created_at DESC LIMIT 30').bind(id).all(),
    env.DB.prepare('SELECT id, title, created_at FROM messages WHERE player_id=? ORDER BY created_at DESC LIMIT 30').bind(id).all(),
    env.DB.prepare('SELECT note, updated_at FROM player_notes WHERE player_id=?').bind(id).first(),
  ]);
  const titles = (await env.DB.prepare('SELECT t.tier AS tier, t.at AS at, COALESCE(p.kills, 1) AS kills FROM player_titles t LEFT JOIN title_progress p ON p.player_id=t.player_id AND p.tier=t.tier WHERE t.player_id=? ORDER BY t.at').bind(id).all())
    .results.map((t) => ({ ...t, stage: Math.max(1, titleStage(t.kills)), name: titleName(t.tier, Math.max(1, titleStage(t.kills))) }));
  const giftItems = gifts.results.map((g) => ({ ...g, item: JSON.parse(g.item_json), item_json: undefined }));
  return json({ ok: true, player: { ...p, ban: banState(p, now) }, reports: reports.results, bans: bans.results, gifts: giftItems,
    messages: msgs.results, titles, powers: powersOf(p.tier), note: noteRow ? noteRow.note : '', noteAt: noteRow ? noteRow.updated_at : null,
    timeline: buildTimeline({ reports: reports.results, bans: bans.results, gifts: giftItems, messages: msgs.results }) });
}
// 自動で決まる期間のプレビュー（確定前に管理者に見せる）
export async function banPreview(env, id, reason, now) {
  if (!REASONS[reason]) return fail(400, 'bad_reason');
  const strikes = countStrikes(await playerBanStrikes(env.DB, id), now);
  const a = autoDuration({ reason, strikes });
  return json({ ok: true, strikes, days: a.days, label: describeDuration(a.days), step: a.step, of: a.of });
}
export async function ban(env, id, body, now) {
  const v = validateBan(body);
  if (!v.ok) return fail(400, v.error);
  const p = await env.DB.prepare('SELECT id FROM players WHERE id=?').bind(id).first();
  if (!p) return fail(404, 'not_found');
  const strikes = countStrikes(await playerBanStrikes(env.DB, id), now);
  const auto = v.value.days === 'auto';
  const days = auto ? autoDuration({ reason: v.value.reason, strikes }).days : v.value.days;
  const label = REASONS[v.value.reason].label + (v.value.note ? `（${v.value.note}）` : '');
  await env.DB.batch([
    env.DB.prepare('UPDATE players SET banned=1, banned_until=?, ban_reason=? WHERE id=?').bind(banUntil(days, now), label, id),
    env.DB.prepare('INSERT INTO ban_log(id,player_id,action,reason,note,days,auto,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), id, 'ban', v.value.reason, v.value.note, days, auto ? 1 : 0, now),
  ]);
  await audit(env.DB, 'ban', id, `${v.value.reason} ${describeDuration(days)}${auto ? '（自動）' : ''}`, now);
  return json({ ok: true, days, label: describeDuration(days), until: banUntil(days, now), auto });
}
export async function unban(env, id, now) {
  const r = await env.DB.prepare("UPDATE players SET banned=0, banned_until=NULL, ban_reason='' WHERE id=? AND banned=1").bind(id).run();
  if (!r.meta.changes) return fail(404, 'not_banned');
  await env.DB.prepare('INSERT INTO ban_log(id,player_id,action,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(), id, 'unban', now).run();
  await audit(env.DB, 'unban', id, '', now);
  return json({ ok: true });
}
// 運営だけが見るメモ（ゲームには出ない。空にすると消える）
export async function putNote(env, id, body, now) {
  const v = validateNote(body);
  if (!v.ok) return fail(400, v.error);
  if (!(await env.DB.prepare('SELECT 1 FROM players WHERE id=?').bind(id).first())) return fail(404, 'not_found');
  if (!v.value.note) await env.DB.prepare('DELETE FROM player_notes WHERE player_id=?').bind(id).run();
  else await env.DB.prepare('INSERT INTO player_notes(player_id,note,updated_at) VALUES(?,?,?) ON CONFLICT(player_id) DO UPDATE SET note=excluded.note, updated_at=excluded.updated_at').bind(id, v.value.note, now).run();
  await audit(env.DB, 'player_note', id, v.value.note ? '更新' : '削除', now);
  return json({ ok: true });
}
// 階級（肩書き）の付け外し。見た目の札だけで、権限や強さは変わらない。監査ログに残る
export async function putTier(env, id, body, now) {
  const v = validateTier(body);
  if (!v.ok) return fail(400, v.error);
  if (!(await env.DB.prepare('SELECT 1 FROM players WHERE id=?').bind(id).first())) return fail(404, 'not_found');
  await env.DB.prepare('UPDATE players SET tier=? WHERE id=?').bind(v.value.tier, id).run();
  await audit(env.DB, 'player_tier', id, v.value.tier ? TIER_NAMES[v.value.tier] : '解除', now);
  return json({ ok: true, tier: v.value.tier });
}
// 対戦を受けるか（既定はオフ。オフの間は、階級があっても倒しても何も起きない）
export async function putDuel(env, id, body, now) {
  if (!body || typeof body.on !== 'boolean') return fail(400, 'bad_body');
  if (!(await env.DB.prepare('SELECT 1 FROM players WHERE id=?').bind(id).first())) return fail(404, 'not_found');
  await env.DB.prepare('UPDATE players SET duel_on=? WHERE id=?').bind(body.on ? 1 : 0, id).run();
  await audit(env.DB, 'player_duel', id, body.on ? '対戦を受ける: オン' : '対戦を受ける: オフ', now);
  return json({ ok: true, on: body.on });
}
