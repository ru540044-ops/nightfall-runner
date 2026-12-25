// 駅のホームの人（純ロジック）: 階段から来て、ドアの所に並んで待ち、電車が着くと乗る。降りた人は、階段へ歩いて行く。子どもは出さない
import { BEND } from '../world/bend.js';
import { EVERY, STAIR, exitOf, locate, spot } from '../world/real/platform.js';
import { GAP } from './rail.js';

const DOORS = [7.2, 2.34, -2.52, -7.38], O = {}, Q = {}, wrap = (a) => a - Math.round(a / 6.28319) * 6.28319;
/** ホーム P に、長さ long の電車が止まった時の、ドアの場所（始まりから m） */
export function doorsOf(P, long) { if (P.doors?.long === long) return P.doors; const o = [], n = Math.round(long / GAP); for (let i = 0; i < n; i++) for (const k of DOORS) { const a = P.len / 2 + long / 2 - i * GAP - GAP / 2 + k; if (a > 0.8 && a < P.len - 0.8) o.push(a); } o.long = long; return (P.doors = o); }
/** (a, d) が、階段の穴の上か */
export const inHole = (P, a, d, w) => P.stair >= 0 && a > P.stair * EVERY + STAIR.from - 0.35 && a < P.stair * EVERY + STAIR.from + STAIR.len + 0.35 && d > w - STAIR.back - STAIR.wide - 0.35;
/** 床の高さ（世界の座標の高さ。地面から） */
export const floorOf = (P, a, d) => { const o = spot(P, a, d, O); return o.y - BEND.high(o.x, o.z); };

/** crowd = 街の人（life/crowd.js）、react = けんかの反応、fall(p) = 線路に落ちた時 */
export function createPlatformCrowd({ crowd, react, fall = () => {}, rnd = Math.random }) {
  const men = []; let look = 0;
  const go = (p, legs, then) => { p.st.legs = legs; p.st.then = then; };
  /** 線路にそって歩く道すじ: 前の通路に出て → 横へ → 目的の所へ */
  const path = (P, a0, a1, d1) => { const w = Math.min(...P.pts.map((q) => q.w)), lane = Math.min(1.55, w * 0.55); return Math.abs(a0 - a1) < 2.5 ? [[a1, d1]] : [[a0 + Math.sign(a1 - a0) * 0.6, lane], [a1 - Math.sign(a1 - a0) * 0.6, lane + rnd() * 0.4], [a1, d1]]; };
  const free = (P, a, d) => !men.some((q) => q.st.P === P && Math.abs(q.st.ta - a) < 0.55 && Math.abs(q.st.td - d) < 0.55);
  /** 待つ所を 1 つ選ぶ */
  function place(P, at, long) {
    for (let k = 0; k < 14; k++) {
      let a, d; if (rnd() < 0.66) { const L = doorsOf(P, long).filter((q) => Math.abs(q - at) < 44); if (!L.length) continue; a = L[Math.floor(rnd() * L.length)] + (rnd() < 0.5 ? -0.36 : 0.36); d = 1.5 + Math.floor(rnd() * 3) * 0.72; } else { a = at + (rnd() * 2 - 1) * 42; d = 99; } if (a < 1 || a > P.len - 1) continue;
      const w = spot(P, a, 0, O).w, m = w - (O.isle ? 0.3 : 0.55); if (d > m) { if (d < 90 || m < 1.4) continue; d = m - rnd() * 0.3; } if (inHole(P, a, d, w) || !free(P, a, d)) continue; return [a, d];
    } return null;
  }
  /** 1 人出す。from = 'here' その場・'stair' 階段から・ドアの場所（数） */
  function put(P, at, long, from) {
    const e = exitOf(P); let a, d, legs = null; if (from === 'here' || from === 'stair') { const t = place(P, at, long); if (!t) return null; [a, d] = t; if (from === 'stair') { legs = path(P, e.a, a, d); a = e.a; d = e.d; } } else { a = from + (rnd() - 0.5) * 0.7; d = 0.35; }
    const o = spot(P, a, d, O), p = crowd.make(o.x, o.z, o.y - BEND.high(o.x, o.z)); for (let k = 0; p.kind.startsWith('kid') && k < 9; k++) p.kind = ['suit', 'office', 'jacket', 'ladyA', 'manA'][Math.floor(rnd() * 5)]; p.size = 0.95 + rnd() * 0.1; p.keep = 1; p.bag = rnd() < 0.8 ? -1 : p.bag;
    const last = legs ? legs[legs.length - 1] : [a, d]; p.st = { P, a, d, ta: last[0], td: last[1], legs, then: 'wait', still: ['phone', 'phone', 'idle', 'idle2', 'idle'][Math.floor(p.seed * 5)], mode: 'wait' }; p.mind = mind; p.state = 'stay'; p.still = 'idle'; p.hold = 1e9; p.yaw = Math.atan2(-o.uz * -P.side, o.ux * -P.side); men.push(p); return p;
  }
  /** 階段へ帰る */
  const leave = (p) => { const e = exitOf(p.st.P); p.st.ta = e.a; p.st.td = e.d; go(p, path(p.st.P, p.st.a, e.a, e.d), 'gone'); p.st.mode = 'out'; };
  function mind(p, dt, play, env) {
    const s = p.st, P = s.P; if (p.follow || p.fell) return !!p.fell; if (p.mad > 0 || p.up > 0 || p.duck > 0 || p.stun > 0 || p.gawk > 0) { if (react.mind(p, dt, play, env)) { s.legs = null; return true; } }
    if (p.talking) { play(p, 'talk'); p.yaw += wrap(Math.atan2(env.player.x - p.x, env.player.z - p.z) - p.yaw) * Math.min(1, dt * 6); p.v = 0; return true; }
    if (p.fear > 0) { p.fear -= dt; if (s.mode !== 'run') { s.mode = 'run'; const e = exitOf(P); go(p, path(P, s.a, e.a, e.d), 'gone'); s.ta = e.a; s.td = e.d; } }
    if (!s.legs?.length) { if (s.then === 'gone') { p.gone = 1; return true; } p.v = 0; const o = spot(P, s.a, s.d, O); p.yaw += wrap(Math.atan2(o.uz * P.side, -o.ux * P.side) + (p.seed - 0.5) * 0.5 - p.yaw) * Math.min(1, dt * 3); play(p, s.still); return true; }
    const [a, d] = s.legs[0], o = spot(P, a, d, O), dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz), run = s.mode === 'run'; if (l < 0.3) { s.legs.shift(); return true; } p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 8); p.v += ((run ? 4 : p.pace * (s.mode === 'in' ? 1.15 : 1)) - p.v) * Math.min(1, dt * 5); const m = Math.min(l, p.v * dt); p.x += (dx / l) * m; p.z += (dz / l) * m; play(p, run ? 'fright' : 'walk'); return true;
  }
  const C = {
    men, mind, put, leave, get count() { return men.length; },
    /** list = 近くのホーム、me = 主人公、want = 出したい人数、trainAt(P) = { t, here, sec } | null */
    step(dt, me, list, want, trainAt) {
      for (let i = men.length - 1; i >= 0; i--) {
        const p = men[i], s = p.st, far = Math.hypot(p.x - me.x, p.z - me.z), k = crowd.list.indexOf(p); if (k < 0 || p.gone || (far > 82 && !p.dead && !p.fell) || (!list.includes(s.P) && !p.dead && !p.fell && !p.follow)) { if (k >= 0) crowd.list.splice(k, 1); men.splice(i, 1); continue; } if (p.follow) { men.splice(i, 1); p.keep = 0; p.mind = null; continue; } if (p.fell) continue;
        const q = locate(s.P, p.x, p.z, Q); if (!q) continue; const back = q.w - (s.P.pts[Math.min(s.P.n - 1, Math.max(0, Math.floor(q.a / EVERY)))].isle ? 0 : 0.35), free = p.shoved || p.kx * p.kx + p.kz * p.kz > 0.4; if (q.d < -0.12) { fall(p, q); continue; } const a = Math.max(0.5, Math.min(s.P.len - 0.5, q.a)), d = q.d < 0.3 && !free && !(s.legs?.length) ? 0.3 : Math.min(back, q.d); /* はみ出した時だけ動かす（毎回もどすと、カーブで少しずつずれる） */ if (Math.abs(a - q.a) > 0.01 || Math.abs(d - q.d) > 0.01) { const o = spot(s.P, a, d, O); p.x = o.x; p.z = o.z; } s.a = a; s.d = d; p.y = q.y - BEND.high(p.x, p.z);
      }
      if ((look -= dt) > 0) return; look = 0.4;
      for (const P of list) {
        const n = trainAt(P); if (!n) continue; const at = locate(P, me.x, me.z, Q)?.a ?? P.len / 2, mine = men.filter((p) => p.st.P === P && !p.dead && !p.fell && !(p.down > 0)), t = n.t, calm = (p) => !(p.fear > 0 || p.mad > 0 || p.up > 0 || p.duck > 0 || p.gawk > 0 || p.talking);
        if (n.here && t.wait < 17.5 && t.wait > 3 && t.halt <= 0) {   // 着いた: 降りる人 → 乗る人
          const D = doorsOf(P, t.long).filter((q) => Math.abs(q - at) < 40); if (P.off !== t.id + ':' + t.last && D.length) { P.off = t.id + ':' + t.last; const k = Math.min(6, Math.max(1, Math.round(want * 0.4))); for (let i = 0; i < k; i++) { const p = put(P, at, t.long, D[Math.floor(rnd() * D.length)]); if (p) leave(p); } }
          if (t.wait < 14.5) for (const p of mine) if (p.st.mode === 'wait' && !p.st.legs?.length && calm(p) && rnd() < 0.7 && D.length) { const d = D.reduce((a, b) => (Math.abs(b - p.st.a) < Math.abs(a - p.st.a) ? b : a)); if (Math.abs(d - p.st.a) > 11) continue; p.st.mode = 'in'; p.st.ta = d; p.st.td = 0.1; go(p, [[d, Math.min(1.1, p.st.d)], [d, 0.32]], 'gone'); }
        } else { if (P.off && !n.here) P.off = ''; const need = Math.round(want / list.length) - mine.filter((p) => p.st.mode === 'wait').length; if (need > 0 && !(t.halt > 0)) { const first = !P.full; for (let i = 0; i < (first ? need : 1); i++) put(P, at, t.long, first ? 'here' : 'stair'); P.full = 1; } }
        for (const p of mine) if (p.st.mode === 'in' && (!n.here || t.wait < 1.2)) { const o = place(P, p.st.a, t.long); if (o) { p.st.mode = 'wait'; [p.st.ta, p.st.td] = o; go(p, [o], 'wait'); } }
      }
    },
    /** まわりの人を、階段の方へ逃がす */ clear(P) { for (const p of men) if (p.st.P === P && !p.dead && !p.fell) { p.fear = 8; } },
    lost() { for (const p of men) { const k = crowd.list.indexOf(p); if (k >= 0) crowd.list.splice(k, 1); } men.length = 0; },
  }; return C;
}
