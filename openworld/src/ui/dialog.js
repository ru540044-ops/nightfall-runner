// 会話と選ぶボタンの窓（DOM）。話す・店・仕事・お知らせで、同じ物を使う
export function createDialog(root, I) {
  const box = document.createElement('section'), who = document.createElement('h2'), text = document.createElement('p'), list = document.createElement('div'); box.className = 'talk'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite'); list.className = 'picks'; box.append(who, text, list); root.append(box);
  const D = { open: false, onClose: null, at: null,
    /** o = { who, text, picks: [{ t 文字, note 右の小さい字, off 押せない, f 押した時 }], close 閉じた時 }。f が何も返さなければ閉じる */
    show(o) {
      D.open = true; D.at = o; box.hidden = false; box.classList.toggle('aside', !!o.aside); who.textContent = o.who || ''; who.hidden = !o.who; text.textContent = o.text || ''; text.hidden = !o.text; list.replaceChildren(); const picks = o.picks?.length ? o.picks : [{ t: '閉じる' }];
      picks.forEach((p, i) => { const b = document.createElement('button'), n = document.createElement('kbd'), s = document.createElement('span'); b.type = 'button'; n.textContent = i + 1; s.textContent = p.t; b.append(n, s); if (p.note) { const e = document.createElement('i'); e.textContent = p.note; b.append(e); } b.disabled = !!p.off; b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', () => D.pick(i)); list.append(b); }); list.classList.toggle('many', picks.length > 5); list.scrollTop = 0; if (document.pointerLockElement && picks.length > 5) document.exitPointerLock();
    },
    pick(i) { const p = D.at?.picks?.[i]; if (D.at && !D.at.picks?.length) return D.close(); if (!p || p.off) return; const was = D.at; if (!p.f) return D.close(); p.f(); if (D.at === was) D.close(); },
    close() { if (!D.open) return; const o = D.at; D.open = false; D.at = null; box.hidden = true; o?.close?.(); },
  };
  addEventListener('keydown', (e) => { if (!D.open || e.repeat) return; const n = e.code.startsWith('Digit') ? +e.code.slice(5) : 0; if (n) { D.pick(n - 1); e.stopImmediatePropagation(); } else if (e.code === 'Escape' || e.code === 'Backspace') { D.close(); I.once.clear(); } }, true); return D;
}
