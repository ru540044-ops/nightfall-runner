// 日本の遠景: 雪をかぶった大きな山・まわりの山なみ・町なかのビルの影（純ロジックで形を作る）
import { CX, CZ, GY } from './city-bounds.js';
import { seeded } from './city-parts.js';
import { JX, JZ, LIT_UP, ZONES, cellSeed, kindOf } from './jp-plan.js';

export const FUJI = { u: -2700, v: 1500, r: 1500, h: 820 };   // 南西の外
const jpLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, jpRgb = (c) => [jpLin(c >> 16), jpLin((c >> 8) & 255), jpLin(c & 255)];
/** 山 1 つ（すそが広く、上は雪）と、日本を囲む山なみの三角形 { pos, col, mark } */
export function jpHills() {
  const pos = [], col = [], mark = [], tri = (a, b, c, k) => { for (const p of [a, b, c]) { pos.push(...p); col.push(...k); mark.push(1e6, 1e6, 0, 1e5); } }, r = seeded(8117);
  const cx = FUJI.u + JX, cz = FUJI.v + JZ, N = 40, ring = [[1, 0], [0.72, 0.1], [0.5, 0.25], [0.32, 0.46], [0.18, 0.72], [0.07, 0.97], [0, 0.96]], bump = Array.from({ length: N }, () => 0.94 + r() * 0.12), at = (q, k) => { const [w, h] = ring[q], a = ((k % N) / N) * 6.28319, s = bump[k % N] * w * FUJI.r; return [cx + Math.cos(a) * s, GY + h * FUJI.h, cz + Math.sin(a) * s]; };
  for (let q = 0; q < ring.length - 1; q++) for (let k = 0; k < N; k++) { const snow = q > 3 || (q === 3 && bump[k] > 0.985), sh = 0.78 + 0.22 * Math.cos((k / N) * 6.28 - 0.7), c = jpRgb(snow ? 0xe9eef4 : [0x3f5a4a, 0x46607a, 0x4c6484, 0x52698c][Math.min(3, q)]).map((x) => x * sh); tri(at(q, k), at(q + 1, k), at(q + 1, k + 1), c); tri(at(q, k), at(q + 1, k + 1), at(q, k + 1), c); }
  for (const [R, H, c0] of [[2250, 150, 0x3f5c44], [2900, 260, 0x4a6470]]) { const n = 72, hs = Array.from({ length: n }, () => H * (0.45 + r() * 0.8)), P = (k, h) => { const a = ((k % n) / n) * 6.28319; return [JX + Math.cos(a) * R, GY + h, JZ + Math.sin(a) * R]; }; for (let k = 0; k < n; k++) { const c = jpRgb(c0).map((x) => x * (0.8 + r() * 0.3)), a = P(k, -20), b = P(k + 1, -20), d = P(k + 1, hs[(k + 1) % n]), e = P(k, hs[k]); tri(a, d, b, c); tri(a, e, d, c); tri(a, b, d, c); tri(a, d, e, c); } }
  return { pos: new Float32Array(pos), col: new Float32Array(col), mark: new Float32Array(mark) };
}
/** 遠くから見える所: 目印の場所と、町なかのビル街 */
export const JP_FAR = [...ZONES.map((z) => ({ id: z.id, flood: LIT_UP.has(z.id), x0: z.u0 + JX, x1: z.u1 + JX, z0: z.v0 + JZ, z1: z.v1 + JZ })), ...[[-22, -1], [0, 21]].flatMap(([a0, a1], i) => [[-7, 3], [4, 13]].map(([b0, b1], j) => ({ id: `town${i}${j}`, x0: a0 * CX + JX, x1: (a1 + 1) * CX + JX, z0: b0 * CZ + JZ, z1: (b1 + 1) * CZ + JZ })))];
export const jpFarAt = (x, z) => JP_FAR.find((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
/** 町なかのビルの影（1 マス = 箱 1〜2 個）。本物と同じ場所に置き、近づくと入れ替わる */
export function skyline() {
  const out = [], C = [0x8f9296, 0xb9a98c, 0x6d7c8c, 0x9fb0a4, 0x565b61]; for (let a = -22; a <= 21; a++) for (let b = -7; b <= 13; b++) { const k = kindOf(a, b); if (!['tower', 'zakkyo', 'screen', 'mansion'].includes(k)) continue; const r = seeded(cellSeed(a, b)), near = Math.max(0, 1 - Math.hypot(a, b) / 16), h = k === 'zakkyo' ? 16 + near * 14 + r() * 6 : k === 'mansion' ? 18 + r() * 10 : 42 + near * 34 + r() * 8; if (h < 15) continue; const x = a * CX + CX / 2 + JX, z = b * CZ + CZ / 2 + JZ; out.push({ t: 'box', c: C[Math.floor(r() * 5)], x, y: h / 2, z, w: 14, h, d: 15, m: 'plain', r: null }); if (k !== 'mansion') out.push({ t: 'box', c: [0xffd08a, 0xff6a5a, 0x6ad0ff, 0xffe2b4][Math.floor(r() * 4)], x, y: h * (0.5 + r() * 0.3), z: z + (r() < 0.5 ? 7.8 : -7.8), w: 7, h: 3, d: 0.8, m: 'beacon', r: null }); }
  return out;
}
