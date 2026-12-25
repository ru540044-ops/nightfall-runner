// 車の流れ（純ロジック）。1 台ずつが道を選び、前の車・信号・横断中の人・プレイヤーを見て、加速と減速をする。
import { signalState } from './signals.js';

const LOOK = [1.5, 3.5, 6, 9, 13, 18, 24, 32, 42], P = [0, 0, 0, 0, 0, 0];
/** [車種, 多さ, 長さ, 幅（書かなければ 1.8、長い車は 2.5）] */
export const KINDS = [['sedan', 24, 4.6], ['kei', 22, 3.4], ['van', 14, 4.7], ['suv', 12, 4.6], ['taxi', 11, 4.4], ['wagon', 9, 4.8], ['keitruck', 9, 3.4], ['truck', 7, 6.2], ['scooter', 7, 1.9, 0.9], ['ev', 5, 4.8], ['coco', 4, 3.7], ['mare', 2, 5.1], ['bus', 4, 10.6], ['drift', 2.2, 4.4], ['retro', 2, 3.9], ['limo', 2, 5.8], ['grand', 2, 5.2], ['bike', 2, 2.1, 0.9], ['cabrio', 1.4, 4.2], ['ambulance', 1.3, 5.6], ['fire', 0.8, 7.7]];
export function createTraffic(roads, { rnd = Math.random, cap = 40, reach = 200, kinds = KINDS, paints = 9 } = {}) {
  const cars = [], held = new Map(), F = roads.flow || null, W = { cars, held, seen: [], time: 0 }; let id = 0, time = 0, seen = [];   // seen = 今のこまの、よける物。F = 本物の道の決まり（world/real/flow.js）
  const pick = (list) => { let s = 0; for (const [, w] of list) s += w; let r = rnd() * s; for (const [v, w] of list) { r -= w; if (r <= 0) return v; } return list[list.length - 1][0]; };
  /** 道のりを、先 60 m 分つなぎ足す */
  function extend(c) {
    let L = 0; for (const g of c.path) L += g.len; L -= c.s; if (F && !c.more) { while (L < 60) { const x = F.next(c, c.path[c.path.length - 1]); if (!x) { c.end = true; return; } c.path.push(x); L += x.len; } return; } if (c.more) { while (L < 60) { const x = c.more(); c.path.push(x); L += x.len; } return; }
    while (L < 60) {
      const g = c.path[c.path.length - 1]; if (g.t === 'line') { let o = roads.options(g.node, g.d, c.len > 8); if (!o.length) { c.end = true; return; } if (g.w === 3 && o.length > 1) { const q = o.filter(([e]) => { const t = (e - g.d + 4) % 4; return !t || (t === roads.near) === (g.k > 0); }); if (q.length) o = q; } const e = pick(o), turn = (e - g.d + 4) % 4, w = g.node.arm[e], k2 = w === 3 ? (turn === 0 ? g.k : turn === roads.near ? 1 : 0) : 0, x = roads.cross(g.node, g.d, g.k, e, k2); c.path.push(x); L += x.len; }
      else { const x = roads.straight(g.node, g.e, g.k2), y = c.path; y.push(x); L += x.len; }
    }
  }
  const born = (kind, g, s) => { roads.pose(g, s, P); if (cars.some((c) => Math.hypot(c.x - P[0], c.z - P[1]) < 9 + kind[2] * 0.5 && Math.abs(c.y - (P[4] || 0)) < 4)) return null; const c = { id: ++id, kind: kind[0], y: P[4] || 0, len: kind[2], wide: kind[3] || (kind[2] > 7 ? 2.5 : 1.8), paint: Math.floor(rnd() * paints), path: [g], s, v: roads.SPEED[g.w] * 0.6, x: P[0], z: P[1], hx: P[2], hz: P[3], brake: 0, steer: 0, stuck: 0, nerve: 0.86 + rnd() * 0.26, roll: 0, off: 0, offV: 0, spin: 0, turn: 0, hurt: 0 }; extend(c); if (c.end) return null; cars.push(c); return c; };
  function spawn(px, pz, near, want) {
    if (F) { for (let t = 0; t < 16; t++) { const kind = want || pick(kinds.map((k) => [k, k[1]])), q = F.start(px, pz, reach * (near ? 0.12 + rnd() * 0.85 : 0.72 + rnd() * 0.26), kind), c = q && born(kind, q.g, q.s); if (c) return c; } return null; }
    for (let t = 0; t < 12; t++) {
      const a = rnd() * 6.283, r = reach * (near ? 0.25 + rnd() * 0.7 : 0.72 + rnd() * 0.26), n = roads.at(px + Math.cos(a) * r, pz + Math.sin(a) * r), d = Math.floor(rnd() * 4), w = n.arm[d]; if (!w || rnd() > [0, 0.12, 0.5, 1][w]) continue;
      const kind = want || pick(kinds.map((k) => [k, w === 1 && k[2] > 5 ? 0 : k[1]])), g = roads.straight(n, d, w === 3 && kind[2] < 8 && rnd() < 0.55 ? 0 : 1), s = rnd() * g.len * 0.6; if (kind[2] > 8 && w !== 3) continue; const c = born(kind, g, s); if (c) return c;
    }
    return null;
  }
  const free = (c) => { for (const [k, h] of held) if (h.id === c.id) held.delete(k); };
  /** 向かいから、プレイヤーの車が来ているか */
  const coming = (c, n, d) => { for (const o of seen) { if (!o.o || o.o === c.o) continue; const v = Math.hypot(o.vx, o.vz); if (v < 2 || (o.vx * roads.dirs.DX[d] + o.vz * roads.dirs.DZ[d]) / v > -0.7) continue; const f = ((n.x - o.x) * o.vx + (n.z - o.z) * o.vz) / v; if (f > -4 && f < 10 + v * 3) return true; } return false; };
  /** この交差点に入ってよいか。gap = 停止線まで */
  function allowed(c, line, turnSeg, gap, blocked) {
    if (F) { W.time = time; W.seen = seen; return F.may(c, line, turnSeg, gap, blocked, W); }
    const n = line.node, axis = line.d % 2 ? 'v' : 'h', turn = turnSeg.turn;
    if (n.sig) { const s = signalState(n.a, n.b, time, n.all)[axis], far = turn !== 0 && turn !== roads.near; if (s === 'y') return gap < (c.v * c.v) / 7; if (s === 'a') return far; if (s !== 'g') return false; if (turn && blocked(n, turnSeg.e)) return false; if (far) for (const o of cars) { if (o === c || o.v < 0.5) continue; const g = o.path[0], q = g.t === 'line' ? g : null; if (q && q.node === n && q.d === (line.d + 2) % 4 && q.len - o.s < 34 && (!o.path[1] || o.path[1].turn !== turn)) return false; if (g.t === 'curve' && g.node === n && g.d === (line.d + 2) % 4 && g.turn === 0 && o.s < g.len * 0.6) return false; } return !(far && coming(c, n, line.d)); }
    const mine = line.w, cross = axis === 'v' ? n.h : n.v; if (!cross) return true; if (mine === 3) return !(turn && blocked(n, turnSeg.e)); if (gap > 14) return true; if (turn && blocked(n, turnSeg.e)) return false;
    if (cross > mine) for (const o of cars) { if (o === c) continue; const g = o.path[0]; if (g.t === 'line' && g.w === cross && g.d % 2 !== line.d % 2 && o.v > 1) { const dx = n.x - o.x, dz = n.z - o.z, f = dx * o.hx + dz * o.hz; if (f > -6 && f < 12 + o.v * 2.6 && Math.abs(dx * o.hz - dz * o.hx) < 8) return false; } }
    if (cross > mine) for (const o of seen) { if (!o.o || o.o === c.o) continue; const v = Math.hypot(o.vx, o.vz); if (v < 1) continue; const dx = n.x - o.x, dz = n.z - o.z, f = (dx * o.vx + dz * o.vz) / v; if (f > -6 && f < 12 + v * 3.2 && Math.abs(dx * o.vz - dz * o.vx) / v < 8 && Math.abs(line.d % 2 ? o.vx : o.vz) > v * 0.7) return false; }
    const h = held.get(n.k); if (h && h.id !== c.id && time - h.t < 9) return false; if (gap < 9 && !(c.front < gap)) held.set(n.k, { id: c.id, t: time }); return true;
  }
  /** things = よける物 [{ x, z, r, vx, vz }]（プレイヤー・歩行者・プレイヤーの車）。blocked(n, e) = 横断歩道に人がいるか */
  function step(dt, px, pz, things = [], blocked = () => false) {
    time += dt; seen = things; for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i], d = Math.hypot(c.x - px, c.z - pz); if (d > reach + 30 || c.end || (c.stuck > 45 && d > 60) || (c.stuck > 120 && d > 25)) { free(c); cars.splice(i, 1); } }
    for (const c of cars) {
      if (c.halt) { c.v = 0; c.stuck = 0; c.brake = 1; continue; } if (c.pass > 0) c.pass -= dt; if (c.hurt > 0) { c.hurt -= dt; c.v = Math.max(0, c.v - 14 * dt); } let lim = roads.SPEED[c.path[0].w || c.w || 1] * c.nerve * (c.len > 8 ? 0.82 : 1), gap = 1e9, lead = 0, run = -c.s, stopAt = 1e9;
      for (let i = 0; i < c.path.length && run < 46; i++) { const g = c.path[i]; if (g.t === 'curve') { const ahead = Math.max(0, run), vt = F ? (g.vt ? g.vt * (c.len > 8 ? 0.75 : 1) : 99) : g.turn ? (c.len > 8 ? 3.6 : 5) : 99; lim = Math.min(lim, Math.sqrt(vt * vt + 2 * 2.4 * ahead)); } else { c.w = c.w || g.w; const end = run + g.len; if (end > -0.5 && c.path[i + 1] && stopAt > 1e8) { const G = Math.max(0, end - c.len * 0.5 - 0.4); if (!allowed(c, g, c.path[i + 1], G, blocked)) stopAt = G; } } run += g.len; }
      if (c.path[0].t === 'line') c.w = c.path[0].w;
      // 先の道の上に、車や人がいないか
      let seg = 0, base = -c.s; for (const L of LOOK) { if (L > 6 + c.v * 2.8) break; const at = c.len * 0.5 + L; while (seg < c.path.length - 1 && base + c.path[seg].len < at) { base += c.path[seg].len; seg++; } roads.pose(c.path[seg], Math.min(c.path[seg].len, at - base), P); let hit = false;
        for (const o of cars) { if (o === c) continue; const dx = P[0] - o.x, dz = P[1] - o.z; if (dx * dx + dz * dz > 81 || (F && Math.abs(o.y - P[4]) > 3)) continue; const f = Math.abs(dx * o.hx + dz * o.hz), s = Math.abs(dx * o.hz - dz * o.hx); if (f < o.len * 0.5 + 0.7 && s < o.wide * 0.5 + c.wide * 0.5 + 0.1) { const face = o.hx * P[2] + o.hz * P[3]; if ((face < -0.6 && s > 0.9) || (c.pass > 0 && face < 0.75 && o.v < 0.5)) continue; hit = true; lead = Math.max(0, o.v * face); break; } }
        if (!hit) for (const o of things) { if (F && Math.abs((o.y || 0) - P[4]) > 3) continue; if (c.pass > 0 && o.o && Math.sin(o.o.yaw) * P[2] + Math.cos(o.o.yaw) * P[3] < 0.2) continue; const dx = P[0] - o.x, dz = P[1] - o.z; if (dx * dx + dz * dz < (o.r + c.wide * 0.5 + 0.35) ** 2) { hit = true; lead = Math.max(0, (o.vx || 0) * P[2] + (o.vz || 0) * P[3]); c.wait = 1; break; } } if (hit) { gap = L; break; } } c.front = gap; if (c.stuck > 26 && !(c.pass > 0) && gap < 7) c.pass = 4;   // 交差点の中で、おたがいに待ち合って動けない時は、ゆずってもらう
      if (c.dock < stopAt) stopAt = Math.max(0.05, c.dock); if (stopAt < gap) { gap = stopAt; lead = 0; }
      const s0 = 1.6, want = s0 + c.v * 1.15 + (c.v * (c.v - lead)) / (2 * Math.sqrt(2.1 * 3)), acc = 2.1 * (1 - (c.v / Math.max(0.5, lim)) ** 4 - (gap < 1e8 ? (want / Math.max(0.3, gap)) ** 2 : 0)), a = Math.max(-8, Math.min(2.1, acc)); c.brake = a < -0.8 || (c.v < 0.3 && gap < 6) ? 1 : 0; c.v = Math.max(0, c.v + a * dt); if (c.v < 0.02 && a <= 0) c.v = 0; c.stuck = c.v < 0.15 ? c.stuck + dt : 0;
      c.s += c.v * dt; while (c.s > c.path[0].len) { if (c.path.length < 2) { c.end = true; break; } c.s -= c.path[0].len; const g = c.path.shift(); if (g.t === 'curve') { const h = held.get(g.node.k); if (h && h.id === c.id) held.delete(g.node.k); } } if (c.end) continue; extend(c);
      roads.pose(c.path[0], c.s, P); c.off *= Math.exp(-dt * (c.v > 1 ? 1.2 : 0)); c.spin *= Math.exp(-dt * (c.v > 1 ? 1.5 : 0)); c.off += c.offV * dt; c.offV *= Math.exp(-dt * 4); const yaw = Math.atan2(P[2], P[3]) + c.spin, old = Math.atan2(c.hx, c.hz); let dy = yaw - old; dy -= Math.round(dy / 6.28319) * 6.28319; c.steer += ((c.v > 0.4 ? Math.max(-0.55, Math.min(0.55, (dy / Math.max(dt, 1e-3) / c.v) * c.len * 0.6)) : c.steer) - c.steer) * Math.min(1, dt * 8);
      c.y = P[4] || 0; c.deck = c.y > 0.3; c.pitch = c.deck ? -Math.atan(P[5] || 0) : 0; c.x = P[0] + P[3] * c.off; c.z = P[1] - P[2] * c.off; c.hx = Math.sin(yaw); c.hz = Math.cos(yaw); c.roll = (c.roll + (c.v * dt) / 0.32) % 6.28319; const nx = c.path[0].t === 'curve' ? c.path[0].turn : c.path[1] && c.path[0].len - c.s < 22 ? c.path[1].turn : 0; c.turn = nx === 3 ? -1 : nx === 1 ? 1 : 0;
    }
  }
  return {
    cars, held, step, kinds: kinds.map((k) => k[0]), get time() { return time; }, set time(t) { time = t; },
    /** 足りない分を足す。near = 初めの 1 回（近くにも置く） */
    fill(px, pz, near = false, n = cap) { let k = near ? 400 : 2; while (cars.length < n && k-- > 0) spawn(px, pz, near); },
    /** ぶつけられた時: 横へずれて、しばらく止まる */
    bump(c, ix, iz) { c.offV += (ix * c.hz - iz * c.hx) * 0.5; c.v = Math.max(0, c.v + (ix * c.hx + iz * c.hz) * 0.4); c.spin += (Math.random() - 0.5) * 0.12 * Math.min(1, Math.hypot(ix, iz) / 8); c.hurt = 3; },
    /** 自動運転の車が、交差点に入ってよいか。free = 通りおわった */ may: allowed, free,
    /** 決まった車を 1 台、道に出す（現金輸送車）。q = [車種, 0, 長さ, 幅] */ add: (px, pz, q) => spawn(px, pz, false, q),
    /** 決まった道すじの車（路線バス）を入れる。近くに車がいれば null。q = { kind, len, wide, paint, path, s, v }、more = 次の区間を返す */
    join(q, more) { roads.pose(q.path[0], q.s, P); if (cars.some((c) => Math.hypot(c.x - P[0], c.z - P[1]) < 9 + q.len * 0.5)) return null; const c = { id: ++id, y: 0, x: P[0], z: P[1], hx: P[2], hz: P[3], brake: 0, steer: 0, stuck: 0, nerve: 1, roll: 0, off: 0, offV: 0, spin: 0, turn: 0, hurt: 0, line: 1, ...q, more }; extend(c); cars.push(c); return c; },
    remove(c) { free(c); const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); },
  };
}
