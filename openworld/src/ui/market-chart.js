// 株のグラフ（SVG）: 一覧の小さな線と、なぞると値段が読める大きな線
const NS = 'http://www.w3.org/2000/svg', el = (t, o = {}) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); return e; };
export function spark(list, move) { const s = el('svg', { viewBox: '0 0 60 26', class: 'mkspark ' + (move > 0.0004 ? 'up' : move < -0.0004 ? 'dn' : ''), 'aria-hidden': 'true' }), L = list.slice(-60), a = Math.min(...L), b = Math.max(...L), k = b - a || 1; s.append(el('polyline', { points: L.map((v, i) => `${((i / Math.max(1, L.length - 1)) * 58 + 1).toFixed(1)},${(24 - ((v - a) / k) * 22).toFixed(1)}`).join(' ') })); return s; }

const W = 300, H = 150, L = 6, R = 58, T = 12, B = 20;
/** $ = 値段の書き方。set(点の列, 1 点の秒) */
export function createChart($) {
  const box = document.createElement('div'), svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' }), tip = document.createElement('div'), grid = el('g', { class: 'grid' }), area = el('path', { class: 'area' }), line = el('path', { class: 'line' }), cross = el('line', { class: 'cross', y1: T, y2: H - B }), dot = el('circle', { class: 'dot', r: 4.5 }), hit = el('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent' }); box.className = 'mkchart'; tip.className = 'mktip'; tip.hidden = true; cross.style.display = 'none'; svg.append(grid, area, line, cross, dot, hit); box.append(svg, tip);
  let pts = [], sec = 10, at = -1; const X = (i) => L + (i / Math.max(1, pts.length - 1)) * (W - L - R); let lo = 0, hi = 1; const Y = (v) => H - B - ((v - lo) / (hi - lo)) * (H - B - T), when = (i) => { const s = (pts.length - 1 - i) * sec; return s < 60 ? (s ? `${s} 秒前` : '今') : s < 3600 ? `${Math.round(s / 60)} 分前` : `${(s / 3600).toFixed(1)} 時間前`; };
  const text = (x, y, t, a = 'start') => { const e = el('text', { x, y, 'text-anchor': a }); e.textContent = t; return e; };
  function point() { const i = at < 0 ? pts.length - 1 : at; dot.setAttribute('cx', X(i)); dot.setAttribute('cy', Y(pts[i])); cross.style.display = at < 0 ? 'none' : ''; tip.hidden = at < 0; if (at < 0) return; cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); tip.textContent = `${$(pts[i])}　${when(i)}`; tip.style.left = Math.max(22, Math.min(78, (X(i) / W) * 100)) + '%'; }
  const move = (e) => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; at = Math.max(0, Math.min(pts.length - 1, Math.round(((x - L) / (W - L - R)) * (pts.length - 1)))); point(); }, off = () => { at = -1; point(); };
  svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture?.(e.pointerId); move(e); }); svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) move(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) svg.addEventListener(k, off);
  return { el: box, set(list, s) {
    pts = list; sec = s; const a = Math.min(...list), b = Math.max(...list), m = Math.max((b - a) * 0.08, b * 0.004); lo = a - m; hi = b + m; const d = list.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''); line.setAttribute('d', d); area.setAttribute('d', `${d}L${X(list.length - 1)} ${H - B}L${L} ${H - B}Z`);
    grid.replaceChildren(...[b, (a + b) / 2, a].flatMap((v) => [el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v) }), text(W - R + 6, Y(v) + 3.5, $(v))]), text(L, H - 6, when(0)), text(W - R, H - 6, '今', 'end')); svg.setAttribute('aria-label', `値段の動き。いちばん高い時 ${$(b)}、安い時 ${$(a)}、今 ${$(list[list.length - 1])}`); if (at >= list.length) at = -1; point();
  } };
}
