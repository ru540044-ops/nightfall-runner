// 街かどの ATM: バールでこじあける。やり始めると、すぐに警報が鳴る
import { CHUNK_D, CHUNK_W } from '../../world/jp/grid.js';
import { atmSpots } from '../../world/raid/sites.js';
import { LEVEL } from '../heist-rules.js';
import { atmTake } from './table.js';

export function createAtm(X, P) {
  const { G, hud, gauge, sound, gear } = X; let L = [], open = -1; const act = (label, f) => ({ what: 'act', label, f });
  const S = {
    get spots() { return L; }, lay() { L.forEach((q) => G.solids.remove('atm' + q.id)); L = atmSpots(G.land); open = -1; },
    near(m) { const q = L.find((s) => s.set && s.id !== open && Math.hypot(s.x + Math.sin(s.yaw) * 0.8 - m.x, s.z + Math.cos(s.yaw) * 0.8 - m.z) < 1.1); return q ? act('ATM をこじあける', () => S.ask(q)) : null; },
    ask(q) { const no = P.raids.no('atm'); if (no) return hud.say(no, 4); P.raids.confirm('ATM', 'バールでこじあけます。始めると、すぐに警報が鳴ります。', () => S.go(q)); },
    go(q) {
      P.raids.use('atm'); const e = P.raids.edge('atm'); P.cops.report(LEVEL.atm, 9 + e.late); G.crowd.scare(q.x, q.z, 10, 4); G.me.yaw = q.yaw + Math.PI; G.me.play('aim', 60); hud.say('ビーッ！ 警報が鳴りました。急いで！', 3);
      gauge.start({ title: 'バールでこじあける', times: 4, wide: 0.24 + e.wide, speed: 0.95, rest: 0.25, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => { G.me.act = null; if (Math.hypot(q.x - G.me.x, q.z - G.me.z) > 3) return hud.say('ATM から、はなれてしまいました。', 3); const v = atmTake(n, 4); if (!v) return hud.say('開きませんでした。警察が来る前に、逃げましょう！', 4); open = q.id; hud.say(`${P.$(P.heist.take('atm', v))} をかばんに入れました。逃げましょう！`, 5); P.raids.ride(); } });
    },
    /** 近くの分だけ置く */
    draw(m) {
      for (const q of L) { const d = Math.hypot(q.x - m.x, q.z - m.z); if (d > 130) continue; if (!q.set) { if (!G.loaded.has(Math.floor(q.x / CHUNK_W) + ',' + Math.floor(q.z / CHUNK_D))) continue; q.set = 1; q.x -= Math.sin(q.yaw) * 0.6; q.z -= Math.cos(q.yaw) * 0.6; G.solids.push(q, 0.62, 0.6, 1.8); q.y = G.solids.ground(q.x, q.z, 0.6, 0.3); G.solids.add('atm' + q.id, [q.x, q.y + 0.95, q.z, 0.95, 1.9, 0.95]); } gear.put('atm' + q.id, q.id === open ? 'atmopen' : 'atm', q.x, q.y, q.z, 0, q.yaw); }
    },
  }; return S;
}
