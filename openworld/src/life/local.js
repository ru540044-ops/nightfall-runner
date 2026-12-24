// 田んぼのローカル線の運行（純ロジック）: 2 両の電車が行ったり来たりする。踏切は、電車が近づくと閉まる
import { HALTS, LOCAL, LOCAL_X, crossings } from '../world/jp/local.js';

export const TOP = 21, WARN = 10, GAP = 20.1;
export function createLocal() {
  const gates = crossings().map((c) => ({ ...c, shut: 0, k: 0 })), T = { x: HALTS[1][0], way: -1, v: 0, wait: 12, stop: -1 }, cars = [0, 1].map((i) => ({ kind: 'train', x: 0, y: LOCAL.y, z: LOCAL.z, yaw: i ? Math.PI / 2 : -Math.PI / 2, color: 0xe8d8b0, lights: 0, brake: 0, turn: 0, roll: 0, steer: 0 })), half = GAP;
  const L = {
    gates, cars, train: T, /** 電車の前後の端 */ get ends() { return [T.x - half, T.x + half]; },
    step(dt) {
      if (T.wait > 0) { T.wait -= dt; T.v = 0; if (T.wait <= 0) T.way = T.x > (LOCAL_X[0] + LOCAL_X[1]) / 2 ? -1 : 1; } else { const to = T.way > 0 ? HALTS[1][0] : HALTS[0][0], d = (to - T.x) * T.way, lim = Math.min(TOP, Math.sqrt(Math.max(0, 2 * 1.0 * d)) + 0.12); T.v += Math.max(-1.7 * dt, Math.min(1.0 * dt, lim - T.v)); T.x += T.way * T.v * dt; if (d < 0.3) { T.x = to; T.wait = 26; T.v = 0; } }
      cars.forEach((c, i) => { c.x = T.x + (i ? 1 : -1) * GAP / 2; c.lights = T.v > 0 && (i ? 1 : -1) === T.way ? 1 : 0; c.brake = T.v > 0 && (i ? 1 : -1) !== T.way ? 1 : 0; });
      for (const g of gates) { const go = T.v > 0.5 || (T.wait > 0 && T.wait < 4), way = T.wait > 0 ? (T.x > (LOCAL_X[0] + LOCAL_X[1]) / 2 ? -1 : 1) : T.way, f = (g.x - T.x) * way - half, b = (g.x - T.x) * way + half; g.shut = go && f < TOP * WARN && b > -5 ? 1 : 0; g.k = Math.max(0, Math.min(1, g.k + (g.shut ? dt / 2.6 : -dt / 2.2))); }
    },
    /** 車を止める所 [{ x, z, r }]（閉まっている踏切の、両がわの停止線の先） */
    blocks(out, x, z, side = 1) { for (const g of gates) { if (!g.shut || Math.abs(g.x - x) > 260 || Math.abs(g.z - z) > 260) continue; const o = g.w === 1 ? 0.95 : 1.6; out.push({ x: g.x + o * side, z: g.z - 3.4, r: 0.9, vx: 0, vz: 0 }, { x: g.x - o * side, z: g.z + 3.4, r: 0.9, vx: 0, vz: 0 }); } return out; },
    /** (x, z) が電車に当たっているか */ hit: (x, z, r = 0.4) => Math.abs(z - LOCAL.z) < 1.5 + r && Math.abs(x - T.x) < half + r && T.v > 1,
    /** いちばん近い踏切 */ near(x, z) { let b = null, m = 1e9; for (const g of gates) { const d = Math.hypot(g.x - x, g.z - z); if (d < m) { m = d; b = g; } } return b && { g: b, d: m }; },
  };
  L.step(0); return L;
}
