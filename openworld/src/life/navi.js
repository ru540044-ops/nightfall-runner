// 道案内（純ロジック）: 車線の向きと曲がれる所を守って道すじを探し、1 m ごとの点の並びにする。自動運転が使う
import { DX, DZ } from './roads.js';

const STEP = 1, SIDE_G = 2.6, SLOW = 2.0;   // 点の間隔・曲がる時の横の力・減速の強さ
const full = (R, d) => (d % 2 ? R.CZ : R.CX);
/** いちばん近い道 { n, d, along, dist }。n から向き d（0 か 1）へ along m の所 */
export function edgeNear(R, x, z) {
  const c = R.nearest(x, z); let b = null, m = 1e9; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const n = R.node(c.a + i, c.b + j); for (const d of [0, 1]) { if (!n.arm[d]) continue; const t = Math.max(0, Math.min(full(R, d), (x - n.x) * DX[d] + (z - n.z) * DZ[d])), q = Math.hypot(n.x + DX[d] * t - x, n.z + DZ[d] * t - z); if (q < m) { m = q; b = { n, d, along: t, dist: q }; } } }
  return b;
}
/** 道 e を向き d（0..3）で走る時の始まり */
export const facing = (R, e, d) => (d === e.d ? { n: e.n, d, along: e.along } : { n: R.to(e.n, e.d), d, along: full(R, d) - e.along });
/** 車の向きに合う車線。道から遠い・道と直角なら null */
export function laneOf(R, x, z, yaw, far = 1.4) {
  const e = edgeNear(R, x, z); if (!e || e.dist > R.HALF[e.n.arm[e.d]] + far) return null; const f = Math.sin(yaw) * DX[e.d] + Math.cos(yaw) * DZ[e.d]; if (Math.abs(f) < 0.42) return null; return facing(R, e, f > 0 ? e.d : e.d + 2);
}
/** 行き先（点）→ 止まれる車線。同じ側の車線を先に選ぶ */
export function goalsAt(R, x, z) {
  const e = edgeNear(R, x, z); if (!e) return []; const L = full(R, e.d), t = Math.max(7, Math.min(L - 7, e.along)); return [e.d, e.d + 2].map((d) => { const f = facing(R, { ...e, along: t }, d), p = R.point(f.n, d, 1, f.along); return { ...f, cost: Math.hypot(p[0] - x, p[1] - z) * 1.2 }; });
}
const key = (n, d) => n.k + ':' + d;
/** 次に行ける向き [向き, 余分な秒]。街の車が曲がらない所（信号のない大通りをまたぐ所）も、最後の手段として通れる */
function ways(R, n, d) { const out = R.options(n, d).map(([e]) => [e, 0]); for (let e = 0; e < 4; e++) if (e !== (d + 2) % 4 && n.arm[e] && !out.some((q) => q[0] === e)) out.push([e, 40]); return out; }
/** 道すじを探す。start = { n, d, along }、goals = [{ n, d, along, cost }] → { dirs: [{ n, d }], goal } */
export function search(R, start, goals, max = 60000) {
  const G = new Map(goals.map((g) => [key(g.n, g.d), g])), gx = goals[0].n.x, gz = goals[0].n.z, H = (n) => (Math.abs(n.x - gx) + Math.abs(n.z - gz)) / 9.5, info = new Map(), heap = [], done = new Set(); let steps = 0;
  const push = (f, k) => { let i = heap.length; heap.push([f, k]); while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  const add = (n, d, g, p) => { const k = key(n, d), o = info.get(k); if (o && o.g <= g) return; info.set(k, { n, d, g, p }); push(g + H(n), k); }, END = '*';
  const s0 = key(start.n, start.d); info.set(s0, { n: start.n, d: start.d, g: 0, p: null }); push(H(start.n), s0);
  while (heap.length && steps++ < max) {
    const [, k] = pop(); if (k.startsWith(END)) { const dirs = []; for (let q = k.slice(1); q; q = info.get(q).p) dirs.push(info.get(q)); dirs.reverse(); return { dirs: dirs.map((q) => ({ n: q.n, d: q.d })), goal: G.get(k.slice(1)) }; }
    if (done.has(k)) continue; done.add(k); const c = info.get(k), w = c.n.arm[c.d], v = R.SPEED[w], goal = G.get(k); if (goal && (k !== s0 || goal.along > start.along + 3)) push(c.g + goal.along / v + (goal.cost || 0), END + k); else if (goal && k === s0) { /* 通りすぎた: 一回りする */ }
    const m = R.to(c.n, c.d), T = full(R, c.d) / v; for (const [e, extra] of ways(R, m, c.d)) { const turn = (e - c.d + 4) % 4; if (key(m, e) === s0 && G.has(s0)) { const g = G.get(s0); return { dirs: [...trail(info, k), { n: m, d: e }], goal: g }; } add(m, e, c.g + T + (turn === 0 ? 0 : turn === R.near ? 2 : 5) + (m.sig ? 6 : 0) + extra, k); }
  }
  return null;
}
function trail(info, k) { const out = []; for (let q = k; q; q = info.get(q).p) out.push({ n: info.get(q).n, d: info.get(q).d }); return out.reverse(); }
/** 走る車線を選ぶ: 曲がる前と、止まる前は、その側の車線 */
function lanesOf(R, dirs) {
  return dirs.map((q, i) => { if (q.n.arm[q.d] !== 3) return 0; for (let j = i; j < Math.min(dirs.length, i + 5); j++) { if (j === dirs.length - 1) return 1; const t = (dirs[j + 1].d - dirs[j].d + 4) % 4; if (t) return t === R.near ? 1 : 0; } return 0; });
}
/** 道すじ → 点の並び { n, X, Z, V 上限の速さ, stops: [{ i, line, next }], len }。head = 始めに足す点（車線に乗るまで。[x, z, 速さ]…）、tail = 終わりに足す点（充電の場所へ入る所）、shift = 終わりに道の端へ寄る幅 */
export function trace(R, dirs, goal, { pace = 1, from = 0, head = null, tail = null, shift = 0 } = {}) {
  const k = lanesOf(R, dirs), pts = head ? [...head] : [], stops = [], P = [0, 0, 0, 0]; let left = 0;
  const run = (g, a, b, v) => { let s = a + left; for (; s <= b; s += STEP) { R.pose(g, s, P); pts.push(P[0], P[1], v); } left = s - b; };
  dirs.forEach((q, i) => {
    const g = R.straight(q.n, q.d, k[i]), last = i === dirs.length - 1, m0 = R.mouth(q.n, q.d), v = R.SPEED[g.w] * pace, a = i ? 0 : Math.max(0, Math.min(g.len, from - m0)), b = last ? Math.max(a + 0.5, Math.min(g.len, goal.along - m0)) : g.len; run(g, a, b, v); if (last) return;
    const nx = R.cross(dirs[i + 1].n, q.d, k[i], dirs[i + 1].d, k[i + 1]); stops.push({ i: Math.max(0, pts.length / 3 - 1), line: g, next: nx }); run(nx, 0, nx.len, Math.min(v, R.SPEED[Math.max(1, dirs[i + 1].n.arm[dirs[i + 1].d])] * pace));
  });
  if (shift) { const n = pts.length / 3, d = dirs[dirs.length - 1].d, sx = DZ[d] * R.side, sz = -DX[d] * R.side; for (let i = Math.max(0, n - 20); i < n; i++) { const t = Math.min(1, (i - (n - 20)) / 14), u = t * t * (3 - 2 * t) * shift; pts[i * 3] += sx * u; pts[i * 3 + 1] += sz * u; } }
  if (tail) { const n = pts.length / 3, lx = pts[(n - 1) * 3], lz = pts[(n - 1) * 3 + 1]; for (const p of tail) if (Math.hypot(p[0] - lx, p[1] - lz) > 0.4) pts.push(p[0], p[1], 3); }
  return finish(pts, stops);
}
/** 点の並びに、曲がり具合と止まる所に合わせた速さを付ける */
export function finish(pts, stops = []) {
  const n = pts.length / 3, X = new Float32Array(n), Z = new Float32Array(n), V = new Float32Array(n), S = new Float32Array(n); for (let i = 0; i < n; i++) { X[i] = pts[i * 3]; Z[i] = pts[i * 3 + 1]; V[i] = pts[i * 3 + 2]; S[i] = i ? S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]) : 0; }
  for (let i = 2; i < n - 2; i++) { const a = Math.atan2(X[i] - X[i - 2], Z[i] - Z[i - 2]), b = Math.atan2(X[i + 2] - X[i], Z[i + 2] - Z[i]); let t = b - a; t -= Math.round(t / 6.28319) * 6.28319; const c = Math.abs(t) / Math.max(0.5, (S[i + 2] - S[i - 2]) / 2); if (c > 0.012) V[i] = Math.min(V[i], Math.max(2.6, Math.sqrt(SIDE_G / c))); }
  V[n - 1] = 0; for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * SLOW * (S[i + 1] - S[i]))); return { n, X, Z, V, S, stops, len: S[n - 1] };
}
/** 充電の場所へ入る曲がり道。bay = { x, z, yaw（入る向き） }、d = 走る向き。戻り値 { at: [x, z] 曲がり始め, pts } */
export function turnIn(R, bay, d, w, r = 5.2) {
  const ox = -Math.sin(bay.yaw), oz = -Math.cos(bay.yaw), hx = DX[d], hz = DZ[d], L = R.lanes(w), o = L[L.length - 1], dep = bay.back + bay.deep, pts = [], x0 = bay.x + ox * (dep - o) - hx * r, z0 = bay.z + oz * (dep - o) - hz * r;   // 車線の上の、曲がり始め
  for (let i = 1; i <= 9; i++) { const a = (i / 9) * (Math.PI / 2); pts.push([x0 + hx * r * Math.sin(a) - ox * r * (1 - Math.cos(a)), z0 + hz * r * Math.sin(a) - oz * r * (1 - Math.cos(a))]); } const q = dep - o - r; for (let s = 1; s < q; s++) pts.push([bay.x + ox * (q - s), bay.z + oz * (q - s)]); pts.push([bay.x, bay.z]); return { at: [x0, z0], pts };
}
