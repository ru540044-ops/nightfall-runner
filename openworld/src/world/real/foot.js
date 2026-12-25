// 本物の街を歩く人の道すじ（純ロジック）: 歩道・曲がり角・横断歩道・どちらへも渡れる交差点。life/crowd.js が、マス目の道のかわりに使う
import { signalState } from '../../life/signals.js';
import { FAST } from './net.js';

const T = [0, 0, 0, 0, 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), BUSY = [1, 0.4, 0.55, 0.9, 1, 1, 0.9, 0];
/** streets = createStreets の返事、kind(x, z) = 足もとの種類（2 = 歩道） */
export function createFoot(streets, { kind = () => 2 } = {}) {
  const { N } = streets, rnd = Math.random, arms = new Map(), scr = new Map();
  /** 進む向きから見た、左（g = 1）か右（-1）の歩く線の遠さ。0 = 歩けない */
  const beside = (h, g) => N.side[(h & ~1) + (((h & 1) === 0) === (g > 0) ? 0 : 1)];
  /** 交差点から出る、地面の道（向きの順 = 右回り）。角 i は、道 i の右がわと、道 i + 1 の左がわの間 */
  const armsAt = (k) => { let a = arms.get(k); if (!a) { a = Array.from(N.arms(k)).filter((h) => !N.up[h >> 1] && N.rank[h >> 1] !== FAST); if (arms.size > 4000) arms.clear(); arms.set(k, a); } return a; };
  /** 角 i の点。jx = 歩く線のずれ [m] */
  function corner(k, i, jx) {
    const A = armsAt(k), n = A.length, a = A[i], b = A[(i + 1) % n], ra = beside(a, -1), lb = beside(b, 1), x = N.X[k], z = N.Z[k]; N.at(a, Math.min(7, N.len[a >> 1] * 0.6), 0, T); const ta = Math.atan2(T[1] - z, T[0] - x); N.at(b, Math.min(7, N.len[b >> 1] * 0.6), 0, T); const tb = Math.atan2(T[1] - z, T[0] - x), p = (ra || lb) + jx, q = (lb || ra) + jx, ax = Math.cos(ta), az = Math.sin(ta); if (n === 1) return [x - ax * 0.8, z - az * 0.8, 0, 0];
    let f = tb - ta; if (f <= 1e-3) f += 6.283185; const s = Math.sin(f); if (Math.abs(s) < 0.3) { if (f > 5.5 || f < 0.8) { const t = 9; return [x + ax * t - az * p, z + az * t + ax * p, t, t]; } const bx = Math.cos(tb), bz = Math.sin(tb); return [x + (-az * p + bz * q) / 2, z + (ax * p - bx * q) / 2, 0, 0]; }
    const t = clamp((q + p * Math.cos(f)) / s, -14, 16), u = clamp((p + q * Math.cos(f)) / s, -14, 16); return [x + ax * t - az * p, z + az * t + ax * p, t, u];
  }
  /** 角 i から、歩いて行ける所が横断歩道のほかにあるか */
  const open = (k, i) => { const A = armsAt(k); return beside(A[i], -1) > 0 || beside(A[(i + 1) % A.length], 1) > 0; };
  /** 道 h の、g がわを歩く道すじ → [x, z, …]。次の角の手前まで */
  function along(h, g, jx, s0, s1) { const pts = N.trail(h, s0, Math.max(s0 + 0.1, s1), (beside(h, g) + jx) * g), o = []; for (const p of pts) o.push(p[0], p[1]); return o; }
  /** どちらへも渡れる交差点の、人が待つ所 */
  function pads(n) { let L = scr.get(n.a); if (L) return L; L = []; const P = []; for (let k = 0; k < N.n; k++) if (N.J[k] === n.a) P.push(k); const cx = P.reduce((s, k) => s + N.X[k], 0) / P.length, cz = P.reduce((s, k) => s + N.Z[k], 0) / P.length; let seen = 0; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283185, c = Math.cos(a), s = Math.sin(a); for (let r = 9; r < 40; r += 0.5) { const q = kind(cx + c * r, cz + s * r); if (q < 0) break; seen++; if (q === 2 && kind(cx + c * (r + 1.6), cz + s * (r + 1.6)) === 2) { L.push([cx + c * (r + 0.4), cz + s * (r + 0.4), c, s]); break; } } } if (L.length < 4) return seen > 100 ? (scr.set(n.a, []), []) : []; scr.set(n.a, L); return L; }
  /** 人 p の次の動き。p.at = { k 交差点, i 角 } */
  function go(p) {
    const { k, i } = p.at, A = armsAt(k), n = A.length, node = streets.node(k), o = [], jx = p.j * 0.45; p.trail = null; p.on = 0; p.hold = 0; if (!n) { p.state = 'stay'; p.still = 'idle'; p.hold = 60; return; }
    if (node.all && !p.crossed) { const L = pads(node); if (L.length > 3 && rnd() < 0.75) { let b = 0, m = 1e9; L.forEach((q, e) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < m) { m = d; b = e; } }); if (m < 45) { let e = b; for (let t = 0; t < 9; t++) { e = Math.floor(rnd() * L.length); if (Math.hypot(L[e][0] - L[b][0], L[e][1] - L[b][1]) > 13) break; } const w = rnd() * 3.4, v = (rnd() - 0.5) * 5, F = L[b], G = L[e]; p.state = 'walk'; p.trail = []; p.tx = F[0] + F[2] * w - F[3] * v; p.tz = F[1] + F[3] * w + F[2] * v; p.then = { t: 'cross', sig: 'all', node, x: G[0] + G[2] * 1.5 - G[3] * v * 0.6, z: G[1] + G[3] * 1.5 + G[2] * v * 0.6, arm: -1, k, i: far(k, G[0], G[1]) }; p.leg = { t: 'along', n: node }; return; } } }
    const add = (w, f) => o.push([w, f]), one = (h, g) => { if (beside(h, g) > 0) add((h ^ 1) === p.from ? 0.06 : 1 + BUSY[N.rank[h >> 1]] * 2, () => walk(p, k, h, g, jx)); };
    one(A[i], -1); one(A[(i + 1) % n], 1);
    if (n > 1) for (const [h, g, to] of [[A[i], -1, (i + n - 1) % n], [A[(i + 1) % n], 1, (i + 1) % n]]) { const e = h >> 1, r = N.rank[e], z = N.zebra[h]; if (N.inner[e] || !open(k, to) || (r > 3 && !z && !(node.sig && N.stop[h])) || (h ^ 1) === -1) continue; add(p.crossed ? 0.1 : r === 0 ? 0.6 : z ? 1.1 : 0.4, () => over(p, k, i, h, g, to, jx, node)); }
    if (!o.length) { p.state = 'stay'; p.still = rnd() < 0.5 ? 'phone' : 'idle'; p.hold = 30; return; } let s = 0; for (const q of o) s += q[0]; let r = rnd() * s, b = o[0]; for (const q of o) { r -= q[0]; if (r <= 0) { b = q; break; } } b[1]();
  }
  /** (x, z) にいちばん近い角の番号 */
  const far = (k, x, z) => { const A = armsAt(k); let b = 0, m = 1e9; for (let i = 0; i < A.length; i++) { const c = corner(k, i, 0), d = Math.hypot(c[0] - x, c[1] - z); if (d < m) { m = d; b = i; } } return b; };
  /** 道 h にそって、次の交差点の角まで */
  function walk(p, k, h, g, jx, from = null) {
    const m = N.to(h), B = armsAt(m), r = B.indexOf(h ^ 1), L = N.len[h >> 1], A = armsAt(k), i0 = g < 0 ? A.indexOf(h) : (A.indexOf(h) + A.length - 1) % A.length, c0 = corner(k, i0, jx), j = g > 0 ? r : (r + B.length - 1) % B.length, c1 = corner(m, j, jx), s0 = from ?? clamp(g < 0 ? c0[2] : c0[3], 0, L * 0.45), s1 = L - clamp(g > 0 ? c1[2] : c1[3], 0, L * 0.45); p.trail = along(h, g, jx, s0, s1); p.trail.push(c1[0], c1[1]); p.crossed = false; p.from = h; p.at = { k: m, i: j }; p.leg = { t: 'along', n: streets.node(m) }; p.state = 'walk'; p.then = null; p.tx = p.trail.shift(); p.tz = p.trail.shift();
  }
  /** 横断歩道を渡る: まず渡り口まで歩いて、信号を待つ */
  function over(p, k, i, h, g, to, jx, node) {
    const e = h >> 1, L = N.len[e], z = N.zebra[h], s = clamp(z || N.cut[h] - 0.6, 0.5, L * 0.6) + jx * 1.4, w = N.W[e] / 2, a = Math.max(beside(h, g), w * 0.9 + 0.3), b = Math.max(beside(h, -g), w * 0.9 + 0.3); N.at(h, s, Math.max(a, w + 0.5) * g, T); const x0 = T[0], z0 = T[1]; N.at(h, s, -Math.max(b, w + 0.5) * g, T); p.state = 'walk'; p.trail = []; p.tx = x0; p.tz = z0; p.leg = { t: 'along', n: node }; p.then = { t: 'cross', sig: node.sig && (N.stop[h] || z) ? (N.axis[h] ? 'pv' : 'ph') : '', node, arm: h, x: T[0], z: T[1], k, i: to };
  }
  return {
    armsAt, corner, beside, pads, go,
    /** 目あての点に着いた時。true = 続きがある（まだ go を呼ばなくてよい） */
    reach(p) { if (p.trail?.length) { p.tx = p.trail.shift(); p.tz = p.trail.shift(); return true; } const q = p.then; if (!q) return false; p.then = null; if (p.on) { p.on = 0; } p.state = 'wait'; p.hold = 0; p.tx = q.x; p.tz = q.z; p.leg = { t: 'cross', n: q.node, arm: q.arm, sig: q.sig }; p.at = { k: q.k, i: q.i }; p.crossed = true; p.from = -1; return true; },
    /** 渡ってよいか */
    ok(p, time, cars) { const q = p.leg, n = q.n; if (q.sig) { const s = signalState(n.a, n.b, time, n.all); return s[q.sig] === 'g'; } return !cars.some((c) => { if (c.v < 1 || c.y > 3) return false; const dx = (p.x + p.tx) / 2 - c.x, dz = (p.z + p.tz) / 2 - c.z, f = dx * c.hx + dz * c.hz; return f > -3 && f < 6 + c.v * 2.4 && Math.abs(dx * c.hz - dz * c.hx) < 7; }); },
    /** 人を出す所 → { x, z, set(p) }。無ければ null */
    start(px, pz, r) {
      const a = rnd() * 6.283185, L = N.around(px + Math.cos(a) * r, pz + Math.sin(a) * r); if (!L.length) return null; const e = L[Math.floor(rnd() * L.length)]; if (N.up[e] || rnd() > BUSY[N.rank[e]] || N.len[e] < 4) return null; const h = e * 2 + (rnd() < 0.5 ? 1 : 0), g = rnd() < 0.5 ? 1 : -1, d = beside(h, g); if (!d) return null; const j = rnd() * 2 - 1, c0 = N.cut[h], c1 = N.cut[h ^ 1], s = c0 + rnd() * Math.max(0.5, N.len[e] - c0 - c1); N.at(h, s, (d + j * 0.45) * g, T); return { x: T[0], z: T[1], j, set: (p) => walk(p, N.from(h), h, g, j * 0.45, Math.min(s + 1, N.len[e] * 0.95)) };
    },
    /** 道から外れた人を、近くの歩道へもどす */
    join(p) { const q = N.nearest(p.x, p.z, (e) => !N.up[e] && N.rank[e] !== FAST && (N.side[e * 2] > 0 || N.side[e * 2 + 1] > 0), 140); if (!q) { p.state = 'stay'; p.still = 'idle'; p.hold = 20; p.trail = p.then = null; return; } const d = rnd() < 0.5 ? 0 : 1, h = q.e * 2 + d, want = (q.off > 0) === (d === 0) ? 1 : -1, g = beside(h, want) ? want : -want, s = d ? N.len[q.e] - q.s : q.s; p.on = 0; walk(p, N.from(h), h, g, p.j * 0.45, clamp(s, 0, N.len[q.e] * 0.95)); },
    /** どちらへも渡れる交差点が近くにあるか（人を多く出す） */ near: (x, z) => { for (const [, L] of scr) if (L.length && Math.hypot(L[0][0] - x, L[0][1] - z) < 90) return true; return false; },
  };
}
