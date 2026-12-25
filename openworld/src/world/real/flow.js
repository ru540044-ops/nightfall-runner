// 本物の道を走る車の決まり（純ロジック）: 車線・曲がり方・信号・ゆずり合い。life/traffic.js が、マス目の道のかわりに使う
import { signalState } from '../../life/signals.js';
import { FAST, WALK_ONLY, lanesOf } from './net.js';

const rot = (v) => v - Math.round(v / 6.283185) * 6.283185, LIKE = [0, 0.12, 0.8, 1.7, 2.7, 3.4, 3.4, 2.6], SPOT = [0, 0.05, 0.22, 0.5, 0.85, 1, 1, 0.4];
/** 格ごとの速さ [m/s] */
const PACE = { jp: [3, 4.5, 7, 10.5, 12.5, 14, 15, 19], us: [3, 5, 8.5, 11, 12.5, 13.5, 15, 22] };
/** N = readNet の表、high(x, z) = 地面の高さ */
export function createStreets(N, { us = false, high = () => 0 } = {}) {
  const SPEED = PACE[us ? 'us' : 'jp'], near = us ? 1 : 3, nodes = new Map(), segs = new Map(), rnd = Math.random;
  /** 交差点。信号のある所は、大きな交差点ごとに同じ番号 a を持つ */
  const node = (k) => { let q = nodes.get(k); if (!q) { const j = N.J[k]; nodes.set(k, (q = { id: k, k: 'n' + k, x: N.X[k], z: N.Z[k], sig: j >= 0, a: j, b: j * 7 + 3, all: N.all.has(j), arms: N.arms(k) })); } return q; };
  const keep = (key, make) => { let g = segs.get(key); if (!g) { if (segs.size > 1500) segs.delete(segs.keys().next().value); segs.set(key, (g = make())); } return g; };
  const measure = (pts) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return at; };
  /** 道 h の車線 k の、交差点の手前までの部分 */
  const line = (h, k) => keep(h * 16 + k, () => { const e = h >> 1, L = N.len[e], a = N.cut[h], b = N.cut[h ^ 1], pts = N.trail(h, a, Math.max(a + 0.2, L - b), lanesOf(N, h, us).off(k)), at = measure(pts), end = h ^ 1; return { t: 'line', pts, at, len: Math.max(0.2, at[at.length - 1]), h, k, w: N.rank[e], node: node(N.to(h)), inner: !!N.inner[e], axis: N.axis[end], stop: !!N.stop[end], hi: !!N.up[e] }; });
  const tip = (g, last) => { const p = g.pts, i = last ? p.length - 1 : 0, j = last ? Math.max(0, i - 1) : Math.min(p.length - 1, 1), l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) || 1, s = last ? 1 : -1; return [p[i][0], p[i][1], ((p[i][0] - p[j][0]) / l) * s, ((p[i][1] - p[j][1]) / l) * s, p[i][2]]; };
  /** 交差点の中: 車線 (h, k) の終わりから、車線 (q, r) の始まりへ */
  const cross = (h, k, q, r) => keep(`${h},${k},${q},${r}`, () => {
    const A = line(h, k), B = line(q, r), a = tip(A, true), b = tip(B, false), L = Math.hypot(b[0] - a[0], b[1] - a[1]), turnBy = Math.atan2(a[2] * b[3] - a[3] * b[2], a[2] * b[2] + a[3] * b[3]), f = L * (Math.abs(turnBy) > 0.6 ? 0.39 : 0.33), n = L < 0.5 ? 1 : Math.abs(turnBy) > 0.25 || L > 8 ? 10 : 4, pts = [], u = Number.isNaN(a[4]) && Number.isNaN(b[4]) ? null : [Number.isNaN(a[4]) ? high(a[0], a[1]) : a[4], Number.isNaN(b[4]) ? high(b[0], b[1]) : b[4]];
    for (let i = 0; i <= n; i++) { const t = i / n, o = 1 - t, c = [o * o * o, 3 * o * o * t, 3 * o * t * t, t * t * t]; pts.push([c[0] * a[0] + c[1] * (a[0] + a[2] * f) + c[2] * (b[0] - b[2] * f) + c[3] * b[0], c[0] * a[1] + c[1] * (a[1] + a[3] * f) + c[2] * (b[1] - b[3] * f) + c[3] * b[1], u ? u[0] + (u[1] - u[0]) * t : NaN]); }
    const at = measure(pts), w = Math.abs(turnBy); return { t: 'curve', pts, at, len: Math.max(0.05, at[n]), h, q, k, k2: r, node: A.node, out: q, w: N.rank[q >> 1], turn: w < 0.5 ? 0 : w > 2.7 ? 2 : turnBy > 0 ? 1 : 3, vt: w < 0.12 ? 0 : Math.max(2.4, Math.min(30, Math.sqrt(2.6 * (at[n] / w)))), hi: A.hi || B.hi };
  });
  const seek = (g, s) => { const A = g.at; let lo = 0, hi = A.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= s) lo = m; else hi = m; } return lo; };
  const spot = (g, s, o) => { const i = seek(g, s), a = g.pts[i], b = g.pts[i + 1] || a, w = g.at[i + 1] - g.at[i] || 1, t = Math.max(0, Math.min(1, (s - g.at[i]) / w)); o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = b[0] - a[0]; o[3] = b[1] - a[1]; o[4] = a[2] + (b[2] - a[2]) * t; return o; }, U = [0, 0, 0, 0, 0], V = [0, 0, 0, 0, 0];
  /** 区間の s m の所 → out = [x, z, 向き x, 向き z, 地面からの高さ, 橋の坂] */
  function pose(g, s, out) { s = Math.max(0, Math.min(g.len, s)); spot(g, Math.max(0, s - 1.1), U); spot(g, Math.min(g.len, s + 1.1), V); let x = V[0] - U[0], z = V[1] - U[1], l = Math.hypot(x, z); spot(g, s, out); if (l < 0.05) { x = out[2]; z = out[3]; l = Math.hypot(x, z) || 1; } out[2] = x / l; out[3] = z / l; const up = g.hi && !Number.isNaN(out[4]); out[5] = up && !Number.isNaN(U[4] + V[4]) ? (V[4] - U[4]) / Math.max(0.5, Math.hypot(V[0] - U[0], V[1] - U[1])) : 0; out[4] = up ? Math.max(0, out[4] - high(out[0], out[1])) : 0; return out; }
  const turnOf = (h, q) => { const a = N.ang[h ^ 1] + Math.PI; return rot(N.ang[q] - a); };
  /** 道 h の終わりから行ける先 [[次の道, 重み, 曲がる角]…]。big = 長い車 */
  function options(h, big = false) {
    const k = N.to(h), fast = N.rank[h >> 1] === FAST, out = [], bad = []; for (const q of N.arms(k)) { if (q === (h ^ 1) || !N.drive(q)) continue; const e = q >> 1, a = turnOf(h, q), b = Math.abs(a), r = N.rank[e]; if (b > 2.75) continue; let w = LIKE[r] * (b < 0.55 ? 5 : b < 1.9 ? 1.5 : 0.4); if (N.link[e]) w *= fast ? 0.35 : 0.3; if (r === FAST && !fast && !N.link[h >> 1]) w *= 0.25; if (big && (r < 3 || b > 1.9)) w *= 0.02; (N.good[q] ? out : bad).push([q, w, a]); } return out.length ? out : bad;
  }
  /** 次の区間 */
  function next(c, g) {
    if (g.t === 'curve') return line(g.q, g.k2); let o = options(g.h, c.len > 8); if (!o.length) return null; const n = lanesOf(N, g.h, us).n; if (n > 1 && o.length > 1) { const q = o.filter(([, , a]) => { const t = Math.abs(a) < 0.55 ? 0 : a > 0 ? 1 : 3; return !t || (t === near ? g.k === n - 1 : g.k === 0); }); if (q.length) o = q; }
    let s = 0; for (const q of o) s += q[1]; let r = rnd() * s, b = o[0]; for (const q of o) { r -= q[1]; if (r <= 0) { b = q; break; } } return cross(g.h, g.k, b[0], laneFor(g.h, g.k, b[0], b[2]));
  }
  /** 曲がった先の車線 */
  function laneFor(h, k, q, a) { const n = lanesOf(N, h, us).n, m = lanesOf(N, q, us).n; if (Math.abs(a) > 0.55) return (a > 0 ? 1 : 3) === near ? m - 1 : 0; return n === m ? k : m > n ? Math.min(m - 1, Math.round((k * (m - 1)) / Math.max(1, n - 1)) || (k === 0 && n === 1 ? Math.floor(rnd() * m) : 0)) : Math.floor((k * m) / n); }
  /** 車を出す所。kind = [車種, 多さ, 長さ] */
  function start(px, pz, r, kind) {
    const a = rnd() * 6.283185, L = N.around(px + Math.cos(a) * r, pz + Math.sin(a) * r); if (!L.length) return null; const e = L[Math.floor(rnd() * L.length)], w = N.rank[e]; if (w === WALK_ONLY || rnd() > SPOT[w] || N.len[e] < 12 || (kind[2] > 7 && w < 3) || (kind[2] > 5 && w < 2)) return null; const h = e * 2 + (N.way[e] ? N.way[e] - 1 : rnd() < 0.5 ? 1 : 0); if (!N.good[h]) return null; const g = line(h, Math.floor(rnd() * lanesOf(N, h, us).n)); return { g, s: rnd() * g.len * 0.7 };
  }
  const rest = (o) => o.path[0].len - o.s;
  /** この交差点に入ってよいか。gap = 停止線まで。env = { cars, seen, time, held } */
  function may(c, g, turn, gap, blocked, { cars, seen, time, held }) {
    const n = g.node, far = turn.turn !== 0 && turn.turn !== near; if (g.inner) return !(turn.turn && gap < 6 && blocked(n, turn.out)); if (n.arms.length < 3 && !g.stop) return true;
    if (n.sig) {
      const s = signalState(n.a, n.b, time, n.all)[g.axis ? 'h' : 'v']; if (s === 'y') return gap < (c.v * c.v) / 7; if (s === 'a') return far; if (s !== 'g') return false; if (turn.turn && blocked(n, turn.out)) return false; if (!far) return true;
      const a = tip(g, true); for (const o of cars) { if (o === c || o.v < 0.5) continue; const q = o.path[0]; if (!q.node || (o.hx * a[2] + o.hz * a[3]) > -0.6 || Math.abs(o.x - n.x) > 60 || Math.abs(o.z - n.z) > 60) continue; if (q.t === 'line' ? q.node.a === n.a && rest(o) < 34 && !(o.path[1]?.turn === turn.turn) : q.node.a === n.a && q.turn === 0 && o.s < q.len * 0.6) return false; } return !(gap < 12 && coming(c, n, a, seen));
    }
    const mine = N.rank[g.h >> 1] - (N.link[g.h >> 1] ? 0.5 : 0); let most = 0, ins = 0; for (const q of n.arms) { if (q === (g.h ^ 1) || !N.drive(q ^ 1)) continue; ins++; most = Math.max(most, N.rank[q >> 1] - (N.link[q >> 1] ? 0.5 : 0)); } if (!ins) return true; if (gap > 14) return true; if (turn.turn && blocked(n, turn.out)) return false; if (mine > most) return !(far && gap < 8 && coming(c, n, tip(g, true), seen));
    if (most > mine) { const a = tip(g, true); for (const o of cars) { if (o === c || o.v < 1) continue; const q = o.path[0]; if (q.t === 'line' && q.node === n && q.h !== g.h && N.rank[q.h >> 1] > mine && rest(o) < 6 + o.v * 2.2) return false; } for (const o of seen) { if (!o.o || o.o === c.o) continue; const v = Math.hypot(o.vx, o.vz); if (v < 1) continue; const dx = n.x - o.x, dz = n.z - o.z, f = (dx * o.vx + dz * o.vz) / v; if (f > -5 && f < 10 + v * 3 && Math.abs(dx * o.vz - dz * o.vx) / v < 8 && (o.vx * a[2] + o.vz * a[3]) / v < 0.75) return false; } if (N.link[g.h >> 1] && !turn.turn) return true; }
    const h = held.get(n.k); if (h && h.id !== c.id && time - h.t < 7) return false; if (gap < 9 && !(c.front < gap)) held.set(n.k, { id: c.id, t: time }); return true;
  }
  /** 向かいから、プレイヤーの車が来ているか */
  const coming = (c, n, a, seen) => { for (const o of seen) { if (!o.o || o.o === c.o) continue; const v = Math.hypot(o.vx, o.vz); if (v < 2 || (o.vx * a[2] + o.vz * a[3]) / v > -0.7) continue; const f = ((n.x - o.x) * o.vx + (n.z - o.z) * o.vz) / v; if (f > -4 && f < 10 + v * 3) return true; } return false; };
  return { real: true, us, side: us ? -1 : 1, near, SPEED, N, pose, node, line, cross, options, laneFor, turnOf, lanes: (h) => lanesOf(N, h, us), tip, flow: { next, start, may } };
}

