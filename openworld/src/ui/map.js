// 地図: 右上の小さな地図と、開いた時の大きな地図
import { BEND } from '../world/bend.js';
import { createBigMap } from './bigmap.js';
import { drawLand } from './map-image.js';
import { createMapSearch } from './map-search.js';

export function createMap(root) {
  const el = document.createElement('div'); el.className = 'map'; const c = document.createElement('canvas'); el.append(c); root.append(el); const r = Math.min(2, devicePixelRatio || 1); c.width = c.height = 132 * r; const g = c.getContext('2d'); let img = null, wait = 0;
  let open = false, land = null;
  const icon = (h, x, y, q, k) => { h.fillStyle = q.color; h.strokeStyle = 'rgba(0,0,0,.55)'; h.lineWidth = 1.5; h.beginPath(); h.arc(x, y, 6.5 * k, 0, 7); h.fill(); h.stroke(); h.fillStyle = '#10151b'; h.font = `700 ${9 * k}px sans-serif`; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText(q.mark, x, y + 0.5); }, arrow = (h, x, y, a, k) => { h.save(); h.translate(x, y); h.rotate(a); h.fillStyle = '#fff'; h.strokeStyle = '#1668c7'; h.lineWidth = 2 * k; h.beginPath(); h.moveTo(0, -8 * k); h.lineTo(5.5 * k, 6 * k); h.lineTo(0, 3 * k); h.lineTo(-5.5 * k, 6 * k); h.closePath(); h.fill(); h.stroke(); h.restore(); };
  let M = null;
  /** 決まりの座標 → 絵の点（大きな地図・小さな地図の両方で使う） */
  const W = {}, spot = (x, z) => { BEND.to(x, 0, z, W); return [img.X(W.x), img.Z(W.z)]; };
  const big = createBigMap(root, { img: () => img, land: () => land, spot, icon, arrow, me: { get x() { return M.me.x; }, get z() { return M.me.z; }, get yaw() { return M.me.yaw; } }, pins: () => (M.only ? [...M.only, ...M.pins.filter((p) => p.far)] : M.pins), route: () => M.route, pick: (x, z) => M.onPick?.(x, z), hit: (px, py, t) => { const q = M.search?.ui.at(px, py); if (q) M.search.card(q, false, () => M.onPick?.(t.x, t.z)); return !!q; }, grow: () => M.search?.ui.grow(), close: () => M.toggle(false) });
  M = {
    /** 大きな地図の上を押した時 (x, z) */ onPick: null, /** 種類で絞った時に出す印（null = 全部） */ only: null, search: null, /** 「さがす」をつなぐ */ attach(ui) { if (!M.search) { M.search = createMapSearch(big.el, ui); M.search.ui = ui; } }, look: big.look, redraw: () => { if (open) big.draw(); }, /** 小さい地図の大きさ（画面の点） */ size(n) { root.style.setProperty('--map', n + 'px'); c.width = c.height = Math.round(n * r); wait = 0; }, el, big: big.el, at: big.at, get open() { return open; }, setLand(l) { land = l; img = drawLand(l); }, toggle(v = !open) { open = v && !!img; if (!open) M.search?.reset(); big.show(open); return open; }, me: { x: 0, z: 0, yaw: 0 }, pins: [], route: null,
    update(dt, x, z, view, yaw, zoom = 1) { M.me.x = x; M.me.z = z; M.me.yaw = yaw; wait -= dt; if (wait > 0 || !img) return; wait = 0.066; view = BEND.yaw(x, 0, z, view); yaw = BEND.yaw(x, 0, z, yaw); const k = (1.35 * zoom * r * 0.5) / img.PX, [ox, oz] = spot(x, z); g.save(); g.clearRect(0, 0, c.width, c.height); g.beginPath(); g.arc(c.width / 2, c.height / 2, c.width / 2 - r, 0, 7); g.clip(); g.fillStyle = land.colors.sea; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate(view); g.scale(k, k); g.imageSmoothingEnabled = true; g.drawImage(img.canvas, -ox, -oz); if (M.route) { g.strokeStyle = '#2f7dff'; g.lineWidth = (3.4 / zoom) * (img.PX / 0.5); g.lineJoin = 'round'; g.beginPath(); M.route.forEach((p, i) => { const [u, v] = spot(p[0], p[1]); if (i) g.lineTo(u - ox, v - oz); else g.moveTo(u - ox, v - oz); }); g.stroke(); } g.restore(); const R = c.width / 2, s = Math.sin(view), q = Math.cos(view); for (const p of M.pins) { const [u, v] = spot(p.x, p.z), dx = (u - ox) * k, dz = (v - oz) * k; let a = dx * q - dz * s, b = dx * s + dz * q; const d = Math.hypot(a, b), m = R - 9 * r; if (d > m) { if (!p.far) continue; a *= m / d; b *= m / d; } icon(g, R + a, R + b, p, r); } arrow(g, R, R, -yaw + view + Math.PI, r); },
  }; return M;
}
