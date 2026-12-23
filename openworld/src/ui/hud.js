// 画面の文字と案内（DOM）: 時計・天気・お金・速さ・案内・お知らせ
const el = (tag, cls, root, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; root.append(e); return e; };
export function createHud(root) {
  const bar = el('div', 'bar', root), time = el('b', 'time', bar, '--:--'), sky = el('span', 'sky', bar), yen = el('span', 'yen', bar), spot = el('div', 'spot', root), tip = el('div', 'tip', root), key = el('kbd', '', tip, 'E'), tipT = el('span', '', tip), msg = el('div', 'msg', root), stars = el('div', 'stars', bar), life = el('div', 'life', bar), sp = el('div', 'speed', root), spN = el('b', '', sp, '0'), spU = el('span', '', sp, 'km/h'), spC = el('i', '', sp), goal = el('div', 'goal', root); const combo = el('div', 'combo', root), cbT = el('span', '', combo, 'ドリフト'), cbN = el('b', '', combo), cbX = el('i', '', combo); void cbT; combo.hidden = tip.hidden = sp.hidden = goal.hidden = stars.hidden = true; const gauges = [['おなか', '#ffb35c'], ['元気', '#7fd6a0']].map(([t, c]) => { el('span', '', life, t); const i = el('i', '', life); i.style.setProperty('--c', c); return i; }); let last = {}, until = 0, queue = [];
  const set = (k, e, v) => { if (last[k] !== v) { last[k] = v; e.textContent = v; } }; msg.setAttribute('role', 'status');
  const H = {
    root, tip, bar, onPrompt: null, last: () => last,
    /** 下のまん中の案内。空なら消す */
    prompt(t) { if (last.tip === t) return; last.tip = t; tipT.textContent = t; tip.hidden = !t; H.onPrompt?.(t); },
    say(t, sec = 3.5) { queue.push([t, sec]); if (queue.length > 3) queue.shift(); }, life(f, m) { [f, m].forEach((v, i) => { const k = Math.round(v); if (last['g' + i] !== k) { last['g' + i] = k; gauges[i].style.setProperty('--v', k / 100); } }); }, wanted(n, calm) { const t = '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n)); stars.hidden = !n; if (n) set('stars', stars, t); stars.classList.toggle('calm', !!calm); }, spot(t) { spot.textContent = t; spot.classList.remove('on'); void spot.offsetWidth; spot.classList.add('on'); }, goal(t) { goal.hidden = !t; if (t) set('goal', goal, t); },
    mode(m, model) { root.dataset.mode = m; sp.hidden = m !== 'car'; if (model) set('car', spC, model.name || ''); H.onMode?.(m, model); }, combo(t, n = 1) { combo.hidden = !t; if (t) { set('cb', cbN, t); set('cx', cbX, n > 1 ? '× ' + n : ''); } }, speed(v) { set('sp', spN, String(Math.round(v))); },
    tick(now, clock, money) { set('time', time, clock.text()); set('sky', sky, clock.name); set('yen', yen, money); if (queue.length && now > until) { const [t, s] = queue.shift(); msg.textContent = t; msg.classList.add('on'); until = now + s; } else if (now > until) msg.classList.remove('on'); },
  }; key.setAttribute('aria-hidden', 'true'); void spU; return H;
}
