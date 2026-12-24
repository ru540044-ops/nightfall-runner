// 管理者の CMD 画面（DOM）: ボタンの一覧と、「/」で始める文字入力。階級のある人にだけ出す
import { h } from '../ui/sns-parts.js';
import { COMMANDS, GROUPS, run, usable } from './commands.js';
import { NAMES, rankOf } from './tiers.js';

export function createPanel(root, { link, A, blip }) {
  const key = h('button.cmdkey', { on: () => toggle(), 'aria-label': '管理者の CMD を開く' }, 'CMD'), log = h('div.cmdlog', { role: 'status', 'aria-live': 'polite' }), tabs = h('div.cmdtabs'), list = h('div.cmdlist'), who = h('span'), input = h('input', { type: 'text', placeholder: '/help', 'aria-label': 'コマンドを打つ', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send', maxlength: 200 });
  const form = h('form.cmdline', null, input, h('button', { type: 'submit' }, '実行')), el = h('section.cmd', { hidden: true, role: 'dialog', 'aria-label': '管理者の CMD' }, h('header', null, h('b', null, 'CMD'), who, h('button.cmdx', { on: () => toggle(false), 'aria-label': '閉じる' }, '×')), form, log, tabs, list); key.hidden = true; root.append(key, el); let tab = GROUPS[0], busy = false; const past = []; let at = 0;
  const go = async (line) => { if (busy) return; busy = true; const r = await run(line, { tier: link.tier, link, A }); busy = false; blip(r.ok); log.replaceChildren(h('small', null, line), h('p' + (r.ok ? '' : '.ng'), null, r.text)); return r; };
  form.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value.trim(); if (!t) return; past.push(t); at = past.length; input.value = ''; go(t.startsWith('/') || t.startsWith('／') ? t : '/' + t); });
  for (const t of ['pointerdown', 'wheel', 'keyup']) el.addEventListener(t, (e) => e.stopPropagation(), { passive: true }); key.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') toggle(false); if (e.target === input && (e.code === 'ArrowUp' || e.code === 'ArrowDown') && past.length) { at = Math.max(0, Math.min(past.length, at + (e.code === 'ArrowUp' ? -1 : 1))); input.value = past[at] || ''; e.preventDefault(); } });
  addEventListener('keydown', (e) => { if (e.code === 'Slash' && !(e.target instanceof HTMLInputElement) && rankOf(link.tier) && el.hidden) { e.preventDefault(); toggle(true); input.value = '/'; input.focus(); } });
  function draw() {
    who.textContent = `${NAMES[link.tier]}・ID ${link.id.slice(0, 8)}`; const mine = GROUPS.filter((g) => usable(link.tier, g).length); if (!mine.includes(tab)) tab = mine[0]; tabs.replaceChildren(...mine.map((g) => h('button' + (g === tab ? '.on' : ''), { on: () => { tab = g; draw(); list.scrollTop = 0; }, 'aria-pressed': g === tab ? 'true' : 'false' }, g)));
    list.replaceChildren(...usable(link.tier, tab).map(([n, c]) => { const q = typeof c.quick === 'function' ? c.quick(A) : c.quick; return h('div.cmdrow', null, h('p', null, h('b', null, c.t), h('small', null, c.use)), h('div', null, ...(q ? q.map(([t, a]) => h('button', { on: () => go(`/${n} ${a}`.trim()) }, t)) : [h('button', { on: () => { input.value = `/${n} `; input.focus(); } }, '打つ')]))); }), ...(rankOf(link.tier) < 9 ? [h('p.cmdmore', null, `階級が上がると、使えるコマンドが増えます（全部で ${Object.keys(COMMANDS).length} 個）。`)] : []));
  }
  function toggle(v = el.hidden) { el.hidden = !v; if (v) { draw(); log.replaceChildren(h('small', null, 'ボタンを押すか、/ で始まるコマンドを打ってください。')); if (document.pointerLockElement) document.exitPointerLock(); } else input.blur(); }
  return { el, get open() { return !el.hidden; }, toggle, go, /** 階級が変わった時 */ show() { key.hidden = !rankOf(link.tier); if (key.hidden) toggle(false); else if (!el.hidden) draw(); } };
}
