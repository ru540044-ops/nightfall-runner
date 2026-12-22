// スマホの値段の部品: 折れ線グラフ・小さなグラフ・銘柄の行・ボタンの並び（SVG。画像も外の部品も使わない）。
// 上がり = 赤 ▲、下がり = 緑 ▼（日本の株の表し方）。色だけに頼らず、必ず記号と符号を付ける。文字の色は値段の色にしない。
const LINE = '#3fa9c9', NS = 'http://www.w3.org/2000/svg';
export const CHART_CSS = `.nrAs{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:0;padding:6px 8px;text-align:left;background:none;border:0;border-bottom:1px solid #ffffff14;border-radius:0}
.nrPnl .nrAs{background:none;border:0;border-bottom:1px solid #ffffff14;border-radius:0;padding:6px 4px}.nrAs .nm{flex:1;min-width:0}.nrAs small{display:block;color:#9db4c4;font-weight:400;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nrAs svg{flex:none;width:72px;height:28px}
.nrAs .pr{flex:none;min-width:88px;text-align:right;font-variant-numeric:tabular-nums}.nrAs .pr small{color:#c9d8e4}.nrUp{color:#ea5a50}.nrDn{color:#199e70}
.nrCh{margin:4px 0 2px}.nrCh svg{display:block;width:100%;height:auto;touch-action:pan-y}.nrCh .rd{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#9db4c4}.nrCh .rd small{font-size:12px;display:inline}.nrCh .rd b{color:#e6f3ff;font-size:20px;font-weight:600}
.nrCols{display:flex;gap:16px}.nrCols>div{flex:1;min-width:0}@media (max-width:640px){.nrCols{display:block}}
.nrRow{display:flex;align-items:center;gap:6px;padding:4px 0}.nrRow>span{flex:none;width:44px;color:#9db4c4;font-size:12px}.nrPnl .nrRow button{flex:1;min-width:0;padding:0 4px}.nrPnl .nrRow button.on{background:#5fe8ff;color:#04121a}`;

const mk = (doc, tag, at) => { const e = doc.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const el = (doc, tag, text, cls) => { const n = doc.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
export const changeOf = (pts) => (pts.length > 1 && pts[0] > 0 ? pts[pts.length - 1] / pts[0] - 1 : 0);
export const pctText = (c) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(c * 100).toFixed(1)}%`;
function chgTag(doc, c) { const s = el(doc, 'small'), m = Math.abs(c) < 0.0005 ? el(doc, 'span', '― ') : el(doc, 'span', c > 0 ? '▲ ' : '▼ ', c > 0 ? 'nrUp' : 'nrDn'); s.append(m, pctText(Math.abs(c) < 0.0005 ? 0 : c)); return s; }

/** 目盛り: きりのよい数を 2〜5 本 */
export function niceTicks(lo, hi) {
  const span = hi - lo; if (!(span > 0)) return [lo]; const raw = span / 4, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw), out = [];
  for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) out.push(Math.round(v * 1e6) / 1e6); return out;
}
/** 点の並び → 画面の位置。上下に少し余白をとる */
export function scale(pts, w, h, pad = { l: 4, r: 56, t: 10, b: 18 }) {
  let lo = Math.min(...pts), hi = Math.max(...pts); const m = Math.max((hi - lo) * 0.08, hi * 0.004); lo -= m; hi += m;
  const x = (i) => pad.l + (pts.length > 1 ? (i / (pts.length - 1)) * (w - pad.l - pad.r) : w - pad.l - pad.r), y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (h - pad.t - pad.b); return { x, y, lo, hi, pad };
}
const path = (pts, s) => pts.map((v, i) => `${i ? 'L' : 'M'}${s.x(i).toFixed(1)} ${s.y(v).toFixed(1)}`).join('');

function spark(doc, pts) {
  const v = mk(doc, 'svg', { viewBox: '0 0 72 28', 'aria-hidden': 'true' }); if (pts.length < 2) return v; const s = scale(pts, 72, 28, { l: 1, r: 4, t: 3, b: 3 });
  v.append(mk(doc, 'path', { d: path(pts, s), fill: 'none', stroke: LINE, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }), mk(doc, 'circle', { cx: s.x(pts.length - 1), cy: s.y(pts[pts.length - 1]), r: 2, fill: LINE })); return v;
}
function chart(doc, b) {
  const box = el(doc, 'div', undefined, 'nrCh'), rd = el(doc, 'div', undefined, 'rd'), big = el(doc, 'b'), side = el(doc, 'span'), pts = b.pts, n = pts.length, last = pts[n - 1];
  rd.append(big, side); box.append(rd); const idle = () => { big.textContent = b.fmt(last); side.replaceChildren(chgTag(doc, changeOf(pts)), `　${b.span}で`); }; idle(); if (n < 2) { side.textContent = 'グラフは、もう少し待つと出ます'; return box; }
  const W = Math.max(300, Math.min(900, b.width || 360)), H = b.height || 150, s = scale(pts, W, H), v = mk(doc, 'svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${b.label} のグラフ。${b.span}前 ${b.fmt(pts[0])}、いま ${b.fmt(last)}、高値 ${b.fmt(Math.max(...pts))}、安値 ${b.fmt(Math.min(...pts))}` });
  const t = (x, y, text, anchor = 'start') => { const e = mk(doc, 'text', { x, y, fill: '#9db4c4', 'font-size': 11, 'text-anchor': anchor }); e.textContent = text; return e; }, right = W - s.pad.r;
  for (const k of niceTicks(s.lo, s.hi)) v.append(mk(doc, 'line', { x1: s.pad.l, x2: right, y1: s.y(k), y2: s.y(k), stroke: '#1d2a34', 'stroke-width': 1 }), t(right + 8, s.y(k) + 4, k.toLocaleString('en-US')));
  const d = path(pts, s); v.append(mk(doc, 'path', { d: `${d}L${s.x(n - 1).toFixed(1)} ${H - s.pad.b}L${s.pad.l} ${H - s.pad.b}Z`, fill: LINE, 'fill-opacity': 0.1 }), mk(doc, 'path', { d, fill: 'none', stroke: LINE, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  const dot = mk(doc, 'circle', { cx: s.x(n - 1), cy: s.y(last), r: 4.5, fill: LINE, stroke: '#04090e', 'stroke-width': 2 }), cross = mk(doc, 'line', { y1: s.pad.t, y2: H - s.pad.b, stroke: '#9db4c4', 'stroke-width': 1, visibility: 'hidden' }); v.append(cross, dot, t(s.pad.l, H - 4, `${b.span}前`), t(right, H - 4, 'いま', 'end'));
  // 指やマウスを置いた所の値段を、上の数字に出す
  const at = (e) => { const r = v.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, i = Math.max(0, Math.min(n - 1, Math.round(((x - s.pad.l) / (right - s.pad.l)) * (n - 1)))), sec = (n - 1 - i) * b.step; cross.setAttribute('x1', s.x(i)); cross.setAttribute('x2', s.x(i)); cross.setAttribute('visibility', 'visible'); dot.setAttribute('cx', s.x(i)); dot.setAttribute('cy', s.y(pts[i])); big.textContent = b.fmt(pts[i]); side.textContent = sec ? `${sec >= 60 ? Math.floor(sec / 60) + ' 分' : ''}${sec % 60 ? ' ' + (sec % 60) + ' 秒' : ''}前` : 'いま'; };
  const off = () => { cross.setAttribute('visibility', 'hidden'); dot.setAttribute('cx', s.x(n - 1)); dot.setAttribute('cy', s.y(last)); idle(); };
  v.addEventListener('pointerdown', at); v.addEventListener('pointermove', at); for (const k of ['pointerleave', 'pointercancel', 'pointerup']) v.addEventListener(k, (e) => { if (k !== 'pointerup' || e.pointerType !== 'mouse') off(); }); box.append(v); return box;
}
/** phone-ui から呼ばれる。知らない種類なら null */
export function moneyBlock(doc, b, onAct) {
  if (b.t === 'chart') return chart(doc, b);
  if (b.t === 'asset') { const x = el(doc, 'button', undefined, 'nrAs'), nm = el(doc, 'span', b.name, 'nm'), pr = el(doc, 'span', b.price, 'pr'); x.type = 'button'; nm.append(el(doc, 'small', b.sub)); pr.append(chgTag(doc, changeOf(b.pts))); x.append(nm, spark(doc, b.pts), pr); x.addEventListener('click', () => onAct(b.id)); return x; }
  if (b.t === 'row') { const r = el(doc, 'div', undefined, 'nrRow'); if (b.text) r.append(el(doc, 'span', b.text)); for (const a of b.acts) { const x = el(doc, 'button', a.label, a.on ? 'on' : ''); x.type = 'button'; x.disabled = !!a.off; if (a.aria) x.setAttribute('aria-label', a.aria); x.addEventListener('click', () => { if (!x.disabled) onAct(a.id); }); r.append(x); } return r; }
  return null;
}
