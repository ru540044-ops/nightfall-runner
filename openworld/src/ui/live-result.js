// 配信の結果の画面（DOM）: 人数のグラフ・投げ銭・多く送ってくれた人・切り抜き
import { h, iconBtn } from './sns-parts.js';
const NS = 'http://www.w3.org/2000/svg', svg = (t, at) => { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); return e; };
/** 人数の並び → 折れ線の点。w × h の枠、上に 14 の余白 */
export function pathOf(log, w, ht) { const top = Math.max(1, ...log), n = Math.max(1, log.length - 1); return log.map((v, i) => [+((i / n) * w).toFixed(1), +(ht - 2 - (v / top) * (ht - 18)).toFixed(1)]); }
export function createLiveResult(root) {
  let el = null, timers = []; const off = () => { timers.forEach(clearInterval); timers = []; el?.remove(); el = null; };
  addEventListener('keydown', (e) => { if (!el || e.repeat) return; if (['Escape', 'Enter', 'KeyE', 'Backspace'].includes(e.code)) { off(); e.stopImmediatePropagation(); } }, true);
  function graph(log) {
    const W = 300, H = 92, P = pathOf(log, W, H), best = log.indexOf(Math.max(...log)), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `見ている人の動き。いちばん多い時 ${Math.round(log[best])} 人` }), d = P.map((p) => p.join(' ')).join('L'); s.append(svg('path', { d: `M0 ${H}L${d}L${W} ${H}Z`, fill: '#ff5a72', 'fill-opacity': 0.16 }), svg('path', { d: 'M' + d, fill: 'none', stroke: '#ff6f84', 'stroke-width': 2, 'stroke-linejoin': 'round' }), svg('circle', { cx: P[best][0], cy: P[best][1], r: 4, fill: '#fff' }));
    const t = svg('text', { x: Math.max(34, Math.min(W - 34, P[best][0])), y: Math.max(10, P[best][1] - 7), 'text-anchor': 'middle', fill: '#e8edf3', 'font-size': 11, 'font-weight': 700 }); t.textContent = Math.round(log[best]).toLocaleString('ja-JP') + ' 人'; s.append(t); return s;
  }
  return {
    get open() { return !!el; }, close: off,
    /** o = { why, log, rows [[見出し, 値]], top [[名前, 金額]], clips [{ label, frames }], onPost(clip) → 投稿できたら true } */
    show(o) {
      off(); const clips = h('div.lcs'), draw = () => { timers.forEach(clearInterval); timers = []; clips.replaceChildren(...o.clips.map((c) => { const im = h('img', { src: c.frames[0], alt: c.label }), b = h('button', { on: () => { if (o.onPost(c)) { b.textContent = 'のせました'; b.disabled = true; c.sent = 1; } } }, c.sent ? 'のせました' : 'SNS にのせる'); b.disabled = !!c.sent; let i = 0; timers.push(setInterval(() => { im.src = c.frames[(i = (i + 1) % c.frames.length)]; }, 160)); return h('figure', null, im, h('figcaption', null, c.label), b); })); clips.hidden = !o.clips.length; };
      el = h('section.lres', { role: 'dialog', 'aria-label': '配信の結果' }, h('header', null, h('b', null, '配信おつかれさま！'), iconBtn('x', '閉じる', off)), o.why ? h('p.why', null, o.why) : null, h('div.cols', null, h('div', null, o.log.length > 2 ? graph(o.log) : null, h('dl', null, o.rows.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))))), h('div', null, o.top.length ? h('ol', null, o.top.map(([a, b]) => h('li', null, h('span', null, a), h('b', null, b)))) : null, clips)));
      el.addEventListener('pointerdown', (e) => e.stopPropagation()); draw(); root.append(el); if (document.pointerLockElement) document.exitPointerLock(); return { draw: () => el && draw() };
    },
  };
}
