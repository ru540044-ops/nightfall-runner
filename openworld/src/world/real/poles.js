// 本物の街の信号の柱を立てる所（純ロジック）。交差点の向こうがわの歩道に、来る車のほうを向けて立てる。無ければ手前の歩道
import { FAST } from './net.js';

const T = [0, 0, 0, 0, 0], WALK = 2, ROAD = 1;
/** land = 本物の街、(x, z) のまわり far m → { cars: [{ x, y, z, yaw 顔の向き, arm 腕の長さ, dir 腕の向き, a, b, all, axis }], walks: [...] } */
export function signalPlan(land, x, z, far = 190) {
  const { streets: S, kind, floor } = land, { N } = S, cars = [], walks = [], ends = [], seen = new Set(), used = [], C = 96, free = (u, v, r) => used.every((q) => Math.hypot(q[0] - u, q[1] - v) > r);
  for (let i = -Math.ceil(far / C); i <= Math.ceil(far / C); i++) for (let j = -Math.ceil(far / C); j <= Math.ceil(far / C); j++) for (const e of N.around(x + i * C, z + j * C)) for (const d of [0, 1]) {
    const h = e * 2 + d, out = h ^ 1, k = N.to(h); if (seen.has(h) || N.J[k] < 0 || N.up[e] || N.rank[e] === FAST || !N.stop[out]) continue; seen.add(h); if (Math.hypot(N.X[k] - x, N.Z[k] - z) > far) continue; const a = N.J[k], n = { a, b: a * 7 + 3, all: N.all.has(a), axis: N.axis[out], w: N.rank[e] };
    ends.push([out, n]); if (N.drive(h)) { const p = approach(h, out); if (p && free(p.x, p.z, 1.2)) { used.push([p.x, p.z]); cars.push({ ...n, ...p }); } }
  }
  for (const [out, n] of ends) if (N.zebra[out]) {   // 人の信号は、車の信号の柱をよけて立てる
    const e = out >> 1; for (const g of [1, -1]) { const w = N.W[e] / 2; for (let t = w + 0.7; t < w + 4; t += 0.5) { N.at(out, N.zebra[out] - 1.9, (t + 0) * g + N.mid[e] * (out & 1 ? -1 : 1), T); if (kind(T[0], T[1]) !== WALK) continue; if (free(T[0], T[1], 0.9)) { used.push([T[0], T[1]]); walks.push({ ...n, x: T[0], y: floor(T[0], T[1]), z: T[1], yaw: Math.atan2(-T[3] * g, T[2] * g) }); } break; } }
  }
  /** 道 h の終わりの信号。左側通行なら左、右側通行なら右の歩道に立てる */
  function approach(h, out) {
    const e = h >> 1, L = N.len[e], side = S.side, w = N.W[e] / 2, m = N.mid[e] * (h & 1 ? -1 : 1); N.at(h, L - Math.min(N.cut[out], L * 0.8), 0, T); const [px, pz, hx, hz] = T, face = Math.atan2(-hx, -hz), put = (t, o) => { const u = m + side * (w + o); return [px + hx * t + hz * u, pz + hz * t - hx * u]; };
    for (const o of [0.9, 1.7, 2.8, 4.2]) { let road = false; for (let t = 1; t < 46; t += 0.75) { const [u, v] = put(t, o), q = kind(u, v); if (q < 0) break; if (q === ROAD) { road = true; continue; } if (road && q === WALK && kind(u + hx * 0.8, v + hz * 0.8) === WALK) { const f = kind(u + hx * 0.5, v + hz * 0.5) === WALK ? 0.5 : 0.8; return done(u + hx * f, v + hz * f, o); } } }
    for (const o of [0.7, 1.3, 2.2]) for (const t of [1.5, 0, 3, -1.5]) { const [u, v] = put(t, o); if (kind(u, v) === WALK) return done(u, v, o); } return null;
    function done(u, v, o) { return { x: u, y: floor(u, v), z: v, yaw: face, arm: Math.min(S.us ? 7 : 5.5, Math.max(2, o + w * (N.way[e] ? 0.7 : 0.55))), dir: side }; }
  }
  const near = (p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z); cars.sort(near); walks.sort(near); return { cars, walks };
}
