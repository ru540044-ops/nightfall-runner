// サーバーのエクスポートを取得してダウンロードする（Cookie 認証・CSRF ヘッダつき）
export async function downloadExport(type, format = 'csv') {
  const res = await fetch(`/admin/api/export?type=${encodeURIComponent(type)}&format=${format === 'json' ? 'json' : 'csv'}`, { credentials: 'same-origin', headers: { 'x-requested-with': 'nr-admin' } });
  if (!res.ok) return false;
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || `nightfall-${type}.${format}`;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
