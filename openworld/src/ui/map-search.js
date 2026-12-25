// 大きな地図の「さがす」: 名前で探す・種類で絞る・お気に入り・行った所。場所の表は play/atlas.js が持つ
const SVG = (d, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const STAR = '<path d="M12 3.4l2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6L3.3 9.8l6-.9z"/>', FIND = '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', CROSS = '<path d="M6 6l12 12M18 6L6 18"/>';
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, button = (cls, label, html, f) => { const b = make('button', cls); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.innerHTML = html; b.addEventListener('click', (e) => { e.stopPropagation(); f(e); }); return b; };

/** S = { cats: [[id, 名前]…], find(text, cat) → [{ q, d, open, fav, seen }], far(d), star(q), go(q), look(q), only(cat), count() → [行った数, 全部] } */
export function createMapSearch(root, S) {
  const panel = make('section', 'ms'), head = make('div', 'ms-head'), input = make('input', 'ms-in'), chips = make('div', 'ms-chips'), note = make('p', 'ms-note'), list = make('ul', 'ms-list'), card = make('section', 'ms-card'); panel.hidden = card.hidden = true; panel.setAttribute('aria-label', '場所をさがす'); let cat = '', now = null;
  Object.assign(input, { type: 'search', placeholder: '場所の名前でさがす', enterKeyHint: 'search', autocomplete: 'off', maxLength: 20 }); input.setAttribute('aria-label', '場所の名前');
  const open = button('bm-key ms-open', '場所をさがす', SVG(FIND), () => M.show(panel.hidden)); head.append(input, button('ms-x', '閉じる', SVG(CROSS), () => M.show(false))); panel.append(head, chips, note, list); root.append(open, panel, card);
  for (const e of [panel, card]) for (const k of ['pointerdown', 'pointermove', 'wheel']) e.addEventListener(k, (v) => v.stopPropagation()); input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { input.blur(); const f = S.find(input.value, cat)[0]; if (f && input.value) M.card(f.q, true); } if (e.key === 'Escape') M.show(false); }); input.addEventListener('input', () => fill());
  const chip = ([id, name]) => { const b = button('', '', '', () => { cat = cat === id ? '' : id; S.only(cat); fill(); }); b.textContent = name; b.dataset.c = id; return b; }; chips.append(...S.cats.map(chip));
  const sub = (r) => [S.far(r.d), r.open === true ? '開いています' : r.open === false ? '閉まっています' : '', r.seen ? '行った' : ''].filter(Boolean).join('・'), star = (r, after) => { const b = button('ms-star', '', SVG(STAR), () => { r.fav = S.star(r.q); set(); after?.(); }), set = () => { b.classList.toggle('on', r.fav); b.setAttribute('aria-pressed', r.fav); b.setAttribute('aria-label', r.fav ? 'お気に入りから外す' : 'お気に入りに入れる'); }; set(); return b; }, icon = (q) => { const i = make('i', 'ms-i', q.mark); i.style.background = q.color; return i; };
  function fill() {
    for (const b of chips.children) { const on = b.dataset.c === cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } const L = S.find(input.value, cat), [a, n] = S.count(); note.textContent = L.length ? `近い順　（行った場所 ${a} / ${n}）` : cat === 'fav' ? '星を押すと、ここに入ります。' : cat === 'seen' ? 'まだ、どこにも行っていません。' : '見つかりません。別の言葉で、さがしてください。';
    list.replaceChildren(...L.map((r) => { const li = make('li'), b = button('ms-row', '', '', () => M.card(r.q, true)), t = make('span'); t.append(make('b', '', r.q.name), make('small', '', sub(r))); b.append(icon(r.q), t); li.append(b); if (r.q.id) li.append(star(r)); return li; })); list.scrollTop = 0;
  }
  const M = {
    get open() { return !panel.hidden; }, get now() { return now; },
    show(v) { panel.hidden = !v; root.classList.toggle('finding', v); if (v) { M.card(null); fill(); } else input.blur(); },
    /** 場所の札を出す。move = 地図のまん中に持ってくる。spot = 印ではなく、押した点そのものへ行く時に呼ぶ */
    card(q, move = false, spot = null) {
      now = q; card.hidden = !q; root.classList.toggle('carded', !!q); if (!q) return; if (!panel.hidden) { panel.hidden = true; root.classList.remove('finding'); input.blur(); } if (move) S.look(q); const r = S.of(q), t = make('span'), go = button('ms-go', '', '', () => S.go(q)); go.textContent = 'ここへ行く'; const dot = spot && button('ms-dot', '', '', spot); if (dot) dot.textContent = '押した所に印をつける'; t.append(make('b', '', q.name), make('small', '', sub(r))); card.replaceChildren(icon(q), t, ...(q.id ? [star(r)] : []), go, ...(dot ? [dot] : []), button('ms-x', '閉じる', SVG(CROSS), () => M.card(null)));
    },
    reset() { panel.hidden = true; root.classList.remove('finding'); M.card(null); if (cat) { cat = ''; S.only(''); } input.value = ''; },
  };
  return M;
}
