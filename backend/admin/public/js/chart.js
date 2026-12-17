// 依存なしの SVG グラフ。数値計算（純関数）と描画を分けている
export const niceMax = (v) => { if (v <= 4) return 4; const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
export function scaleX(i, n, w, pad) { return n <= 1 ? pad + (w - pad * 2) / 2 : pad + (i * (w - pad * 2)) / (n - 1); }
export const scaleY = (v, max, h, pad) => h - pad - (v / max) * (h - pad * 2);
export function linePath(values, max, w, h, pad = 20) { return values.map((v, i) => `${i ? 'L' : 'M'}${scaleX(i, values.length, w, pad).toFixed(1)},${scaleY(v, max, h, pad).toFixed(1)}`).join(''); }
export function bars(values, max, w, h, pad = 20) {
  const n = values.length, slot = (w - pad * 2) / Math.max(1, n), bw = Math.max(2, slot * 0.62);
  return values.map((v, i) => { const y = scaleY(v, max, h, pad); return { x: pad + i * slot + (slot - bw) / 2, y, w: bw, h: Math.max(0, h - pad - y), v }; });
}
export const ticks = (max) => [0, 0.5, 1].map((r) => Math.round(max * r));
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); n.append(...kids); return n; };
const short = (day) => day.slice(5).replace('-', '/');
function frame(w, h, max, points, label) {
  const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label, class: 'chart' });
  const g = s('g', { class: 'anim-chart-grid-fade' });
  for (const t of ticks(max)) { const y = scaleY(t, max, h, 20); g.append(s('line', { x1: 20, x2: w - 20, y1: y, y2: y, class: 'grid' }), s('text', { x: 4, y: y + 4, class: 'tick' }, String(t))); }
  svg.append(g);
  const step = Math.max(1, Math.ceil(points.length / 7));
  points.forEach((p, i) => { if (i % step === 0 || i === points.length - 1) svg.append(s('text', { x: scaleX(i, points.length, w, 20), y: h - 4, class: 'lbl anim-chart-label-up', 'text-anchor': 'middle' }, short(p.day))); });
  return svg;
}
// 棒グラフ（日別の件数）。棒ごとに少しずつ遅らせて伸ばす
export function renderBars(points, { w = 640, h = 180, color = 'var(--bl)', label = '' } = {}) {
  const vals = points.map((p) => p.n), max = niceMax(Math.max(0, ...vals)), svg = frame(w, h, max, points, label);
  bars(vals, max, w, h).forEach((b, i) => {
    const r = s('rect', { x: b.x.toFixed(1), y: b.y.toFixed(1), width: b.w.toFixed(1), height: b.h.toFixed(1), rx: 2, fill: color, class: 'bar anim-chart-bar-stagger', style: `animation-delay:${Math.min(i * 25, 600)}ms` });
    r.append(s('title', {}, `${points[i].day}: ${b.v}`)); svg.append(r);
  });
  return svg;
}
// 折れ線（複数系列）。series: [{label,color,points}]
export function renderLines(series, { w = 640, h = 180 } = {}) {
  const max = niceMax(Math.max(0, ...series.flatMap((x) => x.points.map((p) => p.n)))), svg = frame(w, h, max, series[0].points, '推移');
  for (const x of series) {
    const vals = x.points.map((p) => p.n), grp = s('g', { class: 'anim-chart-line-reveal' });
    grp.append(s('path', { d: linePath(vals, max, w, h), fill: 'none', stroke: x.color, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    vals.forEach((v, i) => { const c = s('circle', { cx: scaleX(i, vals.length, w, 20).toFixed(1), cy: scaleY(v, max, h, 20).toFixed(1), r: 3, fill: x.color, class: 'anim-chart-point-pop', style: `animation-delay:${Math.min(i * 20, 500)}ms` }); c.append(s('title', {}, `${x.label} ${x.points[i].day}: ${v}`)); grp.append(c); });
    svg.append(grp);
  }
  return svg;
}
