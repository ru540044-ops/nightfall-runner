// ボウリングの決まり（純ロジック）: 玉とピンのぶつかり（平らな円の動き）・倒れ方・点の数え方
export const LANE = { L: 18.29, W: 1.0541, R: 0.108, PR: 0.0605, GAP: 0.3048 };
const M = 6.4, P = 1.55;
/** ピンの場所 [x, z]（z = ファウルラインからの距離） */
export const SPOTS = [0, 1, 2, 3].flatMap((r) => Array.from({ length: r + 1 }, (_, i) => [(i - r / 2) * LANE.GAP, LANE.L + r * LANE.GAP * 0.866]));
export function createLane() {
  const ball = { x: 0, z: 0, vx: 0, vz: 0, hook: 0, spin: 0, y: LANE.R, gut: 0, on: false }, pins = SPOTS.map(([x, z]) => ({ x, z, x0: x, z0: z, vx: 0, vz: 0, t: 0, dir: 0, down: false, out: false })); let t = 0;
  const hit = (a, b, ra, rb, ma, mb, e) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-6, o = ra + rb - d; if (o <= 0) return 0; const nx = dx / d, nz = dz / d, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, s = ma + mb; a.x -= (nx * o * mb) / s; a.z -= (nz * o * mb) / s; b.x += (nx * o * ma) / s; b.z += (nz * o * ma) / s; if (v <= 0) return 0; const j = ((1 + e) * v) / s; a.vx -= j * mb * nx; a.vz -= j * mb * nz; b.vx += j * ma * nx; b.vz += j * ma * nz; return v; };
  const L = {
    ball, pins, get on() { return ball.on; }, get t() { return t; }, standing: () => pins.filter((p) => !p.down && !p.out).length,
    /** x 立つ所・aim 向き（ラジアン）・speed m/s・hook 曲がり（-1..1） */
    roll({ x = 0, aim = 0, speed = 7.6, hook = 0 }) { Object.assign(ball, { x, z: 0, vx: Math.sin(aim) * speed, vz: Math.cos(aim) * speed, hook, spin: 0, y: LANE.R, gut: 0, on: true }); t = 0; },
    /** 全部立て直す / 残ったピンだけ、元の場所へ */
    rack(all = true) { for (const p of pins) { if (all) p.out = false; else if (p.down) p.out = true; p.down = false; p.t = 0; p.vx = p.vz = 0; if (all || !p.out) { p.x = p.x0; p.z = p.z0; } } ball.on = false; },
    /** 戻り値: ぶつかった強さ（0 = 何も無い）。終わったら on = false */
    step(dt) {
      if (!ball.on) return 0; let v = 0; const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; for (let k = 0; k < n; k++) {
        t += h; if (ball.z < LANE.L + 1.4) { const g = Math.max(0, ball.z / LANE.L - 0.45); if (!ball.gut) ball.vx += ball.hook * 2.3 * g * h; ball.x += ball.vx * h; ball.z += ball.vz * h; ball.vz *= 1 - 0.028 * h; ball.spin += (ball.vz * h) / LANE.R; if (!ball.gut && Math.abs(ball.x) > LANE.W / 2) { ball.gut = Math.sign(ball.x); ball.vx = 0; } if (ball.gut) { ball.x += (ball.gut * (LANE.W / 2 + 0.12) - ball.x) * Math.min(1, h * 14); ball.y += (0.03 - ball.y) * Math.min(1, h * 12); } } else ball.y = Math.max(-0.5, ball.y - 3 * h);
        for (let i = 0; i < 10; i++) { const p = pins[i]; if (p.out) continue; const r = LANE.PR + (p.down ? Math.min(0.055, p.t * 0.4) : 0); if (!ball.gut && ball.z < LANE.L + 1.4) v = Math.max(v, hit(ball, p, LANE.R, r, M, P, 0.62)); for (let j = i + 1; j < 10; j++) { const q = pins[j]; if (!q.out) v = Math.max(v, hit(p, q, r, LANE.PR + (q.down ? Math.min(0.055, q.t * 0.4) : 0), P, P, 0.7)); } }
        for (const p of pins) { const s = Math.hypot(p.vx, p.vz); if (s > 0) { if (!p.down && (s > 0.3 || Math.hypot(p.x - p.x0, p.z - p.z0) > 0.026)) { p.down = true; p.dir = Math.atan2(p.vx, p.vz); } const f = Math.max(0, s - 2.6 * h) / s; p.vx *= f; p.vz *= f; p.x += p.vx * h; p.z += p.vz * h; if (Math.abs(p.x) > LANE.W / 2 + 0.16) { p.x = Math.sign(p.x) * (LANE.W / 2 + 0.16); p.vx *= -0.35; } } if (p.down) p.t += h; }
      } if (t > 2 && (ball.z > LANE.L + 1.3 || Math.hypot(ball.vx, ball.vz) < 0.2)) { L.rest = (L.rest || 0) + dt; if (L.rest > 1.5) { L.rest = 0; ball.on = false; } } else L.rest = 0; return v;
    },
  }; return L;
}
/** 投げた本数の列 → フレームごとの点。frames = 遊ぶ回数。戻り値 { rows: [{ rolls: 文字…, sum }], total, done } */
export function score(rolls, frames = 10) {
  const rows = []; let i = 0, sum = 0; for (let f = 0; f < frames; f++) {
    const a = rolls[i], b = rolls[i + 1], c = rolls[i + 2], last = f === frames - 1, S = [], say = (v, spare) => (v === undefined ? '' : spare ? '／' : v === 10 ? '×' : v === 0 ? '−' : String(v)); let pts = null;
    if (a === undefined) { rows.push({ rolls: [], sum: null }); continue; }
    if (last) { const st = a === 10, sp = !st && a + b === 10; S.push(say(a), say(b, sp)); if (st || sp) { S.push(say(c, st && b !== 10 && b + c === 10)); if (c !== undefined) pts = a + b + c; } else if (b !== undefined) pts = a + b; i += 3; } else if (a === 10) { S.push('×'); if (c !== undefined) pts = 10 + b + c; i += 1; } else { S.push(say(a), say(b, a + b === 10)); if (b !== undefined) { if (a + b === 10) { if (c !== undefined) pts = 10 + c; } else pts = a + b; } i += 2; }
    if (pts !== null && rows.every((q) => q.sum !== null)) { sum += pts; rows.push({ rolls: S, sum }); } else rows.push({ rolls: S, sum: null });
  } const z = rows[frames - 1]; return { rows, total: sum, done: z.sum !== null };
}
/** 次に投げる所: { frame, ball 0..2, fresh ピンを全部立て直すか } */
export function turnOf(rolls, frames = 10) {
  let i = 0; for (let f = 0; f < frames; f++) { const last = f === frames - 1, a = rolls[i], b = rolls[i + 1], c = rolls[i + 2]; if (a === undefined) return { frame: f, ball: 0, fresh: true }; if (last) { if (b === undefined) return { frame: f, ball: 1, fresh: a === 10 }; if ((a === 10 || a + b === 10) && c === undefined) return { frame: f, ball: 2, fresh: b === 10 || a + b === 10 }; return null; } if (a === 10) { i++; continue; } if (b === undefined) return { frame: f, ball: 1, fresh: false }; i += 2; } return null;
}
/** 点 → ひとこと */
export const praise = (n, all) => (all ? 'ストライク！！' : n === 0 ? 'ガター…。' : n >= 8 ? `${n} 本！ おしい！` : `${n} 本`);
