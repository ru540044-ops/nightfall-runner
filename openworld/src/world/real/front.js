// 建物の表をえらぶ（純ロジック）: となりの建物でふさがれた壁には、店も看板も作らない
import { bounds, inRing } from './poly.js';
import { ND, NW, STEP } from './ground.js';

const W = 48, D = 52;
/** 1 区画（左下 x0, z0）と、そのまわりの建物 list から、「ここは建物の中か」を答える物を作る */
export function createBlock(list, x0, z0) {
  const H = [], B = []; for (const h of list) { if (h.y0 >= 3) continue; const b = bounds(h.rings[0]); if (b[2] < x0 - 9 || b[0] > x0 + W + 9 || b[3] < z0 - 9 || b[1] > z0 + D + 9) continue; H.push(h); B.push(b); }
  return (x, z, own = null) => { for (let i = 0; i < H.length; i++) { const c = B[i]; if (H[i] !== own && x > c[0] && x < c[2] && z > c[1] && z < c[3] && inRing(H[i].rings[0], x, z)) return true; } return false; };
}
/** 街のようす: busy(x, z) にぎやかさ、street(x, z) 道か歩道か、block = 上の物 */
export const townOf = (busy, raster, x0, z0, block) => ({ busy, block, street(a, b) { const u = Math.floor((a - x0) / STEP), v = Math.floor((b - z0) / STEP); if (u < 0 || v < 0 || u >= NW || v >= ND) return true; const k = raster[v * NW + u]; return k === 1 || k === 2; } });
/** 輪 r の q 番目の壁: [長さ, まん中 x, z, 外向き x, z] */
const wall = (r, q) => { const e = (q + 1) % (r.length / 2), x = r[e * 2] - r[q * 2], z = r[e * 2 + 1] - r[q * 2 + 1], l = Math.hypot(x, z) || 1; return [l, (r[q * 2] + r[e * 2]) / 2, (r[q * 2 + 1] + r[e * 2 + 1]) / 2, z / l, -x / l]; };
/** 1.2 m 前があいている壁か */
export function openSide(town, b, r, q) { const [l, x, z, nx, nz] = wall(r, q); for (const t of l > 12 ? [-0.25, 0, 0.25] : [0]) if (town.block(x - nz * l * t + nx * 1.2, z + nx * l * t + nz * 1.2, b)) return false; return true; }
/** 正面: データの正面 i がふさがれていたら、道に面した、いちばん長い壁にかえる。無ければ -1 */
export function frontOf(town, b, r, i) {
  if (openSide(town, b, r, i)) return i; let best = -1, m = 3.4; for (let q = 0; q < r.length / 2; q++) { const [l, x, z, nx, nz] = wall(r, q); if (l > m && (town.street(x + nx * 2, z + nz * 2) || town.street(x + nx * 4.5, z + nz * 4.5)) && openSide(town, b, r, q)) { best = q; m = l; } } return best;
}
/** 1 階の横長の看板のうち、前に立てる物だけ残す */
export const reachable = (arts, high, block) => arts.filter((s) => s[0][0] !== 'h' || s[2] > 6.6 || !block(s[1] + Math.sin(s[6]) * 1.2, s[3] + Math.cos(s[6]) * 1.2));
