// コマンドパレット（Ctrl/Cmd+K）とショートカット。曖昧検索の計算は純関数
export function score(query, text) {
  const q = query.toLowerCase().trim(), t = text.toLowerCase();
  if (!q) return 1;
  if (t.includes(q)) return 100 - t.indexOf(q);   // 部分一致（前方ほど高得点）
  let i = 0, run = 0, best = 0;
  for (const ch of t) { if (ch === q[i]) { i++; run++; best = Math.max(best, run); } else run = 0; if (i === q.length) return 10 + best; }
  return 0;
}
export const rank = (query, items, key = (x) => x.label) => items.map((x) => [score(query, `${key(x)} ${x.hint || ''}`), x]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, x]) => x);

export const SHORTCUTS = [['Ctrl/⌘ + K', 'コマンドパレットを開く'], ['/', '検索欄へ移動'], ['g → d', 'ダッシュボード'], ['g → i', '受信トレイ'], ['g → p', 'プレイヤー'], ['g → m', 'メッセージ'], ['g → g', 'プレゼント'], ['g → a', '監査ログ'], ['g → z', 'アニメ図鑑'], ['?', 'ショートカット一覧']];
const GO = { d: 'dashboard', i: 'inbox', p: 'players', m: 'messages', g: 'gifts', a: 'audit', z: 'anims' };
const typing = (t) => !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)));

// キー入力 → 動作。タイマーは差し替えられる（テスト用）
export function createKeys({ go, openPalette, focusSearch, help, setT = setTimeout, clearT = clearTimeout }) {
  let pending = false, timer = null;
  return function onKey(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return true; }
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return false;
    if (pending) { pending = false; clearT(timer); const v = GO[e.key.toLowerCase()]; if (v) { e.preventDefault(); go(v); return true; } return false; }
    if (e.key === 'g') { pending = true; timer = setT(() => { pending = false; }, 1000); return true; }
    if (e.key === '/') { e.preventDefault(); focusSearch(); return true; }
    if (e.key === '?') { e.preventDefault(); help(); return true; }
    return false;
  };
}

// 画面: 入力欄 + 候補リスト（上下キーと Enter、Esc で閉じる）
export function createPalette({ el, getCommands }) {
  let root = null, prev = null;
  const close = () => { if (root) { root.remove(); root = null; prev && prev.focus && prev.focus(); } };
  function open(initial = '') {
    if (root) return;
    prev = document.activeElement;
    const input = el('input', { type: 'search', placeholder: 'コマンドを検索（例: 受信、BAN、エクスポート）', 'aria-label': 'コマンド検索' }), list = el('div', { class: 'pal-list', role: 'listbox' });
    let sel = 0, shown = [];
    const draw = () => {
      shown = rank(input.value, getCommands()).slice(0, 12); sel = Math.min(sel, Math.max(0, shown.length - 1));
      list.replaceChildren(...(shown.length ? shown.map((c, i) => el('button', { type: 'button', role: 'option', class: 'pal-item' + (i === sel ? ' on' : ''), 'aria-selected': String(i === sel), onclick: () => run(c) }, el('span', { text: c.label }), c.hint ? el('small', { class: 'muted', text: c.hint }) : null)) : [el('p', { class: 'muted', text: '該当するコマンドはありません' })]));
    };
    const run = (c) => { close(); c.run(); };
    input.addEventListener('input', () => { sel = 0; draw(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); } else if (e.key === 'Enter' && shown[sel]) { e.preventDefault(); run(shown[sel]); }
    });
    root = el('div', { class: 'pal-back anim-fade-in', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'コマンドパレット', onclick: (e) => { if (e.target === root) close(); } }, el('div', { class: 'pal anim-zoom-in' }, input, list));
    document.body.append(root); input.value = initial; draw(); input.focus();
  }
  return { open, close, isOpen: () => !!root };
}
