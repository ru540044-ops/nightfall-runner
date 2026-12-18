// ダッシュボード用: 日別の推移と、直近の出来事
import { json } from '../../../shared/http.js';
import { fillDays, normDays, clampTz } from '../../../shared/timeseries.js';
import { summarize } from '../../../shared/summary.js';

const SERIES = {
  reports: ['reports', 'created_at'],
  players: ['players', 'first_seen'],
  bans: ["ban_log WHERE action='ban'", 'created_at'],
  gifts: ["gifts WHERE status='claimed'", 'claimed_at'],
};
export async function timeseries(url, env, now) {
  const days = normDays(url.searchParams.get('days')), offsetMin = clampTz(url.searchParams.get('tz')), offset = offsetMin * 60000;
  const since = now - (days + 1) * 86400000;
  const out = {};
  await Promise.all(Object.entries(SERIES).map(async ([k, [from, col]]) => {
    const glue = from.includes(' WHERE ') ? ' AND ' : ' WHERE ';
    const r = await env.DB.prepare(`SELECT strftime('%Y-%m-%d', (${col} + ?1) / 1000, 'unixepoch') AS day, COUNT(*) AS n FROM ${from}${glue}${col} > ?2 GROUP BY day`).bind(offset, since).all();
    out[k] = fillDays(r.results, days, now, offset);
  }));
  return json({ ok: true, days, series: out });
}
export async function activity(env) {
  const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
  const [reports, bans, gifts] = await Promise.all([
    q("SELECT id, subject AS text, kind, created_at AS at FROM reports ORDER BY created_at DESC LIMIT 8"),
    q("SELECT player_id AS id, reason AS text, action AS kind, created_at AS at FROM ban_log ORDER BY created_at DESC LIMIT 8"),
    q("SELECT id, item_json AS text, status AS kind, COALESCE(claimed_at, created_at) AS at FROM gifts ORDER BY COALESCE(claimed_at, created_at) DESC LIMIT 8"),
  ]);
  const items = [
    ...reports.map((r) => ({ type: 'report', id: r.id, text: r.text, kind: r.kind, at: r.at })),
    ...bans.map((r) => ({ type: 'ban', id: r.id, text: r.text, kind: r.kind, at: r.at })),
    ...gifts.map((r) => { let n = ''; try { n = JSON.parse(r.text).name || ''; } catch { /* 壊れた値は無視 */ } return { type: 'gift', id: r.id, text: n, kind: r.kind, at: r.at }; }),
  ].sort((a, b) => b.at - a.at).slice(0, 15);
  return json({ ok: true, items });
}
// 種類別・状態別の報告、プレゼントの受け取り率、BAN 数、遊んだ人数
export async function summary(env, now) {
  const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const all = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
  const wk = now - 7 * 86400000;
  const [kinds, statuses, gifts, bansActive, bansTotal, players, active7, new7] = await Promise.all([
    all('SELECT kind, COUNT(*) AS n FROM reports GROUP BY kind'), all('SELECT status, COUNT(*) AS n FROM reports GROUP BY status'),
    one("SELECT COUNT(*) AS total, SUM(status='claimed') AS claimed, SUM(status='pending') AS pending, SUM(status='revoked') AS revoked FROM gifts"),
    one('SELECT COUNT(*) AS n FROM players WHERE banned=1 AND (banned_until IS NULL OR banned_until>?)', now),
    one("SELECT COUNT(*) AS n FROM ban_log WHERE action='ban'"), one('SELECT COUNT(*) AS n FROM players'),
    one('SELECT COUNT(*) AS n FROM players WHERE last_seen>?', wk), one('SELECT COUNT(*) AS n FROM players WHERE first_seen>?', wk),
  ]);
  const g = { total: gifts.total || 0, claimed: gifts.claimed || 0, pending: gifts.pending || 0, revoked: gifts.revoked || 0 };
  return json({ ok: true, ...summarize({ kinds, statuses, gifts: g, bansActive: bansActive.n, bansTotal: bansTotal.n, players: players.n, active7: active7.n, new7: new7.n }) });
}
