// 赤い光の線と、見回りの警備員（純ロジック）。線は、ついたり消えたりする。ついている時にまたぐと見つかる
const wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
/** list = [x0, z0, x1, z1, 周期の秒, ずれ]。座標は世界。dark = 消えている時間に足す秒 */
export function createLasers(list, dark = 0) {
  const L = list.map(([x0, z0, x1, z1, T = 3.4, ph = 0]) => ({ x0, z0, x1, z1, T: T + dark, off: 1.25 + dark, ph, on: true, warn: 0 })); let t = 0, px = null, pz = 0;
  return {
    list: L, get time() { return t; },
    /** 今またいだ線があれば true。x, z = 自分 */
    step(dt, x, z) { t += dt; let hit = false; for (const q of L) { const u = (t + q.ph) % q.T; q.on = u >= q.off; q.warn = u < q.off ? Math.max(0, 1 - (q.off - u) / 0.45) : 1; if (px !== null && q.on && cross(px, pz, x, z, q)) hit = true; } px = x; pz = z; return hit; },
    /** 場所を移した時（線をまたいだ事にしない） */ jump() { px = null; },
  };
}
/** 線分どうしが交わるか */
export function cross(ax, az, bx, bz, q) { const rx = bx - ax, rz = bz - az, sx = q.x1 - q.x0, sz = q.z1 - q.z0, d = rx * sz - rz * sx; if (Math.abs(d) < 1e-9) return false; const u = ((q.x0 - ax) * sz - (q.z0 - az) * sx) / d, v = ((q.x0 - ax) * rz - (q.z0 - az) * rx) / d; return u >= 0 && u <= 1 && v >= 0 && v <= 1; }
/** 見回り。path = [[x, z]…] を行ったり来たり（輪）。clear(ax, az, bx, bz) = 間に壁が無いか */
export function createGuard(path, { speed = 1.15, far = 7.5, wide = 0.5 } = {}) {
  const g = { x: path[0][0], z: path[0][1], yaw: 0, i: 1 % path.length, wait: 0, v: 0, see: 0, far, wide }; const cos = Math.cos(wide);
  /** me = { x, z, run 走っているか, low しゃがみ }。戻り値: 見つけた度合い 0..1（1 で見つかる） */
  g.step = (dt, me, clear = () => true) => {
    const [tx, tz] = path[g.i], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz); if (g.wait > 0) { g.wait -= dt; g.v = 0; g.yaw += Math.sin(g.wait * 2.1) * dt * 0.7; } else if (d < 0.12) { g.i = (g.i + 1) % path.length; g.wait = 1.1; } else { const a = wrap(Math.atan2(dx, dz) - g.yaw); g.yaw += Math.max(-3 * dt, Math.min(3 * dt, a)); g.v = Math.abs(a) < 0.5 ? speed : 0; const m = Math.min(d, g.v * dt); g.x += (dx / d) * m; g.z += (dz / d) * m; }
    const ux = me.x - g.x, uz = me.z - g.z, l = Math.hypot(ux, uz), f = l > 1e-3 ? (ux * Math.sin(g.yaw) + uz * Math.cos(g.yaw)) / l : 1, lit = l < far && f > cos && clear(g.x, g.z, me.x, me.z), hear = me.run && l < 5.5; g.see = Math.max(0, Math.min(1, g.see + dt * (lit ? 2.6 - (l / far) * 1.5 : hear ? 1.1 : -0.7))); if (hear && !lit && g.see > 0.3) g.yaw += Math.max(-3.4 * dt, Math.min(3.4 * dt, wrap(Math.atan2(ux, uz) - g.yaw))); if (l < 0.9) g.see = 1; return g.see;
  }; return g;
}
