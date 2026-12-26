// 画面の部品を作る小さな道具
export function el(tag, cls, text, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent?.appendChild(e);
  return e;
}
export function button(parent, label, onClick, cls = '') {
  const b = el('button', `btn ${cls}`, label, parent);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}
const RES = { rice: '米', wood: '木', stone: '石', gold: '金' };
export const costText = (cost) => Object.entries(cost).map(([k, v]) => `${RES[k]}${v}`).join(' ');
export const RES_NAMES = RES;
