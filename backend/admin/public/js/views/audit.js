import { api } from '../api.js';
import { el, fmt } from '../ui.js';

export async function audit(view) {
  const r = await api('GET', '/audit');
  view.append(el('h1', { text: '監査ログ（管理者の操作）' }), el('div', { class: 'card', style: 'overflow-x:auto' }, el('table', {}, el('thead', {}, el('tr', {}, ...['日時', '操作', '対象', '内容'].map((t) => el('th', { text: t })))),
    el('tbody', {}, ...(r.items || []).map((a) => el('tr', {}, el('td', { text: fmt(a.created_at) }), el('td', { text: a.action }), el('td', { text: a.target }), el('td', { text: a.detail })))))));
}
