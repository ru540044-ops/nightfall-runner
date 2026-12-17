// 管理 API の呼び出し。401 のときはログイン画面へ戻す
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
export async function api(method, path, body) {
  const res = await fetch('/admin/api' + path, { method, credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-requested-with': 'nr-admin' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({ ok: false, error: 'bad_response' }));
  if (res.status === 401 && path !== '/login') onUnauthorized();
  return { status: res.status, ...data };
}
const ERR = { rate_limited: '回数制限に達しました。しばらくしてから', bad_password: 'パスワードが違います', not_configured: 'サーバーの設定（パスワード）が未完了です', not_found: '見つかりません', bad_item: '武器の名前と強さを確認してください', bad_reason: '理由を選んでください', bad_duration: '期間は 1〜3650 日', target_required: '送り先がありません', player_not_found: 'プレイヤーが見つかりません', report_not_found: '報告が見つかりません', title_required: '件名を入れてください', body_required: '本文を入れてください', bad_expiry: '期限は 1〜365 日', csrf: '画面を再読み込みしてください' };
export const errText = (r) => ERR[r.error] || `エラー: ${r.error || r.status}`;
