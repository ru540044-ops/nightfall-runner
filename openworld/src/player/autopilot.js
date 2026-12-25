// 自動運転（純ロジック）。点の並び（life/navi.js）をなぞって、ハンドル・アクセル・ブレーキの値を出す。車の動きは、いつもの運転の計算が受け持つ
const wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
/** 街の車の決まり（信号・ゆずり合い）に、自分の分の用心を足す: 車線を変える先・大通りへ出る所・対向車 */
function clear(A, c, env, line, next, gap, wait) {
  if (!env.may(A, line, next, gap, env.blocked)) return false; const n = line.node, m = c.model, real = line.h !== undefined, cross = real ? next.w : line.d % 2 ? n.h : n.v, D = env.dirs, E = real ? line.pts.slice(-2) : null, l = E ? Math.hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]) || 1 : 1, dx = E ? (E[1][0] - E[0][0]) / l : D.DX[line.d], dz = E ? (E[1][1] - E[0][1]) / l : D.DZ[line.d];
  if (gap > 9) return true; const shift = (line.w === 3 || real) && next.k !== next.k2 && !next.turn, merge = !n.sig && cross > line.w, over = next.turn && next.turn !== env.near; if (!shift && !merge && !over) return true; const q = shift ? next.pts[next.pts.length - 1] : null, easy = wait > 12;
  for (const o of env.cars) {
    if (Math.abs(o.x - c.x) + Math.abs(o.z - c.z) > 110) continue; const fx = o.x - c.x, fz = o.z - c.z, along = fx * dx + fz * dz, same = o.hx * dx + o.hz * dz;
    if (shift && same > 0.7) { const side = Math.abs((o.x - q[0]) * dz - (o.z - q[1]) * dx); if (side < 1.6 && along < m.L * 0.5 + o.len * 0.5 + 2 && along > -(m.L * 0.5 + o.len * 0.5 + 3 + Math.max(0, o.v - A.v) * 2.5)) return easy && o.v < 0.3; }
    if (merge && Math.abs(same) < 0.3 && o.v > 1) { const f = (n.x - o.x) * o.hx + (n.z - o.z) * o.hz, s = Math.abs((n.x - o.x) * o.hz - (n.z - o.z) * o.hx); if (s < 8 && f > -5 && f < 10 + o.v * (easy ? 2.6 : 5)) return false; }
    if (over && same < -0.7) { const f = (n.x - o.x) * o.hx + (n.z - o.z) * o.hz; if (f > -5 && f < 10 + o.v * (easy ? 1.6 : 3.4) && Math.abs((n.x - o.x) * dz - (n.z - o.z) * dx) < 9) return false; }
  }
  return true;
}
const OUT = { gas: 0, brake: 0, x: 0, hand: false };
/** path = 前へ走る道。legs = その前にする動き [{ path, back うしろ向きか }]（充電の場所から出る時・車線に乗る時） */
export function createPilot(path, { legs = [], id = 'me' } = {}) {
  const L = [...legs]; let leg = L.shift() || null, out = leg?.back ? leg.path : null, i = 0, stop = 0, age = 0, hold = 0, slow = 0, dodged = null, sure = null;   // sure = もう止まれないので、このまま通る交差点
  /** 止まったままの車などを、横へよけて通る。道の点を、なめらかにずらす */
  function dodge(P, o, at, need) {
    dodged = o.o || o; let b = at, e = at; while (b > i + 2 && P.S[at] - P.S[b] < 7) b--; while (e < P.n - 1 && P.S[e] - P.S[at] < 9) e++; const hx = P.X[at] - P.X[Math.max(0, at - 1)], hz = P.Z[at] - P.Z[Math.max(0, at - 1)], l = Math.hypot(hx, hz) || 1, sx = hz / l, sz = -hx / l, q = (o.x - P.X[at]) * sx + (o.z - P.Z[at]) * sz, w = Math.min(2.6, Math.max(0.3, need - Math.abs(q))) * (q > 0 ? -1 : 1);
    for (let k = b; k <= e; k++) { const t = k < at ? (P.S[k] - P.S[b]) / Math.max(1, P.S[at] - P.S[b]) : 1 - Math.max(0, (P.S[k] - P.S[at] - 4) / 5), u = Math.max(0, Math.min(1, t)), s = u * u * (3 - 2 * u) * w; P.X[k] += sx * s; P.Z[k] += sz * s; }
  }
  const E = new Float32Array(path.n), spot = { x: 0, z: 0 }; let look = 0;
  /** 先 42 m の道が、停まっている車や柱に近すぎたら、なめらかに横へずらす */
  function sweep(push, r) {
    let any = false; const P = path; let k = i + 3; for (; k < P.n && P.S[k] - P.S[i] < 42; k++) { spot.x = P.X[k]; spot.z = P.Z[k]; if (!push(spot, P.V[k] < 6 ? r + 0.18 : r)) continue; const e = Math.min(P.n - 1, k + 1), hx = P.X[e] - P.X[k - 1], hz = P.Z[e] - P.Z[k - 1], l = Math.hypot(hx, hz) || 1, w = Math.max(-1.5, Math.min(1.5, ((spot.x - P.X[k]) * hz - (spot.z - P.Z[k]) * hx) / l)); if (Math.abs(w) < 0.03) continue; any = true; for (const g of [-1, 1]) for (let j = k; j > i + 1 && j < P.n; j += g) { const t = 1 - Math.abs(P.S[j] - P.S[k]) / 7; if (t <= 0) break; const s = w * t * t * (3 - 2 * t); if (Math.abs(s) > Math.abs(E[j])) E[j] = s; } }
    if (!any) return; const n = Math.min(P.n, k + 9); let px = P.X[i + 1], pz = P.Z[i + 1]; for (let j = i + 2; j < n; j++) { const x = P.X[j], z = P.Z[j], e = Math.min(P.n - 1, j + 1), hx = P.X[e] - px, hz = P.Z[e] - pz, l = Math.hypot(hx, hz) || 1; px = x; pz = z; if (E[j]) { P.X[j] = x + (hz / l) * E[j]; P.Z[j] = z - (hx / l) * E[j]; E[j] = 0; } }
  }
  const next = () => { leg = L.shift() || null; out = leg?.back ? leg.path : null; i = 0; hold = age = 0; OUT.gas = OUT.brake = OUT.x = 0; OUT.hand = true; return OUT; };
  const A = {
    id, path, o: null, done: false, /** 道から外れた（道すじを作り直す） */ lost: false, turn: 0, wait: '', /** 前がつまっている秒数 */ get hold() { return hold; }, get back() { return !!out; }, get at() { return i; }, /** いま走っている道（うしろへ出る道か、前の道） */ get way() { return leg ? leg.path : path; }, get left() { return leg ? path.len + leg.path.len : Math.max(0, path.len - path.S[i]); },
    /** env = { may, free, blocked, cars, things, dirs, near }。戻り値は運転の入力（使い回す） */
    step(c, dt, env) {
      const P = leg ? leg.path : path, m = c.model, base = m.front - m.rear, f = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw), v = Math.abs(f), D = (k) => (P.X[k] - c.x) ** 2 + (P.Z[k] - c.z) ** 2; OUT.gas = OUT.brake = OUT.x = 0; OUT.hand = false; if (A.done) { OUT.hand = true; return OUT; } age += dt;
      if (i === 0) { let b = 0; for (let k = 1; k < Math.min(P.n, 10); k++) if (D(k) < D(b)) b = k; i = b; } for (let k = 0; k < 14 && i < P.n - 1 && D(i + 1) <= D(i); k++) i++; if (i > 2 && D(i) > (out ? 9 : 20)) A.lost = true; A.o = c;
      if (!leg && env.push && (look -= dt) <= 0) { look = 0.35; sweep(env.push, m.W + 0.27); }
      // 先の点を見て、ハンドルを切る
      const ahead = out ? 2.4 : Math.max(2.6, 1.3 + v * 0.5 + Math.max(0, v - 5) * 0.28); let j = i; while (j < P.n - 1 && P.S[j] - P.S[i] < ahead) j++; let tx = P.X[j], tz = P.Z[j]; if (j === P.n - 1) { const e = ahead - (P.S[j] - P.S[i]), q = Math.max(0, P.n - 3), L = Math.hypot(P.X[j] - P.X[q], P.Z[j] - P.Z[q]) || 1; tx += ((P.X[j] - P.X[q]) / L) * e; tz += ((P.Z[j] - P.Z[q]) / L) * e; }
      const dx = tx - c.x, dz = tz - c.z, L = Math.max(1.5, Math.hypot(dx, dz)), a = wrap(Math.atan2(dx, dz) - c.yaw - (out ? Math.PI : 0)), st = Math.atan((2 * base * Math.sin(a)) / L) * (out ? -1 : 1), lim = Math.min(0.58, 0.62 / (1 + v * v * 0.0052)); OUT.x = Math.max(-1.25, Math.min(1.25, -st / lim));
      // 速さの上限と、止まる所
      let top = P.V[i], gap = 1e9, lead = 0; const nose = m.L / 2; A.wait = '';
      if (!out) { while (stop < P.stops.length && P.stops[stop].i <= i) { if (stop) env.free?.(A); stop++; } A.turn = 0; A.v = v; A.len = m.L; for (let q = stop; q < P.stops.length; q++) { const s = P.stops[q], g = P.S[s.i] - P.S[i] - nose - 0.3; if (g > 60) break; if (g < 26 && !A.turn && s.next.turn) A.turn = s.next.turn === 3 ? -1 : 1; if (g < -1.2 || s === sure) continue; if (!clear(A, c, env, s.line, s.next, Math.max(0, g), slow)) { gap = Math.max(0, g); A.wait = 'signal'; break; } if (!s.next.turn && g < (v * v) / 7) sure = s; } } else A.turn = 0;
      const far = out ? 3.4 : 5 + v * 1.4 + (v * v) / 5; let k = i; let who = null; for (let q = 0.4; q < far; q += q < 8 ? 0.9 : 1.8) {
        while (k < P.n - 1 && P.S[k] - P.S[i] < nose + q) k++; if (k === P.n - 1 && P.S[k] - P.S[i] < nose + q - 1) break; const x = P.X[k], z = P.Z[k], h = Math.max(0, k - 1), l = Math.hypot(x - P.X[h], z - P.Z[h]) || 1, hx = (x - P.X[h]) / l, hz = (z - P.Z[h]) / l; let hit = null;
        for (const o of env.cars) { const X = x - o.x, Y = z - o.z; if (X * X + Y * Y > 81) continue; const F = Math.abs(X * o.hx + Y * o.hz), S = Math.abs(X * o.hz - Y * o.hx), face = o.hx * hx + o.hz * hz; if (F < o.len * 0.5 + 0.7 && S < o.wide * 0.5 + m.W + 0.12) { if (face < -0.6 && S > o.wide * 0.5 + m.W * 0.98) continue; hit = o; lead = Math.max(0, o.v * face); break; } }
        if (!hit) for (const o of env.things) { if (o.o === c) continue; const X = x - o.x, Y = z - o.z; if (X * X + Y * Y < (o.r + m.W + 0.3) ** 2) { hit = o; lead = Math.max(0, (o.vx || 0) * hx + (o.vz || 0) * hz); break; } } if (hit) { if (hold > 6 && !hit.path && hit.o && !(Math.hypot(hit.vx || 0, hit.vz || 0) > 0.3) && dodged !== hit.o) { dodge(P, hit, k, hit.r + m.W + 0.45); hold = 0; } who = hit; if (q < gap) { gap = q; A.wait = 'car'; } break; }
      }
      // 横から来る車: 自分の前を横切るなら、行かせる
      if (!out) { const hx = Math.sin(c.yaw), hz = Math.cos(c.yaw); for (const o of env.cars) { const g = o.path?.[0]; if (g && g.t === 'curve' && g.turn && o.v > 0.3) { const e = g.pts[g.pts.length - 1], ex = e[0] - c.x, ez = e[1] - c.z, f = ex * hx + ez * hz, s = Math.abs(ex * hz - ez * hx); if (f > -1 && f < 12 + v * 2.4 && s < 1.9 && (o.x - c.x) * hx + (o.z - c.z) * hz > -nose) { const q = Math.max(0, f - nose - 5.5); if (q < gap) { gap = q; lead = 0; A.wait = 'car'; } } } if (o.v < 1.5) continue; const X = o.x - c.x, Z = o.z - c.z, k = o.hx * hx + o.hz * hz; if (Math.abs(k) > 0.8 || X * X + Z * Z > 2200) continue; const den = o.hx * hz - o.hz * hx, u = (X * -o.hz + Z * o.hx) / den, t = (X * -hz + Z * hx) / den; if (t > -(o.len * 0.5 + m.W + 0.5) && t < o.len * 0.5 + 2 + o.v * 2.4 && u > nose + 0.1 - o.wide * 0.5 && u < nose + 3 + v * 2 + o.wide) { const q = Math.max(0, u - nose - o.wide * 0.5 - 0.6); if (q < gap) { gap = q; lead = 0; A.wait = 'car'; who = null; } } } }
      A.front = A.wait === 'car' ? gap : 1e9; slow = v < 0.3 && A.wait === 'signal' ? slow + dt : v > 2 ? 0 : slow; hold = v < 0.3 && A.wait === 'car' ? hold + dt : 0; if (hold > 5 && who?.path && who.hx * Math.sin(c.yaw) + who.hz * Math.cos(c.yaw) < 0.2) who.pass = 3;   // せまい道で向き合って止まったら、相手に先に行ってもらう
      // 進む・止まる
      const rest = P.S[P.n - 1] - P.S[i]; if (out) { if (rest < 0.3 + v * 0.15 || (gap < 2.2 && hold > 2.5 && rest < 5) || (age > 2 && rest < 1 && v < 0.05)) { if (v < 0.4) return next(); OUT.hand = true; } else if (gap < 2.2) OUT.hand = true; else if (v < Math.min(1.7, 0.6 + rest)) OUT.brake = 0.55; return OUT; }
      if (rest < 0.45 || (rest < 1.4 && v < 0.12 && age > 1.5)) { if (v < 0.25) { if (leg) return next(); A.done = true; env.free?.(A); } OUT.hand = true; return OUT; }
      top = Math.max(top, rest > 1 ? 1.1 : 0.7); let acc = Math.max(-7, Math.min(2.9, (top - v) * 2.2)); if (gap < 1e8) { const want = 1.5 + v * 1.1 + Math.max(0, (v * (v - lead)) / 5), b = 2.6 * (1 - (want / Math.max(0.3, gap)) ** 2); acc = Math.min(acc, b); if (gap < 1 && v < 0.5) acc = -9; }
      if (v < 0.5 && acc < 0) OUT.hand = true; else if (acc < -0.4) OUT.brake = Math.min(1, -acc / 9.5); else if (acc > 0) OUT.gas = Math.min(1, (acc + 0.55 + v * 0.03) / (m.accel * 1.55 * Math.max(0.15, 1 - (v / (m.speed / 3.6)) ** 1.6))); return OUT;
    },
  }; return A;
}
