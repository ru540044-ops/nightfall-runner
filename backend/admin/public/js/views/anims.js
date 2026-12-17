// アニメ図鑑: 120 個を一覧で再生して確認できる。画面に見えているものだけ動かす（負荷を抑える）
import { el, stagger } from '../ui.js';
import { ANIMS, CATEGORIES } from '../anim-catalog.js';

export async function animsView(view, _arg, alive) {
  let cat = '';
  const grid = el('div', { class: 'agrid' }), chips = el('div', { class: 'row' }), cards = new Map();
  const io = new IntersectionObserver((es) => { for (const e of es) { const c = cards.get(e.target); if (!c) continue; c.visible = e.isIntersecting; if (e.isIntersecting) play(c); else if (c.a.loop) c.demo.className = 'demo'; } }, { rootMargin: '80px' });
  function play(c) { c.demo.className = 'demo'; void c.demo.offsetWidth; c.demo.className = `demo anim-${c.a.id}`; }
  const make = (a) => {
    const demo = el('div', { class: 'demo' }), stage = el('div', { class: 'stage' }, demo);
    const node = el('button', { type: 'button', class: 'acard', 'aria-label': `${a.label}（${a.id}）を再生`, onclick: () => play(c) }, stage, el('b', { text: a.label }), el('small', { class: 'muted', text: `anim-${a.id}${a.loop ? '（ループ）' : ''}` }));
    const c = { a, demo, node, visible: false }; cards.set(node, c); io.observe(node); return node;
  };
  const nodes = ANIMS.map(make);
  const show = () => { for (const [n, c] of cards) n.hidden = !!cat && c.a.cat !== cat; head.textContent = `アニメ図鑑（${cat ? ANIMS.filter((a) => a.cat === cat).length : ANIMS.length} 個）`; };
  const drawChips = () => chips.replaceChildren(...[['', `すべて ${ANIMS.length}`], ...CATEGORIES.map(([k, t]) => [k, `${t} ${ANIMS.filter((a) => a.cat === k).length}`])].map(([k, t]) => el('button', { type: 'button', class: 'chip' + (k === cat ? ' on' : ''), text: t, onclick: () => { cat = k; drawChips(); show(); } })));
  const head = el('h1', { text: '' });
  const replay = () => { for (const c of cards.values()) if (c.visible && !c.node.hidden) play(c); };
  const again = el('button', { type: 'button', class: 'primary', text: '表示中をすべて再生', onclick: replay });
  grid.append(...nodes); drawChips(); show();
  view.append(head, el('p', { class: 'muted', text: 'カードをタップするとその場で再生します。動きを減らす設定の端末では、すべて止まります。' }), el('div', { class: 'row', style: 'margin-bottom:10px' }, chips, again), grid);
  const timer = setInterval(() => { if (!alive()) { clearInterval(timer); io.disconnect(); } else if (!document.hidden) replay(); }, 3200);   // 2.5〜3 秒ごとに見えているものを繰り返し再生
  void stagger;
}
