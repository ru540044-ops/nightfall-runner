// 受信トレイの一覧: 絞り込み・並べ替え・ページ送り・一括操作・保存した絞り込み・エクスポート
import { api, errText } from '../api.js';
import { el, fmt, toast, tag, spinner, stagger, STATUS, KIND } from '../ui.js';
import { createSelection } from '../selection.js';
import { createFilters } from '../filters.js';
import { downloadExport } from '../export.js';

const SORTS = [['unresolved', '未対応を先に'], ['new', '新しい順'], ['old', '古い順']];
const BULK = [['resolved', '解決済みにする'], ['open', '対応中にする'], ['rejected', '却下する']];

export async function list(view, ctx) {
  const filters = createFilters(), seed = sessionStorage.getItem('nr-inbox-q') || '';
  sessionStorage.removeItem('nr-inbox-q');
  const st = el('select', { 'aria-label': '状態' }, el('option', { value: '', text: 'すべての状態' }), ...Object.entries(STATUS).map(([k, v]) => el('option', { value: k, text: v })));
  const kd = el('select', { 'aria-label': '種類' }, el('option', { value: '', text: '種類: すべて' }), el('option', { value: 'bug', text: 'バグ' }), el('option', { value: 'inquiry', text: '問い合わせ' }));
  const so = el('select', { 'aria-label': '並べ替え' }, ...SORTS.map(([v, t]) => el('option', { value: v, text: t })));
  const q = el('input', { type: 'search', placeholder: '件名・本文・受付番号・プレイヤーID', class: 'grow', 'aria-label': '検索', 'data-search': '1', value: seed });
  const out = el('div'), more = el('div', { class: 'row' }), count = el('span', { class: 'muted' }), chipsBox = el('div', { class: 'row' }), bar = el('div', { class: 'bulkbar', hidden: true, role: 'region', 'aria-label': '一括操作' });
  let next = null, items = [];
  const sel = createSelection((n) => { drawBar(n); view.querySelectorAll('.rowitem input[type=checkbox]').forEach((c) => { c.checked = sel.has(c.dataset.id); }); });
  function drawBar(n) {
    bar.hidden = n === 0; if (!n) return;
    bar.replaceChildren(el('b', { text: `${n} 件選択中` }), ...BULK.map(([s, t]) => el('button', { type: 'button', text: t, onclick: () => bulk(s, t) })),
      el('button', { type: 'button', text: 'この一覧を全選択', onclick: () => sel.setAll(items.map((r) => r.id)) }), el('button', { type: 'button', text: '選択を解除', onclick: () => sel.clear() }));
  }
  async function bulk(status, label) {
    const ids = sel.ids(), r = await api('POST', '/reports/bulk', { ids, status });
    if (!r.ok) return toast(errText(r), true);
    sel.clear(); ctx.undo.push({ label: `${r.changed} 件を「${STATUS[status]}」にしました`, undo: async () => { const x = await api('POST', '/reports/bulk-restore', { prev: r.prev }); x.ok ? toast('元に戻しました') : toast(errText(x), true); await load(); } });
    await load();
  }
  const row = (r) => {
    const cb = el('input', { type: 'checkbox', 'data-id': r.id, 'aria-label': `${r.subject} を選択` }); cb.checked = sel.has(r.id); cb.addEventListener('change', () => sel.toggle(r.id));
    return el('div', { class: 'rowitem' }, el('label', { class: 'chk' }, cb),
      el('a', { class: 'item grow', href: `#/inbox/${r.id}`, style: 'text-decoration:none;color:inherit' }, el('div', {}, tag(STATUS[r.status], r.status), tag(KIND[r.kind], r.kind), r.banned ? tag('BAN中', 'ban') : null, el('b', { text: r.subject })), el('div', { class: 'sub', text: `${r.id} ・ ${r.player_name || '名無し'} ・ ${fmt(r.created_at)}` })));
  };
  const params = (offset) => { const p = new URLSearchParams({ sort: so.value, offset: String(offset) }); if (st.value) p.set('status', st.value); if (kd.value) p.set('kind', kd.value); if (q.value.trim()) p.set('q', q.value.trim()); return p; };
  async function load(append = false) {
    if (!append) { items = []; out.replaceChildren(spinner()); }
    const r = await api('GET', `/reports?${params(append ? next : 0)}`);
    if (!ctx.alive()) return;
    if (!append) out.replaceChildren();
    items = items.concat(r.items || []); next = r.nextOffset;
    const rows = stagger((r.items || []).map(row)); out.append(...rows);
    if (!items.length) out.append(el('p', { class: 'muted', text: '該当する報告はありません' }));
    count.textContent = `${items.length} / ${r.total ?? items.length} 件`;
    more.replaceChildren(...(next !== null ? [el('button', { type: 'button', text: 'もっと見る', onclick: () => load(true) })] : []));
  }
  const apply = (f) => { st.value = f.status || ''; kd.value = f.kind || ''; so.value = f.sort || 'unresolved'; q.value = f.q || ''; load(); };
  const drawChips = () => chipsBox.replaceChildren(el('span', { class: 'muted', text: '保存した絞り込み' }), ...filters.list().flatMap((f) => [
    el('button', { type: 'button', class: 'chip', text: f.name, onclick: () => apply(f) }), el('button', { type: 'button', class: 'chip x', 'aria-label': `${f.name} を削除`, text: '×', onclick: () => { filters.remove(f.name); drawChips(); } })]),
    el('button', { type: 'button', class: 'chip add', text: '＋ 今の条件を保存', onclick: () => { const n = prompt('名前をつけてください（20 文字まで）'); if (n && filters.save(n, { status: st.value, kind: kd.value, sort: so.value, q: q.value })) { toast('保存しました'); drawChips(); } } }));
  for (const n of [st, kd, so]) n.addEventListener('change', () => { sel.clear(); load(); });
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { sel.clear(); load(); }, 300); });
  view.append(el('h1', { text: '受信トレイ' }), el('div', { class: 'row card' }, st, kd, so, q), chipsBox, el('div', { class: 'row', style: 'margin:8px 0' }, count,
    el('span', { class: 'grow' }), el('button', { type: 'button', text: 'CSV で出力', onclick: () => downloadExport('reports', 'csv').then((ok) => !ok && toast('出力に失敗しました', true)) }), el('button', { type: 'button', text: 'JSON で出力', onclick: () => downloadExport('reports', 'json') })), out, more, bar);
  drawChips(); await load();
  view.__refresh = async () => { if (!sel.size() && document.activeElement !== q) await load(); };   // 選択中・入力中は自動更新しない
}
