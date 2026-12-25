// 強盗の場所（純ロジック）: 美術館の建物・港のトラック・その日に留守の豪邸・街かどの ATM
import { seeded } from '../jp/city-parts.js';
import { alleyAround, curbNear } from '../../play/spots.js';
import { BACK } from '../jp/plan.js';
import { VILLA, gateX, split } from '../jp/villa.js';
import { lotsOf } from '../jp/wide.js';
import { kindOf, lotOf as usLot } from '../us/plan.js';

/** 美術館の建物: まん中 (x, z)・幅・奥行き・高さ。正面 = 南（+z） */
export const MUSEUM = { jp: { x: 2664, z: 1674, w: 62, d: 34, h: 13, name: '星渡美術館' }, us: { x: -240, z: -376, w: 54, d: 28, h: 12, name: 'サンタルナ美術館' } };
/** 入口（正面）と、裏口（西側の横） [x, z, yaw = 建物を背にした向き] */
export const museumDoors = (land) => { const q = MUSEUM[land] || { x: 1e6, z: 1e6, w: 1, d: 1 }; return { front: { x: q.x, z: q.z + q.d / 2 + 1, yaw: 0 }, back: { x: q.x - q.w / 2 - 0.7, z: q.z - 4, yaw: -Math.PI / 2 } }; };
/** 港: 荷物をつんだトラックが止まる道の端 */
export const PORT = { jp: [745, 1040], us: [-850, 1000] };
export const truckAt = (land) => { if (!PORT[land.id]) return { x: 1e6, z: 1e6, yaw: 0 }; const [x, y, yaw] = curbNear(land, ...PORT[land.id]); return { x, z: y, yaw }; };
const VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]];
/** 家の前の点: 土地 r の、道に面した向き dir のへい */
const front = ([x0, x1, z0, z1], dir) => { const [vx, vz] = VEC[dir]; return { x: (x0 + x1) / 2 + vx * ((x1 - x0) / 2 + 0.5), z: (z0 + z1) / 2 + vz * ((z1 - z0) / 2 + 0.5), yaw: Math.atan2(vx, vz) }; };
/** その日、留守の家 3 軒。plan = 中の間取り */
export function emptyHomes(land, day) {
  if (land.real) return [];   // 本物の街には、まだ無い
  const r = seeded(day * 7919 + (land.id === 'us' ? 13 : 5)), out = []; for (let t = 0; t < 400 && out.length < 3; t++) {
    let p = null; if (land.id === 'jp') { const [I, J] = VILLA[Math.floor(r() * VILLA.length)], q = lotsOf(I, J, BACK), l = q[Math.floor(r() * q.length)], H = split(l.r, l), h = H[Math.floor(r() * H.length)], [vx, vz] = VEC[h.dir], g = gateX(h.W - 0.6); p = { x: h.u + vz * g + vx * (h.D / 2 + 0.6), z: h.v - vx * g + vz * (h.D / 2 + 0.6), yaw: Math.atan2(vx, vz) }; }
    else { const i = -9 + Math.floor(r() * 13), j = -30 + Math.floor(r() * 26); if (kindOf(i, j) !== 'estate') continue; const l = usLot(i, j), S = [l.s, l.e, l.n, l.w], m = Math.max(...S); if (!m) continue; p = front(l.r, S.indexOf(m)); }
    if (out.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 24)) continue; out.push({ ...p, id: out.length, plan: (land.id === 'jp' ? ['jp2', 'jp3', 'jp2'] : ['us2', 'us3', 'us2'])[out.length], tone: Math.floor(r() * 4), seed: Math.floor(r() * 1e6) });
  } return out;
}
/** 街かどの ATM。毎回同じ場所 */
export function atmSpots(land, n = 10) { if (land.real) return []; const r = seeded(land.id === 'us' ? 4111 : 2203), [x, , z] = land.start, out = []; for (let t = 0; t < 60 && out.length < n; t++) { const p = alleyAround(land, r, x, z, 60 + out.length * 70, 260 + out.length * 90); if (out.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 45)) continue; out.push({ x: p.x, z: p.z, yaw: p.yaw, id: out.length }); } return out; }
