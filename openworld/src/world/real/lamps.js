// 本物の街の、足りない街灯をおぎなう（純ロジック）。データにある街灯は一部だけなので、暗い道と歩道に、同じ間かくで立てる
import { chance } from './houses.js';
import { D, FLOOR, ND, NW, STEP, W } from './ground.js';

const GAP = 17, REACH = 6.5, WARM = [1, 0.85, 0.62], US = [1, 0.8, 0.52], GLOW = [[1, 0.62, 0.78], [0.62, 0.84, 1], [1, 0.82, 0.55], [0.8, 0.7, 1]];
/** env は props.js と同じ。busy = にぎやかさ 0〜3（強い所は、看板や窓からこぼれる色の光も足す）。lights = もうある灯り [x, z, r, g, b, 半径]… */
export function fillLamps(env, lights, busy) {
  const { put, us, high, box, light, raster, x0, z0 } = env, at = (i, j) => (i < 0 || j < 0 || i >= NW || j >= ND ? -1 : raster[j * NW + i]), have = []; for (let i = 0; i < lights.length; i += 6) if (lights[i + 5] >= 7) have.push(lights[i], lights[i + 1]);
  const lit = (x, z, r) => { for (let i = 0; i < have.length; i += 2) if (Math.hypot(have[i] - x, have[i + 1] - z) < r) return true; return false; }, R = Math.round(REACH / STEP);
  // 街全体で同じ升目を使うので、区画の境目でも、近すぎたり空きすぎたりしない
  for (let a = Math.ceil(x0 / GAP); a * GAP < x0 + W; a++) for (let b = Math.ceil(z0 / GAP); b * GAP < z0 + D; b++) {
    const u = a * GAP + (chance(a, b, 61) - 0.5) * 3, v = b * GAP + (chance(a, b, 62) - 0.5) * 3, ci = Math.floor((u - x0) / STEP), cj = Math.floor((v - z0) / STEP); let best = null, m = 1e9;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = at(ci + i, cj + j); if (k !== 2 && k !== 1) continue; const n = [at(ci + i + 1, cj + j), at(ci + i - 1, cj + j), at(ci + i, cj + j + 1), at(ci + i, cj + j - 1)]; if (n.includes(-1)) continue; const edge = k === 2 ? n.includes(1) : n.includes(0) || n.includes(3); if (k === 1 && !edge) continue; const q = Math.hypot(i, j) * STEP + (k === 1 ? 9 : edge ? 0 : 4); if (q < m) { m = q; best = [ci + i, cj + j, k]; } }
    if (!best) continue; const x = x0 + (best[0] + 0.5) * STEP, z = z0 + (best[1] + 0.5) * STEP; if (busy >= 1) { const c = GLOW[Math.floor(chance(a, b, 63) * 4)]; light(x, z, c, 0.22 + busy * 0.12, 20); } if (lit(x, z, best[2] === 1 ? 13 : 11)) continue;
    let dx = 0, dz = 0; for (let k = 1; k <= 6; k++) for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(best[0] + p * k, best[1] + q * k) === 1) { dx += p; dz += q; } const l = Math.hypot(dx, dz), sx = l ? dx / l : 0, sz = l ? dz / l : 1, f = FLOOR[best[2]], h = best[2] === 1 ? 4.8 : us ? 7 : 5.6;
    put('lamp', x, high(x, z) + f, z, { h }, Math.atan2(-sz, sx)); box(x, f + 2, z, 0.26, 4, 0.26); light(x + sx * 1.4, z + sz * 1.4, us ? US : WARM, 1.1, us ? 17 : 15); have.push(x, z);
  }
}
