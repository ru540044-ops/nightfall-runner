// 街を歩く人（純ロジック）。歩道を歩き、信号を待って横断歩道を渡り、立ち話をし、スマホを見て、危ない時は逃げる
import { signalState } from './signals.js';

const WALK_JP = [0, 2.42, 4.3, 9.1], SPREAD = [0, 0.16, 0.24, 0.5];
const ADULT = ['manA', 'jacket', 'worker', 'elder', 'suit', 'tee', 'ladyA', 'ladyB', 'ladyC', 'office', 'casual', 'sporty'], KIDS = ['kid', 'kidG'];
const hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2), TOPS = [0x2b3440, 0xe8e4da, 0x7a2430, 0x274a6e, 0x4a5a3a, 0xc9b48a, 0x15171a, 0x8f9aa6, 0xb5552e, 0x5a4a6e, 0xd9c7c0, 0x36615c].map(hex), LOWS = [0x23272e, 0x3a4658, 0x5a4c3c, 0x15171a, 0x6b6f72, 0x8a7a5e, 0x2f3b30].map(hex), HAIR = { jp: [0x0c0a09, 0x14100d, 0x1d1511, 0x3a2619].map(hex), us: [0x120d0a, 0x3b2616, 0x6b4a26, 0xa8803f, 0x5a2a16].map(hex) };
export function createCrowd(roads, { rnd = Math.random, cap = 40, reach = 95, land = 'jp', kinds = null, shops = [] } = {}) {
  const { DX, DZ } = roads.dirs || {}, WALK_OFF = roads.WALK || WALK_JP, list = [], cross = new Map(), adults = kinds || ADULT, F = roads.foot || null; let id = 0, time = 0;   // F = 本物の街の歩道（world/real/foot.js）
  const pick = (a) => a[Math.floor(rnd() * a.length)], wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
  /** 交差点 n の角（sx, sz）の点。j = その人の、歩く線のずれ -1..1 */
  const corner = (n, sx, sz, j) => { const w = n.v, h = n.h; return [n.x + sx * (WALK_OFF[w] + SPREAD[w] * j), n.z + sz * (WALK_OFF[h] + SPREAD[h] * j)]; };
  function look(p) { p.kind = rnd() < 0.07 ? pick(KIDS) : pick(adults); p.top = p.kind === 'worker' || p.kind === 'suit' || rnd() < 0.3 ? null : pick(TOPS); p.low = p.kind === 'worker' || p.kind === 'suit' || rnd() < 0.5 ? null : pick(LOWS); p.hair = p.kind === 'elder' || p.kind === 'ladyC' ? hex(pick([0x8d8d8b, 0x5a5856, 0xc9c8c4])) : pick(HAIR[land]); p.skin = 0.9 + rnd() * 0.2; p.size = p.kind.startsWith('kid') ? 0.92 + rnd() * 0.2 : 0.95 + rnd() * 0.1; }
  /** 買い物帰りの人の紙袋: 高級な通りの近くほど、高級な店の袋が多い。-1 = 持っていない */
  const bagOf = (p) => { if (p.kind.startsWith('kid') || p.phone) return -1; const near = shops.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 170); if (rnd() > (near ? 0.42 : 0.12)) return -1; return near ? Math.floor(rnd() * 7) : rnd() < 0.5 ? 5 : 6; };
  /** 角 c = (n, sx, sz) から、次にどこへ行くか */
  function next(p) {
    const { n, sx, sz } = p, o = []; for (let d = 0; d < 4; d++) { const along = d % 2 ? DZ[d] === sz : DX[d] === sx; if (along) { if (n.arm[d]) { const m = roads.to(n, d); o.push([{ t: 'along', d, n: m, sx: d % 2 ? sx : -sx, sz: d % 2 ? -sz : sz }, d === p.from ? 0.05 : 1.2 + n.arm[d] * 0.8]); } } else { const arm = d % 2 ? (sx > 0 ? 0 : 2) : sz > 0 ? 1 : 3; o.push([{ t: n.arm[arm] ? 'cross' : 'along', d, arm, n, sx: d % 2 ? sx : -sx, sz: d % 2 ? -sz : sz }, d === p.from ? 0.05 : p.crossed ? 0.12 : n.sig ? 1 : roads.us && (!n.v || !n.h) && n.arm[arm] ? 0.015 : 0.45]); } }
    if (n.all && !p.crossed) o.push([{ t: 'cross', diag: 1, arm: sz > 0 ? 1 : 3, d: 0, n, sx: -sx, sz: -sz }, 1.4]); let s = 0; for (const q of o) s += q[1]; let r = rnd() * s; for (const [q, w] of o) { r -= w; if (r <= 0) return q; } return o[0][0];
  }
  function go(p) { if (F) return F.go(p); const e = next(p); p.crossed = e.t === 'cross'; p.leg = e; p.from = e.diag ? -1 : (e.d + 2) % 4; const c = corner(e.n, e.sx, e.sz, p.j); p.tx = c[0]; p.tz = c[1]; p.state = e.t === 'cross' ? 'wait' : 'walk'; p.hold = 0; }
  const free = (x, z, r) => !list.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < r * r);
  function spawn(px, pz, near, view) {
    for (let k = 0; k < 8; k++) {
      const a = rnd() * 6.28319, r = near ? 6 + rnd() * reach * 0.9 : reach * (0.55 + rnd() * 0.42); if (F) { const q = F.start(px, pz, r), D = q && Math.hypot(q.x - px, q.z - pz); if (!q || D > reach || !free(q.x, q.z, 0.9) || (!near && D < 40 && view && view(q.x, q.z))) continue; const p = born(q.x, q.z, q.j); q.set(p); p.yaw = Math.atan2(p.tx - p.x, p.tz - p.z); mingle(p); list.push(p); return p; }
      const n = roads.at(px + Math.cos(a) * r, pz + Math.sin(a) * r), d = Math.floor(rnd() * 4); if (!n.arm[d] || rnd() > [0, 0.35, 0.9, 1][n.arm[d]]) continue; const m = roads.to(n, d), s = rnd() < 0.5 ? 1 : -1, j = rnd() * 2 - 1, sx = d % 2 ? s : DX[d], sz = d % 2 ? DZ[d] : s, A = corner(n, sx, sz, j), B = corner(m, d % 2 ? s : -DX[d], d % 2 ? -DZ[d] : s, j), t = rnd(), x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t, D = Math.hypot(x - px, z - pz); if (D > reach || !free(x, z, 0.9) || (!near && D < 40 && view && view(x, z))) continue;
      const p = Object.assign(born(x, z, j), { n: m, sx: d % 2 ? s : -DX[d], sz: d % 2 ? -DZ[d] : s, from: (d + 2) % 4, tx: B[0], tz: B[1], leg: { t: 'along', d } }); p.yaw = Math.atan2(p.tx - x, p.tz - z); mingle(p); list.push(p); return p;
    } return null;
  }
  /** 1 人分のもと */
  const born = (x, z, j) => { const p = { id: ++id, x, z, y: 0, yaw: 0, j, state: 'walk', leg: null, v: 0, pace: 1.0 + rnd() * 0.45, clip: 'walk', t: rnd() * 5, from2: null, fromT: 0, blend: 1, hold: 0, seed: rnd(), phone: rnd() < 0.14, dodge: 0, fear: 0, down: 0, crossed: false }; look(p); p.bag = bagOf(p); return p; };
  /** 立ち止まる人・立ち話をする 2 人 */
  function mingle(p) { const { x, z } = p; if (rnd() < 0.16) { const f = rnd() * 6.28; Object.assign(p, { state: 'stay', yaw: f, still: rnd() < 0.5 ? 'phone' : 'talk', hold: 20 + rnd() * 50 }); if (p.still === 'talk') { const q = { ...p, id: ++id, x: x + Math.sin(f) * 0.95, z: z + Math.cos(f) * 0.95, yaw: f + Math.PI, still: 'listen', t: rnd() * 5, seed: rnd() }; if (p.trail) q.trail = p.trail.slice(); look(q); list.push(q); } } }
  const play = (p, clip) => { if (p.clip === clip) return; p.from2 = p.clip; p.fromT = p.t; p.blend = 0; p.clip = clip; p.t = clip === 'down' || clip === 'prone' ? 0 : p.t; };
  /** env = { cars, player: { x, z, r }, walkY(x, z), solids } */
  function step(dt, px, pz, env) {
    time += dt; cross.clear(); for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; if (Math.hypot(p.x - px, p.z - pz) > reach + 14 && !p.follow && !p.keep) list.splice(i, 1); }
    for (const p of list) {
      const far = Math.hypot(p.x - px, p.z - pz); p.t += dt * (p.clip === 'walk' || p.clip === 'phoneWalk' ? p.v / 1.15 : p.clip === 'run' ? p.v / 4.3 : 1); if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 5); if (p.dead) { play(p, p.fall || 'down'); p.v = 0; continue; } if (p.down > 0) { p.down -= dt; play(p, p.down < 0.8 ? 'cower' : 'down'); p.v = 0; if (p.down <= 0) { p.fear = 6; play(p, 'idle'); } continue; }
      if (p.mind && p.mind(p, dt, play, env)) continue;
      if (p.talking) { play(p, 'talk'); const f = Math.atan2(env.player.x - p.x, env.player.z - p.z); p.yaw += wrap(f - p.yaw) * Math.min(1, dt * 6); p.v = 0; continue; }
      if (p.fear > 0 && (p.fear -= dt) <= 0 && F && !p.follow) F.join(p); let want = 0, tx = p.tx, tz = p.tz; if (p.follow) { p.fear = 0; tx = p.follow.x; tz = p.follow.z; const q = Math.hypot(tx - p.x, tz - p.z); want = q < 1.7 ? 0 : q < 3.6 ? 1.7 : 5.3; if (q > 45) { p.x = tx - 1.4; p.z = tz - 1.4; } }
      if (p.fear > 0) { const a = Math.atan2(p.x - p.fx, p.z - p.fz); tx = p.x + Math.sin(a) * 4; tz = p.z + Math.cos(a) * 4; want = 4.2; }
      else if (p.follow) { p.on = 0; } else if (p.state === 'stay') { p.hold -= dt; play(p, p.still); if (p.hold <= 0) { p.state = 'walk'; } continue; }
      else if (p.state === 'wait') {
        const n = p.leg.n, s = !F && n.sig ? signalState(n.a, n.b, time, n.all) : null, ns = p.leg.d % 2 === 1, ok = F ? F.ok(p, time, env.cars) : s ? (p.leg.diag ? s.all === 'g' : (ns ? s.pv : s.ph) === 'g') : !env.cars.some((c) => { const dx = n.x - c.x, dz = n.z - c.z, f = dx * c.hx + dz * c.hz; return c.v > 1 && f > -4 && f < 8 + c.v * 2.4 && Math.abs(dx * c.hz - dz * c.hx) < 12; }); p.hold += dt;
        if (ok && p.hold > p.seed * 1.2) { p.state = 'walk'; p.on = 1; } else { play(p, p.phone ? 'phone' : p.seed < 0.5 ? 'idle' : 'idle2'); const f = Math.atan2(tx - p.x, tz - p.z); p.yaw += wrap(f - p.yaw) * Math.min(1, dt * 4); p.v = 0; if (p.hold > 70) { p.crossed = true; if (F) F.join(p); else go(p); } continue; }
      } else { want = p.pace * (p.on ? 1.18 : 1); }
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (F && p.fear <= 0 && !p.follow && d < (p.trail?.length ? 0.9 : 0.5)) { if (!F.reach(p)) { p.on = 0; go(p); } continue; } if (p.fear <= 0 && !p.follow && d < 0.5) { p.on = 0; Object.assign(p, { n: p.leg.n || p.n, sx: p.leg.sx ?? p.sx, sz: p.leg.sz ?? p.sz }); go(p); continue; }
      if (p.on && p.leg.t === 'cross') { const k = p.leg.n.k + p.leg.arm; cross.set(k, (cross.get(k) || 0) + 1); }
      // 前の人やプレイヤーをよける
      let f = Math.atan2(dx, dz), side = 0; const hx = Math.sin(f), hz = Math.cos(f); if (far < 60) { const avoid = (ox, oz, r, vx = 0, vz = 0) => { const ax = ox - p.x, az = oz - p.z, a = ax * hx + az * hz; if (a < 0.05 || a > 2.2) return; const b = ax * hz - az * hx; if (Math.abs(b) < r) { side += (b > 0 ? -1 : 1) * (1 - a / 2.3) * 0.9; if (a < 0.8 && vx * hx + vz * hz >= 0) want *= 0.35; } }; for (const q of list) if (q !== p && Math.abs(q.x - p.x) < 2.4 && Math.abs(q.z - p.z) < 2.4) avoid(q.x, q.z, 0.62, Math.sin(q.yaw) * q.v, Math.cos(q.yaw) * q.v); if (env.player) avoid(env.player.x, env.player.z, env.player.r + 0.4); }
      p.dodge += (Math.max(-0.9, Math.min(0.9, side)) - p.dodge) * Math.min(1, dt * 5); f += p.dodge; p.yaw += wrap(f - p.yaw) * Math.min(1, dt * 7); p.v += (want - p.v) * Math.min(1, dt * 4); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt;
      if (p.fear > 0 && env.solids && far < 50) env.solids.push(p, 0.3, p.y + 0.5, p.y + 1.6); p.y += (env.walkY(p.x, p.z) - p.y) * Math.min(1, dt * 10); play(p, p.fear > 0 ? 'fright' : p.v > 2.6 ? 'run' : p.v < 0.25 ? 'idle' : p.phone && !p.on ? 'phoneWalk' : 'walk');
    }
  }
  return {
    list, cross, step, /** 付いて来るのをやめた人などを、歩道へもどす（本物の街だけ） */ join: F ? (p) => { p.state = 'walk'; F.join(p); } : null, get time() { return time; }, set time(t) { time = t; },
    fill(px, pz, near = false, n = cap, view = null) { let k = near ? n * 4 : 2; while (list.length < n && k-- > 0) spawn(px, pz, near, view); if (list.length > n + 8 && !list[list.length - 1].follow && !list[list.length - 1].talking && !list[list.length - 1].keep && !(list[list.length - 1].down > 0)) list.pop(); },
    /** 決まった所に、1 人出す（駅のホームで待つ人など） */ make(x, z, y = 0) { const p = born(x, z, 0); p.y = y; list.push(p); return p; }, play,
    /** 近くの人がおどろいて逃げる */
    scare(x, z, r, sec = 6) { let n = 0; for (const p of list) if (!(p.down > 0) && !(p.mad > 0) && Math.hypot(p.x - x, p.z - z) < r) { p.fear = sec * (0.7 + p.seed * 0.6); p.fx = x; p.fz = z; p.state = p.state === 'stay' ? 'walk' : p.state; p.on = 0; n++; } return n; },
    /** 横断歩道 (交差点 n の腕 e) に人がいるか */
    onCross: (n, e) => cross.has(n.k + e), nearest(x, z, r = 2, y = null) { let b = null, m = r * r; for (const p of list) { if (y !== null && Math.abs((p.y || 0) - y) > 2) continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m && !p.down) { m = d; b = p; } } return b; },
  };
}
