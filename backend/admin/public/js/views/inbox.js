import { api, errText } from '../api.js';
import { el, clear, fmt, toast, confirmButton, tag, STATUS, KIND, weaponSelect } from '../ui.js';
import { list } from './inbox-list.js';
import { createTemplates } from '../templates.js';

async function detail(view, id) {
  const r = await api('GET', `/reports/${id}`);
  if (!r.ok) { view.append(el('p', { class: 'msg', text: errText(r) }), el('a', { href: '#/inbox', text: '← 一覧へ' })); return; }
  const rp = r.report, reload = () => { clear(view); return detail(view, id); };
  const status = el('select', {}, ...Object.entries(STATUS).map(([k, v]) => el('option', { value: k, text: v, selected: k === rp.status })));
  const note = el('textarea', { placeholder: '内部メモ（プレイヤーには見えません）' }); note.value = rp.note || '';
  const saveBtn = el('button', { type: 'button', text: '状態とメモを保存', onclick: async () => { const x = await api('PATCH', `/reports/${id}`, { status: status.value, note: note.value }); x.ok ? toast('保存しました') : toast(errText(x), true); } });
  const reply = el('textarea', { placeholder: 'プレイヤーの受信箱に届く返信' });
  const tpl = createTemplates(), tplSel = el('select', { 'aria-label': 'テンプレート' });
  const drawTpl = () => tplSel.replaceChildren(el('option', { value: '', text: 'テンプレートを選ぶ…' }), ...tpl.list().map((x) => el('option', { value: x.id, text: x.title })));
  drawTpl(); tplSel.addEventListener('change', () => { const x = tpl.list().find((y) => y.id === tplSel.value); if (x) reply.value = x.body; });
  const tplSave = el('button', { type: 'button', text: '今の文面をテンプレートに保存', onclick: () => { const n = prompt('テンプレートの名前（40 文字まで）'); if (n && tpl.add(n, reply.value)) { toast('テンプレートを保存しました'); drawTpl(); } } });
  const tplDel = el('button', { type: 'button', text: '選んだテンプレートを削除', onclick: () => { if (tplSel.value) { tpl.remove(tplSel.value); drawTpl(); toast('削除しました'); } } });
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
      ...r.replies.map((m) => el('div', { class: 'item' }, el('div', { class: 'sub', text: fmt(m.created_at) }), el('div', { class: 'body', text: m.body }))), el('div', { class: 'row' }, tplSel, tplSave, tplDel), reply, el('div', { class: 'row', style: 'margin-top:8px' }, sendBtn)),
    el('div', { class: 'card' }, el('h2', { text: '報酬（プレゼント）' }),
      ...r.gifts.map((g) => el('p', {}, tag(g.status === 'claimed' ? '受け取り済み' : g.status === 'revoked' ? '取り消し' : '受け取り待ち', g.status === 'claimed' ? 'resolved' : 'new'), `${g.item.name}（${g.item.tierName}）`)),
      el('div', { class: 'row' }, el('div', { class: 'grow' }, gweapon)), el('div', { class: 'row', style: 'margin-top:8px' }, el('div', { class: 'grow' }, gwhy), gBtn)),
    el('div', { class: 'card' }, el('h2', { text: '危険な操作' }), el('div', { class: 'row' }, el('a', { href: `#/players/${rp.player_id}` }, el('button', { type: 'button', class: 'danger', text: 'このプレイヤーを BAN する…' })),
      confirmButton('この報告を削除', async () => { const x = await api('DELETE', `/reports/${id}`); if (x.ok) { toast('削除しました'); location.hash = '#/inbox'; } else toast(errText(x), true); }))));
}
export const inbox = (view, arg, alive, ctx) => (arg ? detail(view, arg) : list(view, { alive, undo: ctx.undo }));
