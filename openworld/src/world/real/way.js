// 本物の道の道案内（純ロジック）: いちばん早い道すじを探す。地図の案内線・パトカー・自動運転が使う
import { FAST, WALK_ONLY } from './net.js';

const T = [0, 0, 0, 0, 0];
/** S = createStreets の返事、high(x, z) = 地面の高さ */
export function createWay(S, { high = () => 0 } = {}) {
  const { N } = S, M = N.m * 2, G = new Float32Array(M), prev = new Int32Array(M), mark = new Uint32Array(M), done = new Uint32Array(M), hf = []; let hk = [], run = 0;
  const push = (f, k) => { let i = hk.length; hk.push(k); hf[i] = f; while (i) { const q = (i - 1) >> 1; if (hf[q] <= hf[i]) break; [hf[q], hf[i]] = [hf[i], hf[q]]; [hk[q], hk[i]] = [hk[i], hk[q]]; i = q; } };
  const pop = () => { const r = hk[0], l = hk.pop(), f = hf[hk.length]; if (hk.length) { hk[0] = l; hf[0] = f; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hk.length) break; if (c + 1 < hk.length && hf[c + 1] < hf[c]) c++; if (hf[i] <= hf[c]) break; [hf[i], hf[c]] = [hf[c], hf[i]]; [hk[i], hk[c]] = [hk[c], hk[i]]; i = c; } } return r; };
  /** 地面から y m の高さにある、いちばん近い道 { e, s, d, off }。how = 'law' 車のきまりどおり・'chase' パトカー・'foot' 歩き */
  function edgeAt(x, z, y = 0, how = 'law', far = 160) {
    const ok = (e) => (how === 'foot' ? N.rank[e] !== FAST : N.rank[e] !== WALK_ONLY && (how !== 'law' || N.good[e * 2] || N.good[e * 2 + 1])), g = high(x, z), no = new Set();
    for (let k = 0; k < 9; k++) { const q = N.nearest(x, z, (e) => ok(e) && !no.has(e) && (N.up[e] || y < 3.4), far); if (!q) break; if (!N.up[q.e]) return q; N.at(q.e * 2, q.s, 0, T); if (Math.abs(T[4] - g - y) < 3.4) return q; no.add(q.e); }
    return N.nearest(x, z, (e) => ok(e) && !N.up[e], far * 2);
  }
  const allow = (h, how) => (how === 'law' ? N.good[h] : how === 'chase' ? N.rank[h >> 1] !== WALK_ONLY : N.rank[h >> 1] !== FAST), rate = (h, how) => (how === 'foot' ? 1 : how === 'chase' ? (N.drive(h) ? 1 : 1.7) / S.SPEED[N.rank[h >> 1]] : 1 / S.SPEED[N.rank[h >> 1]]);
  /** 道すじを探す。starts = [[h, s m 目から, 余分]]、goals = Map(h → [s m 目まで, 余分])。戻り値 { hs: [道の番号…], from, to, ok 着けるか } */
  function seek(starts, goals, gx, gz, how, max = 40000) {
    run++; hk = []; const K = how === 'foot' ? 1.15 : 1.25 / S.SPEED[how === 'law' ? 5 : 6], H = (h) => Math.hypot(N.X[N.to(h)] - gx, N.Z[N.to(h)] - gz) * K, first = new Map(); let best = -1, bh = 1e9, end = -1, eg = 1e9, steps = 0;
    for (const [h, s, x = 0] of starts) { const g = goals.get(h); if (g && g[0] > s + 2) { const c = x + (g[0] - s) * rate(h, how) + g[1]; if (c < eg) { eg = c; end = h; prev[h] = -1; mark[h] = run; first.set(h, s); return { hs: [h], from: s, to: g[0], ok: true }; } } G[h] = x + (N.len[h >> 1] - s) * rate(h, how); prev[h] = -1; mark[h] = run; first.set(h, s); push(G[h] + H(h), h); }
    while (hk.length && steps++ < max) {
      const f = hf[0], h = pop(); if (f >= eg) break; if (done[h] === run) continue; done[h] = run; const v = H(h); if (v < bh) { bh = v; best = h; } const k = N.to(h), A = N.arms(k), sig = N.J[k] >= 0; let n = 0;
      for (const q of A) { if (q === (h ^ 1) || !allow(q, how)) continue; n++; const a = how === 'foot' ? 0 : Math.abs(S.turnOf(h, q)); if (how === 'law' && a > 2.75) continue; const c = G[h] + (a < 0.55 ? 0 : a < 1.9 ? 3 : 9) + (sig && how === 'law' ? 5 : 0), g = goals.get(q); if (g) { const w = c + g[0] * rate(q, how) + g[1]; if (w < eg) { eg = w; end = q; prev[q] = h; } if (first.has(q) || done[q] === run) continue; } const w = c + N.len[q >> 1] * rate(q, how); if (mark[q] === run && G[q] <= w) continue; if (goals.has(q) && end === q) continue; G[q] = w; prev[q] = h; mark[q] = run; push(w + H(q), q); }
      if (!n && how !== 'law') { const q = h ^ 1; if (allow(q, how) && mark[q] !== run) { G[q] = G[h] + 6 + N.len[q >> 1] * rate(q, how); prev[q] = h; mark[q] = run; push(G[q] + H(q), q); } }
    }
    const last = end >= 0 ? end : best; if (last < 0) return null; const hs = []; for (let h = last, i = 0; h >= 0 && i < 4000; i++) { hs.push(h); if (first.has(h) && prev[h] < 0) break; h = prev[h]; } hs.reverse(); return { hs, from: first.get(hs[0]) ?? 0, to: end >= 0 ? goals.get(end)[0] : N.len[last >> 1], ok: end >= 0 };
  }
  /** (x0, y0, z0) → (x1, y1, z1)。yaw = 今の車の向き（あれば、その向きを先に選ぶ） */
  function find(p, q, how, { yaw = null, max } = {}) {
    const a = edgeAt(p.x, p.z, p.y || 0, how), b = edgeAt(q.x, q.z, q.y || 0, how); if (!a || !b) return null; const L = N.len[a.e], M2 = N.len[b.e], st = [], go = new Map(); N.at(a.e * 2, a.s, 0, T); const f = yaw === null ? 0 : Math.sin(yaw) * T[2] + Math.cos(yaw) * T[3];
    for (const d of [0, 1]) { const h = a.e * 2 + d; if (allow(h, how)) st.push([h, d ? L - a.s : a.s, (d ? f : -f) > 0.3 ? 9 : 0]); const g = b.e * 2 + d; if (allow(g, how)) go.set(g, [d ? M2 - b.s : b.s, 0]); } return st.length && go.size ? seek(st, go, q.x, q.z, how, max) : null;
  }
  /** 道すじ → 点の並び [[x, z]…]。off = 走る側へずらす幅、whole = 交差点のまん中まで（曲がり角を 1 つの点にする） */
  function points(r, off = 0, step = 0, whole = false) { const o = [], C = (h) => (whole ? 0 : Math.min(N.cut[h], N.len[h >> 1] * 0.45)); r.hs.forEach((h, i) => { const s0 = i ? C(h) : r.from, s1 = i === r.hs.length - 1 ? r.to : N.len[h >> 1] - C(h ^ 1); if (s1 <= s0) return; if (step) { const n = Math.max(1, Math.round((s1 - s0) / step)); for (let k = i ? 0 : 1; k <= n; k++) { N.at(h, s0 + ((s1 - s0) * k) / n, off ? S.lanes(h).off(0) : 0, T); o.push([T[0], T[1]]); } } else for (const p of N.trail(h, s0, s1, 0)) o.push([p[0], p[1]]); }); return o; }
  let was = null, cx = 1e9, cz = 1e9, cn = null; const NONE = { x: 0, z: 0, sig: false };
  return {
    edgeAt, seek, find, points,
    /** 近くの、信号のある交差点（横断歩道の音に使う） */
    corner(x, z) { if (Math.hypot(x - cx, z - cz) < 4) return cn; cx = x; cz = z; cn = NONE; let m = 45; for (const e of N.around(x, z)) for (const k of [N.A[e], N.B[e]]) { if (N.J[k] < 0) continue; const d = Math.hypot(N.X[k] - x, N.Z[k] - z); if (d < m) { m = d; cn = S.node(k); } } return cn; },
    /** 地図の案内線。前に作った線から外れていなければ、通りすぎた所をけずるだけ */
    guide(m, g, car) {
      const how = car ? 'law' : 'foot'; if (was && was.how === how && Math.hypot(was.gx - g.x, was.gz - g.z) < 3) { const P = was.pts; let b = -1, best = car ? 32 : 24, run2 = 0; for (let i = was.i; i < P.length - 1 && run2 < 260; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(1, ((m.x - ax) * dx + (m.z - az) * dz) / l / l)), d = Math.hypot(m.x - ax - dx * t, m.z - az - dz * t); if (d < best) { best = d; b = i; } run2 += l; } if (b >= 0) { was.i = b; return [[m.x, m.z], ...P.slice(b + 1), [g.x, g.z]]; } }
      const r = find(m, g, how, { yaw: car ? m.yaw : null, max: 60000 }); if (!r) { was = null; return [[m.x, m.z], [g.x, g.z]]; } const pts = points(r, 0, 0, true); was = { how, gx: g.x, gz: g.z, pts, i: 0 }; return [[m.x, m.z], ...pts, [g.x, g.z]];
    },
    /** パトカーの道: 12 m ごとの点 [{ x, z }]（車線の上） */
    chase(u, me) { const r = find(u, me, 'chase', { yaw: u.yaw, max: 1500 }); return r ? points(r, 1, 12).map(([x, z]) => ({ x, z })) : []; },
    /** パトカーを出す所。追っている相手と同じ高さの道 */
    post(me, rnd = Math.random) { const a = rnd() * 6.283, r = 95 + rnd() * 55, x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r, q = edgeAt(x, z, me.y > 3.4 ? high(me.x, me.z) + me.y - high(x, z) : 0, 'chase', 70); if (!q || N.rank[q.e] < 2 || !!N.up[q.e] !== me.y > 3.4 && me.y > 3.4) return null; const h = q.e * 2, s = Math.max(1, Math.min(N.len[q.e] - 1, q.s)); N.at(h, s, 0, T); const e = N.drive(h) && N.drive(h + 1) ? ((me.x - T[0]) * T[2] + (me.z - T[1]) * T[3] > 0 ? 0 : 1) : N.drive(h) ? 0 : 1; N.at(h + e, e ? N.len[q.e] - s : s, S.lanes(h + e).off(0), T); return { x: T[0], z: T[1], y: N.up[q.e] ? Math.max(0, T[4] - high(T[0], T[1])) : 0, yaw: Math.atan2(T[2], T[3]) }; },
  };
}
