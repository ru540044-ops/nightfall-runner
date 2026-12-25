// 警察（純ロジック）: 通報 → パトカーが道を選んで追う → 止まると警官が降りて走る → つかまる・逃げ切る
import { findRoute } from './route.js';

const wrap = (a) => a - Math.round(a / 6.28319) * 6.28319, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function createPolice(land, solids, { rnd = Math.random, max = 4 } = {}) {
  const units = [], R = land.roads, Y = land.streets?.way || null; let level = 0, call = 0, next = 0, calm = 0, grab = 0, spawnIn = 0, id = 0;
  const P = {
    units, get level() { return level; }, get grab() { return grab; }, get calm() { return calm; }, get coming() { return call > 0; },
    /** 通報される。n = 重さ、wait = パトカーが来るまでの秒 */
    report(n = 1, wait = 3) { if (call <= 0 && !level) call = wait; next = Math.min(5, Math.max(next, level) + n); if (level) { level = next; calm = 0; } },
    /** まぎれる: 見失うまでの時間を、sec 秒ぶん進める */ fade(sec) { if (level) calm += sec; },
    /** 人だかり: (x, z) から r m のパトカーが、sec 秒ほとんど進めない。戻り値 = 台数 */ jam(x, z, r, sec) { let n = 0; for (const u of units) if (!u.man?.dead && Math.hypot(u.x - x, u.z - z) < r) { u.jam = sec; n++; } return n; },
    clear() { level = next = 0; call = calm = grab = 0; units.length = 0; },
    /** me = { x, y, z, v, car }。戻り値: null・'chase' 追跡開始・'lost' 逃げ切った・'busted' つかまった */
    step(dt, me) {
      let ev = null; if (call > 0 && (call -= dt) <= 0) { level = next; calm = 0; ev = 'chase'; } if (!level) { for (let i = units.length - 1; i >= 0; i--) { const u = units[i]; if (u.man && !u.man.dead) u.man = null; drive(u, dt, me, true); if (Math.hypot(u.x - me.x, u.z - me.z) > 150 || (u.away -= dt) < 0) units.splice(i, 1); } return ev; }
      spawnIn -= dt; for (let i = units.length - 1; i >= 0; i--) if (units[i].man?.dead && units[i].away < 0) units.splice(i, 1);
      if (units.filter((u) => !u.man?.dead).length < Math.min(max, 1 + level) && units.length < max + 2 && spawnIn <= 0) { spawnIn = 4.5 - level * 0.5; spawn(me); }
      let seen = false, close = 1e9; for (const u of units) { const d = Math.hypot(u.x - me.x, u.z - me.z), see = !me.hid && d < 85 && Math.abs(u.y - me.y) < 5 && solids.ray(u.x, u.y + 1.5, u.z, me.x, me.y + 1.4, me.z, 0) > 0.97; u.see = see; if (see) seen = true; drive(u, dt, me, false); if (u.man && !u.man.dead) { const q = Math.hypot(u.man.x - me.x, u.man.z - me.z); if (q < close) close = q; } if (me.car && d < 7.5) close = Math.min(close, 1); }
      if (me.hid) close = 1e9; if (seen || (me.inside && !me.hid)) calm = 0; else calm += dt; if (calm > 9 + level * 4) { level = next = 0; calm = grab = 0; for (const u of units) u.away = 14; return 'lost'; }
      if (close < 1.7 && me.v < 1.7 && Math.abs((units[0]?.y || 0) - me.y) < 5) { grab += dt; if (grab > 1.5) { const n = level; P.clear(); P.last = n; return 'busted'; } } else grab = Math.max(0, grab - dt * 1.5); return ev;
    },
    bump(u, ix, iz) { u.x += ix * 0.05; u.z += iz * 0.05; u.v *= 0.55; u.stun = 0.7; },
  };
  function spawn(me) {
    if (Y) { for (let t = 0; t < 14; t++) { const q = Y.post(me, rnd); if (!q || Math.hypot(q.x - me.x, q.z - me.z) < 60 || units.some((u) => Math.hypot(u.x - q.x, u.z - q.z) < 14)) continue; units.push(unit(q.x, q.y, q.z, q.yaw, 8)); return; } return; }
    if (me.y > 5 && land.flow && Math.abs(me.x - land.flow.x) < 40) { const e = me.x > land.flow.x ? 1 : -1, s = land.flow.left ? -e : e; units.push(unit(land.flow.x + e * land.flow.off[1], land.flow.y, me.z + s * 95, s > 0 ? Math.PI : 0, 16)); return; }
    for (let t = 0; t < 14; t++) { const a = rnd() * 6.283, r = 95 + rnd() * 55, n = R.nearest(me.x + Math.cos(a) * r, me.z + Math.sin(a) * r); if (n.arm.filter(Boolean).length < 2 || Math.hypot(n.x - me.x, n.z - me.z) < 70 || units.some((u) => Math.hypot(u.x - n.x, u.z - n.z) < 14)) continue; units.push(unit(n.x, 0, n.z, Math.atan2(me.x - n.x, me.z - n.z), 8)); return; }
  }
  const unit = (x, y, z, yaw, v) => ({ id: ++id, x, y, z, yaw, v, steer: 0, roll: 0, brake: 0, len: 4.7, wide: 1.8, path: [], i: 0, think: 0, man: null, away: 14, stun: 0, jam: 0, stuck: 0, see: false });
  function drive(u, dt, me, off) {
    if (u.jam > 0) u.jam -= dt; const dx = me.x - u.x, dz = me.z - u.z, d = Math.hypot(dx, dz), top = off ? 9 : 19 + level * 2.2; let want = top, tx = me.x, tz = me.z;
    if (u.man?.dead) { u.v = Math.max(0, u.v - 12 * dt); u.brake = 1; walk(u, dt, me); if (d > 70) u.away = -1; return; } if (u.man && !off) { walk(u, dt, me); if (d > 26 && Math.hypot(u.man.x - u.x, u.man.z - u.z) < 3) u.man = null; else { u.v = Math.max(0, u.v - 12 * dt); u.brake = 1; return; } }
    if (off) { tx = u.x + Math.sin(u.yaw) * 20; tz = u.z + Math.cos(u.yaw) * 20; } else if (!me.car && d < 13 && me.y < 3) { want = 0; if (u.v < 1.5) { const c = Math.cos(u.yaw), s = Math.sin(u.yaw), k = R.side > 0 ? -1 : 1; u.man = { x: u.x + c * 1.5 * k, z: u.z - s * 1.5 * k, y: u.y, yaw: u.yaw, t: 0, v: 0, clip: 'run' }; } } else if (d > 40 || !u.see) {
      if (u.y < 3 || Y) { u.think -= dt; if (u.think <= 0 || !u.path.length) { u.think = 1.3; u.path = Y ? Y.chase(u, me) : findRoute(R, u.x, u.z, me.x, me.z, 700); u.i = 0; const p = u.path; if (!Y && p.length > 1) { const a = p[0], b = p[1]; if ((u.x - a.x) * (b.x - a.x) + (u.z - a.z) * (b.z - a.z) > -30) u.i = 1; } } const n = u.path[u.i]; if (n) { const p = u.path[u.i - 1], hx = Math.sign(n.x - (p ? p.x : u.x)), hz = Math.sign(n.z - (p ? p.z : u.z)), v = Math.abs(n.x - u.x) > Math.abs(n.z - u.z) ? 0 : 1, o = 1.5 * R.side; tx = n.x + (v && !Y ? hz * o : 0); tz = n.z - (v || Y ? 0 : hx * o); if (Math.hypot(tx - u.x, tz - u.z) < 7 + u.v * 0.35 && u.i < u.path.length - 1) u.i++; } }
    } else if (me.car && d < 12) want = Math.max(2, me.v * 1.02 + (d > 8 ? 2 : 0));
    const f = wrap(Math.atan2(tx - u.x, tz - u.z) - u.yaw), a = Math.abs(f); if (a > 0.5) want = Math.min(want, 7); else if (a > 0.22) want = Math.min(want, 12); if (u.jam > 0) want = Math.min(want, 1.2); if (u.stun > 0) { u.stun -= dt; want = 0; } if (u.stuck > 1.2) { u.v = -4; if (u.stuck > 2.2) u.stuck = 0; else u.stuck += dt; } else u.v += clamp(want - u.v, -10 * dt, 6.4 * dt);
    const w = clamp(f * 3, -1, 1) * Math.min(1.9, 10 / Math.max(3, Math.abs(u.v))) * (Math.abs(u.v) > 0.4 ? 1 : 0); u.steer += (clamp(f, -0.5, 0.5) - u.steer) * Math.min(1, dt * 6); u.yaw = wrap(u.yaw + w * dt * (u.v < 0 ? -1 : 1)); const ox = u.x, oz = u.z; u.x += Math.sin(u.yaw) * u.v * dt; u.z += Math.cos(u.yaw) * u.v * dt; if (d < 130) solids.push(u, 1.0, u.y + 0.45, u.y + 1.3); for (const q of units) if (q !== u) { const ax = u.x - q.x, az = u.z - q.z, l = Math.hypot(ax, az); if (l < 3.6 && l > 0.01) { u.x += (ax / l) * (3.6 - l) * 0.3; u.z += (az / l) * (3.6 - l) * 0.3; } }
    const m = Math.hypot(u.x - ox, u.z - oz); if (want > 3 && u.v > 2 && m < u.v * dt * 0.3) { u.stuck += dt; if (u.stuck > 1.2) u.v = -4; } else if (u.v > 0) u.stuck = Math.max(0, u.stuck - dt); u.brake = want < u.v - 1 ? 1 : 0; u.roll = (u.roll + (u.v * dt) / 0.33) % 6.28319; const g = solids.ground(u.x, u.z, u.y + 0.7, 0.4); u.y += (g - u.y) * Math.min(1, dt * 12);
  }
  function walk(u, dt, me) { const p = u.man; if (p.dead) { p.v = 0; p.clip = 'down'; p.t += dt; return; } if (p.stun > 0) { p.stun -= dt; p.v = 0; p.clip = p.stun > 0.7 ? 'down' : 'cower'; p.t = p.clip === 'down' ? p.t + dt : p.t; return; } const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), want = me.car || d > 30 ? (Math.hypot(u.x - p.x, u.z - p.z) > 2 ? 4 : 0) : d < 1.1 ? 0 : u.jam > 0 ? 0.9 : 5.35, tx = me.car || d > 30 ? u.x - p.x : dx, tz = me.car || d > 30 ? u.z - p.z : dz; p.v += (want - p.v) * Math.min(1, dt * 5); p.yaw += wrap(Math.atan2(tx, tz) - p.yaw) * Math.min(1, dt * 9); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; solids.push(p, 0.3, p.y + 0.5, p.y + 1.6); p.y = solids.ground(p.x, p.z, p.y + 0.6, 0.2); p.clip = p.v > 3 ? 'run' : p.v > 0.4 ? 'walk' : 'idle'; p.t += dt * (p.clip === 'run' ? p.v / 4.3 : 1); }
  return P;
}
/** つかまった時の罰金 */
export const fine = (level, yen) => Math.min(Math.round(yen * 0.6), [0, 12000, 30000, 60000, 120000, 200000][Math.max(1, Math.min(5, level))]);
