// 歩道・駐車場・行き止まりから車線に乗るまでの、前へ・うしろへの動きを探す（純ロジック）。自動運転の始まりに使う
import { edgeNear, finish } from './navi.js';

const RAD = 5.2, STEP = 0.9, CELL = 0.7, HEADS = 24, NEAR = 32, wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
/** まわりの、乗ってよい車線 [{ n, d, x, z, hx, hz, s0, len }]。not = 使わない車線（この先が行き止まり） */
function lanes(R, x, z, not) {
  const c = R.nearest(x, z), out = [], { DX, DZ } = R.dirs; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const n = R.node(c.a + i, c.b + j); for (let d = 0; d < 4; d++) { if (!n.arm[d] || (not && not.n.k === n.k && not.d === d) || !R.options(R.to(n, d), d).length) continue; const g = R.straight(n, d, 1); if (g.len < 7) continue; const t = Math.max(0, Math.min(g.len, (x - g.p[0]) * DX[d] + (z - g.p[1]) * DZ[d])); if (Math.hypot(g.p[0] + DX[d] * t - x, g.p[1] + DZ[d] * t - z) < NEAR) out.push({ n, d, x: g.p[0], z: g.p[1], hx: DX[d], hz: DZ[d], s0: R.mouth(n, d), len: g.len }); } } return out;
}
/** r = { x, z, yaw }。hit(x, z, yaw) = そこに車を置くと何かに当たるか。戻り値 { legs: [{ path, back }], head: 車線に乗るまでの点, s: { n, d, along } }、出られなければ null */
export function pullOut(R, r, hit = () => false, { not = null, max = 30000 } = {}) {
  const e = edgeNear(R, r.x, r.z); if (!e || e.dist > NEAR) return null; const L = lanes(R, r.x, r.z, not); if (!L.length) return null;
  const guess = (x, z, yaw) => { let m = 1e9; for (const l of L) { const X = x - l.x, Z = z - l.z, t = Math.max(0, Math.min(l.len - 4, X * l.hx + Z * l.hz)), q = Math.hypot(X - l.hx * t, Z - l.hz * t) + Math.abs(wrap(Math.atan2(l.hx, l.hz) - yaw)) * 3.2; if (q < m) m = q; } return m * 1.25; };
  const onLane = (x, z, yaw) => { for (const l of L) { const X = x - l.x, Z = z - l.z, t = X * l.hx + Z * l.hz; if (t > 0 && t < l.len - 4 && Math.abs(X * l.hz - Z * l.hx) < 0.55 && Math.abs(wrap(Math.atan2(l.hx, l.hz) - yaw)) < 0.24) return { n: l.n, d: l.d, along: l.s0 + t }; } return null; };
  const heap = [], done = new Set(), push = (o) => { let i = heap.length; heap.push(o); while (i) { const q = (i - 1) >> 1; if (heap[q].f <= heap[i].f) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[i].f <= heap[c].f) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; };
  const key = (o) => `${Math.round((o.x - r.x) / CELL)},${Math.round((o.z - r.z) / CELL)},${((Math.round((o.yaw / 6.28319) * HEADS) % HEADS) + HEADS) % HEADS},${o.g > 0}`;
  /** 円の一部を len m 進む。g = 1 前 / -1 うしろ、k = -1 / 0 / 1 曲がる向き */
  const move = (o, g, k, len) => { if (!k) return [o.x + Math.sin(o.yaw) * len * g, o.z + Math.cos(o.yaw) * len * g, o.yaw]; const a = (len * g * k) / RAD, y = o.yaw + a; return [o.x + (RAD * k) * (Math.cos(o.yaw) - Math.cos(y)), o.z + (RAD * k) * (Math.sin(y) - Math.sin(o.yaw)), y]; };
  push({ x: r.x, z: r.z, yaw: r.yaw, g: 0, k: 0, c: 0, f: 0, p: null }); let steps = 0;
  while (heap.length && steps++ < max) {
    const o = pop(), w = key(o); if (done.has(w)) continue; done.add(w); const s = (!o.p || o.g > 0) && onLane(o.x, o.z, o.yaw); if (s) return { ...legsOf(o, move), s };
    for (const g of [1, -1]) for (const k of [0, 1, -1]) { const [x, z, yaw] = move(o, g, k, STEP); if (Math.abs(x - r.x) + Math.abs(z - r.z) > 60 || hit(x, z, yaw)) continue; const c = o.c + STEP * (g > 0 ? 1 : 1.5) + (o.g && o.g !== g ? 3.5 : 0) + (o.k !== k ? 0.12 : 0); push({ x, z, yaw, g, k, c, f: c + guess(x, z, yaw), p: o }); }
  }
  return null;
}
/** 見つけた動きを、向きの同じ区間ごとの点の並びにする。終わりの前向きの区間は head（そのまま車線の道につなぐ） */
function legsOf(o, move) {
  const Q = []; for (let q = o; q.p; q = q.p) Q.unshift(q); const runs = []; for (const q of Q) { let t = runs[runs.length - 1]; if (!t || t.g !== q.g) runs.push((t = { g: q.g, pts: [q.p.x, q.p.z, q.g > 0 ? 3 : 1.7] })); const v = q.g > 0 ? 3 : 1.7, a = move(q.p, q.g, q.k, STEP / 2); t.pts.push(a[0], a[1], v, q.x, q.z, v); }
  const last = runs[runs.length - 1], head = last && last.g > 0 ? runs.pop().pts : null; return { head, legs: runs.map((t) => ({ back: t.g < 0, path: finish(t.pts) })) };
}
