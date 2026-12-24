// 高架の高速道路の車の流れ（純ロジック）。まっすぐな車線を走り、前の車との間をあける。離れた車は反対の端へ回して使う
export const FLOW_KINDS = [['sedan', 24, 4.6], ['suv', 20, 4.6], ['pickup', 16, 5.6], ['van', 9, 4.7], ['truck', 14, 6.2], ['muscle', 8, 4.9], ['ev', 8, 4.8], ['mare', 4, 5.1], ['block', 4, 5.6], ['sports', 5, 4.4], ['jeep', 5, 4.1], ['camper', 5, 6.6], ['grand', 4, 5.2], ['chopper', 4, 2.4], ['cabrio', 3, 4.2], ['super', 1, 4.5]];
/** way = { x まん中, y 高さ, off: [車線の、まん中からの幅], z0, z1 }。東側（+x）が北行き。left = 左側通行（東側が南行き） */
export function createFlow(way, { rnd = Math.random, cap = 24, reach = 230, paints = 9 } = {}) {
  const cars = [], sum = FLOW_KINDS.reduce((s, k) => s + k[1], 0), pick = () => { let r = rnd() * sum; for (const k of FLOW_KINDS) { r -= k[1]; if (r <= 0) return k; } return FLOW_KINDS[0]; }; let id = 0;
  const lanes = [1, -1].flatMap((side) => way.off.map((o, i) => ({ x: way.x + side * o, dir: way.left ? side : -side, top: 28 - i * 2.6 })));
  function add(l, z) { if (z < way.z0 || z > way.z1) return null; for (const c of cars) if (c.lane === l && Math.abs(c.z - z) < 16) return null; const k = pick(), v = l.top * (0.92 + rnd() * 0.14), c = { id: ++id, flow: 1, lane: l, kind: k[0], len: k[2], wide: 1.9, paint: Math.floor(rnd() * paints), x: l.x, y: way.y, z, hx: 0, hz: l.dir, v, nerve: v, brake: 0, steer: 0, roll: 0, turn: 0, hurt: 0, push: 0 }; cars.push(c); return c; }
  return {
    cars,
    /** near = 初めの 1 回（目の前にも置く） */
    fill(px, pz, near = false, n = cap) { if (Math.abs(px - way.x) > 320) return; let k = near ? n * 5 : 3; while (cars.length < n && k-- > 0) { const l = lanes[Math.floor(rnd() * lanes.length)]; add(l, near ? pz + (rnd() * 2 - 1) * reach : pz - l.dir * reach * (0.86 + rnd() * 0.12) * (rnd() < 0.86 ? 1 : -1)); } },
    /** things = よける物 [{ x, y, z, len, vz }] */
    step(dt, px, pz, things = []) {
      for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (Math.abs(c.z - pz) > reach + 20 || Math.abs(px - way.x) > 380 || c.z < way.z0 - 4 || c.z > way.z1 + 4) cars.splice(i, 1); }
      for (const c of cars) {
        let gap = 1e9, lead = 0; const see = (z, len, v) => { const d = (z - c.z) * c.hz; if (d > 0) { const g = d - (len + c.len) / 2; if (g < gap) { gap = g; lead = v; } } }; for (const o of cars) if (o !== c && o.lane === c.lane) see(o.z, o.len, o.v); for (const t of things) if (Math.abs(t.x - c.x) < 1.9 && Math.abs(t.y - way.y) < 2) see(t.z, t.len, (t.vz || 0) * c.hz);
        if (c.hurt > 0) { c.hurt -= dt; c.v = Math.max(0, c.v - 12 * dt); } const want = 3 + c.v * 0.9 + (c.v * (c.v - lead)) / 9, a = Math.max(-8.5, 1.9 * (1 - (c.v / c.nerve) ** 4 - (gap < 400 ? (want / Math.max(0.4, gap)) ** 2 : 0))); c.brake = a < -1 ? 1 : 0; c.v = Math.max(0, c.v + a * dt); c.z += c.hz * c.v * dt; c.x += (c.lane.x + c.push - c.x) * Math.min(1, dt * 3); c.push *= Math.exp(-dt * 0.8); c.roll = (c.roll + (c.v * dt) / 0.32) % 6.28319;
      }
    },
    bump(c, ix, iz) { c.push = Math.max(-1.2, Math.min(1.2, c.push + ix * 0.25)); c.v = Math.max(0, c.v + iz * c.hz * 0.4); c.hurt = 1.6; }, remove(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); },
  };
}
