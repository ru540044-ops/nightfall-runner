// 環状線の電車（純ロジック）。輪になった線路の上を、2 つの向きに走り、駅で止まる
export const TRACK = 2.1, CARS = 6, GAP = 20.1;
/** ring = { W, E, N, S 線路のまん中の座標, cw, ce, cn, cs 角のまん中 } → 線路の点の表 */
export function createLoop({ W, E, N, S, cw, ce, cn, cs }, off) {
  const raw = [], arc = (cx, cz, rx, rz, t0) => { for (let k = 0; k <= 24; k++) { const t = t0 + (k / 24) * (Math.PI / 2); raw.push([cx + Math.cos(t) * rx, cz + Math.sin(t) * rz]); } };
  arc(ce, cn, E - ce, cn - N, -Math.PI / 2); arc(ce, cs, E - ce, S - cs, 0); arc(cw, cs, cw - W, S - cs, Math.PI / 2); arc(cw, cn, cw - W, cn - N, Math.PI);
  const n = raw.length, pts = raw.map((p, i) => { const a = raw[(i + n - 1) % n], b = raw[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0] + (dz / l) * off, p[1] - (dx / l) * off]; }), at = [0]; for (let i = 0; i < n; i++) at.push(at[i] + Math.hypot(pts[(i + 1) % n][0] - pts[i][0], pts[(i + 1) % n][1] - pts[i][1]));
  const len = at[n], pose = (s, out) => { s = ((s % len) + len) % len; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; } const a = pts[lo], b = pts[(lo + 1) % n], w = at[lo + 1] - at[lo] || 1, t = (s - at[lo]) / w; out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = (b[0] - a[0]) / w; out[3] = (b[1] - a[1]) / w; return out; };
  /** (x, z) にいちばん近い線路の位置 */
  const find = (x, z) => { let best = 1e9, s = 0; const o = [0, 0, 0, 0]; for (let q = 0; q < len; q += 2) { pose(q, o); const d = (o[0] - x) ** 2 + (o[1] - z) ** 2; if (d < best) { best = d; s = q; } } return s; }; return { len, pose, find };
}
/** more = ほかの路線 [{ ring, stations, each 向きごとの本数, top 速さ }] */
export function createRail(ring, stations, { each = 3, top = 19, y = 0, more = [] } = {}) {
  const trains = [], P = [0, 0, 0, 0], loops = []; for (const q of [{ ring, stations, each, top }, ...more]) for (const w of [0, 1]) line(q, createLoop(q.ring, w ? -TRACK : TRACK), w);
  function line({ stations, each, top }, L, w) { loops.push(L); const stops = stations.map(([x, z, name]) => { const s = L.find(x, z), o = L.pose(s, [0, 0, 0, 0]); return { s, name, x, z, along: Math.abs(o[2]) > Math.abs(o[3]) }; }); for (let k = 0; k < each; k++) trains.push({ way: w ? -1 : 1, L, stops, top, s: ((k + w * 0.4) / each) * L.len, v: top * 0.7, wait: 0, last: -1, cars: Array.from({ length: CARS }, (_, i) => ({ kind: i === 0 || i === CARS - 1 ? 'train' : 'coach', x: 0, y, z: 0, yaw: 0, color: 0xffffff, lights: 0, brake: 0, turn: 0, roll: 0, steer: 0 })) }); }
  const mid = ((CARS - 1) / 2) * GAP;
  function step(dt) {
    for (const t of trains) {
      if (t.wait > 0) { t.wait -= dt; t.v = 0; } else {
        let gap = 1e9, who = -1; t.stops.forEach((q, i) => { if (i === t.last) return; const d = (((q.s - (t.s - t.way * mid)) * t.way) % t.L.len + t.L.len) % t.L.len; if (d < gap) { gap = d; who = i; } });
        for (const o of trains) if (o !== t && o.way === t.way && o.L === t.L) { const d = ((o.s - t.s) * t.way % t.L.len + t.L.len) % t.L.len - CARS * GAP - 40; if (d > 0 && d < gap) { gap = d; who = -1; } }
        const lim = Math.min(t.top, Math.sqrt(Math.max(0, 2 * 0.9 * gap)) + 0.15); t.v += Math.max(-1.6 * dt, Math.min(0.9 * dt, lim - t.v)); t.s = (t.s + t.way * t.v * dt + t.L.len) % t.L.len; if (gap < 0.5 && who >= 0) { t.wait = 22; t.last = who; t.v = 0; } if (t.last >= 0 && t.wait <= 0) { const d = (((t.s - t.way * mid - t.stops[t.last].s) * t.way) % t.L.len + t.L.len) % t.L.len; if (d > 60 && d < t.L.len - 60) t.last = -1; }
      }
      t.cars.forEach((c, i) => { const e = i === CARS - 1, q = t.s - t.way * i * GAP; t.L.pose(q, P); c.x = P[0]; c.z = P[1]; c.yaw = Math.atan2(P[2] * t.way, P[3] * t.way) + (e ? Math.PI : 0); c.lights = i === 0 ? 1 : 0; c.brake = e ? 1 : 0; c.v = t.v; });
    }
  }
  step(0); return { trains, loops, step, y,
    /** 止まっている電車 t の車両 c から、ホームへ降りる所 [x, z] */ platform(t, c) { const q = t.stops[t.last] || t.stops[0]; return q.along ? [c.x, q.z + (Math.sign(c.z - q.z) || 1) * 7.4] : [q.x + (Math.sign(c.x - q.x) || 1) * 7.4, c.z]; },
    /** 駅に止まっていて、ドアが開いている電車 */ atStop: (x, z, r = 60) => trains.find((t) => t.wait > 2 && t.cars.some((c) => Math.hypot(c.x - x, c.z - z) < r)) || null };
}
