// オンラインの窓口（画面なし）: ゾンビのゲームと同じ ID を使い、階級をサーバーに聞く。つながらない時は、階級なしとして遊べる
const KEY = 'nr-online', LOCAL = /^(localhost|127\.0\.0\.1)$/;
export function safeApi(raw) { try { const u = new URL(String(raw).trim()); return u.protocol === 'https:' || (u.protocol === 'http:' && LOCAL.test(u.hostname)) ? u.origin : ''; } catch { return ''; } }
/** 接続先を URL で変えられるのは、ページが手元（localhost）にある時だけ */
export const apiOf = (config, search, host) => { const m = /[?&]nrapi=([^&]+)/.exec(search || ''); return safeApi(m && LOCAL.test(host) ? decodeURIComponent(m[1]) : config?.api); };
export const banned = (b, now) => !!b && (b.until === null || b.until === undefined || b.until > now);

export function createLink({ api, fetchFn, storage, wait = 8000 }) {
  let who = null; try { const d = JSON.parse(storage.getItem(KEY)); if (d && typeof d.id === 'string' && typeof d.token === 'string') who = d; } catch { who = null; }
  async function call(method, path, body, auth = true) {
    const base = await api; if (!base) return { ok: false, offline: true }; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), wait);
    try { const r = await fetchFn(base + path, { method, headers: { 'content-type': 'application/json', ...(auth && who ? { 'x-player-id': who.id, 'x-player-token': who.token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal }), d = await r.json().catch(() => ({ ok: false })); return { ...d, status: r.status }; } catch { return { ok: false, offline: true }; } finally { clearTimeout(t); }
  }
  const L = {
    tier: null, state: 'off', get id() { return who?.id || ''; }, get joined() { return !!who; }, onChange: null,
    /** 階級を聞く。ID が無い人は、聞かない */
    async ask() { if (!who) { L.state = 'none'; L.tier = null; return L; } const r = await call('GET', '/api/me'); if (r.ok) { const b = banned(r.ban, r.now); L.state = b ? 'ban' : 'on'; L.tier = b ? null : r.tier || null; } else { L.tier = null; L.state = r.status === 401 ? 'none' : 'off'; } L.onChange?.(L); return L; },
    /** 初めての人の登録（名前もメールも送らない。番号だけもらう） */
    async join() { if (!who) { const r = await call('POST', '/api/register', {}, false); if (!r.ok) return L; who = { id: r.id, token: r.token }; try { storage.setItem(KEY, JSON.stringify(who)); } catch { /* 保存できない端末 */ } } return L.ask(); },
    /** ほかの人に効く命令。できるかどうかは、サーバーが階級を見て決める */
    cmd: (body) => call('POST', '/api/cmd', body),
  }; return L;
}
