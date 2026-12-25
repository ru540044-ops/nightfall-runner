// 配信する人の立つ所をさがす（純ロジック）: 近くの歩道で、前に物とカメラを置けて、後ろに街が見える所
import { walkHeight } from '../world/lands.js';
import { CHUNK_D, CHUNK_W } from '../world/jp/grid.js';

const heights = new WeakMap();
/** o = { x, z }（さがすまん中）、d = カメラまでの遠さ、w = 横の広さ。戻り値 { x, z, y, yaw（顔の向き）, d（使える遠さ） } か null */
export function watchSpot({ land, solids: S, loaded, x, z, d = 2.4, w = 0.9, rnd = Math.random, tries = 110 }) {
  if (!heights.has(land)) heights.set(land, walkHeight(land)); const H = heights.get(land), R = land.roads; let best = null, top = 0;
  if (land.real) return realSpot({ land, S, loaded, x, z, d, w, rnd, tries });
  for (let k = 0; k < tries; k++) {
    const a = rnd() * 6.28319, r = 7 + rnd() * 48, n = R.nearest(x + Math.sin(a) * r, z + Math.cos(a) * r), v = rnd() < 0.5 ? 1 : 0, g = n.arm[v]; if (!g) continue; const L = v ? R.CZ : R.CX, wide = land.BACK[g] - R.HALF[g]; if (wide < 1.4) continue;
    const t = 9 + rnd() * Math.max(1, L - 18), s = rnd() < 0.5 ? 1 : -1, o = s * (R.HALF[g] + wide * (0.45 + rnd() * 0.2)), px = v ? n.x + o : n.x + t, pz = v ? n.z + t : n.z + o; if (!loaded(Math.floor(px / CHUNK_W) + ',' + Math.floor(pz / CHUNK_D))) continue;
    if (Math.hypot(px - x, pz - z) < 7) continue; const f = rnd() < 0.5 ? 1 : -1, lean = (rnd() - 0.35) * 0.3 * s * f * (v ? -1 : 1), yaw = (v ? (f > 0 ? 0 : Math.PI) : f * 1.5708) + lean, sn = Math.sin(yaw), cs = Math.cos(yaw), y = S.ground(px, pz, 1, 0.2); if (H(px, pz) < 0.05 || y > 0.4) continue;
    const at = { x: px, z: pz }, on = { x: px + sn * 0.7, z: pz + cs * 0.7 }; if (S.push(at, 0.55, 0.3, 1.9) || S.push(on, Math.min(w, wide * 0.42), 0.3, 1.6)) continue;
    const see = Math.min(...[-0.35, 0, 0.35].map((e) => S.ray(px, 1.3, pz, px + sn * d + cs * e, 1.5, pz + cs * d - sn * e, 0.1))), back = Math.min(...[-0.28, 0.28].map((e) => S.ray(px, 1.6, pz, px - Math.sin(yaw + e) * 36, 2, pz - Math.cos(yaw + e) * 36) * 36)); if (see < 0.75) continue;
    const q = see * 10 + Math.min(back, 26) * 0.6 + Math.min(wide, 5) * 1.6 + land.busy(px, pz) * 5 - r * 0.05; if (q > top) { top = q; best = { x: px, z: pz, y, yaw, d: d * Math.min(1, see) }; } if (top > 38) break;
  }
  return best;
}
/** 本物の街: 歩道の升目から選ぶ */
function realSpot({ land, S, loaded, x, z, d, w, rnd, tries }) {
  let best = null, top = 0; for (let k = 0; k < tries; k++) { const a = rnd() * 6.28319, r = 7 + rnd() * 48, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, yaw = rnd() * 6.28319, sn = Math.sin(yaw), cs = Math.cos(yaw); if (!loaded(Math.floor(px / CHUNK_W) + ',' + Math.floor(pz / CHUNK_D)) || land.kind(px, pz) !== 2) continue; const y = S.ground(px, pz, 1, 0.2); if (y > 0.4) continue;
    if (S.push({ x: px, z: pz }, 0.55, 0.3, 1.9) || S.push({ x: px + sn * 0.7, z: pz + cs * 0.7 }, Math.min(w, 0.8), 0.3, 1.6)) continue; const see = S.ray(px, 1.3, pz, px + sn * d, 1.5, pz + cs * d, 0.1), back = S.ray(px, 1.6, pz, px - sn * 36, 2, pz - cs * 36) * 36; if (see < 0.75) continue; const q = see * 10 + Math.min(back, 26) * 0.6 - r * 0.05; if (q > top) { top = q; best = { x: px, z: pz, y, yaw, d: d * Math.min(1, see) }; } if (top > 24) break; } return best;
}
