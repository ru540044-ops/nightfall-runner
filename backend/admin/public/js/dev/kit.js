// 開発ツール画面の小さな部品
import { el } from '../ui.js';
export const section = (title, open = false, ...kids) => { const d = el('details', { class: 'dv-sec' }, el('summary', { text: title }), el('div', { class: 'dv-body' }, ...kids)); if (open) d.open = true; return d; };
export const btn = (text, onclick, cls = '') => el('button', { type: 'button', class: cls, text, onclick });
export const row = (...kids) => el('div', { class: 'row' }, ...kids);
export const grid = (...kids) => el('div', { class: 'grid dv-grid' }, ...kids);
// 数字入力 + 「送る」。値は読み出し関数で取る
export const numInput = (label, props = {}) => el('input', { type: 'number', inputmode: 'decimal', 'aria-label': label, placeholder: label, ...props });
export const slider = ({ key, label, min, max, step, value, onChange }) => {
  const out = el('output', { text: String(value) }), r = el('input', { type: 'range', min, max, step, value, 'aria-label': label, 'data-key': key });
  r.addEventListener('input', () => { out.textContent = r.value; });
  r.addEventListener('change', () => onChange(parseFloat(r.value)));
  const w = el('label', { class: 'dv-slider' }, el('span', { text: label }), out, r);
  w.set = (v) => { r.value = v; out.textContent = String(+(+v).toFixed(3)); };
  return w;
};
