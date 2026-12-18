import { api, errText } from '../api.js';
import { el, clear, fmt, toast, confirmButton, tag } from '../ui.js';

export async function messages(view) {
  const to = el('input', { placeholder: 'プレイヤーID（空欄なら全員宛て）', maxlength: 36 });
  const title = el('input', { placeholder: '件名', maxlength: 80 }), body = el('textarea', { placeholder: '本文（2000 文字まで）' });
  const exp = el('input', { type: 'number', min: 1, max: 365, placeholder: '表示期限（日。空欄=無期限）' });
  const startH = el('input', { type: 'number', min: 0, max: 720, placeholder: '何時間後から表示（空欄=すぐ）', 'aria-label': '開始までの時間' });
  const within = el('input', { type: 'number', min: 1, max: 365, placeholder: '登録から N 日以内の人だけ（全員宛てのみ）', 'aria-label': '登録からの日数' });
  const out = el('div');
  const load = async () => {
    const r = await api('GET', '/messages');
    clear(out).append(...(r.items?.length ? r.items.map((m) => el('div', { class: 'item' },
      el('div', {}, tag(m.player_id ? '個人宛て' : '全員宛て'), m.report_id ? tag('返信') : null, el('b', { text: m.title })),
      el('div', { class: 'body', text: m.body }), el('div', { class: 'sub', text: `${fmt(m.created_at)} ・ 既読 ${m.reads} 人${m.expires_at ? ' ・ 期限 ' + fmt(m.expires_at) : ''}${m.starts_at > Date.now() ? ' ・ 開始 ' + fmt(m.starts_at) : ''}${m.new_within_days ? ' ・ 登録から ' + m.new_within_days + ' 日以内' : ''}${m.player_id ? ' ・ ' + m.player_id.slice(0, 8) : ''}` }),
      el('div', { class: 'row', style: 'margin-top:6px' }, confirmButton('削除', async () => { const x = await api('DELETE', `/messages/${m.id}`); if (x.ok) { toast('削除しました'); load(); } else toast(errText(x), true); })))) : [el('p', { class: 'muted', text: 'まだありません' })]));
  };
  const send = el('button', { type: 'button', class: 'primary', text: '送信', onclick: async () => {
    const b = { title: title.value, body: body.value }; if (to.value.trim()) b.playerId = to.value.trim(); if (exp.value) b.expiresInDays = Number(exp.value); if (startH.value !== '') b.startsInHours = Number(startH.value); if (within.value !== '' && !b.playerId) b.newWithinDays = Number(within.value);
    const x = await api('POST', '/messages', b); if (x.ok) { toast('送信しました'); title.value = ''; body.value = ''; load(); } else toast(errText(x), true);
  } });
  view.append(el('h1', { text: 'メッセージ' }), el('div', { class: 'card' }, el('h2', { text: '新しいメッセージ' }), el('p', { class: 'muted', text: '宛先を空欄にすると全員の受信箱に届きます。個人への返信は「受信トレイ」から行えます。' }), el('label', { text: '宛先' }), to, el('label', { text: '件名' }), title, el('label', { text: '本文' }), body, el('label', { text: '表示期限' }), exp, el('label', { text: '開始（予約）' }), startH, el('label', { text: '対象を新しい人に絞る' }), within, el('div', { class: 'row', style: 'margin-top:10px' }, send)), el('h2', { text: '送信履歴' }), out);
  await load();
}
