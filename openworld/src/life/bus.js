// 路線バスの運行（純ロジック）: 大通りを回るバス。近くでは街の車の 1 台として走り、遠くでは数字だけで進む
import { LINES, stopsOf, walkOf } from '../world/bus-line.js';

const REACH = 165, CRUISE = 7.4, DWELL = 9, EACH = 5;
/** 1 周の道のり。side ごとの区間の表と、停留所の位置 */
export function createLoopLine(id, R, back = false) {
  const L = LINES[id], c = back ? [...L.corners].reverse() : L.corners, W = walkOf(c), n = W.length, far = (d, e) => { const t = (e - d + 4) % 4; return t && t !== R.near; }, lane = W.map(([, , d], i) => (far(d, W[(i + 1) % n][2]) ? 0 : 1)), start = [0];
  /** j 番目の区間を作る（偶数 = まっすぐ、奇数 = 交差点の中） */
  const seg = (j) => { j = ((j % (2 * n)) + 2 * n) % (2 * n); const i = j >> 1, [a, b, d] = W[i], k = (i + 1) % n; return j % 2 ? R.cross(R.node(W[k][0], W[k][1]), d, lane[i], W[k][2], lane[k]) : R.straight(R.node(a, b), d, lane[i]); };
  for (let j = 0; j < 2 * n; j++) start.push(start[j] + seg(j).len); const len = start[2 * n], wrap = (s) => ((s % len) + len) % len, find = (s) => { s = wrap(s); let lo = 0, hi = 2 * n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (start[m] <= s) lo = m; else hi = m; } return lo; };
  const pose = (s, out) => { s = wrap(s); const j = find(s); return R.pose(seg(j), s - start[j], out); }, P = [0, 0, 0, 0];
  const stops = stopsOf(id, R, back).map((q) => { let b = 1e9, at = 0; for (let j = 0; j < 2 * n; j++) { const g = seg(j); R.pose(g, g.len / 2, P); if (Math.hypot(P[0] - q.x, P[1] - q.z) > g.len / 2 + 16) continue; for (let t = 0; t < g.len; t += 0.5) { R.pose(g, t, P); const e = Math.hypot(P[0] - q.x, P[1] - q.z); if (e < b) { b = e; at = start[j] + t; } } } return { ...q, s: at, miss: b }; }).sort((p, q) => p.s - q.s);
  return { id, back, len, n: 2 * n, start, seg, wrap, find, pose, stops };
}
export function createBuses(id, R, traffic, paint = 0) {
  const lines = [createLoopLine(id, R), createLoopLine(id, R, true)], buses = [], P = [0, 0, 0, 0], kind = LINES[id].kind; let px = 1e9, pz = 0, fresh = 0;
  const nextOf = (L, s) => { let b = 0, m = 1e9; L.stops.forEach((q, i) => { const d = L.wrap(q.s - s); if (d < m) { m = d; b = i; } }); return b; };
  for (const L of lines) for (let k = 0; k < EACH; k++) { const s = ((k + (L.back ? 0.45 : 0.1)) / EACH) * L.len; buses.push({ L, s, wait: 0, next: nextOf(L, s), car: null, x: 0, z: 0, hx: 0, hz: 1, at: null }); }
  const gap = (b) => b.L.wrap(b.L.stops[b.next].s - b.s);
  /** 街の車の列に入れる */
  function join(b) { const j = b.L.find(b.s); b.push = j; const c = traffic.join({ kind, len: 10.6, wide: 2.5, paint, path: [b.L.seg(j)], s: b.L.wrap(b.s) - b.L.start[j], v: b.wait > 0 ? 0 : 6 }, () => b.L.seg(++b.push)); if (c) b.car = c; return !!c; }
  const B = {
    lines, list: buses, gap, /** 街の車を 0 にした時は、走らせない（管理者の /traffic 0） */ off: false,
    step(dt, x, z) {
      if (Math.hypot(x - px, z - pz) > 60) fresh = 1.5; px = x; pz = z; fresh -= dt;
      for (const b of buses) {
        const c = b.car; if (c) { if (!traffic.cars.includes(c)) { b.car = null; b.at = null; continue; } const j = b.push - c.path.length + 1, m = ((j % b.L.n) + b.L.n) % b.L.n; b.s = b.L.start[m] + c.s; b.x = c.x; b.z = c.z; b.hx = c.hx; b.hz = c.hz; }
        else { b.L.pose(b.s, P); [b.x, b.z, b.hx, b.hz] = P; }
        let d = gap(b); if (d > b.L.len - 40) d -= b.L.len; if (d < -4 && b.wait <= 0) { b.next = nextOf(b.L, b.s); d = gap(b); }
        if (b.wait > 0) { b.wait -= dt; b.at = b.L.stops[b.next]; if (c) c.halt = true; if (b.wait <= 0) { b.at = null; b.next = (b.next + 1) % b.L.stops.length; if (c) { c.halt = false; c.dock = undefined; } } }
        else if (c) { c.dock = d + 1.6; if (c.v < 0.25 && Math.abs(d) < 1.8) b.wait = DWELL; }
        else { b.s = b.L.wrap(b.s + Math.min(CRUISE * dt, Math.max(0.01, d))); if (d < 0.3) b.wait = DWELL; }
        if (!c && !B.off) { const q = Math.hypot(b.x - x, b.z - z); if (q < REACH && (q > 70 || fresh > 0)) join(b); }
      }
    },
    /** 停留所 q に、つぎに来るバス { b, sec } */
    due(q, back) { const L = lines[back ? 1 : 0]; let r = null; for (const b of buses) if (b.L === L) { const m = L.wrap(q.s - b.s), k = L.stops.filter((t) => L.wrap(t.s - b.s) < m - 1).length, sec = m / CRUISE + k * DWELL * 0.9; if (!r || sec < r.sec) r = { b, sec }; } return r; },
    /** 時間を飛ばす: 次のバスを、停留所の少し手前まで進める */
    skip(q, back, before = 75) { const { b } = B.due(q, back); if (b.car) { traffic.remove(b.car); b.car = null; } b.wait = 0; b.at = null; b.s = b.L.wrap(q.s - before); b.next = nextOf(b.L, b.s); fresh = 1.5; return b; },
    /** 近い停留所 { q, back, d } */
    near(x, z, r = 3) { let o = null; lines.forEach((L) => L.stops.forEach((q) => { const d = Math.hypot(q.px - x, q.pz - z); if (d < r && (!o || d < o.d)) o = { q, back: L.back, d }; })); return o; },
    clear() { for (const b of buses) if (b.car) { traffic.remove(b.car); b.car = null; } },
  };
  return B;
}
