// 管理者ログイン: パスワード（Worker のシークレット）＋署名付き HttpOnly クッキー
import { json, fail } from '../../shared/http.js';
import { signSession, verifySession, timingSafeEqual, sha256Hex } from '../../shared/crypto.js';
import { LIMITS } from '../../shared/limits.js';
import { hit, audit } from '../../shared/db.js';

const COOKIE = 'nr_admin', TTL = 8 * 3600;
const cookieOf = (request) => (request.headers.get('cookie') || '').split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === COOKIE)?.[1];
const attrs = (request, maxAge) => `Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;

export async function login(request, env, now) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return fail(503, 'not_configured');   // シークレット未設定のままでは誰も入れない
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (!(await hit(env.DB, 'login', (await sha256Hex(ip)).slice(0, 24), LIMITS.loginPerTenMin, 600, now))) return fail(429, 'rate_limited');
  let pw = '';
  try { pw = String((await request.json()).password ?? ''); } catch { /* 空として扱う */ }
  if (!pw || !timingSafeEqual(pw, env.ADMIN_PASSWORD)) { await audit(env.DB, 'login_failed', '', '', now); return fail(401, 'bad_password'); }
  const token = await signSession(env.SESSION_SECRET, { role: 'admin' }, TTL, now);
  await audit(env.DB, 'login', '', '', now);
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=${token}; ${attrs(request, TTL)}` });
}
export const logout = (request) => json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; ${attrs(request, 0)}` });

// ログイン済みか。変更系は CSRF 対策として専用ヘッダと Origin 一致も要求する
export async function requireAdmin(request, env, now) {
  const s = await verifySession(env.SESSION_SECRET, cookieOf(request), now);
  if (!s || s.role !== 'admin') return fail(401, 'unauthorized');
  if (request.method !== 'GET') {
    if (request.headers.get('x-requested-with') !== 'nr-admin') return fail(403, 'csrf');
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== new URL(request.url).host) return fail(403, 'csrf');
  }
  return null;
}
