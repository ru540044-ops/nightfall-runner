import { json } from '../../../shared/http.js';
import { LIMITS } from '../../../shared/limits.js';
import { WEAPONS } from '../../../shared/weapon-catalog.js';
import { TIERS } from '../../../shared/gift-state.js';

export async function stats(env, now) {
  const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first('n');
  const [newReports, openReports, players, banned, pending, claimed, recent] = await Promise.all([
    one("SELECT COUNT(*) AS n FROM reports WHERE status='new'"), one("SELECT COUNT(*) AS n FROM reports WHERE status='open'"),
    one('SELECT COUNT(*) AS n FROM players'), one('SELECT COUNT(*) AS n FROM players WHERE banned=1 AND (banned_until IS NULL OR banned_until>?)', now),
    one("SELECT COUNT(*) AS n FROM gifts WHERE status='pending'"), one("SELECT COUNT(*) AS n FROM gifts WHERE status='claimed'"),
    one('SELECT COUNT(*) AS n FROM players WHERE last_seen>?', now - 86400000),
  ]);
  return json({ ok: true, newReports, openReports, players, banned, pendingGifts: pending, claimedGifts: claimed, active24h: recent });
}
export async function auditList(env) {
  const rows = await env.DB.prepare('SELECT action, target, detail, created_at FROM audit_log ORDER BY created_at DESC LIMIT ?').bind(LIMITS.listLimit * 2).all();
  return json({ ok: true, items: rows.results });
}

export const weapons = () => json({ ok: true, weapons: WEAPONS, tiers: TIERS });
