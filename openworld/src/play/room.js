// 部屋に入る・出るしくみ（家・店・機内で同じ物を使う）。部屋は街のずっと上に作り、窓には下の街を映す
import { roadNear } from '../world/real/spots.js';

export const UP = 500;
export function createRooms(X) {
  const { G, clock, interior, scenery } = X; let h = null, o = null, out = null, first = false, shot = 0, lamp = 0;
  const R = {
    get on() { return !!G.room; }, get data() { return h; }, get out() { return out; }, get eye() { return interior.eye; }, get lamp() { return o?.lit ?? lamp; }, get opt() { return o; },
    /** 外の、もどる場所をおぼえる */
    from(p) { out = p; first = G.cam.first; },
    /** make = buildRoom の結果。opt = { x, z 外の場所, view 窓の高さ, near(m), people(people, D), step(dt), leave(), lit 灯り, first 自分の目だけ, sky 雲の上 }。stand = 入口に立たせる */
    open(make, opt, stand = true) {
      h = make; o = opt; const S = G.solids; S.remove('room'); const n = opt.eye || (({ x, z }) => [x, opt.view, z])(G.land.real ? roadNear(G.land, opt.x, opt.z) : G.land.roads.nearest(opt.x, opt.z)); if (stand) { G.place(opt.stand ? [h.door[0], h.door[1], h.door[2] - opt.stand, h.door[3]] : h.door); G.room = R; } S.add('room', h.solids);
      interior.enter(h, n, (dx, dz) => S.ray(n[0], n[1], n[2], n[0] + dx * 90, n[1], n[2] + dz * 90) * 90, !!opt.sky); scenery.room(h.arts); shot = clock.hour; lamp = dark() ? 1 : 0; if (opt.first) G.cam.first = true; G.cam.pitch = -0.05; G.cam.snap();
    },
    /** 部屋を片づける（立つ場所は変えない） */
    drop() { if (!G.room) return; const q = o; G.room = null; interior.leave(); G.solids.remove('room'); scenery.room(null); G.cam.first = first; G.me.r = 0; G.seat = null; h = o = null; q?.leave?.(); },
    /** 外の、入った場所へもどる */
    back() { const p = out; R.drop(); G.place(p); },
    near(m) { return h ? o.near(m) : null; }, atDoor: (m, r = 0.85) => Math.hypot(h.door[0] - m.x, h.door[2] - m.z) < r,
    people(people, D) { if (h) o.people?.(people, D); },
    step(dt) { if (!G.room) return; lamp += (dark() - lamp) * Math.min(1, dt * 1.5); if (Math.abs(clock.hour - shot) > 0.7) { shot = clock.hour; interior.again(); } o.step?.(dt); },
  }, dark = () => (clock.hour < 6.4 || clock.hour > 16.6 || clock.w.cloud > 0.9 ? 1 : 0);
  return R;
}
