// 線路への転落・電車の急停止・人身事故の後（非常ベル・見合わせ・駅員）。血と死ぬ事は death.js、決まりは accident-rules.js
import { floorOf } from '../../life/platform-crowd.js';
import { GAP } from '../../life/rail.js';
import { BEND } from '../../world/bend.js';
import { EDGE, RISE, exitOf, locate, spot } from '../../world/real/platform.js';
import { CHECK, DECEL, FALL, HOLD, KILL_V, STAY, brakeAt, canPush, fallPose, inWay, pushable } from './accident-rules.js';
import { VOICE } from './voice.js';

const NAVY = [0.012, 0.022, 0.06], INK = [0.02, 0.02, 0.025], HI = [0.75, 0.32, 0.02], Q = {}, W = {}, O = {}, hyp = Math.hypot, LOW = RISE - 0.1;
export function createRailAccident(X, P, T) {
  const { G, hud, sound } = X, S = sound.station, F = () => P.fight, death = () => P.fight.death, V = () => VOICE[G.land.base === 'us' ? 'us' : 'jp']; let fallen = [], shoves = [], staff = [], bell = 0, ring = 0, lines = [], stops = [], warned = 0, hitMe = 0;
  const near01 = (x, z) => Math.max(0, 1 - hyp(x - G.me.x, z - G.me.z) / 90), later = (t, f) => lines.push({ t, f }), say = (t, sec = 5) => { if (T.here || G.mode === 'train') hud.say('「' + t + '」', sec); };
  const lift = (p, a, d, up) => { const P2 = p.fell.P, o = spot(P2, Math.max(0.5, Math.min(P2.len - 0.5, a)), d, O); p.x = o.x; p.z = o.z; p.y = o.y - BEND.high(o.x, o.z) + up; return o; };
  const A = {
    get fallen() { return fallen; }, get staff() { return staff; }, get stops() { return stops; },
    /** 主人公が、線路に下りているか */
    down(m) { if (!T.here || m.sky) return false; const q = locate(T.here, m.x, m.z, W); return !!q && q.d < 0.1 && m.y < floorOf(T.here, q.a, 0.2) - 0.55; },
    /** 後ろから押せる人がいる時のボタン */
    near(m, here, q) {
      const b = victim(m, here, q); return b && { what: 'act', label: '線路に突き落とす', f: () => A.shove(b, here) };
    },
    shove(p, here) { const m = G.me; if (!pushable(p)) return; m.yaw = Math.atan2(p.x - m.x, p.z - m.z); m.play('punch', 0.45); sound.blows.miss(1); X.dialog.close(); p.talking = false; shoves.push({ p, here, t: 0 }); },
    /** 線路に落ちる。落ちない人は、ふちにもどす */
    fall(p, q) {
      const here = p.st?.P || T.here; if (!here || p.fell) return; const w = q || locate(here, p.x, p.z, Q); if (!w) return; if (p.dead || !pushable({ ...p, down: 0 }) || T.beside(here, w.a)) { const o = spot(here, w.a, 0.25, O); p.x = o.x; p.z = o.z; p.kx = p.kz = 0; return; }
      p.fell = { P: here, a: w.a, d: w.d, t: 0, by: 1 }; p.keep = 1; p.down = 0; p.kx = p.kz = 0; p.up = p.duck = p.mad = p.stun = p.gawk = p.fear = 0; p.blow = null; p.talking = false; p.phone = false; p.st && (p.st.legs = null); p.v = 0; fallen.push(p); F().bub.say(p, 'うわあっ！？', 1.6, 'bad'); F().crime(3, p, true); P.sns.event('push'); alarm(here, w.a);
    },
    step(dt) {
      for (let i = shoves.length - 1; i >= 0; i--) { const s = shoves[i], p = s.p; s.t += dt; if (p.dead || p.fell || !G.crowd.list.includes(p)) { shoves.splice(i, 1); continue; } if (s.t < 0.16) continue; const q = locate(s.here, p.x, p.z, Q); if (!q) { shoves.splice(i, 1); continue; } if (!s.hit) { s.hit = 1; sound.blows.hit(0.8); G.cam.shake = Math.max(G.cam.shake, 0.2); p.stun = 0.6; F().react.stun(p, 0.6); if (p.st) p.st.legs = null; } const d = q.d - dt * 5.5, o = spot(s.here, q.a, d, O); p.x = o.x; p.z = o.z; p.shoved = 1; if (d < -0.12 || T.beside(s.here, q.a)) { shoves.splice(i, 1); p.shoved = 0; A.fall(p, { a: q.a, d }); } }
      if (fallen.length) { for (let i = fallen.length - 1; i >= 0; i--) if (body(fallen[i], dt)) fallen.splice(i, 1); } trains(dt); player(dt);
      if (bell > 0) { bell -= dt; if ((ring -= dt) < 0) { ring = 1.5; S.alarm(T.here ? 1 : 0.4); } } for (let i = lines.length - 1; i >= 0; i--) if ((lines[i].t -= dt) <= 0) lines.splice(i, 1)[0].f(); for (let i = stops.length - 1; i >= 0; i--) if ((stops[i].t -= dt) <= 0) { const s = stops.splice(i, 1)[0]; G.rail.open(s.route); staff = staff.filter((q) => q.s !== s); S.chime(0.9, G.land.base === 'us'); say(V().open({ route: s.name })); }
      for (const s of staff) move(s, dt);
    },
    people(people, D) { for (const s of staff) if (hyp(s.x - G.me.x, s.z - G.me.z) < 120) people.add(s, D(s)); },
    lost() { for (const p of fallen) p.gone = 1; fallen = []; shoves = []; staff = []; lines = []; stops = []; bell = 0; },
  };
  /** 押せる人: 自分より線路の側にいて、すぐ前に立っている */
  function victim(m, here, q) { if (q.off || q.d < 0.4 || q.d > 3.2 || T.beside(here, q.a) || F().out || G.me.act || P.cash.on) return null; const o = spot(here, q.a, 0, O); let b = null, v = 9; for (const p of G.crowd.list) { if (p.st?.P !== here || !pushable(p) || p.st.d === undefined || hyp(p.x - m.x, p.z - m.z) > 1.5 || p.st.legs?.length) continue; const l = (p.x - m.x) * o.ux + (p.z - m.z) * o.uz; if (!canPush(q.d, p.st.d, l) || Math.abs(l) > v) continue; v = Math.abs(l); b = p; } return b; }
  /** ベル・声・近くの電車を止める */
  function alarm(here) { bell = Math.max(bell, 9); ring = 0.4; P.station.crowd?.clear(here); later(1.1, () => say(V().fall, 4)); for (const p of G.crowd.list) if (p.st?.P === here && p.seed > 0.5 && !p.fell && !p.dead) { later(0.4 + p.seed, () => !p.fell && !p.dead && F().bub.say(p, ['人が落ちた！', '電車を止めて！', '早く上がって！'][Math.floor(p.seed * 97) % 3], 2.4)); break; } }
  /** 落ちた人の 1 こま。終わったら true */
  function body(p, dt) {
    const f = p.fell; if (p.dead) return true; if (!G.crowd.list.includes(p)) return true; if (p.down > 0) return false; f.t += dt; const q = fallPose(f.t, f.d, LOW), c = G.crowd.play; if (!q) { p.fell = null; p.keep = 1; const o = spot(f.P, f.a, 0.7, O); p.x = o.x; p.z = o.z; p.y = o.y - BEND.high(o.x, o.z); p.fear = 9; p.st ||= { P: f.P, a: f.a, d: 0.7, ta: f.a, td: 0.7, legs: null, then: 'wait', still: 'idle', mode: 'wait' }; p.st.mode = 'wait'; F().bub.say(p, '警察！ だれか警察を呼んで！', 3, 'bad'); return true; }
    if (!f.land && f.t > FALL.drop) { f.land = 1; sound.blows.fall(); death().wound(p, 'fist', 8, 0, 1); } f.now = q[0]; const o = lift(p, f.a, q[0], q[1]); if (q[2] === 'walk' || f.t > FALL.drop + FALL.lie) p.yaw = Math.atan2(-o.uz * f.P.side, o.ux * f.P.side); p.v = q[2] === 'walk' ? 1.1 : 0; c(p, q[2]); return false;
  }
  /** 線路にいる人 [線路, 道のり, 人, ふちから] */
  function targets() { const L = []; for (const p of fallen) if (!p.dead && p.fell && inWay(p.fell.now ?? p.fell.d)) L.push([G.rail.loops[p.fell.P.k], p.fell.P.s0 + p.fell.a, p]); const m = G.me; if (T.here && G.mode === 'walk' && !G.room && A.down(m)) { const q = locate(T.here, m.x, m.z, W); if (q && inWay(q.d)) L.push([G.rail.loops[T.here.k], T.here.s0 + q.a, m]); } return L; }
  function trains(dt) {
    const L = targets(); if (!L.length) return; const on = death().on; for (const t of G.rail.trains) {
      if (!t.near) continue; for (const [loop, s, who] of L) {
        if (t.L !== loop || t.s > s + 6) continue; const gap = s - t.s - 0.5; if (t.v < 0.3) { if (gap < 60 && t.wait <= 0 && !(t.halt > 1)) t.halt = 1.5; else if (gap < 60 && t.wait > 0 && t.wait < 3) t.wait = 3; continue; }
        if (gap < brakeAt(t.v, on) && !(t.halt > 0)) { t.halt = CHECK; S.horn(0.4 + 0.6 * near01(who.x, who.z)); S.brake(0.3 + 0.7 * near01(who.x, who.z)); if (G.train === t) hud.say('急ブレーキです！ 何かにつかまってください！', 3); later(6, () => { if (!stops.length) say(V().safe, 4); }); }
        if (!on && t.halt > 0 && gap < 6) t.v = Math.min(t.v, Math.sqrt(Math.max(0, 2 * DECEL * (gap - 1.6)))); if (gap > t.v * dt + 0.3) continue; if (who === G.me) continue; /* 主人公は player() で見る */ if (t.v >= KILL_V && on) hit(who, t); else { t.v = 0; t.halt = Math.max(t.halt, CHECK); }
      }
    }
  }
  /** はねられた: 血しぶきと血だまりだけ。体はそのまま、線路のわきへ飛ぶ */
  function hit(p, t) {
    const f = p.fell, o = spot(f.P, f.a, 0, O), dx = o.ux, dz = o.uz, v = t.v; death().wound(p, 'train', 60, dx, dz); if (!death().kill(p, 'train', dx, dz)) { t.v = 0; t.halt = CHECK; return; } S.thump(1); for (let i = 0; i < 2; i++) death().blood.burst(p.x, p.y + 0.7 + i * 0.5, p.z, dx + (i - 0.5) * 0.8, dz, 1); const a = Math.min(f.P.len - 1, f.a + 2 + v * 0.35), q = spot(f.P, a, -EDGE * 2 - 0.35, W); death().blood.pool(p.x, p.y, p.z, 1.6); p.x = q.x; p.z = q.z; p.y = q.y - BEND.high(q.x, q.z) - LOW; p.yaw = Math.atan2(dx, dz) + 0.4; G.cam.shake = Math.max(G.cam.shake, 0.5 * near01(p.x, p.z)); after(f.P, f.a, t);
  }
  /** 人身事故の後 */
  function after(here, a, t) {
    const s = { t: HOLD, route: t.route, name: t.name }; for (let i = stops.length - 1; i >= 0; i--) if (stops[i].route === t.route) { const old = stops.splice(i, 1)[0]; staff = staff.filter((q) => q.s !== old); } stops.push(s); G.rail.hold(t.route, HOLD + 5); t.halt = STAY; bell = 14; P.station.crowd?.clear(here); P.sns.event('railstop'); later(7, () => { S.chime(1, G.land.base === 'us'); say(V().stop({ route: t.name, name: here.name }), 6); }); if (G.train === t) hud.say('この電車は、事故のため止まりました。', 4);
    const e = exitOf(here); for (let i = 0; i < 3; i++) { const o = spot(here, e.a, e.d, {}); staff.push({ s, here, kind: ['suit', 'worker', 'suit'][i], x: o.x, z: o.z, y: o.y - BEND.high(o.x, o.z), yaw: 0, a: e.a, d: e.d, ta: Math.max(1, Math.min(here.len - 1, a + (i - 1) * 2.4)), td: 0.85 + (i % 2) * 0.35, wait: 4 + i * 1.1, clip: 'idle', t: i, fromT: 0, blend: 1, from: null, size: 1, skin: 1, top: i === 1 ? HI : NAVY, low: INK, hair: null, cap: 1, v: 0, seed: 0.3 + i * 0.2, still: ['phone', 'cower', 'idle2'][i] }); }
  }
  /** 駅員: 階段から走って来る */
  function move(s, dt) { s.t += dt; if ((s.wait -= dt) > 0) return; const lane = 1.3, far = Math.abs(s.ta - s.a), d1 = far > 1.5 ? lane : s.td, k = Math.min(1, dt * 3); s.d += (d1 - s.d) * k; const step = Math.min(far, 3.6 * dt); s.a += Math.sign(s.ta - s.a) * step; const o = spot(s.here, s.a, s.d, O); s.x = o.x; s.z = o.z; s.y = o.y - BEND.high(o.x, o.z); const run = far > 0.3, w = Math.sign(s.ta - s.a) || 1; s.yaw = run ? Math.atan2(o.ux * w, o.uz * w) : Math.atan2(o.uz * s.here.side, -o.ux * s.here.side); const c = run ? 'run' : s.still; if (s.clip !== c) { s.from = s.clip; s.fromT = s.t; s.blend = 0; s.clip = c; } if (s.blend < 1) s.blend = Math.min(1, s.blend + dt * 5); }
  /** 主人公と電車: 線路の上なら、はねられて病院。ふちに立っていると、注意の声 */
  function player(dt) {
    const m = G.me; hitMe -= dt; warned -= dt; if (G.mode !== 'walk' || G.room || F().out || hitMe > 0 || !G.rail) return; if (T.here && warned < 0) { const q = locate(T.here, m.x, m.z, W); if (q && !q.off && (q.d < 0.35 || A.down(m))) { const n = T.next(T.here); if (n && !n.here && n.sec < 26) { warned = 14; say(V().near, 3); if (A.down(m)) { bell = Math.max(bell, 5); } } } }
    for (const t of G.rail.trains) { if (!t.near || t.v < 0.4) continue; for (const c of t.cars) { const dx = m.x - c.x, dz = m.z - c.z; if (c.hide || dx * dx + dz * dz > GAP * GAP * 0.4) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), along = dx * s + dz * k, side = dx * k - dz * s; if (Math.abs(along) > GAP / 2 + 0.2 || Math.abs(side) > 1.6 || m.y > c.y + 2.6 || m.y < c.y - 1.8) continue; hitMe = 6; if (t.v > KILL_V) { S.thump(1); t.halt = Math.max(t.halt, CHECK); S.brake(1); F().hurt(400, null); if (F().out) G.cam.shake = 1.2; } const o = Math.sign(side) || 1; m.x += k * o * (1.95 - Math.abs(side)); m.z += -s * o * (1.95 - Math.abs(side)); return; } }
  }
  return A;
}
