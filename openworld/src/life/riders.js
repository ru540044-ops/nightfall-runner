// 二輪と、屋根の無い車に乗っている人（体の外が見える乗り物だけ）
import { MODELS } from '../cars/models.js';

const WHO = ['casual', 'jacket', 'tee', 'ladyB', 'manA', 'worker', 'sporty', 'office'], TOPS = [null, [0.02, 0.022, 0.026], [0.5, 0.48, 0.43], [0.28, 0.03, 0.035], [0.03, 0.09, 0.2], [0.07, 0.16, 0.12]];
export function createRiders(people) {
  const p = {};
  const R = {
    /** r = 乗り物 { kind, x, y, z, yaw, lean }、who = { kind, top, low, hair, tier } */
    put(r, who, t, dist) {
      const m = MODELS[r.kind], q = m.seat, s = Math.sin(r.yaw), c = Math.cos(r.yaw), x = m.bike ? 0 : (m.hand || 1) * m.W * 0.42; p.hair = p.tier = p.top = p.low = null; Object.assign(p, who); p.x = r.x + s * q[1] + c * x; p.y = (r.y || 0) + q[0]; p.z = r.z + c * q[1] - s * x; p.yaw = r.yaw; p.lean = m.bike ? r.lean || 0 : 0; p.sit = p.ride = true; p.clip = m.bike ? 'ride' : 'drive'; p.t = t; p.blend = 1; people.add(p, dist);
    },
    /** 街を走る車の、乗っている人 */
    draw(G, see, D) { for (const L of [G.traffic.cars, G.flow?.cars]) if (L) for (const c of L) { const m = MODELS[c.kind]; if (!m.seat) continue; const d = D(c); if (d > 90 || !see(c.x, c.z, 4)) continue; const who = (c.rider ||= { kind: WHO[c.id % WHO.length], top: TOPS[(c.id * 5) % TOPS.length] }); c.yaw = Math.atan2(c.hx, c.hz); c.lean = m.bike ? Math.max(-0.5, Math.min(0.5, -(c.steer || 0) * c.v * 0.12)) : 0; R.put(c, who, G.time + c.id, d); } },
  }; return R;
}
