// 遊びの画面（DOM）: 上に点の表、下にボタン、まん中に大きな文字。ゲームのしくみは play/fun/ が持つ

export function createFunUi(root) {
  const make = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; return e; }, el = make('fun', 'section'), top = make('fun-top'), name = make('', 'b'), info = make('', 'span'), quit = make('fun-quit', 'button'), body = make('fun-body'), keys = make('fun-keys'), big = make('fun-big'); quit.type = 'button'; quit.textContent = 'やめる'; top.append(name, info, quit); el.append(top, body, big, keys); el.hidden = true; root.append(el);
  const bar = make('fun-bar'); bar.innerHTML = '<i></i><b></b><u></u><s></s>'; bar.hidden = true;
  let onQuit = null, t = 0; for (const e of [top, body, keys]) for (const k of ['pointerdown', 'wheel']) e.addEventListener(k, (v) => v.stopPropagation()); quit.addEventListener('click', () => onQuit?.());
  const U = {
    el, body, get open() { return !el.hidden; },
    /** quit を押した時の動きを渡して、開く。wide = 表を大きく（カジノの台） */
    show(title, f, wide = false) { name.textContent = title; info.textContent = ''; body.replaceChildren(); keys.replaceChildren(); big.textContent = ''; big.classList.remove('on'); onQuit = f; el.classList.toggle('wide', !!wide); el.hidden = false; root.dataset.fun = '1'; },
    info(s) { if (info.textContent !== s) info.textContent = s; },
    /** 下のボタン。[{ t, note, on 選択中, off, f }]。同じ数字のキーでも押せる */
    keys(list) { keys.replaceChildren(...list.map((q, i) => { const b = make(q.on ? 'on' : '', 'button'); b.type = 'button'; b.disabled = !!q.off; b.dataset.k = i + 1; const s = document.createElement('span'); s.textContent = q.t; b.append(s); if (q.note) { const n = document.createElement('small'); n.textContent = q.note; b.append(n); } b.addEventListener('click', () => q.f()); return b; })); },
    /** 大きな文字を、sec 秒だけ出す */
    pop(s, sec = 1.4, color = '') { big.textContent = s; big.style.color = color; big.classList.remove('on'); void big.offsetWidth; big.classList.add('on'); t = sec; },
    /** 点の表。rows = [[文字…]…]、head = 見出し、now = 光らせる行 */
    table(rows, now = -1) { let g = body.querySelector('table'); if (!g) { g = make('fun-score', 'table'); body.prepend(g); } g.replaceChildren(...rows.map((r, i) => { const tr = document.createElement('tr'); if (i === now) tr.className = 'now'; tr.append(...r.map((c, k) => { const d = document.createElement(k ? 'td' : 'th'); if (Array.isArray(c)) { const [a, b] = c; d.innerHTML = '<i></i><b></b>'; d.firstChild.textContent = a; d.lastChild.textContent = b; } else d.textContent = c; return d; })); return tr; })); },
    /** 強さの棒。k = 今、need = ちょうどの所、off = 芯（-1..1）。k < 0 でかくす */
    bar(k, need = 0, off = null) { if (!bar.parentNode) el.append(bar); bar.hidden = k < 0; if (k < 0) return; bar.children[0].style.transform = `scaleX(${k})`; bar.children[1].style.left = `${need * 100}%`; bar.children[2].style.left = `${50 + (off ?? 0) * 50}%`; bar.classList.toggle('core', off !== null); },
    step(dt) { if (t > 0 && (t -= dt) <= 0) big.classList.remove('on'); }, hide() { el.hidden = true; bar.hidden = true; onQuit = null; delete root.dataset.fun; body.replaceChildren(); keys.replaceChildren(); },
  };
  addEventListener('keydown', (e) => { if (el.hidden || e.repeat) return; const k = /^Digit([1-9])$/.exec(e.code); if (k) { const b = keys.querySelector(`[data-k="${k[1]}"]`); if (b && !b.disabled) { b.click(); e.preventDefault(); e.stopImmediatePropagation(); } } if (e.code === 'Escape') onQuit?.(); }, true); return U;
}
