// 管理 Worker: /admin/api/* は管理 API（ログイン必須）、それ以外は public/ の画面
import { json, fail, readJson } from '../../shared/http.js';
import { login, logout, requireAdmin } from './auth.js';
import { listReports, getReport, patchReport, reply, deleteReport } from './routes/reports.js';
import { listPlayers, getPlayer, banPreview, ban, unban, putNote, putTier, putDuel } from './routes/players.js';
import { listMessages, sendMessage, deleteMessage } from './routes/messages.js';
import { listGifts, grant, revoke } from './routes/gifts.js';
import { stats, auditList, weapons } from './routes/overview.js';
import { timeseries, activity, summary } from './routes/analytics.js';
import { bulkReports, bulkRestore } from './routes/bulk.js';
import { exportData } from './routes/export.js';
import { getLive, putConfig, addEvent, stopEvent } from './routes/live.js';
import { isId } from '../../shared/text.js';

const ID = '([0-9A-Za-z-]{1,40})';
async function api(request, env, now) {
  const url = new URL(request.url), p = url.pathname.replace(/^\/admin\/api/, ''), m = request.method;
  if (p === '/login' && m === 'POST') return login(request, env, now);
  const denied = await requireAdmin(request, env, now);
  if (denied) return denied;
  if (p === '/logout' && m === 'POST') return logout(request);
  if (p === '/session') return json({ ok: true });
  let body = {};
  if (m !== 'GET') { const r = await readJson(request, 8000); if (r.error) return fail(400, r.error); body = r.value; }
  let x;
  if (p === '/stats') return stats(env, now);
  if (p === '/audit') return auditList(url, env, now);
  if (p === '/weapons') return weapons();
  if (p === '/timeseries' && m === 'GET') return timeseries(url, env, now);
  if (p === '/activity' && m === 'GET') return activity(env);
  if (p === '/summary' && m === 'GET') return summary(env, now);
  if (p === '/export' && m === 'GET') return exportData(url, env, now);
  if (p === '/reports/bulk' && m === 'POST') return bulkReports(env, body, now);
  if (p === '/reports/bulk-restore' && m === 'POST') return bulkRestore(env, body, now);
  if (p === '/reports' && m === 'GET') return listReports(url, env);
  if ((x = p.match(new RegExp(`^/reports/${ID}$`)))) { if (m === 'GET') return getReport(env, x[1]); if (m === 'PATCH') return patchReport(env, x[1], body, now); if (m === 'DELETE') return deleteReport(env, x[1], now); }
  if ((x = p.match(new RegExp(`^/reports/${ID}/reply$`))) && m === 'POST') return reply(env, x[1], body, now);
  if (p === '/players' && m === 'GET') return listPlayers(url, env);
  if ((x = p.match(/^\/players\/([0-9a-f-]{36})(\/ban-preview|\/ban|\/unban|\/note|\/tier|\/duel)?$/)) && isId(x[1])) {
    if (!x[2] && m === 'GET') return getPlayer(env, x[1], now);
    if (x[2] === '/ban-preview' && m === 'GET') return banPreview(env, x[1], url.searchParams.get('reason'), now);
    if (x[2] === '/ban' && m === 'POST') return ban(env, x[1], body, now);
    if (x[2] === '/unban' && m === 'POST') return unban(env, x[1], now);
    if (x[2] === '/note' && m === 'PUT') return putNote(env, x[1], body, now);
    if (x[2] === '/tier' && m === 'PUT') return putTier(env, x[1], body, now);
    if (x[2] === '/duel' && m === 'PUT') return putDuel(env, x[1], body, now);
  }
  if (p === '/messages' && m === 'GET') return listMessages(env);
  if (p === '/messages' && m === 'POST') return sendMessage(env, body, now);
  if ((x = p.match(/^\/messages\/([0-9a-f-]{36})$/)) && m === 'DELETE') return deleteMessage(env, x[1], now);
  if (p === '/live' && m === 'GET') return getLive(env, now);
  if (p === '/live/config' && m === 'PUT') return putConfig(env, body, now);
  if (p === '/live/events' && m === 'POST') return addEvent(env, body, now);
  if ((x = p.match(/^\/live\/events\/([0-9a-f-]{36})\/stop$/)) && m === 'POST') return stopEvent(env, x[1], now);
  if (p === '/gifts' && m === 'GET') return listGifts(url, env);
  if (p === '/gifts' && m === 'POST') return grant(env, body, now);
  if ((x = p.match(/^\/gifts\/([0-9a-f-]{36})\/revoke$/)) && m === 'POST') return revoke(env, x[1], now);
  return fail(404, 'not_found');
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/admin/api/')) return env.ASSETS.fetch(request);
    try { return await api(request, env, Date.now()); } catch (e) { console.error('admin error', e && e.message); return fail(500, 'server_error'); }
  },
};
