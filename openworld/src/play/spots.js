// 街の中の「歩道の上の点」を選ぶ道具（純ロジック）。仕事の行き先・友だちの居場所・家の入口に使う
import { kerbNear, streetMid, walkAround, walkNear } from '../world/real/spots.js';
import { headingAt } from '../world/real/pilot.js';

const wide = (land, w) => (w ? (land.roads.HALF[w] + land.BACK[w]) / 2 : 5);
/** 交差点 n の角 (sx, sz) の、歩道の上の点 */
export function cornerOf(land, n, sx = 1, sz = 1) { return { x: n.x + sx * wide(land, n.v), z: n.z + sz * wide(land, n.h) }; }
const usable = (land, n) => { const b = land.bounds; return n.arm.filter(Boolean).length >= 2 && n.x > b.x0 + 120 && n.x < b.x1 - 120 && n.z > b.z0 + 120 && n.z < b.z1 - 120 && land.busy(n.x, n.z) > 0.2; };
/** (x, z) から r0〜r1 m 離れた、歩道の点 */
export function spotAround(land, rnd, x, z, r0, r1) { if (land.real) return walkAround(land, rnd, x, z, r0, r1); let last = null; for (let k = 0; k < 90; k++) { const a = rnd() * 6.28319, r = r0 + rnd() * (r1 - r0), n = land.roads.nearest(x + Math.cos(a) * r, z + Math.sin(a) * r), d = Math.hypot(n.x - x, n.z - z); if (!usable(land, n) || d < r0 * 0.75) continue; last = cornerOf(land, n, rnd() < 0.5 ? 1 : -1, rnd() < 0.5 ? 1 : -1); if (d < r1 * 1.15) return last; } return last || { x, z }; }
/** 裏通りの、道のとちゅうの歩道（角や大通りをさける）。店はあるけれど、にぎやかすぎない所を選ぶ */
export function alleyAround(land, rnd, x, z, r0, r1) {
  if (land.real) return { ...walkAround(land, rnd, x, z, r0, r1), yaw: rnd() * 6.28319 };
  const R = land.roads; let best = null, m = 9; for (let k = 0; k < 60; k++) { const a = rnd() * 6.28319, r = r0 + rnd() * (r1 - r0), n = R.nearest(x + Math.cos(a) * r, z + Math.sin(a) * r), d = Math.hypot(n.x - x, n.z - z), v = rnd() < 0.5 ? 1 : 0, w = n.arm[v], s = rnd() < 0.5 ? 1 : -1, t = 0.35 + rnd() * 0.3; if (!w || !usable(land, n) || d < r0 * 0.75 || d > r1 * 1.15) continue; const H = land.roads.HALF[w], o = s * (H + Math.min(1.3, (land.BACK[w] - H) * 0.5)), p = v ? { x: n.x + o, z: n.z + R.CZ * t, yaw: s > 0 ? -1.5708 : 1.5708 } : { x: n.x + R.CX * t, z: n.z + o, yaw: s > 0 ? Math.PI : 0 }, q = Math.abs(land.busy(p.x, p.z) - 0.8) + w * 0.12; if (q < m) { m = q; best = p; } }
  return best || { ...spotAround(land, rnd, x, z, r0, r1), yaw: 0 };
}
/** (x, z) に近い、歩道の点 */
export function spotAt(land, x, z) { if (land.real) return walkNear(land, x, z);   /* まだ読んでいない所は、着いてから寄せる（game.js の settle） */ const R = land.roads, c = R.nearest(x, z); let b = c, m = 1e9; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const n = R.node(c.a + i, c.b + j); if (n.arm.filter(Boolean).length < 2) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < m) { m = d; b = n; } } return cornerOf(land, b, x >= b.x ? 1 : -1, z >= b.z ? 1 : -1); }
/** 車を置ける、道の端の点 [x, z, yaw] */
export function curbNear(land, x, z) { if (land.real) { const k = kerbNear(land, x, z) || [x + 3, z, 0]; if (land.streets) k[2] = headingAt(land.streets, k[0], k[1]) ?? k[2]; return k; } const R = land.roads; let b = null, m = 1e9; const c = R.nearest(x, z); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const n = R.node(c.a + i, c.b + j); for (const d of [0, 1]) { const w = n.arm[d]; if (!w) continue; const L = d ? R.CZ : R.CX, t = Math.max(9, Math.min(L - 9, d ? z - n.z : x - n.x)), o = Math.max(0.9, R.HALF[w] - 1.15); for (const s of [-1, 1]) { const px = d ? n.x + s * o : n.x + t, pz = d ? n.z + t : n.z + s * o, q = Math.hypot(px - x, pz - z); if (q < m && q > 2.6) { m = q; b = [px, pz, d ? (s * R.side < 0 ? 0 : Math.PI) : s * R.side > 0 ? Math.PI / 2 : -Math.PI / 2]; } } } } return b || [x + 3, z, 0]; }
/** タイムアタックの輪を置く、道の上の点 */
export function gateAt(land, x, z) { if (land.real) return streetMid(land, x, z) || { x, z }; const n = land.roads.nearest(x, z); return { x: n.x, z: n.z }; }
