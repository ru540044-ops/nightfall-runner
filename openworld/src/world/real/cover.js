// 壁に平らに付いた看板の裏には、窓の台や室外機を出さない（純ロジック）: 看板が隠す所を、その壁の記録のすぐ後ろに書き足す
import { WALL } from './trim.js';

/** walls = 壁の表（1 枚 16 個）、arts = 看板 [絵, x, y, z, 幅, 高さ, 向き]（y は、その場所の地面から）、high = 地面の高さ
 *  返事 = 壁の表。隠す所の記録は [左 m, 右 m, 下 y, 上 y, 0…, 形の番号 = -1, …] で、1 つ前の壁に効く */
export function coverWalls(walls, arts, high) {
  const at = new Map(); for (const [, x, y, z, w, h, yaw] of arts) {
    const nx = Math.sin(yaw), nz = Math.cos(yaw); let best = -1, near = 0.6, s = 0; for (let q = 0; q < walls.length; q += WALL) {
      const dx = walls[q + 2], dz = walls[q + 3]; if (dz * nx - dx * nz < 0.98) continue; const ex = x - walls[q], ez = z - walls[q + 1], out = ex * dz - ez * dx; if (out < -0.1 || out > near) continue; const a = ex * dx + ez * dz; if (a < 0 || a > walls[q + 4]) continue; near = out; best = q; s = a;
    }
    if (best < 0) continue; const y0 = y + high(x, z) - h / 2, L = at.get(best) || []; if (!L.length) at.set(best, L); L.push(s - w / 2, s + w / 2, y0, y0 + h, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0);
  }
  if (!at.size) return walls; const out = []; for (let q = 0; q < walls.length; q += WALL) { for (let i = 0; i < WALL; i++) out.push(walls[q + i]); const L = at.get(q); if (L) for (const v of L) out.push(v); } return out;
}
