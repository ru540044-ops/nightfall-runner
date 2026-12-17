// DOM 部品。ユーザー入力は必ず textContent で入れる（innerHTML は使わない = XSS 対策）
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c);
  return n;
}
export const clear = (n) => { n.replaceChildren(); return n; };
const pad = (n) => String(n).padStart(2, '0');
export const fmt = (t) => { if (!t) return '-'; const d = new Date(t); return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
let tt;
export function toast(text, err = false) {
  const t = document.getElementById('toast'); t.textContent = text; t.className = 'show' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, 2600);
}
// 2 回タップで実行するボタン（破壊的な操作用）
export function confirmButton(label, onConfirm, cls = 'danger') {
  let armed = false, timer;
  const b = el('button', { type: 'button', class: cls, text: label });
  b.addEventListener('click', async () => {
    if (!armed) { armed = true; b.textContent = 'もう一度タップで実行'; b.classList.add('armed'); timer = setTimeout(() => { armed = false; b.textContent = label; b.classList.remove('armed'); }, 3000); return; }
    clearTimeout(timer); armed = false; b.textContent = label; b.classList.remove('armed'); await onConfirm();
  });
  return b;
}
export const TIERS = ['弱い', 'ちょい弱い', 'ちょい普通', '普通', 'ちょい強い', '強い', '最強'];
export const STATUS = { new: '新着', open: '対応中', resolved: '解決済み', rejected: '却下' };
export const KIND = { bug: 'バグ', inquiry: '問い合わせ' };
export const tag = (text, cls = '') => el('span', { class: `tag ${cls}`, text });
// ゲームの武器一覧から選ぶ（強さごとにグループ化）。表はサーバーから取得
let weaponCache;
export async function weaponSelect(apiFn) {
  weaponCache ??= await apiFn('GET', '/weapons');
  const sel = el('select', { 'aria-label': '武器' });
  TIERS.forEach((tn, i) => {
    const g = el('optgroup', { label: `${i + 1}  ${tn}` });
    for (const [type, w] of Object.entries(weaponCache.weapons || {})) if (w.tier === i + 1) g.append(el('option', { value: type, text: w.name }));
    if (g.children.length) sel.append(g);
  });
  return sel;
}
