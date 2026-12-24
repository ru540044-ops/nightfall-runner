// 大きな地図: 指で動かす・つまんで拡大・押して行き先を決める
import { BEND } from '../world/bend.js';

/** 全体が画面に入る大きさ（絵 1 点が、画面で何点か） */
export const fit = (w, h, W, H) => Math.min(W / w, H / h) * 0.96;
/** 見え方 v = { x, y, k } … 画面のまん中に来る絵の点と、大きさ。端より外へ行かないように直す。top = いちばん大きく見える時の k */
export function hold(v, w, h, W, H, top) {
  const k0 = fit(w, h, W, H); v.k = Math.max(k0, Math.min(Math.max(top, k0), v.k)); const ax = W / 2 / v.k, ay = H / 2 / v.k;
  v.x = w <= ax * 2 ? w / 2 : Math.max(ax, Math.min(w - ax, v.x)); v.y = h <= ay * 2 ? h / 2 : Math.max(ay, Math.min(h - ay, v.y)); return v;
}
/** 画面の点 (px, py) の下にある所を動かさずに、大きさを q 倍にする */
export function zoomAt(v, q, px, py, W, H, k0, k1) { const k = Math.max(k0, Math.min(k1, v.k * q)), x = v.x + (px - W / 2) / v.k, y = v.y + (py - H / 2) / v.k; v.x = x - (px - W / 2) / k; v.y = y - (py - H / 2) / k; v.k = k; return v; }
/** 重ならない名前だけを選ぶ（前にある物ほど大事）。marks = よける印。印と重なる時は、少し上か下にずらす */
export function pickLabels(list, marks = []) { const out = [], hit = (o, q, y) => Math.abs(o.x - q.x) <= (o.w + q.w) / 2 + 3 && Math.abs(o.y - y) <= (o.h + q.h) / 2 + 2; for (const q of list) for (const d of [0, -1.5, 1.5]) { const y = q.y + d * q.h; if (out.some((o) => hit(o, q, y)) || marks.some((o) => hit(o, q, y))) continue; out.push({ ...q, y }); break; } return out; }

const SVG = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const KEYS = [['close', '地図を閉じる', '<path d="M6 6l12 12M18 6L6 18"/>'], ['in', '大きくする', '<path d="M12 5v14M5 12h14"/>'], ['out', '小さくする', '<path d="M5 12h14"/>'], ['me', '今いる所', '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'], ['all', '全体を見る', '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>']];

/** S = { img(), land(), spot(x, z), icon, arrow, me, pins(), route(), pick(x, z), close() } */
export function createBigMap(root, S) {
  const el = document.createElement('div'); el.className = 'bigmap'; el.hidden = true; const c = document.createElement('canvas'), tip = document.createElement('p'); tip.textContent = '指で動かす・つまんで拡大・行きたい所を押す'; el.append(c, tip); const box = document.createElement('div'); box.className = 'bm-keys'; el.append(box); root.append(el);
  const g = c.getContext('2d'), v = { x: 0, y: 0, k: 0 }; let W = 1, H = 1, r = 1, land = null, asked = false;
  const top = () => 1.15 / S.img().PX, size = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; r = Math.min(2, devicePixelRatio || 1); c.width = Math.round(W * r); c.height = Math.round(H * r); }, ask = () => { if (asked) return; asked = true; requestAnimationFrame(() => { asked = false; if (!el.hidden) draw(); }); }, keep = () => { const m = S.img().canvas; hold(v, m.width, m.height, W, H, top()); ask(); }, scale = (q, px = W / 2, py = H / 2) => { const m = S.img().canvas; zoomAt(v, q, px, py, W, H, fit(m.width, m.height, W, H), top()); keep(); }, home = () => { const [x, y] = S.spot(S.me.x, S.me.z); v.x = x; v.y = y; };
  function draw() {
    const m = S.img().canvas, L = S.land(), P = (x, z) => { const q = S.spot(x, z); return [((q[0] - v.x) * v.k + W / 2) * r, ((q[1] - v.y) * v.k + H / 2) * r]; }; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = L.colors.sea; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = true; g.setTransform(v.k * r, 0, 0, v.k * r, (W / 2 - v.x * v.k) * r, (H / 2 - v.y * v.k) * r); g.drawImage(m, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    const R = S.route(); if (R) { g.strokeStyle = '#2f7dff'; g.lineWidth = 4 * r; g.lineJoin = 'round'; g.beginPath(); R.forEach((p, i) => { const [x, y] = P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    const pins = S.pins().map((p) => [p, ...P(p.x, p.z)]); g.font = `700 ${12.5 * r}px "Hiragino Sans", "Noto Sans JP", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const names = L.areas.filter((q) => q.name).sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0)).map((q) => { const [x, y] = P((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); return { t: q.name, x, y, w: g.measureText(q.name).width, h: 13 * r }; }).filter((q) => q.x > 0 && q.x < c.width && q.y > 0 && q.y < c.height);
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,21,27,.82)'; g.lineWidth = 3.4 * r; g.fillStyle = '#fff'; for (const q of pickLabels(names, pins.map(([, x, y]) => ({ x, y, w: 14 * r, h: 15 * r })))) { g.strokeText(q.t, q.x, q.y); g.fillText(q.t, q.x, q.y); }
    for (const [p, x, y] of pins) S.icon(g, x, y, p, r * 1.25); const [x, y] = P(S.me.x, S.me.z); S.arrow(g, x, y, -BEND.yaw(S.me.x, 0, S.me.z, S.me.yaw) + Math.PI, r * 1.5);
  }
  const on = new Map(); let gap = 0, moved = 0; const two = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, at = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); c.setPointerCapture?.(e.pointerId); if (!on.size) moved = 0; on.set(e.pointerId, at(e)); if (on.size === 2) { gap = two(); moved = 99; } });
  c.addEventListener('pointermove', (e) => { const q = on.get(e.pointerId); if (!q) return; const [x, y] = at(e), dx = x - q[0], dy = y - q[1]; q[0] = x; q[1] = y; moved += Math.abs(dx) + Math.abs(dy); if (moved < 9) return; v.x -= dx / v.k / on.size; v.y -= dy / v.k / on.size; if (on.size === 2) { const n = two(), [a, b] = [...on.values()]; scale(n / Math.max(20, gap), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = Math.max(20, n); } else keep(); });
  const up = (e) => { const q = on.get(e.pointerId); if (!q) return; on.delete(e.pointerId); if (e.type === 'pointerup' && !on.size && moved < 9) { const [px, py] = q, w = S.img().back(v.x + (px - W / 2) / v.k, v.y + (py - H / 2) / v.k), t = BEND.back(w[0], w[1], {}); S.pick(t.x, t.z); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', (e) => { e.preventDefault(); scale(Math.exp(-e.deltaY * 0.0016), ...at(e)); }, { passive: false });
  const DO = { close: () => S.close(), in: () => scale(1.7), out: () => scale(1 / 1.7), me: () => { home(); v.k = Math.max(v.k, 0.42 / S.img().PX); keep(); }, all: () => { v.k = 0; keep(); } }; for (const [k, name, d] of KEYS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bm-key'; b.dataset.k = k; b.setAttribute('aria-label', name); b.innerHTML = SVG(d); b.addEventListener('click', (e) => { e.stopPropagation(); DO[k](); }); box.append(b); } addEventListener('resize', () => { if (!el.hidden) { size(); keep(); } });
  return { el, draw, /** 画面のどこに見えているか */ at(x, z) { const q = S.spot(x, z); return [(q[0] - v.x) * v.k + W / 2, (q[1] - v.y) * v.k + H / 2]; }, /** 開く・閉じる。国が変わった時と初めは、横幅いっぱいに広げて、今いる所をまん中に */ show(open) { el.hidden = !open; on.clear(); if (!open) return; if (document.pointerLockElement) document.exitPointerLock(); size(); const m = S.img().canvas; if (land !== S.land()) { land = S.land(); v.k = (1.5 * W) / m.width; } home(); hold(v, m.width, m.height, W, H, top()); draw(); } };
}
