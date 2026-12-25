// 配信中のやり取りの画面（DOM）: リクエストの札・話しかけてきた人の札・飛んでくる贈り物
export const ART = {
  flower: '<g fill="#ff9ac0"><circle cx="32" cy="17" r="9"/><circle cx="46" cy="28" r="9"/><circle cx="41" cy="44" r="9"/><circle cx="23" cy="44" r="9"/><circle cx="18" cy="28" r="9"/></g><circle cx="32" cy="32" r="8" fill="#ffe08a"/>',
  fire: '<g stroke-width="4" stroke-linecap="round" fill="none"><path stroke="#ffd34d" d="M32 24V8M32 40v16M24 32H8M40 32h16"/><path stroke="#ff7a5a" d="M26 26 15 15M38 26l11-11M26 38 15 49M38 38l11 11"/></g><circle cx="32" cy="32" r="5" fill="#fff"/>',
  rocket: '<path fill="#e9eef4" d="M32 5c9 7 13 17 13 28l-4 12H23l-4-12C19 22 23 12 32 5z"/><circle cx="32" cy="25" r="6" fill="#4a9fe0"/><path fill="#d92038" d="M19 32 9 45l12-1zM45 32l10 13-12-1z"/><path fill="#ffb13d" d="M26 47h12l-6 13z"/>',
  whale: '<path fill="#ffc93c" d="M6 34c0-12 12-18 24-18 13 0 20 8 21 17 5 0 8-4 8-9 4 9 1 20-9 23-6 6-14 8-22 8C15 55 6 46 6 34z"/><path fill="#fff1b8" d="M9 40c8 6 22 7 34 3-5 7-11 10-19 10-8-1-13-6-15-13z"/><circle cx="19" cy="32" r="2.600" fill="#3a2a00"/><path stroke="#9fd8ff" stroke-width="3" stroke-linecap="round" fill="none" d="M28 13c0-6-6-8-9-6M30 13c0-6 6-8 9-6"/>',
};
/** on = { act() リクエストをやる, no() ことわる, talk() 返事の一覧, quick() 1 つ目の返事 } */
export function createLivePanel(root, on) {
  const el = (tag, cls, p, t = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (t) e.textContent = t; p?.append(e); return e; }, box = el('div', 'asks', root), air = el('div', 'gifts', root); air.setAttribute('aria-hidden', 'true'); box.setAttribute('aria-live', 'polite');
  const btn = (p, t, f, cls = '') => { const b = el('button', cls, p, t); b.type = 'button'; b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', f); return b; };
  function card(kind) { const c = el('section', 'card ' + kind), head = el('small', '', c), text = el('p', '', c), row = el('div', 'acts', c), bar = el('u', '', el('i', 'left', c)); return { c, head, text, bar, row, q: null, set(v) { v = Math.max(0, Math.min(1, v)); if (Math.abs(v - (this.v ?? -1)) > 0.004) { this.v = v; bar.style.transform = `scaleX(${v})`; } } }; }
  const A = card('ask'), T = card('say'); const hint = () => { for (const k of box.querySelectorAll('kbd')) k.remove(); const b = box.querySelector('.card.say button') || box.querySelector('.card.ask button.go'); if (b) b.prepend(Object.assign(document.createElement('kbd'), { textContent: 'G' })); };
  const LABEL = { q: 'コメント', troll: '荒らし', thank: '投げ銭' };
  return {
    /** リクエスト。null で消す */
    ask(q) { if (A.q === q) return q && A.set(q.on > 0 ? q.on : q.left / q.sec), q && A.c.classList.toggle('late', q.left < 8); A.q = q; if (!q) { A.c.remove(); return hint(); } A.head.textContent = `リクエスト・${q.who}`; A.text.textContent = q.text; A.row.replaceChildren(); if (q.act) btn(A.row, 'やる', on.act, 'go'); { const b = btn(A.row, '×', on.no, 'no'); b.setAttribute('aria-label', 'リクエストをことわる'); } A.v = -1; A.set(1); box.prepend(A.c); hint(); },
    /** 話しかけてきた人。null で消す */
    talk(t) { if (T.q === t) return t && T.set(t.left / t.sec); T.q = t; if (!t) { T.c.remove(); return hint(); } T.c.dataset.k = t.kind; T.head.textContent = `${LABEL[t.kind]}・${t.who}`; T.text.textContent = t.text; T.row.replaceChildren(); if (t.kind === 'q') btn(T.row, '返事', on.talk, 'go'); else { btn(T.row, t.picks[0], on.quick, 'go'); if (t.kind === 'troll') btn(T.row, 'ほか', on.talk); } T.v = -1; T.set(1); box.append(T.c); hint(); },
    /** 贈り物が、下から上へ飛ぶ */
    gift(kind, who, name, yen) { while (air.childElementCount > 2) air.firstElementChild.remove(); const e = el('div', 'gift g-' + kind, air); e.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${ART[kind]}</svg>`; const p = el('p', '', e); el('b', '', p, who); p.append(` ${name}`); el('span', '', p, yen); const end = () => e.remove(); e.addEventListener('animationend', (v) => { if (v.target === e) end(); }); setTimeout(end, 4200); },
    primary() { (box.querySelector('.card.say button') || box.querySelector('.card.ask button.go'))?.click(); }, clear() { this.ask(null); this.talk(null); air.replaceChildren(); }, get any() { return !!(A.q || T.q); },
  };
}
