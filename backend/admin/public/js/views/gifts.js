import { api, errText } from '../api.js';
import { el, clear, fmt, toast, confirmButton, tag, weaponSelect, TIERS, copyButton } from '../ui.js';

const ST = { pending: '受け取り待ち', claimed: '受け取り済み', revoked: '取り消し' };
export async function gifts(view) {
  const filter = el('select', {}, el('option', { value: '', text: 'すべて' }), ...Object.entries(ST).map(([k, v]) => el('option', { value: k, text: v })));
  const out = el('div'), shown = el('p', { class: 'ok' });
  const weapon = await weaponSelect(api), why = el('input', { placeholder: '理由（メモ）', maxlength: 200 });
  const load = async () => {
    const r = await api('GET', `/gifts${filter.value ? '?status=' + filter.value : ''}`);
    clear(out).append(...(r.items?.length ? r.items.map((g) => el('div', { class: 'item' },
      el('div', {}, tag(ST[g.status], g.status === 'claimed' ? 'resolved' : g.status === 'pending' ? 'new' : ''), el('b', { text: `${g.item.name}（${TIERS[g.item.tier - 1]}）` }), g.code ? tag('コード ' + g.code) : null, g.code && g.status === 'pending' ? copyButton(g.code) : null),
      el('div', { class: 'sub', text: `${fmt(g.created_at)}${g.claimed_at ? ' → 受領 ' + fmt(g.claimed_at) : ''} ・ ${g.player_id ? (g.player_name || '名無し') + ' ' + g.player_id.slice(0, 8) : '宛先なし（コード）'}${g.reason ? ' ・ ' + g.reason : ''}${g.report_id ? ' ・ 報告 ' + g.report_id : ''}` }),
      g.status === 'pending' ? el('div', { class: 'row', style: 'margin-top:6px' }, confirmButton('取り消す', async () => { const x = await api('POST', `/gifts/${g.id}/revoke`); if (x.ok) { toast('取り消しました'); load(); } else toast(errText(x), true); })) : null)) : [el('p', { class: 'muted', text: 'まだありません' })]));
  };
  filter.addEventListener('change', load);
  const mk = el('button', { type: 'button', class: 'primary', text: '引換コードを発行', onclick: async () => {
    const x = await api('POST', '/gifts', { code: true, item: { type: weapon.value }, reason: why.value });
    if (x.ok) { shown.replaceChildren(`発行しました: ${x.code}（1 回だけ使えます）　`, copyButton(x.code, 'コードをコピー')); toast('発行しました'); load(); } else { shown.textContent = ''; toast(errText(x), true); }
  } });
  view.append(el('h1', { text: 'プレゼント（報酬武器）' }),
    el('div', { class: 'card' }, el('h2', { text: '引換コードを発行' }), el('p', { class: 'muted', text: 'バグ報告の画面から付与すると、報告者に自動で届きます。報告に紐づかない相手には、1 回限りのコードを渡します。' }), el('div', { class: 'row' }, el('div', { class: 'grow' }, weapon)), el('div', { class: 'row', style: 'margin-top:8px' }, el('div', { class: 'grow' }, why), mk), shown),
    el('div', { class: 'row' }, el('h2', { text: '一覧', style: 'margin:0' }), filter), out);
  await load();
}
