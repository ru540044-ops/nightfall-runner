// オンライン機能の中核（DOM 非依存）。通信・保存・サーバー時計・BAN 判定。失敗してもゲームは止めない
export const KEY = { creds: 'nr-online', ban: 'nr-ban', pending: 'nr-online-pending' };
const ERR = { later: '受け取りました。次にゲームを開いたとき、持ち物に入ります。', rate_limited: '送信が多すぎます。しばらくしてからもう一度', banned: 'この端末はオンライン機能が停止中です', unauthorized: '通信の認証に失敗しました。ゲームを開き直してください', subject_required: '件名を 2 文字以上で書いてください', body_required: '本文を 5 文字以上で書いてください', bad_kind: '種類を選んでください', diag_too_large: '診断情報が大きすぎます', code_invalid: 'このコードは使えません（間違いか、使用済みです）', bad_code: 'コードの形式が違います', already_claimed: 'すでに受け取り済みです', not_found: '見つかりません', too_large: '内容が長すぎます', offline: '通信できません。電波の良いところでもう一度', server_error: 'サーバーでエラーが起きました。後でもう一度' };
export const errorText = (code) => ERR[code] || `エラー（${code || '不明'}）`;

// 接続先の確認: https か、ローカル開発用の http（localhost / 127.0.0.1）だけ許可。空なら機能オフ
export function normalizeApi(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const u = new URL(raw.trim());
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) return '';
    return u.origin;
  } catch { return ''; }
}
// URL パラメータでの接続先上書きは、ページ自身がローカルのときだけ（悪意のあるリンクで別サーバーにつながないため）
export function apiFromEnv(config, search, host) {
  const m = /[?&]nrapi=([^&]+)/.exec(search || '');
  if (m && (host === 'localhost' || host === '127.0.0.1')) return normalizeApi(decodeURIComponent(m[1]));
  return normalizeApi(config && config.api);
}

// サーバー時計: 最後に同期したサーバー時刻 + 経過時間。端末の時計を進めても BAN の期限は短くならない
export function createClock(perf = () => performance.now(), local = () => Date.now()) {
  let base = null;   // { server, perf, local }
  return {
    sync(serverNow) { base = { server: serverNow, perf: perf(), local: local() }; },
    now() { return base ? base.server + (perf() - base.perf) : local(); },
    offset() { return base ? base.server - base.local : 0 },
  };
}
// BAN: { until(ms|null), reason }。until が null は無期限
export const banActive = (ban, now) => !!ban && (ban.until === null || ban.until === undefined || ban.until > now);

const read = (storage, key) => { try { const v = storage.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; } };
const write = (storage, key, v) => { try { v === null ? storage.removeItem(key) : storage.setItem(key, JSON.stringify(v)); } catch { /* 保存できなくても動く */ } };

export function createOnline({ api, fetchFn, storage, clock = createClock(), timeoutMs = 8000 }) {
  let creds = read(storage, KEY.creds);
  async function call(method, path, body, auth = true) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
    try {
      const headers = { 'content-type': 'application/json', ...(auth && creds ? { 'x-player-id': creds.id, 'x-player-token': creds.token } : {}) };
      const res = await fetchFn(api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl ? ctl.signal : undefined });
      const data = await res.json().catch(() => ({ ok: false, error: 'server_error' }));
      return { status: res.status, ...data };
    } catch { return { ok: false, offline: true, error: 'offline', status: 0 }; } finally { if (timer) clearTimeout(timer); }
  }
  // 初回だけ匿名の ID とトークンを作る（個人情報は送らない）
  async function ensure() {
    if (creds) return true;
    const r = await call('POST', '/api/register', {}, false);
    if (!r.ok) return false;
    creds = { id: r.id, token: r.token }; write(storage, KEY.creds, creds); return true;
  }
  // 状態の取得。BAN は端末にキャッシュして、オフラインで起動しても期限まで止まる
  async function refresh() {
    if (!(await ensure())) return { ok: false, offline: true, ban: read(storage, KEY.ban), messages: [], gifts: [] };
    let r = await call('GET', '/api/me');
    if (r.status === 401 && creds) { creds = null; write(storage, KEY.creds, null); if (await ensure()) r = await call('GET', '/api/me'); }   // サーバーに無い ID なら作り直す
    if (!r.ok) return { ok: false, offline: !!r.offline, ban: read(storage, KEY.ban), messages: [], gifts: [] };
    clock.sync(r.now); write(storage, KEY.ban, r.ban || null);
    return { ok: true, ban: r.ban || null, messages: r.messages || [], gifts: r.gifts || [], live: r.live || null, titles: r.titles || [] };
  }
  return {
    ensure, refresh, clock, call,
    cachedBan: () => read(storage, KEY.ban),
    hasCreds: () => !!creds,
    report: (data) => call('POST', '/api/reports', data),
    markRead: (ids) => call('POST', '/api/messages/read', { ids }),
    claim: (id) => call('POST', `/api/gifts/${id}/claim`),
    redeem: (code) => call('POST', '/api/redeem', { code }),
  };
}

// 貼り付けた文字列から引換コード（XXXX-XXXX-XXXX）を取り出す。前後の説明文や空白・ハイフンの有無は問わない
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function normalizeCode(text) {
  const m = String(text || '').toUpperCase().match(/[A-Z0-9]{4}[\s-]?[A-Z0-9]{4}[\s-]?[A-Z0-9]{4}/);
  if (!m) return '';
  const c = m[0].replace(/[^A-Z0-9]/g, '');
  return [...c].every((ch) => CODE_CHARS.includes(ch)) ? `${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}` : '';
}
