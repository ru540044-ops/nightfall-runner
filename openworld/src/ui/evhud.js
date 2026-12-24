// 電気自動車の表示（DOM）: 電池の残り・自動運転の行き先・充電の様子。速さの数字のそばに出す
export function createEvHud(hud) {
  const box = document.createElement('div'), cell = document.createElement('u'), pct = document.createElement('b'), text = document.createElement('i'); box.className = 'ev'; box.hidden = true; box.append(cell, pct); text.className = 'evt'; text.hidden = true; const sp = hud.root.querySelector('.speed'); sp.prepend(text); sp.append(box); let a = -1, b = '', c = '';
  return {
    /** v = 電池（null = 電気自動車ではない）、t = 上に出す文字、kind = '' | 'auto' | 'charge' */
    set(v, t = '', kind = '') { box.hidden = v === null; if (v !== null) { const q = Math.ceil(v); if (q !== a) { a = q; pct.textContent = q + ' %'; cell.style.setProperty('--b', v / 100); box.classList.toggle('low', q <= 15); } } if (t !== b) { b = t; text.textContent = t; text.hidden = !t; } if (kind !== c) { c = kind; hud.root.dataset.ev = kind; } },
  };
}
