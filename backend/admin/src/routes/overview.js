import { json } from '../../../shared/http.js';
import { auditQuery } from '../../../shared/audit-filter.js';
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
export async function auditList(url, env, now) {
  const q = auditQuery(url.searchParams, now);
  const [rows, kinds] = await Promise.all([env.DB.prepare(q.sql).bind(...q.args).all(), env.DB.prepare('SELECT DISTINCT action FROM audit_log ORDER BY action LIMIT 60').all()]);
  return json({ ok: true, items: rows.results, actions: kinds.results.map((r) => r.action) });
}

export const weapons = () => json({ ok: true, weapons: WEAPONS, tiers: TIERS });
