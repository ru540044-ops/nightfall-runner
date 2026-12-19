// 起動時・定期の問い合わせ: BAN の状態、未読メッセージ、受け取り待ちのプレゼント
import { json } from '../../../shared/http.js';
import { LIMITS } from '../../../shared/limits.js';
import { liveFor } from '../../../shared/live-db.js';
import { titlesOf } from './duel.js';
import { powersOf } from '../../../shared/powers.js';

export async function me(auth, env, now) {
  const { player, ban } = auth;
  await env.DB.prepare('UPDATE players SET last_seen=? WHERE id=?').bind(now, player.id).run();
  const base = { ok: true, now, id: player.id, tier: player.tier || null, powers: powersOf(player.tier), ban: ban.banned ? { until: ban.until, reason: ban.reason } : null };
  if (ban.banned) return json({ ...base, messages: [], gifts: [], live: null });   // BAN 中は中身を渡さない
  const msgs = await env.DB.prepare(
    `SELECT m.id, m.title, m.body, m.created_at FROM messages m
     LEFT JOIN message_reads r ON r.message_id=m.id AND r.player_id=?1
     WHERE (m.player_id IS NULL OR m.player_id=?1) AND r.message_id IS NULL AND (m.expires_at IS NULL OR m.expires_at>?2)
       AND (m.starts_at IS NULL OR m.starts_at<=?2)
       AND (m.new_within_days IS NULL OR ?4 >= ?2 - m.new_within_days*86400000)
     ORDER BY m.created_at DESC LIMIT ?3`).bind(player.id, now, LIMITS.inboxLimit, player.first_seen).all();
  const gifts = await env.DB.prepare("SELECT id, item_json, reason, created_at FROM gifts WHERE player_id=? AND status='pending' ORDER BY created_at LIMIT 20").bind(player.id).all();
  const live = await liveFor(env.DB, player.id, now);
  const titles = await titlesOf(env.DB, player.id);
  return json({ ...base, live, titles, messages: msgs.results, gifts: gifts.results.map((g) => ({ id: g.id, item: JSON.parse(g.item_json), reason: g.reason, created_at: g.created_at })) });
}
export async function markRead(auth, request, env, now, body) {
  const ids = Array.isArray(body.ids) ? body.ids.filter((x) => typeof x === 'string' && x.length <= 40).slice(0, 50) : [];
  if (ids.length) await env.DB.batch(ids.map((id) => env.DB.prepare('INSERT OR IGNORE INTO message_reads(player_id,message_id,read_at) VALUES(?,?,?)').bind(auth.player.id, id, now)));
  return json({ ok: true, count: ids.length });
}
