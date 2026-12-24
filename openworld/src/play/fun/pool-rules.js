// ビリヤードの決まり（純ロジック）: 玉の動き・クッション・ポケット・ナインボール・相手のねらい。台は x: ±0.635、z: ±1.27
export const TABLE = { W: 0.635, D: 1.27, R: 0.0286, PR: 0.064 };
export const HOLES = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].map(([a, b]) => [a * (TABLE.W + (b ? 0.012 : 0.03)), b * (TABLE.D + 0.012)]);
const { W, D, R, PR } = TABLE, DRAG = 0.34;
/** ひし形に並べる。1 番が手前、9 番がまん中 */
const RACK = [[0, 0, 1], [-1, 1, 2], [1, 1, 3], [-2, 2, 4], [0, 2, 9], [2, 2, 5], [-1, 3, 6], [1, 3, 7], [0, 4, 8]];
export function createTable(rnd = Math.random) {
  const balls = Array.from({ length: 10 }, (_, n) => ({ n, x: 0, z: 0, vx: 0, vz: 0, on: true, a: 0, dir: 0 })); let live = false, log = { first: 0, in: [], rail: 0 }, ev = [];
  const T = {
    balls, get live() { return live; }, get log() { return log; },
    /** 起きた音: ['hit', 強さ] … を取り出す */ events() { const e = ev; ev = []; return e; },
    rack() { for (const b of balls) { b.on = true; b.vx = b.vz = 0; b.a = 0; } balls[0].x = 0; balls[0].z = D * 0.52; for (const [i, k, n] of RACK) { balls[n].x = i * R * 1.003 + (rnd() - 0.5) * 0.0004; balls[n].z = -D * 0.46 - k * R * 1.7375; } live = false; },
    /** ang = 進む向き（0 = -z）、v = 速さ m/s */
    shoot(ang, v) { const c = balls[0]; c.vx = Math.sin(ang) * v; c.vz = -Math.cos(ang) * v; live = true; log = { first: 0, in: [], rail: 0 }; },
    lowest: () => balls.find((b) => b.n && b.on)?.n || 0, left: () => balls.filter((b) => b.n && b.on).length,
    /** 白い玉を置き直す（ほかの玉と重ならない所） */
    spot(x = 0, z = D * 0.52) { const c = balls[0]; c.on = true; c.vx = c.vz = 0; for (let k = 0; k < 40; k++) { c.x = Math.max(-W + 0.05, Math.min(W - 0.05, x + (k ? (k % 2 ? 1 : -1) * k * 0.012 : 0))); c.z = z; if (balls.every((b) => b === c || !b.on || Math.hypot(b.x - c.x, b.z - c.z) > R * 2.02)) return; } },
    /** 玉をもどす（ナインボールの 9 番） */
    back(n) { const b = balls[n]; b.on = true; b.vx = b.vz = 0; b.x = 0; b.z = -D * 0.46; for (let k = 0; k < 60 && balls.some((q) => q !== b && q.on && Math.hypot(q.x - b.x, q.z - b.z) < R * 2.02); k++) b.z -= 0.012; },
    step(dt) {
      if (!live) return; const n = Math.max(1, Math.ceil(dt / 0.0025)), h = dt / n; let move = false; for (let s = 0; s < n; s++) {
        move = false; for (const b of balls) { if (!b.on) continue; const v = Math.hypot(b.vx, b.vz); if (v < 0.008) { b.vx = b.vz = 0; continue; } move = true; const f = Math.max(0, v - (DRAG + v * 0.09) * h) / v; b.vx *= f; b.vz *= f; b.x += b.vx * h; b.z += b.vz * h; b.a += (v * h) / R; b.dir = Math.atan2(b.vx, b.vz); }
        for (let i = 0; i < 10; i++) { const a = balls[i]; if (!a.on) continue; for (let j = i + 1; j < 10; j++) { const b = balls[j]; if (!b.on) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R || d2 === 0) continue; const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, o = (2 * R - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const q = v * 0.975; a.vx -= q * nx; a.vz -= q * nz; b.vx += q * nx; b.vz += q * nz; if (!i && !log.first) log.first = b.n; if (v > 0.06) ev.push(['hit', Math.min(1, v / 3)]); } }
        for (const b of balls) { if (!b.on) continue; let hole = false; for (const [x, z] of HOLES) if (Math.hypot(b.x - x, b.z - z) < PR) { b.on = false; b.vx = b.vz = 0; log.in.push(b.n); ev.push(['in', b.n]); hole = true; break; } if (hole) continue; const gapX = HOLES.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < PR + 0.034); if (gapX) { if (Math.abs(b.x) > W + 0.05) { b.x = Math.sign(b.x) * (W + 0.05); b.vx *= -0.4; } if (Math.abs(b.z) > D + 0.05) { b.z = Math.sign(b.z) * (D + 0.05); b.vz *= -0.4; } continue; } if (Math.abs(b.x) > W - R && b.x * b.vx > 0) { ev.push(['rail', Math.min(1, Math.abs(b.vx) / 2)]); b.x = Math.sign(b.x) * (W - R); b.vx *= -0.78; log.rail++; } if (Math.abs(b.z) > D - R && b.z * b.vz > 0) { ev.push(['rail', Math.min(1, Math.abs(b.vz) / 2)]); b.z = Math.sign(b.z) * (D - R); b.vz *= -0.78; log.rail++; } }
        if (!move) break;
      } live = move;
    },
    /** ねらいの線: 白い玉が ang に進むと、最初に当たる物。{ x, z 当たる時の白い玉, ball, tx, tz 当てられた玉の進む向き } */
    sight(ang) { const c = balls[0], dx = Math.sin(ang), dz = -Math.cos(ang); let best = 9, hit = null; for (const b of balls) { if (!b.n || !b.on) continue; const x = b.x - c.x, z = b.z - c.z, t = x * dx + z * dz, q = x * x + z * z - t * t; if (t <= 0 || q > 4 * R * R) continue; const s = t - Math.sqrt(4 * R * R - q); if (s < best) { best = s; hit = b; } } const wx = dx ? (Math.sign(dx) * (W - R) - c.x) / dx : 9, wz = dz ? (Math.sign(dz) * (D - R) - c.z) / dz : 9, w = Math.min(wx, wz); if (w < best) { best = w; hit = null; } const x = c.x + dx * best, z = c.z + dz * best; return { x, z, ball: hit, tx: hit ? (hit.x - x) / (2 * R) : 0, tz: hit ? (hit.z - z) / (2 * R) : 0 }; },
  }; T.rack(); return T;
}
/** 相手のねらい: いちばん小さい玉を、入りやすいポケットへ。{ ang, v } */
export function pickShot(T, skill, rnd = Math.random) {
  const c = T.balls[0], b = T.balls[T.lowest()]; if (T.left() === 9) return { ang: (rnd() - 0.5) * 0.01, v: 7 }; let best = null; for (const [hx, hz] of HOLES) { const dx = hx - b.x, dz = hz - b.z, d = Math.hypot(dx, dz), gx = b.x - (dx / d) * 2 * R, gz = b.z - (dz / d) * 2 * R, ax = gx - c.x, az = gz - c.z, l = Math.hypot(ax, az) || 1e-6, cut = (ax * dx + az * dz) / (l * d); if (cut < 0.25 || Math.abs(gx) > W || Math.abs(gz) > D) continue; const clear = T.balls.every((q) => q === c || q === b || !q.on || side(c.x, c.z, gx, gz, q) > 2.05 * R) && T.balls.every((q) => q === c || q === b || !q.on || side(b.x, b.z, hx, hz, q) > 2.05 * R), s = cut * 2.4 - d * 0.6 - l * 0.25 + (clear ? 4 : 0); if (!best || s > best.s) best = { s, ang: Math.atan2(ax, -az), v: Math.min(3.6, 0.9 + (d + l * 0.4) * 0.9 / cut) }; }
  if (!best) best = { ang: Math.atan2(b.x - c.x, -(b.z - c.z)), v: 3 }; return { ang: best.ang + (rnd() - 0.5) * 0.05 * (1 - skill), v: best.v };
}
function side(x0, z0, x1, z1, q) { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((q.x - x0) * dx + (q.z - z0) * dz) / l)); return Math.hypot(q.x - x0 - dx * t, q.z - z0 - dz * t); }
/** ナインボールの判定。{ foul, win, keep 続けて打てる, lose } */
export function judge9(log, low) { const cue = log.in.includes(0), foul = cue || log.first !== low, nine = log.in.includes(9); return { foul, cue, win: nine && !foul, back9: nine && foul, keep: !foul && log.in.some((n) => n > 0) }; }
