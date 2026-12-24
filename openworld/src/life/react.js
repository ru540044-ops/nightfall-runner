// 街の人の、けんかの時の動き（純ロジック）: びくっとする・手を上げる・頭をかかえる・やり返す・見物する。crowd.js の 1 人ぶんの動きのかわりに呼ばれる
import { MOVES, inFront } from '../play/fight-rules.js';

const wrap = (a) => a - Math.round(a / 6.28319) * 6.28319, FIST = ['punch', 'punch2', 'punch3', 'kick'];
/** hit(dmg, p) = 主人公に当たった時、foe() = 主人公 { x, y, z, ok なぐれるか } */
export function createReact({ hit, foe, rnd = Math.random }) {
  let busy = 0; const turn = (p, x, z, dt, k = 8) => { p.yaw += wrap(Math.atan2(x - p.x, z - p.z) - p.yaw) * Math.min(1, dt * k); };
  /** (tx, tz) へ speed で進む */
  function go(p, tx, tz, speed, dt, env, k = 8) { turn(p, tx, tz, dt, k); p.v += (speed - p.v) * Math.min(1, dt * 6); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; settle(p, dt, env); }
  const settle = (p, dt, env) => { env.solids?.push(p, 0.3, p.y + 0.5, p.y + 1.6); p.y += (env.walkY(p.x, p.z) - p.y) * Math.min(1, dt * 10); }, start = (p, play, clip) => { play(p, clip); p.t = 0; };
  /** 逃げる。sec 秒、いまの相手から離れる方へ */
  function flee(p, sec = 7) { const m = foe(); p.up = p.duck = p.mad = p.gawk = 0; p.blow = null; p.fear = sec; p.fx = m.x; p.fz = m.z; p.talking = false; if (p.state === 'stay') p.state = 'walk'; p.on = 0; }
  function fight(p, dt, play, env) {
    const m = foe(), d = Math.hypot(m.x - p.x, m.z - p.z); p.mad -= dt * (d > 24 ? 4 : 1); if (!m.ok) p.mad -= dt * 4; if (p.mad <= 0) { p.blow = null; return false; } p.cool = (p.cool ?? 0.5) - dt;
    if (p.blow) { const b = p.blow, V = MOVES[b.k]; b.t += dt; turn(p, m.x, m.z, dt, b.t < V.at ? 9 : 2); if (!b.done && b.t >= V.at) { b.done = 1; if (m.ok && inFront(p, p.yaw, m.x, m.z, V.reach + 0.1, 0.9)) hit(Math.round(V.dmg * (p.pow || 0.6)), p, V); } if (b.t >= V.sec) p.blow = null; p.v = 0; settle(p, dt, env); return true; }
    const near = p.gap || 1.2; if (d < near + 0.35 && p.cool <= 0 && busy < 2 && m.ok) { const k = p.club ? 'swing' : FIST[Math.floor(rnd() * 3.99)]; p.blow = { k, t: 0, done: 0 }; p.cool = 1 + rnd() * 1.3; start(p, play, MOVES[k].clip); return true; }
    let tx = m.x, tz = m.z; for (const q of env.mates || []) if (q !== p && q.mad > 0) { const ax = p.x - q.x, az = p.z - q.z, l = Math.hypot(ax, az); if (l < 1.3 && l > 0.01) { tx += (ax / l) * 1.4; tz += (az / l) * 1.4; } } const want = d < near ? 0 : d > 4 ? p.fast || 4.9 : 2.3; if (want) go(p, tx, tz, want, dt, env); else { p.v = 0; turn(p, m.x, m.z, dt); settle(p, dt, env); } play(p, p.v > 2.6 ? 'run' : p.v > 0.3 ? 'walk' : 'guard'); return true;
  }
  /** 1 人ぶん。true = ふだんの動きはしない */
  function mind(p, dt, play, env) {
    if (p.stun > 0) { p.stun -= dt; if (p.clip !== 'flinch') start(p, play, 'flinch'); p.v = 0; settle(p, dt, env); if (p.stun <= 0) p.t = 0; return true; } const m = foe();
    if (p.up > 0) { p.up -= dt; turn(p, m.x, m.z, dt); play(p, 'hands'); p.v = 0; if (p.up <= 0) flee(p, 9); return true; }
    if (p.duck > 0) { p.duck -= dt; play(p, 'cower'); p.v = 0; if (p.duck <= 0) flee(p, 6); return true; }
    if (p.mad > 0 && fight(p, dt, play, env)) return true;
    if (p.gawk > 0 && !(p.fear > 0)) { p.gawk -= dt; turn(p, m.x, m.z, dt, 5); play(p, p.film ? 'phone' : 'idle'); p.v = 0; return true; } return false;
  }
  return { mind, flee, go, turn, settle, start,
    /** 1 こまの初め: いま何人が、手を出しているか */
    count(list) { busy = 0; for (const p of list) if (p.blow) busy++; },
    /** 手を上げさせる。初めての時 true */
    raise(p, sec = 1.4) { const first = !(p.up > 0); p.mind ||= mind; p.up = Math.max(p.up || 0, sec); p.mad = p.duck = p.gawk = p.fear = 0; p.blow = null; p.talking = false; return first; },
    anger(p, sec = 16) { p.mind ||= mind; p.mad = sec; p.up = p.duck = p.gawk = p.fear = 0; p.talking = false; p.cool = 0.4 + rnd() * 0.5; }, duck(p, sec = 5) { p.mind ||= mind; p.duck = sec; p.mad = p.up = p.gawk = 0; p.talking = false; },
    stun(p, sec = 0.5) { p.mind ||= mind; p.stun = sec; p.blow = null; p.talking = false; p.clip = p.clip === 'flinch' ? 'guard' : p.clip; }, gawk(p, sec, film) { if (p.mad > 0 || p.up > 0 || p.down > 0 || p.follow || p.talking) return; p.mind ||= mind; p.gawk = sec; p.film = film; },
  };
}
