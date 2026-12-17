import { api, errText } from '../api.js';
import { el, clear, fmt, toast, confirmButton, tag, STATUS, KIND, weaponSelect } from '../ui.js';

const row = (r) => el('a', { class: 'item', href: `#/inbox/${r.id}`, style: 'text-decoration:none;color:inherit' },
  el('div', {}, tag(STATUS[r.status], r.status), tag(KIND[r.kind], r.kind), r.banned ? tag('BAN中', 'ban') : null, el('b', { text: r.subject })),
  el('div', { class: 'sub', text: `${r.id} ・ ${r.player_name || '名無し'} ・ ${fmt(r.created_at)}` }));

async function list(view) {
  const st = el('select', {}, el('option', { value: '', text: 'すべての状態' }), ...Object.entries(STATUS).map(([k, v]) => el('option', { value: k, text: v })));
  const kd = el('select', {}, el('option', { value: '', text: '種類: すべて' }), el('option', { value: 'bug', text: 'バグ' }), el('option', { value: 'inquiry', text: '問い合わせ' }));
  const q = el('input', { type: 'search', placeholder: '件名・本文・受付番号・プレイヤーID', class: 'grow' });
  const out = el('div');
  const load = async () => {
    const p = new URLSearchParams(); if (st.value) p.set('status', st.value); if (kd.value) p.set('kind', kd.value); if (q.value.trim()) p.set('q', q.value.trim());
    const r = await api('GET', `/reports?${p}`);
    clear(out).append(...(r.items?.length ? r.items.map(row) : [el('p', { class: 'muted', text: '該当する報告はありません' })]));
  };
  for (const n of [st, kd]) n.addEventListener('change', load);
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 300); });
  view.append(el('h1', { text: '受信トレイ' }), el('div', { class: 'row card' }, st, kd, q), out);
  await load();
}

async function detail(view, id) {
  const r = await api('GET', `/reports/${id}`);
  if (!r.ok) { view.append(el('p', { class: 'msg', text: errText(r) }), el('a', { href: '#/inbox', text: '← 一覧へ' })); return; }
  const rp = r.report, reload = () => { clear(view); return detail(view, id); };
  const status = el('select', {}, ...Object.entries(STATUS).map(([k, v]) => el('option', { value: k, text: v, selected: k === rp.status })));
  const note = el('textarea', { placeholder: '内部メモ（プレイヤーには見えません）' }); note.value = rp.note || '';
  const saveBtn = el('button', { type: 'button', text: '状態とメモを保存', onclick: async () => { const x = await api('PATCH', `/reports/${id}`, { status: status.value, note: note.value }); x.ok ? toast('保存しました') : toast(errText(x), true); } });
  const reply = el('textarea', { placeholder: 'プレイヤーの受信箱に届く返信' });
  const sendBtn = el('button', { type: 'button', class: 'primary', text: '返信を送る', onclick: async () => { if (!reply.value.trim()) return; const x = await api('POST', `/reports/${id}/reply`, { body: reply.value }); if (x.ok) { toast('返信しました'); reload(); } else toast(errText(x), true); } });
  const gweapon = await weaponSelect(api);
  const gwhy = el('input', { placeholder: '理由（例: バグ発見のお礼）', value: rp.kind === 'bug' ? 'バグ発見のお礼' : '' });
  const gBtn = el('button', { type: 'button', class: 'primary', text: 'この報告者にプレゼントを付与', onclick: async () => { const x = await api('POST', '/gifts', { reportId: id, item: { type: gweapon.value }, reason: gwhy.value }); if (x.ok) { toast('付与しました。次にゲームを開いたとき受け取れます'); reload(); } else toast(errText(x), true); } });
  view.append(
    el('p', {}, el('a', { href: '#/inbox', text: '← 一覧へ' })),
    el('div', { class: 'card' }, el('div', {}, tag(KIND[rp.kind], rp.kind), tag(STATUS[rp.status], rp.status), rp.banned ? tag('BAN中', 'ban') : null), el('h1', { text: rp.subject }),
      el('p', { class: 'muted', text: `受付番号 ${rp.id} ・ ${fmt(rp.created_at)} ・ ` }, el('a', { href: `#/players/${rp.player_id}`, text: `プレイヤー ${rp.player_name || '名無し'}（${rp.player_id.slice(0, 8)}）` })),
      el('div', { class: 'body', text: rp.body }),
      rp.contact ? el('p', {}, el('span', { class: 'muted', text: '連絡先: ' }), rp.contact) : null,
      rp.diag ? el('details', {}, el('summary', { text: '診断情報（送信者が同意したもの）' }), el('pre', { text: JSON.stringify(rp.diag, null, 1) })) : null),
    el('div', { class: 'card' }, el('h2', { text: '対応' }), el('div', { class: 'row' }, status, saveBtn), el('label', { text: '内部メモ' }), note),
    el('div', { class: 'card' }, el('h2', { text: '返信' }),
      ...r.replies.map((m) => el('div', { class: 'item' }, el('div', { class: 'sub', text: fmt(m.created_at) }), el('div', { class: 'body', text: m.body }))), reply, el('div', { class: 'row', style: 'margin-top:8px' }, sendBtn)),
    el('div', { class: 'card' }, el('h2', { text: '報酬（プレゼント）' }),
      ...r.gifts.map((g) => el('p', {}, tag(g.status === 'claimed' ? '受け取り済み' : g.status === 'revoked' ? '取り消し' : '受け取り待ち', g.status === 'claimed' ? 'resolved' : 'new'), `${g.item.name}（${g.item.tierName}）`)),
      el('div', { class: 'row' }, el('div', { class: 'grow' }, gweapon)), el('div', { class: 'row', style: 'margin-top:8px' }, el('div', { class: 'grow' }, gwhy), gBtn)),
    el('div', { class: 'card' }, el('h2', { text: '危険な操作' }), el('div', { class: 'row' }, el('a', { href: `#/players/${rp.player_id}` }, el('button', { type: 'button', class: 'danger', text: 'このプレイヤーを BAN する…' })),
      confirmButton('この報告を削除', async () => { const x = await api('DELETE', `/reports/${id}`); if (x.ok) { toast('削除しました'); location.hash = '#/inbox'; } else toast(errText(x), true); }))));
}
export const inbox = (view, arg) => (arg ? detail(view, arg) : list(view));
