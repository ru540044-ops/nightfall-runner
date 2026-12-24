// 血と死ぬ事: 当たった所から血が出る・銃やバットや車で死ぬ・まわりがさわぐ・手配・見えない所で片づく。決まりは death-rules.js
import { createBlood } from '../render/blood.js';
import { BODIES, CAR_KILL, CRY, bloodOf, dies, goneBy, killHeat } from './death-rules.js';
import { isKid } from './fight-rules.js';

export function createDeath(X, P, F) {
  const { G, save, scene, sound } = X, blood = createBlood(scene, G), dead = []; let slain = 0, look = 1, cries = [];
  const S = {
    blood, dead, get on() { return save.set.blood !== false; }, get slain() { return slain; },
    /** 当たった: しぶきと、服のしみ */
    wound(p, by, dmg, dx, dz) { if (!S.on || isKid(p)) return; const k = bloodOf(by, dmg); p.blood = Math.min(1, (p.blood || 0) + k); blood.burst(p.x, (p.y || 0) + (by === 'car' ? 0.9 : by === 'gun' ? 1.25 : 1.5), p.z, dx, dz, k); if (k > 0.2) sound.blows.flesh(); },
    /** 体力が 0 になった。死んだら true */
    kill(p, by, dx = 0, dz = 1) {
      if (p.dead || !dies(p, by, S.on)) return false; const back = Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz > 0; p.dead = 1; p.age = 0; p.fall = back || p.seed > 0.72 ? 'prone' : 'down'; p.down = 1e9; p.hp = 0; p.up = p.duck = p.mad = p.stun = p.gawk = p.fear = 0; p.blow = null; p.arm = ''; p.talking = false; p.phone = false; p.t = p.v = 0; p.blood = 1; p.wet = 0.7; dead.push(p); F.bub.hush(p); sound.blows.fall();
      slain = P.cops.level > 0 ? slain + 1 : 1; save.stats.kills = (save.stats.kills || 0) + 1; F.onDown?.(p); F.crime(killHeat(slain), p, by !== 'club'); P.sns.event('kill'); S.panic(p); return true;
    },
    /** 警官 */
    cop(u, dmg, dx, dz, by) { const m = u.man; if (!S.on || m.dead) return; m.hp = (m.hp ?? 60) - dmg; const k = bloodOf(by, dmg); m.blood = Math.min(1, (m.blood || 0) + k); blood.burst(m.x, m.y + 1.25, m.z, dx, dz, k); if (m.hp > 0) return; m.dead = 1; m.t = 0; m.stun = 0; blood.pool(m.x - Math.sin(m.yaw) * 0.7, m.y, m.z - Math.cos(m.yaw) * 0.7); sound.blows.fall(); slain++; save.stats.kills = (save.stats.kills || 0) + 1; P.sns.event('kill'); S.panic(m); },
    /** まわりの人: 近い人は逃げる、離れた人は悲鳴・通報・スマホ */
    panic(p) { G.crowd.scare(p.x, p.z, 16, 12); const L = G.crowd.list.filter((q) => !(q.down > 0) && !q.tough && Math.hypot(q.x - p.x, q.z - p.z) < 34).sort(() => Math.random() - 0.5); const from = Math.floor(Math.random() * 5); L.slice(0, 4).forEach((q, i) => cries.push({ p: q, t: 0.25 + i * (0.5 + Math.random() * 0.7), s: i ? CRY[1 + ((from + i) % (CRY.length - 1))] : CRY[0] })); for (const q of L) if (Math.hypot(q.x - p.x, q.z - p.z) > 16 && q.seed > 0.4 && !isKid(q)) F.react.gawk(q, 7 + q.seed * 8, q.seed > 0.55); },
    /** 自分の車がぶつかった */
    run(p, v) { if (v < 4 || isKid(p)) return; if (p.pal) P.pals.hurt(p); if (!S.on) return; const r = G.ride, s = r ? r.vx : 0, c = r ? r.vz : 1; S.wound(p, 'car', v * 2.4, s, c); if (v > CAR_KILL) S.kill(p, 'car', s, c); },
    clear() { dead.length = 0; cries = []; blood.clear(); slain = 0; },
    step(dt) {
      blood.on = S.on; if (P.cops.level <= 0 && !dead.length) slain = 0; for (let i = cries.length - 1; i >= 0; i--) { const c = cries[i]; if ((c.t -= dt) > 0) continue; cries.splice(i, 1); if (!(c.p.down > 0) && G.crowd.list.includes(c.p)) F.bub.say(c.p, c.s, 2.8); }
      for (const p of dead) { p.age += dt; if (p.wet > 0 && (p.wet -= dt) <= 0) { const k = p.fall === 'prone' ? 0.75 : -0.75; blood.pool(p.x + Math.sin(p.yaw) * k, p.y || 0, p.z + Math.cos(p.yaw) * k, 1.9); } }
      if ((look -= dt) > 0) return; look = 0.5; const m = G.me, s = Math.sin(G.cam.yaw), c = Math.cos(G.cam.yaw); for (let i = dead.length - 1; i >= 0; i--) { const p = dead[i], dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz), out = !G.crowd.list.includes(p); if (out || goneBy(p.age, d, -s * dx - c * dz > -4, dead.length) || (!S.on && p.age > 0)) { dead.splice(i, 1); const k = G.crowd.list.indexOf(p); if (k >= 0) G.crowd.list.splice(k, 1); } } void BODIES;
    },
  }; return S;
}
