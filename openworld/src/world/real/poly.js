// 多角形の道具（純ロジック）: 三角に分ける・中か外か・いちばん近い辺
// 輪 = [x, z, x, z …]。外側は、上から見て左回り（z は南向きなので、画面では右回り）
import earcut from 'three/src/extras/lib/earcut.js';

/** 輪（外側, 穴…）→ { p: 点の並び, i: 三角の番号 } */
export function fill(rings) { const p = rings.length === 1 ? rings[0] : rings.flat(), holes = []; let n = 0; for (let k = 0; k < rings.length - 1; k++) holes.push((n += rings[k].length / 2)); return { p, i: earcut(p, holes, 2) }; }
export const area = (r) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return a / 2; };
export function inRing(r, x, z) { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const a = r[i + 1], b = r[j + 1]; if (a > z !== b > z && x < ((r[j] - r[i]) * (z - a)) / (b - a) + r[i]) c = !c; } return c; }
/** 穴も考えて、中にあるか */
export const inside = (rings, x, z) => { if (!inRing(rings[0], x, z)) return false; for (let k = 1; k < rings.length; k++) if (inRing(rings[k], x, z)) return false; return true; };
export function bounds(r) { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < r.length; i += 2) { if (r[i] < b[0]) b[0] = r[i]; if (r[i] > b[2]) b[2] = r[i]; if (r[i + 1] < b[1]) b[1] = r[i + 1]; if (r[i + 1] > b[3]) b[3] = r[i + 1]; } return b; }
export const middle = (r) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return [(x * 2) / r.length, (z * 2) / r.length]; };
/** 点に、いちばん近い所 → out = [x, z, 距離] */
export function nearest(rings, x, z, out) { out[2] = 1e9; for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ax = r[j], az = r[j + 1], dx = r[i] - ax, dz = r[i + 1] - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0, qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz); if (d < out[2]) { out[0] = qx; out[1] = qz; out[2] = d; } } return out; }
