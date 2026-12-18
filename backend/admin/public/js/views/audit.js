import { api } from '../api.js';
import { el, clear, fmt } from '../ui.js';

const RANGES = [[0, 'すべて'], [1, '24 時間'], [7, '7 日'], [30, '30 日'], [90, '90 日']];
export async function audit(view, _arg, alive) {
  const action = el('select', { 'aria-label': '操作の種類' }, el('option', { value: '', text: 'すべての操作' }));
  const target = el('input', { type: 'search', class: 'grow', placeholder: '対象（プレイヤーID など）', 'aria-label': '対象' });
  const days = el('select', { 'aria-label': '期間' }, ...RANGES.map(([v, t]) => el('option', { value: v, text: t })));
  const out = el('div', { class: 'card', style: 'overflow-x:auto' }), count = el('p', { class: 'muted' });
  let filled = false;
  async function load() {
    const q = new URLSearchParams(); if (action.value) q.set('action', action.value); if (target.value.trim()) q.set('target', target.value.trim()); if (Number(days.value)) q.set('days', days.value);
    const r = await api('GET', `/audit?${q}`); if (!alive()) return;
    if (!filled && r.actions) { filled = true; action.append(...r.actions.map((a) => el('option', { value: a, text: a }))); }
    count.textContent = `${(r.items || []).length} 件`;
    clear(out).append(el('table', {}, el('thead', {}, el('tr', {}, ...['日時', '操作', '対象', '内容'].map((t) => el('th', { text: t })))),
      el('tbody', {}, ...(r.items || []).map((a) => el('tr', {}, el('td', { text: fmt(a.created_at) }), el('td', { text: a.action }), el('td', { text: a.target }), el('td', { text: a.detail }))))));
  }
  let t; target.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 300); }); action.addEventListener('change', load); days.addEventListener('change', load);
  view.append(el('h1', { text: '監査ログ（管理者の操作）' }), el('div', { class: 'row card' }, action, days, target), count, out);
  await load(); view.__refresh = load;
}
