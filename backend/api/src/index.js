// 公開 API Worker。ゲームから呼ばれる。管理用の経路はここには無い
import { json, fail, readJson, corsHeaders } from '../../shared/http.js';
import { authPlayer } from './auth.js';
import { register } from './routes/register.js';
import { me, markRead } from './routes/me.js';
import { postReport } from './routes/reports.js';
import { claimGift, redeem } from './routes/gifts.js';
import { postPresence } from './routes/presence.js';
import { postDuelHit } from './routes/duel.js';
import { postCmd } from './routes/cmd.js';
import { cleanup } from './cleanup.js';

async function route(request, env, now) {
  const { pathname } = new URL(request.url), m = request.method;
  if (pathname === '/api/health') return json({ ok: true });
  if (pathname === '/api/register' && m === 'POST') return register(request, env, now);
  const auth = await authPlayer(request, env, now);
  if (!auth) return fail(401, 'unauthorized');
  if (pathname === '/api/me' && m === 'GET') return me(auth, env, now);
  // ここから先は BAN 中は使えない（オンライン機能の停止）
  if (auth.ban.banned) return fail(403, 'banned', { ban: { until: auth.ban.until, reason: auth.ban.reason } });
  const gift = pathname.match(/^\/api\/gifts\/([0-9a-f-]{36})\/claim$/);
  if (gift && m === 'POST') return claimGift(auth, env, now, gift[1]);
  if (m !== 'POST') return fail(404, 'not_found');
  const body = await readJson(request, 8000);
  if (body.error) return fail(body.error === 'too_large' ? 413 : 400, body.error);
  if (pathname === '/api/reports') return postReport(auth, env, now, body.value);
  if (pathname === '/api/messages/read') return markRead(auth, request, env, now, body.value);
  if (pathname === '/api/redeem') return redeem(auth, env, now, body.value);
  if (pathname === '/api/presence') return postPresence(auth, env, now, body.value);
  if (pathname === '/api/duel/hit') return postDuelHit(auth, env, now, body.value);
  if (pathname === '/api/cmd') return postCmd(auth, env, now, body.value);
  return fail(404, 'not_found');
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env.ALLOWED_ORIGINS);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    let res;
    try { res = await route(request, env, Date.now()); } catch (e) { console.error('api error', e && e.message); res = fail(500, 'server_error'); }
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  },
  async scheduled(_event, env) { await cleanup(env.DB, Date.now()); },
};
