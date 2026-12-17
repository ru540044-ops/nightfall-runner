// Worker 共通の HTTP 部品
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const fail = (status, error, extra = {}) => json({ ok: false, error, ...extra }, status);
export async function readJson(request, maxBytes = 16000) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > maxBytes) return { error: 'too_large' };
  const text = await request.text();
  if (text.length > maxBytes) return { error: 'too_large' };
  try { const v = JSON.parse(text || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? { value: v } : { error: 'bad_json' }; } catch { return { error: 'bad_json' }; }
}
// 許可したオリジンだけに CORS を返す（ALLOWED_ORIGINS はカンマ区切り。'*' は開発用）
export function corsHeaders(request, allowed) {
  const origin = request.headers.get('origin');
  const list = String(allowed || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = origin && (list.includes('*') || list.includes(origin));
  return ok ? { 'access-control-allow-origin': origin, vary: 'origin', 'access-control-allow-headers': 'content-type,x-player-id,x-player-token', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-max-age': '600' } : { vary: 'origin' };
}
