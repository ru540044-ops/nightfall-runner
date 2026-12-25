// 主人公の歩き・走り・ジャンプ（純ロジック）。p = { x, y, z, vx, vy, vz, yaw, clip, t … }
/** けんかの動き: 出している間は、ほとんど歩けない */
export const BLOW = new Set(['toss', 'fling', 'punch', 'punchL', 'hook', 'kick', 'swing', 'flinch']);
const STEP = 0.46, R = 0.3, TALL = 1.74, WALK = 1.75, RUN = 5.6;
export function createWalker(solids, at = [0, 0, 0, 0]) {
  const p = { x: at[0], y: at[1], z: at[2], vx: 0, vy: 0, vz: 0, yaw: at[3] || 0, on: true, clip: 'idle', t: 0, from: null, fromT: 0, blend: 1, air: 0, landed: 0, act: null, actT: 0, aim: '', face: 0, stamina: 1, steps: 0, fell: 0 };
  const play = (c) => { if (p.clip === c) return; p.from = p.clip; p.fromT = p.t; p.blend = 0; p.clip = c; p.t = 0; }, wrap = (a) => a - Math.round(a / 6.28319) * 6.28319, hit = [0, 0, 0];
  p.play = (clip, sec) => { p.act = clip; p.actT = sec; play(clip); };
  /** mx, mz = 進みたい向き（世界の座標、長さ 0..1） */
  p.step = (dt, mx, mz, run, jump) => {
    const Z = p.size || 1, tall = TALL * Z, up = STEP * Math.max(0.6, Z);   // 管理者の「体の大きさ」
    const m = Math.min(1, Math.hypot(mx, mz)); if (p.act) { p.actT -= dt; if (p.actT <= 0 || (m > 0.2 && p.act !== 'down' && !BLOW.has(p.act))) p.act = null; } const blow = BLOW.has(p.act), aim = p.aim && !(run && m > 0.3 && p.stamina > 0.02); const stuck = p.act === 'down' || p.act === 'bow'; run = run && m > 0.3 && p.stamina > 0.02; p.stamina = Math.max(0, Math.min(1, p.stamina + (run ? -dt / (26 * (p.fit || 1)) : dt / 9)));
    const sp = stuck ? 0 : (blow ? 0.22 : 1) * m * (run ? RUN * (p.boost || 1) : WALK + m * 0.4) * (Z === 1 ? 1 : Math.sqrt(Z)), k = Math.min(1, dt * (p.on ? 9 : 2.2)), tx = m > 0.02 ? (mx / m) * sp : 0, tz = m > 0.02 ? (mz / m) * sp : 0; p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; if (aim && !stuck && p.face !== null) p.yaw += wrap(p.face - p.yaw) * Math.min(1, dt * 16); else if (m > 0.05 && !stuck && !blow) p.yaw += wrap(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * (run ? 9 : 11));
    if (jump && p.on && !stuck) { p.vy = 5.1 * (p.hop || 1) * (Z > 1 ? Math.sqrt(Z) : 1); p.on = false; p.air = 0; p.act = null; play('jump'); }
    const n = Math.max(1, Math.ceil((Math.hypot(p.vx, p.vz) * dt) / 0.2)); for (let i = 0; i < n; i++) { p.x += (p.vx * dt) / n; p.z += (p.vz * dt) / n; hit[2] = 0; if (!p.ghost && solids.push(p, p.r || Math.min(0.95, R * Z), p.y + up, p.y + tall, hit)) { const d = p.vx * hit[0] + p.vz * hit[1]; if (d < 0) { p.vx -= hit[0] * d; p.vz -= hit[1] * d; } } }
    const g = solids.ground(p.x, p.z, p.y + up, R * 0.6);
    if (p.on) { if (g > p.y - 0.5) { p.y += (g - p.y) * Math.min(1, dt * 18); if (Math.abs(g - p.y) < 0.004) p.y = g; p.vy = 0; } else { p.on = false; p.air = 0; p.vy = 0; } }
    else { p.air += dt; p.vy -= 14.5 * (p.grav || 1) * dt; const top = solids.ceiling(p.x, p.z, p.y + Math.min(1, Z), R * 0.5); if (!p.ghost && p.vy > 0 && p.y + tall + p.vy * dt > top) p.vy = 0; p.y += p.vy * dt; if (p.vy <= 0 && p.y <= g) { p.y = g; p.on = true; p.fell = -p.vy; p.landed = p.vy < -4 ? 0.3 : 0; if (p.vy < -13 && !p.tough) p.play('down', 1.8); p.vy = 0; } }
    const v = Math.hypot(p.vx, p.vz); if (p.landed > 0) p.landed -= dt; if (p.act) play(p.act); else if (!p.on) { if (p.clip !== 'jump' || p.t > 0.5) play(p.air > 0.55 || p.clip === 'fall' ? 'fall' : p.air > 0.12 ? 'jump' : p.clip); } else if (aim) play(v < 0.25 ? p.aim : p.aim + 'Walk'); else play(p.landed > 0 && v < 1 ? 'land' : v < 0.25 ? 'idle' : v < 2.6 ? 'walk' : v < 4.2 ? 'jog' : 'run');
    p.speed = v; if (p.blend < 1) p.blend = Math.min(1, p.blend + dt * 6.5); p.t += (dt / (Z === 1 ? 1 : Math.sqrt(Z))) * (aim && v > 0.25 ? (Math.sin(p.yaw) * p.vx + Math.cos(p.yaw) * p.vz < -0.1 ? -v : v) / 1.11 : p.clip === 'walk' ? v / 1.11 : p.clip === 'jog' ? v / 2.4 : p.clip === 'run' ? Math.min(2.2, v / 4.3) : 1); p.fromT += dt; if (p.on && v > 0.4) p.steps += (v * dt) / (v > 3 ? 1.25 : 0.72);
  };
  p.TALL = TALL; return p;
}
