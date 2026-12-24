// 自動運転の道すじを決める（純ロジック）: 行き先・充電の場所への入り方・場所から出る道・道なり
import { DX, DZ } from '../life/roads.js';
import { edgeNear, facing, goalsAt, laneOf, search, trace, turnIn, finish } from '../life/navi.js';
import { pullOut } from '../life/pull-out.js';

const PACE = 1.3;
/** 車が、充電の場所に入っているか */
export const bayAt = (stations, r, d = 1.7) => { for (const s of stations) if (Math.abs(s.x - r.x) + Math.abs(s.z - r.z) < 60) for (const b of s.bays) if (Math.hypot(b.x - r.x, b.z - r.z) < d) return b; return null; };
/** 空いている、入りやすい場所。busy(b) = ふさがっているか */
export const freeBay = (s, busy) => s.bays.filter((b) => b.auto && !busy(b))[0] || null;
/** その車が、充電の場所で止まる点。長い車は、充電器に当たらないように手前 */
export const slot = (b, m) => { const k = Math.max(0, m.L / 2 - 2.35); return [b.x - Math.sin(b.yaw) * k, b.z - Math.cos(b.yaw) * k]; };
/** 場所のある側の車線を走る向きと、道のとちゅうの曲がり始め */
function gate(R, b) {
  const e = edgeNear(R, b.x - Math.sin(b.yaw) * (b.back + b.deep), b.z - Math.cos(b.yaw) * (b.back + b.deep)), w = e.n.arm[e.d], ix = Math.sin(b.yaw), iz = Math.cos(b.yaw), d = [e.d, e.d + 2].find((q) => (DZ[q] * ix - DX[q] * iz) * R.side > 0.5), t = turnIn(R, b, d, w), f = facing(R, edgeNear(R, ...t.at), d); return { d, w, t, goal: { ...f, cost: 0 } };
}
/** 走り始め { s 車線, legs 先にする動き, head 車線に乗るまでの点 }: 充電の場所からはうしろへ出る。道の外・逆向き・行き止まり（not）からは、動き方を探す */
export function startOf(R, r, stations, hit, not = null) {
  const b = bayAt(stations, r); if (b && Math.cos(b.yaw - r.yaw) > 0.8) { const g = gate(R, b), P = []; for (const p of [...g.t.pts].reverse()) P.push(p[0], p[1], 1.7); P.push(g.t.at[0], g.t.at[1], 1.7); for (let k = 1; k <= 3; k++) P.push(g.t.at[0] - DX[g.d] * k, g.t.at[1] - DZ[g.d] * k, 1.7); return { s: { ...g.goal, along: Math.max(0.5, g.goal.along - 3) }, legs: [{ path: finish(P), back: true }], head: null }; }
  const s = not ? null : laneOf(R, r.x, r.z, r.yaw), on = s && Math.cos(r.yaw - Math.atan2(DX[s.d], DZ[s.d])) > 0.93 && [0, 1].some((k) => { const p = R.point(s.n, s.d, k, s.along); return Math.hypot(p[0] - r.x, p[1] - r.z) < 1.3; }); if (on) return { s, legs: [], head: null }; const q = pullOut(R, r, hit, { not }); return q && { ...q, s: { ...q.s, along: q.s.along + 3.5 } };
}
/** 道の端に寄せて止まる幅 */
const aside = (R, w, W) => { const L = R.lanes(w); return Math.max(0, R.HALF[w] - W - 0.4 - L[L.length - 1] - (R.us && w < 3 ? 9 : 0)); };
/** 道の始まりを決めて、f(始まり) で先を作る。先が行き止まりなら、向きを変えてもう一度 */
function plan(R, r, stations, hit, f) { const a = startOf(R, r, stations, hit); if (!a) return 'road'; const q = f(a); if (typeof q === 'object' || q !== 'dead') return q; const b = startOf(R, r, [], hit, a.s); return b ? f(b) : 'dead'; }
/** 行き先 to = { x, z } か { bay } までの道 { path, legs } か、理由の文字。hit(x, z, yaw) = 車を置くと当たるか */
export const planTo = (R, r, stations, to, hit) => plan(R, r, stations, hit, (a) => {
  let goals, tail = null; if (to.bay) { const g = gate(R, to.bay); goals = [g.goal]; const e = slot(to.bay, r.model), k = Math.hypot(e[0] - to.bay.x, e[1] - to.bay.z); tail = [...g.t.pts.filter((p) => Math.hypot(p[0] - to.bay.x, p[1] - to.bay.z) > k + 0.3), e]; } else goals = goalsAt(R, to.x, to.z); if (!goals.length) return 'goal';
  const q = search(R, a.s, goals); if (!q) return 'dead'; return { legs: a.legs, path: trace(R, q.dirs, q.goal, { pace: PACE, from: a.s.along, head: a.head, tail, shift: tail ? 0 : aside(R, q.goal.n.arm[q.goal.d], r.model.W) }) };
});
/** 道なりに、len m くらい走る道 */
export const wander = (R, r, stations, rnd, hit, len = 900) => plan(R, r, stations, hit, (a) => {
  const dirs = [{ n: a.s.n, d: a.s.d }]; let L = -a.s.along; for (let k = 0; k < 90; k++) { const c = dirs[dirs.length - 1], m = R.to(c.n, c.d), o = R.options(m, c.d).filter(([d]) => R.options(R.to(m, d), d).length); L += c.d % 2 ? R.CZ : R.CX; if (!o.length || L > len) break; let s = 0; for (const [d, w] of o) s += w * (d === c.d ? 4 : 1); let q = rnd() * s, pick = o[0][0]; for (const [d, w] of o) { q -= w * (d === c.d ? 4 : 1); if (q <= 0) { pick = d; break; } } dirs.push({ n: m, d: pick }); }
  const c = dirs[dirs.length - 1]; if (dirs.length < 2) return 'dead'; return { legs: a.legs, path: trace(R, dirs, { ...c, along: (c.d % 2 ? R.CZ : R.CX) * 0.5 }, { pace: PACE, from: a.s.along, head: a.head }) };
});
