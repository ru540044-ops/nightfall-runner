// 計測（FPS の推移・描画負荷・メモリ）とログ
import { el, toast } from '../ui.js';
import { linePath, niceMax } from '../chart.js';
import { btn, row } from './kit.js';
import { createRing, stats } from './ring.js';

const SVG = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };

export function monitorPanel(ctx) {
  const fps = createRing(120), logs = createRing(300); let errCount = 0;
  const W = 320, H = 90, path = svgEl('path', { fill: 'none', stroke: 'var(--ok)', 'stroke-width': 2 });
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dv-spark', role: 'img', 'aria-label': 'FPS の推移' }); svg.append(path);
  const cards = el('div', { class: 'grid dv-grid dv-perf' }), list = el('div', { class: 'dv-log', role: 'log', 'aria-live': 'off' });
  const card = (k, v, sub = '') => el('div', { class: 'item' }, el('div', { class: 'sub', text: k }), el('b', { text: String(v) }), sub && el('div', { class: 'sub', text: sub }));
  let lastDraw = 0;
  ctx.onState((s) => {
    fps.push(s.fps);
    const now = performance.now(); if (now - lastDraw < 250) return; lastDraw = now;   // 画面の更新は 4 回/秒まで
    const v = fps.list(), st = stats(v), top = niceMax(Math.max(60, st.max));
    path.setAttribute('d', linePath(v, top, W, H, 6));
    cards.replaceChildren(card('場所', s.deep ? '地下' : '地上'), card('FPS', s.fps, `平均 ${st.avg.toFixed(0)} / 最低 ${st.min}`), card('1 フレーム', `${s.ms} ms`, `最悪 ${s.worst} ms`), card('ドローコール', s.calls), card('三角形', s.tris.toLocaleString()), card('JS メモリ', s.heap === null ? '未対応' : `${s.heap} MB`), card('敵（生存）', s.enemies), card('Lv / HP', `${s.lv} / ${s.hp}`, `ネジ ${s.screws}・武器 ${s.weapons}`), card('座標', `${s.pos.x}, ${s.pos.z}`, `高さ ${s.pos.y}`));
  });
  const mark = { info: '•', warn: '▲', err: '✖' };
  const line = (m) => { const t = new Date(m.t); const p = (n) => String(n).padStart(2, '0'); return el('div', { class: `dv-l ${m.level}`, text: `${p(t.getHours())}:${p(t.getMinutes())}:${p(t.getSeconds())} ${mark[m.level] || '•'} ${m.text}` }); };
  const only = el('select', { 'aria-label': 'ログの絞り込み' }, el('option', { value: '', text: 'すべて' }), el('option', { value: 'warn', text: '警告以上' }), el('option', { value: 'err', text: 'エラーだけ' }));
  const draw = () => { const f = only.value, ok = (m) => !f || (f === 'err' ? m.level === 'err' : m.level !== 'info'); list.replaceChildren(...logs.list().filter(ok).slice(-80).reverse().map(line)); };
  only.addEventListener('change', draw);
  ctx.onLog((m) => { logs.push(m); if (m.level === 'err') { errCount++; ctx.onError && ctx.onError(errCount); } if (!ctx.paused) draw(); });
  return { perf: [svg, cards], log: [row(only, btn('消す', () => { logs.clear(); draw(); }), btn('コピー', async () => { try { await navigator.clipboard.writeText(logs.list().map((m) => `${new Date(m.t).toISOString()} [${m.level}] ${m.text}`).join('\n')); toast('ログをコピーしました'); } catch { toast('コピーできませんでした', true); } })), list], errors: () => errCount };
}
