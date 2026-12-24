// 骨の計算（純ロジック）: 関節の角度 → 骨ごとの動きの行列（3 × 4、立っている姿勢からの変化）
import { B, CLIPS, NB, NAMES, poseOf } from './motion.js';

/** 骨 i の行列を out[at + i*12] から行ごとに書く。R = 回転 z·y·x、関節 p のまわり。root = [x, y, z] ずらす量 */
export function solve(ang, piv, parents, root, out, at = 0) {
  for (let i = 0; i < NB; i++) {
    const x = ang[i * 3], y = ang[i * 3 + 1], z = ang[i * 3 + 2], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), p = piv[i];
    const r0 = cz * cy, r1 = cz * sy * sx - sz * cx, r2 = cz * sy * cx + sz * sx, r3 = sz * cy, r4 = sz * sy * sx + cz * cx, r5 = sz * sy * cx - cz * sx, r6 = -sy, r7 = cy * sx, r8 = cy * cx, t0 = p[0] - (r0 * p[0] + r1 * p[1] + r2 * p[2]), t1 = p[1] - (r3 * p[0] + r4 * p[1] + r5 * p[2]), t2 = p[2] - (r6 * p[0] + r7 * p[1] + r8 * p[2]), o = at + i * 12, q = parents[i];
    if (q < 0) { out[o] = r0; out[o + 1] = r1; out[o + 2] = r2; out[o + 3] = t0 + root[0]; out[o + 4] = r3; out[o + 5] = r4; out[o + 6] = r5; out[o + 7] = t1 + root[1]; out[o + 8] = r6; out[o + 9] = r7; out[o + 10] = r8; out[o + 11] = t2 + root[2]; continue; }
    const m = at + q * 12; for (let k = 0; k < 3; k++) { const a = out[m + k * 4], b = out[m + k * 4 + 1], c = out[m + k * 4 + 2], d = out[m + k * 4 + 3], w = o + k * 4; out[w] = a * r0 + b * r3 + c * r6; out[w + 1] = a * r1 + b * r4 + c * r7; out[w + 2] = a * r2 + b * r5 + c * r8; out[w + 3] = a * t0 + b * t1 + c * t2 + d; }
  }
  return out;
}
/** 骨 b にくっついた点 p の、動いた後の場所 */
export const carry = (m, b, p, at = 0) => { const o = at + b * 12; return [0, 1, 2].map((k) => m[o + k * 4] * p[0] + m[o + k * 4 + 1] * p[1] + m[o + k * 4 + 2] * p[2] + m[o + k * 4 + 3]); };
/** 足の裏のいちばん低い所の高さと、その点 */
export function lowest(m, kind, at = 0) { let y = 9, q = null; for (const [L, toe] of [['L', kind.ends.toeEndL], ['R', kind.ends.toeEndR]]) { const a = kind.piv[B['foot' + L]], heel = [a[0], 0.012, a[2] - 0.045 * kind.h], ball = kind.piv[B['toe' + L]], b2 = [ball[0], 0.008, ball[2]]; for (const [b, p] of [[B['foot' + L], heel], [B['foot' + L], b2], [B['toe' + L], [toe[0], 0.01, toe[2]]]]) { const v = carry(m, b, p, at); if (v[1] < y) { y = v[1]; q = [L, b, p]; } } } return [y, q]; }
/** 1 人分の全部の動きを焼く。戻り値 { data: Float32（行 = こま、骨 × 3 個の RGBA）, rows, clips: 名前 → { row, n, sec, speed 自然な速さ m/s } } */
export function bake(kind, parents, names = NAMES, fps = 30) {
  const clips = {}, list = []; let rows = 0; for (const n of names) { const c = CLIPS[n], k = Math.max(8, Math.round(c.sec * fps)); clips[n] = { row: rows, n: k, sec: c.sec, once: !!c.once, speed: 0 }; list.push([n, c, k]); rows += k; }
  const data = new Float32Array(rows * NB * 12), ang = new Float32Array(NB * 3), root = [0, 0, 0];
  for (const [n, c, k] of list) {
    const r0 = clips[n].row; for (let i = 0; i < k; i++) { const t = c.once ? i / (k - 1) : i / k, at = (r0 + i) * NB * 12; poseOf(n, t, ang); root[1] = 0; solve(ang, kind.piv, parents, root, data, at); const [y] = lowest(data, kind, at); let dy = c.low ? c.low - kind.piv[0][1] : c.free ? (c.drop ? -(kind.piv[0][1] - 0.13) * Math.min(1, t * 1.25) ** 1.6 * 1 : 0) : -y; if (c.air) dy += c.air * Math.max(0, Math.cos(t * Math.PI * 4 - 0.35)) * 0.9; for (let b = 0; b < NB; b++) data[at + b * 12 + 7] += dy; }
    if (c.gait) { const w = c.sec < 0.9 ? [0.08, 0.3] : [0.1, 0.44], z = w.map((t) => { const i = Math.round((c.gait > 0 ? t : 1 - t) * k) % k; return carry(data, B.toeL, kind.piv[B.toeL], (r0 + i) * NB * 12)[2]; }); clips[n].speed = Math.abs(z[0] - z[1]) / ((w[1] - w[0]) * c.sec); }
  }
  return { data, rows, clips };
}
