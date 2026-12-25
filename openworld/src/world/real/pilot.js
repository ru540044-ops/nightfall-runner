// 本物の道での自動運転の道すじ（純ロジック）。play/route-plan.js の planTo・wander と同じ形の返事を作る
import { finish } from '../../life/navi.js';

const PACE = 1.15, P = [0, 0, 0, 0, 0, 0], T = [0, 0, 0, 0, 0];
/** 道の並び → 1 m ごとの点。shift = 終わりに道の端へ寄る幅 */
function trace(S, hs, from, to, shift, r) {
  const { N } = S, near = S.near, pts = [], stops = [], n = hs.length, turn = (i) => (i < n - 1 ? S.turnOf(hs[i], hs[i + 1]) : 0), k = []; let left = 0;
  // 車線: 曲がる前は曲がる側、止まる前は道の端
  for (let i = 0; i < n; i++) { const m = S.lanes(hs[i]).n; let v = null; for (let j = i; j < Math.min(n, i + 3) && v === null; j++) { if (j === n - 1) v = m - 1; else { const a = turn(j); if (Math.abs(a) > 0.55) v = (a > 0 ? 1 : 3) === near ? m - 1 : 0; } } k.push(Math.max(0, Math.min(m - 1, v ?? (i ? k[i - 1] : 0)))); }
  const run = (g, a, b, v) => { let s = a + left; for (; s <= b; s += 1) { S.pose(g, s, P); pts.push(P[0], P[1], v); } left = s - b; };
  if (from < N.cut[hs[0]] - 1) { S.pose(S.line(hs[0], k[0]), 0, P); const L = Math.hypot(P[0] - r.x, P[1] - r.z), x = P[0], z = P[1]; for (let t = 0; t < L - 0.5; t++) pts.push(r.x + ((x - r.x) * t) / L, r.z + ((z - r.z) * t) / L, 5); }   // 交差点の中から始める時は、車線の始まりまでまっすぐ
  hs.forEach((h, i) => {
    const g = S.line(h, k[i]), last = i === n - 1, v = S.SPEED[g.w] * PACE, a = i ? 0 : Math.max(0, Math.min(g.len, from - N.cut[h])), b = last ? Math.max(a + 0.5, Math.min(g.len, to - N.cut[h])) : g.len; run(g, a, b, v); if (last) return;
    const x = S.cross(h, k[i], hs[i + 1], k[i + 1]); if (g.stop || g.node.arms.length > 2) stops.push({ i: Math.max(0, pts.length / 3 - 1), line: g, next: x }); run(x, 0, x.len, Math.min(v, S.SPEED[Math.max(2, x.w)] * PACE));
  });
  if (shift) { const c = pts.length / 3, h = hs[n - 1]; N.at(h, to, 0, T); const sx = T[3] * S.side, sz = -T[2] * S.side; for (let i = Math.max(0, c - 20); i < c; i++) { const t = Math.min(1, (i - (c - 20)) / 14), u = t * t * (3 - 2 * t) * shift; pts[i * 3] += sx * u; pts[i * 3 + 1] += sz * u; } } return finish(pts, stops);
}
const spare = (S, h, W) => { const N = S.N, L = S.lanes(h), w = N.W[h >> 1] / 2, m = N.mid[h >> 1] * (h & 1 ? -1 : 1), o = Math.abs(L.off(L.n - 1) - m); return Math.max(0, w - W - 0.4 - o - (S.us && N.W[h >> 1] >= 11 ? 2.4 : 0)); };
/** 今の車線。道から外れている・向きが合わない時は null */
export function laneAt(S, r) { const e = S.way.edgeAt(r.x, r.z, r.y || 0, 'law', 30); if (!e || e.d > S.N.W[e.e] / 2 + 3) return null; S.N.at(e.e * 2, e.s, 0, T); const f = Math.sin(r.yaw) * T[2] + Math.cos(r.yaw) * T[3], d = f > 0 ? 0 : 1, h = e.e * 2 + d; if (Math.abs(f) < 0.42 || !S.N.good[h]) return null; return { h, s: d ? S.N.len[e.e] - e.s : e.s }; }
/** (x, z) の車線を走る向き [rad]（一方通行と、左右どちらを走るかに合わせる）。道が無ければ null */
export function headingAt(S, x, z) { const q = laneFrom(S, x, z); return q && q.yaw; }
/** いちばん近い、走れる車線の上 → { x, z, yaw } */
export function laneFrom(S, x, z) { const N = S.N, e = S.way.edgeAt(x, z, 0, 'law', 40); if (!e || e.d > 40) return null; const a = N.good[e.e * 2], b = N.good[e.e * 2 + 1], d = a && b ? (e.off * S.side >= 0 ? 0 : 1) : a ? 0 : 1, h = e.e * 2 + d, L = N.len[e.e], s = Math.max(Math.min(N.cut[h] + 3, L * 0.5), Math.min(L - Math.min(N.cut[h ^ 1] + 3, L * 0.5), d ? L - e.s : e.s)); N.at(h, s, S.lanes(h).off(S.lanes(h).n - 1), T); return { x: T[0], z: T[1], yaw: Math.atan2(T[2], T[3]) }; }
/** (x, z) に近い道ばたで、自動運転の車が止まる点 → { x, z, yaw, edge: 車のまん中から道のふちまで }。step = 道にそって、ずらす m */
export function curbPose(S, x, z, W = 0.95, step = 0) {
  const N = S.N, e = S.way.edgeAt(x, z, 0, 'law', 60); if (!e || N.up[e.e] || N.rank[e.e] === 7) return null; const a = N.good[e.e * 2], b = N.good[e.e * 2 + 1], d = a && b ? (e.off * S.side >= 0 ? 0 : 1) : a ? 0 : 1, h = e.e * 2 + d, L = N.len[e.e], s = (d ? L - e.s : e.s) + step; if (s < N.cut[h] + 7 || s > L - N.cut[h ^ 1] - 7) return null;
  const g = S.lanes(h), o = g.off(g.n - 1), k = spare(S, h, W); N.at(h, s, o, T); return { x: T[0] + T[3] * S.side * k, z: T[1] - T[2] * S.side * k, yaw: Math.atan2(T[2], T[3]), edge: W + 0.4 + (S.us && N.W[e.e] >= 11 ? 2.4 : 0) };
}
/** 行き先 to = { x, z } まで → { path, legs } か、理由の文字 */
export function planTo(S, r, to) {
  const a = laneAt(S, r); if (!a) return 'road'; const N = S.N, goals = new Map(), first = S.way.edgeAt(to.x, to.z, 0, 'law'); if (!first) return 'goal';
  if (to.deep) { const L = N.len[first.e]; for (const d of [0, 1]) { const h = first.e * 2 + d; if (!N.good[h]) continue; N.at(h, d ? L - first.s : first.s, 0, T); if (T[2] * Math.sin(to.yaw) + T[3] * Math.cos(to.yaw) > 0.5) goals.set(h, [d ? L - first.s : first.s, 0]); } const q = goals.size && S.way.seek([[a.h, a.s]], goals, to.x, to.z, 'law', 90000); if (q && q.ok) return { legs: [], path: trace(S, q.hs, q.from, q.to, spare(S, q.hs[q.hs.length - 1], r.model.W), r) }; goals.clear(); }   // 充電の場所: その向きで、ぴったり止まる
  // いちばん近い道と、その近くの道（一方通行などで着けない時のため）。遠い道ほど、後まわし
  for (const e of new Set([first.e, ...N.around(to.x, to.z)])) { const b = e === first.e ? first : N.up[e] || N.rank[e] === 7 || !(N.good[e * 2] || N.good[e * 2 + 1]) ? null : N.nearest(to.x, to.z, (k) => k === e, first.d + 70); if (!b) continue; const L = N.len[e]; for (const d of [0, 1]) { const h = e * 2 + d; if (!N.good[h]) continue; const s = Math.max(Math.min(N.cut[h] + 5, L * 0.5), Math.min(L - Math.min(N.cut[h ^ 1] + 5, L * 0.5), d ? L - b.s : b.s)); N.at(h, s, S.side * N.W[e] * 0.3, T); goals.set(h, [s, Math.hypot(T[0] - to.x, T[1] - to.z) * (e === first.e ? 0.3 : 1.2)]); } } if (!goals.size) return 'goal';
  const q = S.way.seek([[a.h, a.s]], goals, to.x, to.z, 'law', 60000); if (!q || !q.ok) return 'dead'; return { legs: [], path: trace(S, q.hs, q.from, q.to, spare(S, q.hs[q.hs.length - 1], r.model.W), r) };
}
/** 道なりに、len m くらい走る道 */
export function wander(S, r, rnd = Math.random, len = 900) {
  const a = laneAt(S, r); if (!a) return 'road'; const hs = [a.h]; let L = -a.s; for (let i = 0; i < 90; i++) { const h = hs[hs.length - 1]; L += S.N.len[h >> 1]; if (L > len) break; const o = S.options(h).map(([q, w, b]) => [q, w * (Math.abs(b) < 0.55 ? 3 : 1)]); if (!o.length) break; let s = 0; for (const q of o) s += q[1]; let v = rnd() * s, b = o[0]; for (const q of o) { v -= q[1]; if (v <= 0) { b = q; break; } } hs.push(b[0]); }
  return hs.length < 2 ? 'dead' : { legs: [], path: trace(S, hs, a.s, S.N.len[hs[hs.length - 1] >> 1] * 0.5, 0, r) };
}
/** 呼んだ車を出す所: (x, z) から r0〜r1 m の、車線の上 → { x, z, yaw } か null */
export function laneAround(S, x, z, r0, r1, rnd = Math.random) { const a = rnd() * 6.283, d = r0 + rnd() * (r1 - r0), e = S.way.edgeAt(x + Math.cos(a) * d, z + Math.sin(a) * d, 0, 'law', 40); if (!e || S.N.up[e.e] || S.N.rank[e.e] === 7) return null; const f = [0, 1].filter((k) => S.N.good[e.e * 2 + k]), k = f[Math.floor(rnd() * f.length)], h = e.e * 2 + k; S.N.at(h, k ? S.N.len[e.e] - e.s : e.s, S.lanes(h).off(S.lanes(h).n - 1), T); return { x: T[0], z: T[1], yaw: Math.atan2(T[2], T[3]) }; }
