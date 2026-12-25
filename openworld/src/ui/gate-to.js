// はじめの画面で、どの街から始めるかを選ぶ。選ぶと、その街で開き直す
import { TOURS } from '../play/tour.js';

/** gate = はじめの画面、now = 今の街の id。住所の ? の続きは残す */
export function createGateTo(gate, now, go = (s) => { location.search = s; }) {
  const box = document.createElement('div'); box.className = 'gate-to'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '始める街');
  for (const [id, name, country] of TOURS) {
    const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.dataset.land = id; b.setAttribute('aria-pressed', String(id === now)); s.textContent = country; b.append(name, s);
    b.addEventListener('click', () => { if (id === now) return; for (const e of box.children) { e.disabled = true; e.setAttribute('aria-pressed', String(e === b)); } const q = new URLSearchParams(location.search); q.set('land', id); q.delete('at'); go('?' + q); }); box.append(b);
  }
  gate.querySelector('p').after(box); return box;
}
