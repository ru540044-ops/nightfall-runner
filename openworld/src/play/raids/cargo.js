// 港の荷物: 夜の港に止まっているトラックを、荷物ごと運び出す。取引場所まで、こわさずに届ける
import { truckAt } from '../../world/raid/sites.js';
import { LEVEL } from '../heist-rules.js';
import { curbNear, spotAround } from '../spots.js';
import { cargoTake, openAt, share } from './table.js';

const act = (label, f) => ({ what: 'act', label, f }), WHITE = 0xe8e6e0;
export function createCargo(X, P) {
  const { G, hud, gauge, sound, clock, gear } = X; let at = null, job = null, here = false, told = 0, goal = ''; const show = (t) => { if (t !== goal) { goal = t; hud.goal(t); } };
  const S = {
    get at() { return at; }, get job() { return job; }, get here() { return here; }, lay() { at = truckAt(G.land); job = null; here = false; goal = ''; },
    near(m) { if (!here) return null; const s = Math.sin(at.yaw), c = Math.cos(at.yaw), u = (m.x - at.x) * s + (m.z - at.z) * c, w = (m.x - at.x) * c - (m.z - at.z) * s; return Math.abs(u) < 4 && Math.abs(w) < 2.4 ? act('荷物のトラックを盗む', S.ask) : null; },
    ask() { const no = P.raids.no('cargo'); if (no) return hud.say(no, 4); P.raids.confirm('港の荷物', 'トラックごと運び出して、取引場所まで届けます。ぶつけると、荷物の値段が下がります。', S.start); },
    start() {
      if (P.work.job) P.work.quit(); P.raids.use('cargo'); const e = P.raids.edge('cargo'); G.me.play('aim', 60); gauge.start({ title: '配線をつないで、エンジンをかける', times: 3, wide: 0.26 + e.wide, speed: 0.85, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => {
        G.me.act = null; if (!here || Math.hypot(at.x - G.me.x, at.z - G.me.z) > 6) return; if (n < 2) { P.cops.report(1, 14); return hud.say('エンジンがかかりません！ 見回りが来る前に、もう一度！', 3.5); }
        here = false; const r = G.newRide({ kind: 'truck', x: at.x, y: 0.05, z: at.z, yaw: at.yaw, color: WHITE }); r.cargo = 1; const [sx, , sz] = G.land.start, p = spotAround(G.land, Math.random, sx, sz, 260, 900), [x, z] = curbNear(G.land, p.x, p.z); job = { r, x, z, k: Math.random(), cut: e.cut }; G.solids.remove('cargo'); G.enter(r); P.raids.done('cargo'); P.cops.report(LEVEL.cargo, 12 + e.late); P.mark({ x, z }, '荷物の取引場所'); hud.say('荷物を盗みました！ 警察をまいて、取引場所まで運びましょう。', 5);
      } });
    },
    lose(t) { if (!job) return; job = null; show(''); if (P.marked?.name === '荷物の取引場所') P.unmark(); if (t) hud.say(t, 4); },
    step(dt) {
      told -= dt; const m = G.me; if (!job) { here = !G.room && !!at && openAt('cargo', clock.hour) && !P.raids.rest('cargo') && Math.hypot(at.x - m.x, at.z - m.z) < 170; return; }
      const r = job.r, d = Math.hypot(r.x - job.x, r.z - job.z); if (!G.rides.includes(r)) return S.lose('荷物を失いました…。'); if (r.hp < 8) return S.lose('荷物が、全部こわれてしまいました…。'); if (P.cops.level < 1) show(`荷物 ${Math.round(r.hp)} %　取引場所まで ${d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'}`); else goal = '';
      if (d > 12) { if (!P.marked) P.mark(job, '荷物の取引場所'); return; } if (P.cops.level > 0) { if (told < 0) { told = 5; hud.say('「警察を連れてくるな！」 まいてから、もう一度来ましょう。', 3.5); } return; } if (Math.hypot(r.vx, r.vz) > 2) return;
      const v = share(cargoTake(r.hp, job.k), job.cut); if (G.ride === r) G.exit(); G.rides.splice(G.rides.indexOf(r), 1); S.lose(''); P.earn(v, `荷物（傷 ${Math.round(100 - r.hp)} %）`); P.fence.meet(); P.pins();
    },
    /** 港に止まっているトラックと、まわりの木箱 */
    draw(cars, D, see) { if (here && see(at.x, at.z, 12)) cars.add({ kind: 'truck', x: at.x, y: 0.02, z: at.z, yaw: at.yaw, color: WHITE }, D(at)); },
    toys() { if (!here) return; const s = Math.sin(at.yaw), c = Math.cos(at.yaw); [[-4.4, 0.2, 0.3], [-4.6, -1, 0.1], [-4.5, -0.4, 0.2]].forEach(([u, w, a], i) => gear.put('crate' + i, 'crate', at.x + s * u + c * w, i === 2 ? 0.92 : 0.02, at.z + c * u - s * w, 0, at.yaw + a)); },
  }; return S;
}
