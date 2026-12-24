// 道路の地図（純ロジック）。交差点 (a, b) と 4 つの向き d（0 東・1 南・2 西・3 北）で、車線と曲がり方を決める。
// plan = { armsAt, signalAt, CX, CZ, HALF, left } … left: 左側通行（日本）か右側通行（アメリカ）か
export const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1], ARM = ['e', 's', 'w', 'n'];
const LANES_JP = [[], [0.95], [1.6], [1.85, 5.2]], SPEED_JP = [0, 5.2, 8.2, 13.2];
export function createRoads(plan) {
  const { armsAt, signalAt, CX, CZ, HALF } = plan, side = plan.left ? 1 : -1, LANES = plan.LANES || LANES_JP, SPEED = plan.SPEED || SPEED_JP, cache = new Map();
  const node = (a, b) => { const k = a + ',' + b; let n = cache.get(k); if (!n) { const m = armsAt(a, b), arm = ARM.map((q) => m[q]); n = { a, b, k, x: a * CX, z: b * CZ, arm, v: Math.max(m.n, m.s), h: Math.max(m.w, m.e), sig: signalAt(a, b), all: !!(plan.scramble && plan.scramble(a, b)) }; cache.set(k, n); if (cache.size > 6000) cache.delete(cache.keys().next().value); } return n; };
  const to = (n, d) => node(n.a + DX[d], n.b + DZ[d]);
  /** 交差点の中心から、向き d の腕の入口まで（横切る道の半分の幅 + 横断歩道の分） */
  const mouth = (n, d) => { const cross = d % 2 ? n.h : n.v; return HALF[cross] + (n.sig || (cross === 2 && n.arm[d] === 2) ? 4.6 : cross === 3 ? 1 : 1.4); };
  /** 車線の点: 交差点 n から向き d へ出る道の、中心から along m 進んだ所。k = 車線（0 中央より） */
  const point = (n, d, k, along) => { const w = LANES[n.arm[d]], o = w[Math.min(k, w.length - 1)] * side; return [n.x + DX[d] * along + DZ[d] * o, n.z + DZ[d] * along - DX[d] * o]; };
  /** n から向き d の道を走るまっすぐの部分。次の交差点の手前の停止線まで */
  function straight(n, d, k) { const m = to(n, d), full = d % 2 ? CZ : CX, s0 = mouth(n, d), s1 = full - mouth(m, (d + 2) % 4), p = point(n, d, k, s0), q = point(n, d, k, Math.max(s0 + 0.5, s1)), len = Math.max(0.5, s1 - s0); return { t: 'line', p, q, len, d, k, from: n, node: m, w: n.arm[d] }; }
  /** 交差点の中。向き d で入り、e へ出る（車線 k → k2） */
  function cross(n, d, k, e, k2) {
    const back = (d + 2) % 4, w = LANES[n.arm[back]], o = w[Math.min(k, w.length - 1)] * side, s = mouth(n, back), p = [n.x - DX[d] * s + DZ[d] * o, n.z - DZ[d] * s - DX[d] * o], q = point(n, e, k2, mouth(n, e)), L = Math.hypot(q[0] - p[0], q[1] - p[1]), h = L * (d === e ? 0.33 : 0.39), c1 = [p[0] + DX[d] * h, p[1] + DZ[d] * h], c2 = [q[0] - DX[e] * h, q[1] - DZ[e] * h], pts = [], N = 10; let len = 0, last = p; const at = [0];
    for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, B = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], r = [0, 1].map((j) => B[0] * p[j] + B[1] * c1[j] + B[2] * c2[j] + B[3] * q[j]); pts.push(r); if (i) { len += Math.hypot(r[0] - last[0], r[1] - last[1]); at.push(len); } last = r; }
    return { t: 'curve', pts, at, len, d, e, k, k2, node: n, turn: (e - d + 4) % 4 };
  }
  /** 区間の s m の所 → out = [x, z, 向き x, 向き z] */
  function pose(g, s, out) {
    if (g.t === 'line') { const t = s / g.len; out[0] = g.p[0] + (g.q[0] - g.p[0]) * t; out[1] = g.p[1] + (g.q[1] - g.p[1]) * t; out[2] = DX[g.d]; out[3] = DZ[g.d]; return out; }
    let i = 1; while (i < g.at.length - 1 && g.at[i] < s) i++; const a = g.pts[i - 1], b = g.pts[i], w = g.at[i] - g.at[i - 1], t = (s - g.at[i - 1]) / w; out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t;
    const c = g.pts[Math.min(g.pts.length - 1, i + 1)], z = g.pts[Math.max(0, i - 2)], k = Math.max(0, Math.min(1, t)), hx = (b[0] - z[0]) * (1 - k) + (c[0] - a[0]) * k, hz = (b[1] - z[1]) * (1 - k) + (c[1] - a[1]) * k, l = Math.hypot(hx, hz) || 1; out[2] = hx / l; out[3] = hz / l; return out;
  }
  const near = side > 0 ? 3 : 1;   // 対向車線を横切らない曲がり方（日本は左折 = 向き +3）
  /** 向き d で n に着いた車が、次に行ける向き [向き, 重み]。大通りの途中の、信号のない所では、手前側に曲がるだけ */
  function options(n, d, big = false) {
    const out = [], ave = d % 2 ? n.v : n.h, cross = d % 2 ? n.h : n.v; for (const e of [0, 1, 2, 3]) { if (e === (d + 2) % 4 || !n.arm[e]) continue; const w = n.arm[e], turn = (e - d + 4) % 4; if (big && turn) continue; if (!n.sig && Math.max(ave, cross) === 3 && turn !== 0 && turn !== near) continue; if (!n.sig && cross === 3 && turn === 0) continue; out.push([e, (turn === 0 ? 5 : 1.6) * [0, 0.35, 1.4, 3.4][w] * (ave === 3 && w === 1 ? 0.25 : 1)]); } if (!out.length && !big) for (let e = 0; e < 4; e++) if (e !== (d + 2) % 4 && n.arm[e]) out.push([e, 1]); return out;   // 曲がり角（ほかに行き先が無い所）は、そのまま曲がる
  }
  return { SPEED, WALK: plan.WALK, us: !!plan.us, node, to, mouth, point, straight, cross, pose, options, near, side, /** 道 w の車線の、まん中からの幅 */ lanes: (w) => LANES[w], HALF, CX, CZ, dirs: { DX, DZ },
    arms: armsAt, /** (x, z) にいちばん近い角（道が無い所もある） */ at: (x, z) => node(Math.round(x / CX), Math.round(z / CZ)),
    /** (x, z) に近い、道のある交差点（300 m 以内に無ければ、ただの角） */
    nearest(x, z) { const c = node(Math.round(x / CX), Math.round(z / CZ)); if (c.arm.some(Boolean)) return c; for (let q = 1; q < 13; q++) { let b = null, m = 1e9; for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j += Math.abs(i) === q ? 1 : 2 * q) { const n = node(c.a + i, c.b + j), d = Math.hypot(n.x - x, n.z - z); if (d < m && n.arm.some(Boolean)) { m = d; b = n; } } if (b) return b; } return c; } };
}
