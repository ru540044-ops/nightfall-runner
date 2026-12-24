// 現金輸送車: 昼の道を走る 1 台。車を 3 回ぶつけるか、銃を向けて止める → 後ろの扉をこじあける。警備員は手を上げるだけ
import { openAt, vanTake } from './table.js';

const NAVY = [0.03, 0.05, 0.09], KIND = ['armor', 0, 6, 2.16], act = (label, f) => ({ what: 'act', label, f });
export function createVan(X, P) {
  const { G, hud, gauge, sound, clock } = X; let van = null, hits = 0, cool = 0, stop = false, empty = false, wait = 2, men = []; const space = { x: 0, z: 0, r: 1.5, vx: 0, vz: 0 };
  const rear = () => ({ x: van.x - van.hx * (van.len / 2 + 0.6), z: van.z - van.hz * (van.len / 2 + 0.6) }), alive = () => van && G.traffic.cars.includes(van);
  function halt() {
    stop = true; van.v = 0; van.halt = 1; van.hurt = 1e6; P.cops.report(2, 9 + P.raids.edge('van').late); sound.crash?.(9); space.x = van.x - van.hx * 6.4; space.z = van.z - van.hz * 6.4; G.crowd.scare(van.x, van.z, 16, 5); G.people.kind('suit'); const yaw = Math.atan2(van.hx, van.hz);
    men = [1, -1].map((s) => ({ kind: 'suit', x: van.x + van.hx * 1.7 + van.hz * s * 1.75, y: G.solids.ground(van.x + van.hx * 1.7 + van.hz * s * 1.75, van.z + van.hz * 1.7 - van.hx * s * 1.75, 0.6), z: van.z + van.hz * 1.7 - van.hx * s * 1.75, yaw: yaw + (s * Math.PI) / 2, clip: 'hands', t: s + 1, fromT: 0, blend: 1, size: 1, skin: 1, top: NAVY, low: NAVY, hair: null, cap: 1 })); hud.say('輸送車が止まりました！ 車を降りて、後ろの扉をこじあけましょう。', 5);
  }
  const S = {
    get car() { return alive() ? van : null; }, get stopped() { return stop; }, get hits() { return hits; }, /** 後ろの車は、少しはなれて止まる */ get block() { return stop && alive() ? space : null; }, lay() { van = null; men = []; stop = empty = false; hits = 0; wait = 2; },
    /** ぶつけられた。ix, iz = 押す強さ */
    hit(ix, iz) { const v = Math.hypot(ix, iz); G.traffic.bump(van, ix * 0.35, iz * 0.35); if (stop || cool > 0 || v < 4.5) return; const no = P.raids.no('van', true); if (no) return hud.say(no, 3); cool = 1.3; hits++; van.hurt = 0.6; if (hits === 1) { P.raids.use('van'); P.cops.report(2, 16 + P.raids.edge('van').late); } if (hits >= 3) halt(); else hud.say(`輸送車にぶつけました！ あと ${3 - hits} 回で止まります。`, 3); },
    near(m) {
      if (!alive()) return null; const dx = m.x - van.x, dz = m.z - van.z, d = Math.hypot(dx, dz); if (stop) { const r = rear(); return !empty && Math.hypot(r.x - m.x, r.z - m.z) < 1.9 ? act('後ろの扉をこじあける', S.open) : null; }
      return P.arms.gun && d < 13 && d > 2 && (dx * van.hx + dz * van.hz) / d > 0.6 ? act('銃を向けて、輸送車を止める', () => { const no = P.raids.no('van', true); if (no) return hud.say(no, 3); P.raids.use('van'); P.cops.report(2, 12); G.me.play('aim', 3); hud.say('「止まれ！ 手を上げろ！」', 2.5); halt(); }) : null;
    },
    open() { const e = P.raids.edge('van'), r = rear(); G.me.yaw = Math.atan2(van.hx, van.hz); G.me.play('aim', 60); gauge.start({ title: '後ろの扉をこじあける', times: 4, wide: 0.22 + e.wide, speed: 0.95, rest: 0.28, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => { G.me.act = null; if (Math.hypot(r.x - G.me.x, r.z - G.me.z) > 4) return; if (n < 1) return hud.say('びくともしません。もう一度！', 2.5); empty = true; hud.say(`${P.$(P.heist.take('van', vanTake(n, 4)))} をかばんに入れました。逃げましょう！`, 5); P.raids.ride(); } }); },
    step(dt) {
      cool -= dt; for (const p of men) p.t += dt; if (van && !alive()) { van = null; men = []; stop = empty = false; hits = 0; wait = 20; } if (van || G.room || G.me.y > 4 || !openAt('van', clock.hour) || P.raids.rest('van') || (wait -= dt) > 0) return; wait = 2.5; const c = G.traffic.add(G.me.x, G.me.z, KIND); if (!c) return; van = c; c.van = 1; c.nerve = 0.8; c.push = S.hit; hits = 0; stop = empty = false; men = [];
    },
    people(people, D) { if (!G.room) for (const p of men) people.add(p, D(p)); },
  }; return S;
}
