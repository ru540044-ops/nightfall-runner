// 管理者の「自分の力」: 飛ぶ・壁を通りぬける・無敵・大きさ・姿を消す・自由なカメラ。game.js が、指の入力を読んだすぐ後に毎こま呼ぶ
const CRUISE = 17, DASH = 64, TOP = 300, LEASH = 160, TALL = 1.74, wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
/** 見ている向きと、指の入力 → 進む向き（長さ 0..1）。少し下を見ているだけなら、水平に進む */
export function heading(yaw, pitch, ix, iy, up, out = [0, 0, 0]) {
  const s = Math.sin(yaw), c = Math.cos(yaw), p = Math.abs(pitch) < 0.24 ? 0 : pitch - Math.sign(pitch) * 0.24, k = Math.cos(p); out[0] = ix * c - iy * s * k; out[1] = iy * Math.sin(p) + up; out[2] = -ix * s - iy * c * k; const l = Math.hypot(out[0], out[1], out[2]); if (l > 1) { out[0] /= l; out[1] /= l; out[2] /= l; } return out;
}
export function createPower(X, P) {
  const { G, save, hud, touch } = X, S = { fly: false, ghost: false, god: false, hide: false, pick: false, size: 1, grav: 1, boost: 1, eye: null }, v = [0, 0, 0], d = [0, 0, 0], hit = [0, 0, 0]; let named = false, soft = false;
  const name = (on) => { if (named === on) return; named = on; for (const [k, a, b] of [['jump', '上へ', 'ジャンプ'], ['kick', '下へ', '蹴る']]) { const t = touch.btns[k], n = on ? a : b; t.querySelector('em').textContent = n; t.setAttribute('aria-label', n); } };
  const lift = (I) => (I.keys.has('Space') || I.hold.has('jump') ? 1 : 0) - (I.keys.has('KeyX') || I.keys.has('KeyK') || I.hold.has('kick') ? 1 : 0), eat = (I) => { for (const k of ['jump', 'kick']) I.take(k); };
  const outside = () => G.mode === 'walk' && !G.room && !P.fun.game && !P.basket.on && !G.seat && !P.fish.on && !(P.hold > 0);
  function flight(dt, I) {
    const m = G.me, C = G.cam, Z = m.size || 1, sp = (I.run ? DASH : CRUISE) * Math.max(0.5, Math.sqrt(Z)), k = Math.min(1, dt * 3.2); heading(C.yaw, C.pitch, I.x, I.y, lift(I), d); eat(I); for (let i = 0; i < 3; i++) v[i] += (d[i] * sp - v[i]) * k; const flat = Math.hypot(v[0], v[2]), go = Math.hypot(flat, v[1]), n = Math.max(1, Math.ceil((go * dt) / 0.3)), r = Math.min(1, 0.4 * Z), h = dt / n;
    for (let i = 0; i < n; i++) {
      m.x += v[0] * h; m.z += v[2] * h; let g = 0; if (S.ghost) g = G.solids.ground(m.x, m.z, 0.6, 0.2); else { hit[2] = 0; if (G.solids.push(m, r, m.y + 0.15, m.y + TALL * Z, hit)) { const q = v[0] * hit[0] + v[2] * hit[1]; if (q < 0) { v[0] -= hit[0] * q; v[2] -= hit[1] * q; } } g = G.solids.ground(m.x, m.z, m.y + 0.6, 0.2); if (v[1] > 0) { const c = G.solids.ceiling(m.x, m.z, m.y + 1, 0.2); if (m.y + TALL * Z + v[1] * h > c) v[1] = 0; } }
      m.y = Math.max(g, 0, Math.min(TOP, m.y + v[1] * h)); }
    m.vx = v[0]; m.vz = v[2]; m.vy = 0; m.on = false; m.air = 0; m.speed = flat; m.t += dt; m.fromT += dt; if (m.blend < 1) m.blend = Math.min(1, m.blend + dt * 6.5); if (m.clip !== 'idle') m.play('idle', 0.01); if (flat > 0.6) m.yaw += wrap(Math.atan2(v[0], v[2]) - m.yaw) * Math.min(1, dt * 8); m.tilt = (m.tilt || 0) + (Math.min(1.2, flat / 26) - (m.tilt || 0)) * Math.min(1, dt * 4);
  }
  function look(dt, I) {
    if (I.take('view')) return free();
    const e = S.eye, m = G.me; e.yaw = wrap(e.yaw - I.lookX); e.pitch = Math.max(-1.5, Math.min(1.5, e.pitch - I.lookY)); heading(e.yaw, e.pitch, I.x, I.y, lift(I), d); const sp = I.run ? 42 : 9, k = Math.min(1, dt * 6); for (let i = 0; i < 3; i++) e.v[i] += (d[i] * sp - e.v[i]) * k; e.x += e.v[0] * dt; e.y = Math.max(0.3, Math.min(TOP, e.y + e.v[1] * dt)); e.z += e.v[2] * dt; const q = Math.hypot(e.x - m.x, e.z - m.z); if (q > LEASH) { e.x = m.x + ((e.x - m.x) / q) * LEASH; e.z = m.z + ((e.z - m.z) / q) * LEASH; }
    G.cam.fix = e; I.x = I.y = I.lookX = I.lookY = 0; I.gas = I.brake = 0; I.hand = false; for (const k of ['jump', 'kick', 'hit', 'use', 'view', 'arm']) I.take(k);
  }
  const free = () => { if (S.eye) { if (G.cam.fix === S.eye) G.cam.fix = null; S.eye = null; G.cam.snap(); } };
  return Object.assign(S, {
    /** 1 こま（入力を読んだ後、主人公が動く前） */
    step(dt, I) {
      const m = G.me, ok = outside(); if (S.eye && (G.room || P.fun.game || G.mode === 'fly' || (G.cam.fix && G.cam.fix !== S.eye))) free(); if (S.eye) look(dt, I);
      if (S.god) { save.food = Math.max(save.food, 60); save.mood = Math.max(save.mood, 60); m.stamina = 1; if (G.ride) G.ride.hp = 100; } if (G.ride) G.ride.turbo = S.boost; m.tough = S.god || soft; m.grav = S.grav; m.size = G.room || P.fun.game ? 1 : S.size; m.ghost = S.ghost && ok; G.hid = S.hide;
      const sky = S.fly && ok; if (sky && !m.sky) { v[0] = m.vx; v[1] = 2.5; v[2] = m.vz; } if (!sky && m.sky) { m.tilt = 0; m.vy = 0; soft = true; } /* 飛ぶのをやめて落ちた時は、けがをしない */ else if (m.on) soft = false; m.sky = sky; name(sky || !!S.eye); if (sky) flight(dt, S.eye ? { x: 0, y: 0, run: false, keys: new Set(), hold: new Set(), take() {} } : I);
    },
    /** 自由なカメラ。今見えている所から始める */
    cam(on) { if (!on) return free(); const a = X.camera.at; S.eye = { x: a.x, y: Math.max(0.5, a.y), z: a.z, yaw: a.yaw, pitch: a.pitch, fov: innerHeight > innerWidth ? 72 : 60, v: [0, 0, 0] }; },
    /** 全部もとに戻す */
    reset() { free(); Object.assign(S, { fly: false, ghost: false, god: false, hide: false, pick: false, size: 1, grav: 1, boost: 1 }); for (const r of G.rides) r.turbo = 1; hud.say('力を、もとに戻しました。', 2); },
  });
}
