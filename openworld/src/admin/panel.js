// 管理者の CMD 画面（DOM）: 探す・お気に入り・最近使った物・ボタンの一覧と、「/」で始める文字入力。階級のある人にだけ出す
import { h } from '../ui/sns-parts.js';
import { AWAY } from './commands-more.js';
import { COMMANDS, GROUPS, parse, run, search, usable } from './commands.js';
import { NAMES, rankOf } from './tiers.js';

const FAV = '★', LAST = '最近', KEEP = 8;
/** 最近使った物の並び（同じ物は 1 つ。新しい物が先） */
export const remember = (list, line, max = KEEP) => { const i = list.indexOf(line); if (i >= 0) list.splice(i, 1); list.unshift(line); if (list.length > max) list.length = max; return list; };
export function createPanel(root, { link, A, blip, say, save, keep = () => {} }) {
  const mem = save.cmd, key = h('button.cmdkey', { on: () => toggle(), 'aria-label': '管理者の CMD を開く' }, 'CMD'), log = h('div.cmdlog', { role: 'status', 'aria-live': 'polite' }), tabs = h('div.cmdtabs'), list = h('div.cmdlist'), who = h('span'), input = h('input', { type: 'text', placeholder: 'さがす・/ で打つ', 'aria-label': 'コマンドをさがす・打つ', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', maxlength: 200 });
  const form = h('form.cmdline', null, input, h('button', { type: 'submit' }, '実行')), el = h('section.cmd', { hidden: true, role: 'dialog', 'aria-label': '管理者の CMD' }, h('header', null, h('b', null, 'CMD'), who, h('button.cmdx', { on: () => toggle(false), 'aria-label': '閉じる' }, '×')), form, log, tabs, list); key.hidden = true; root.append(key, el); let tab = '', busy = false; const past = []; let at = 0;
  const go = async (line) => { if (busy) return; busy = true; const r = await run(line, { tier: link.tier, link, A }); busy = false; blip(r.ok); log.replaceChildren(h('small', null, line), h('p' + (r.ok ? '' : '.ng'), null, r.text)); const p = parse(line); if (r.ok && p && Object.hasOwn(COMMANDS, p.name)) { remember(mem.last, line); keep(); if (tab === LAST) draw(); if (AWAY.has(p.name) && !el.hidden) { toggle(false); say(r.text, 3); } } return r; };
  form.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value.trim(); if (!t) return; const slash = /^[/／]/.test(t), name = t.split(/\s+/)[0].toLowerCase(); if (!slash && !Object.hasOwn(COMMANDS, name) && name !== 'help' && name !== 'id') { input.blur(); return; } past.push(t); at = past.length; input.value = ''; draw(); go(slash ? t : '/' + t); }); input.addEventListener('input', () => { draw(); list.scrollTop = 0; });
  for (const t of ['pointerdown', 'wheel', 'keyup']) el.addEventListener(t, (e) => e.stopPropagation(), { passive: true }); key.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') toggle(false); if (e.target === input && (e.code === 'ArrowUp' || e.code === 'ArrowDown') && past.length) { at = Math.max(0, Math.min(past.length, at + (e.code === 'ArrowUp' ? -1 : 1))); input.value = past[at] || ''; e.preventDefault(); } });
  addEventListener('keydown', (e) => { if (e.code === 'Slash' && !(e.target instanceof HTMLInputElement) && rankOf(link.tier) && el.hidden) { e.preventDefault(); toggle(true); input.value = '/'; input.focus(); } });
  const star = (n) => { const b = h('button.cmdstar', { on: () => { const i = mem.fav.indexOf(n); if (i < 0) mem.fav.push(n); else mem.fav.splice(i, 1); keep(); set(); if (tab === FAV) draw(); } }, '★'), set = () => { const on = mem.fav.includes(n); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'お気に入りから外す' : 'お気に入りに入れる'); }; set(); return b; };
  const row = ([n, c]) => { const q = typeof c.quick === 'function' ? c.quick(A) : c.quick; return h('div.cmdrow', null, h('p', null, h('span', null, h('b', null, c.t), h('small', null, c.use)), star(n)), h('div', null, ...(q ? q.map(([t, a]) => h('button', { on: () => go(`/${n} ${a}`.trim()) }, t)) : [h('button', { on: () => { input.value = `/${n} `; input.focus(); } }, '打つ')]))); };
  /** 前に使った 1 行のボタン。文字は「説明（引数の名前）」 */
  const again = (line) => { const p = parse(line), c = p && COMMANDS[p.name]; if (!c || rankOf(link.tier) < c.min) return null; const q = (typeof c.quick === 'function' ? c.quick(A) : c.quick) || [], a = p.args.join(' '), n = q.find(([, v]) => v === a)?.[0]; return h('button.cmdagain', { on: () => go(line) }, h('b', null, c.t), h('small', null, n ? `${n}　${line}` : line)); };
  function draw() {
    who.textContent = `${NAMES[link.tier]}・ID ${link.id.slice(0, 8)}`; const mine = [FAV, LAST, ...GROUPS.filter((g) => usable(link.tier, g).length)]; if (!mine.includes(tab)) tab = mem.fav.length ? FAV : mine[2]; const text = input.value.trim(), find = text && !/\s/.test(text.replace(/^\/\s*/, '')) ? search(link.tier, text, A) : null; tabs.hidden = !!find;
    tabs.replaceChildren(...mine.map((g) => h('button' + (g === tab ? '.on' : ''), { on: () => { tab = g; draw(); list.scrollTop = 0; }, 'aria-pressed': g === tab ? 'true' : 'false', ...(g === FAV ? { 'aria-label': 'お気に入り' } : {}) }, g))); const say = (t) => h('p.cmdmore', null, t);
    const L = find ? (find.length ? find.map(row) : [say('見つかりません。別の言葉で、さがしてください。')]) : tab === FAV ? (mem.fav.length ? usable(link.tier).filter(([n]) => mem.fav.includes(n)).map(row) : [say('コマンドの右の ★ を押すと、ここに入ります。')]) : tab === LAST ? (mem.last.length ? mem.last.map(again).filter(Boolean) : [say('まだ、何も使っていません。')]) : usable(link.tier, tab).map(row);
    list.replaceChildren(...L, ...(rankOf(link.tier) < 9 && !find ? [say(`階級が上がると、使えるコマンドが増えます（全部で ${Object.keys(COMMANDS).length} 個）。`)] : []));
  }
  function toggle(v = el.hidden) { el.hidden = !v; if (v) { root.classList.remove('bare'); input.value = ''; draw(); log.replaceChildren(h('small', null, 'ボタンを押すか、言葉でさがしてください。/ で始めると、文字でも打てます。')); if (document.pointerLockElement) document.exitPointerLock(); } else input.blur(); }
  return { el, get open() { return !el.hidden; }, toggle, go, /** 階級が変わった時 */ show() { key.hidden = !rankOf(link.tier); if (key.hidden) toggle(false); else if (!el.hidden) draw(); } };
}
