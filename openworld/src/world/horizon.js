// 地平線までの景色の形（純ロジック。Worker で 1 回だけ作る）: 山・海・町の地面を 1 枚の粗い面で、遠くの建物を箱の並びで作る
import { BEND, MID } from './bend.js';
import { CX, CZ } from './jp/grid.js';
import { REGION, planTall } from './region.js';
import { RELIEF, noise, reliefAt, ridges, step } from './relief.js';

const IN = 5400, OUT = 26000, STEP = 126, SEA = -2.6;
/** まん中は同じ間隔、外ほど広い目盛り */
function ticks() { const n = Math.ceil(IN / STEP), a = []; for (let i = 0; i <= n; i++) a.push((IN * i) / n); let d = STEP; while (a[a.length - 1] < OUT) { d *= 1.27; a.push(a[a.length - 1] + d); } return [...a.slice(1).reverse().map((v) => -v), ...a]; }
/** 地図の外の、もっと遠い山と、いちばん高い山 */
function beyond(id, u, v, h) { const P = RELIEF[id].peak, d = Math.hypot(u - P.x, v - P.z) / P.r, k = Math.max(0, 1 - d); return Math.max(h, P.h * (k ** 1.75) * (0.93 + 0.12 * ridges(u / 1700, v / 1700, 77, 4)) + (k > 0 ? 160 * k * noise(u / 900, v / 900, 5) : 0)); }

/** → { pos, nor, kind [町, 田畑, 森, 岩], more [海, 砂, 雪, 高さの目安], log [決まりの座標], idx, box { at, size, info, n } } */
export function buildHorizon(id) {
  BEND.use(id); const T = ticks(), mid = MID[id] * CX, n = T.length, N = n * n, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), kind = new Uint8Array(N * 4), more = new Uint8Array(N * 4), log = new Float32Array(N * 2), idx = [], D = [0, 0, 0], R = {}, by = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = T[i] + mid, v = T[j], k = j * n + i, far = Math.max(Math.abs(T[i]), Math.abs(v)) > IN - 1; REGION[id](u, v, R); let low = 1e9; if (id === 'us' && R.rock > 0.3) for (let q = 0; q < 16; q++) low = Math.min(low, reliefAt(id, u + Math.sin(q * 0.7854) * (q < 8 ? 126 : 63), v + Math.cos(q * 0.7854) * (q < 8 ? 126 : 63), D)[2]); reliefAt(id, u, v, D); const h0 = beyond(id, u, v, Math.min(low, D[2])), h = R.sea > 0 ? SEA : h0; pos[k * 3] = u + D[0]; pos[k * 3 + 1] = R.sea > 0 ? SEA : h - 0.7; pos[k * 3 + 2] = v + D[1]; log[k * 2] = u; log[k * 2 + 1] = v;
    kind.set([by(R.city), by(R.field), by(R.wood), by(R.rock)], k * 4); more.set([R.sea > 0 ? 255 : 0, by(R.sand), by(step(1250, 1750, h + 260 * (noise(u / 500, v / 500, 9) - 0.5))), far ? 255 : 0], k * 4);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, l = j * n + Math.max(0, i - 1), r = j * n + Math.min(n - 1, i + 1), t = Math.max(0, j - 1) * n + i, b = Math.min(n - 1, j + 1) * n + i, y = (q) => Math.max(0, pos[q * 3 + 1]), gx = (y(r) - y(l)) / (pos[r * 3] - pos[l * 3]), gz = (y(b) - y(t)) / (pos[b * 3 + 2] - pos[t * 3 + 2]), m = Math.hypot(gx, 1, gz); nor.set([(-gx / m) * 127, (1 / m) * 127, (-gz / m) * 127, 0], k * 4); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, d, a, d, b); }
  return { pos, nor, kind, more, log, idx: Uint32Array.from(idx), box: boxes(id) };
}
/** 遠くの建物。at = [見える x, y, z, 向き]、size = [幅, 高さ, 奥行き, 種類 0 低い・1 ビル・2 塔]、info = [決まりの x, z, 乱数, 上のすぼまり] */
function boxes(id) {
  const at = [], size = [], info = [], R = {}, o = {}, GX = id === 'us' ? CX * 4 : CX * 3, GZ = id === 'us' ? CZ * 4 : CZ * 3, nx = Math.ceil(5000 / GX), nz = Math.ceil(5000 / GZ), put = (u, v, w, h, d, k, t, s, taper = 1, y = 0) => { BEND.to(u, y, v, o); at.push(o.x, o.y, o.z, BEND.yaw(u, 0, v, 0)); size.push(w, h, d, t); info.push(u, v, s, taper); void k; };
  const m0 = Math.round((MID[id] * CX) / GX); for (let i = m0 - nx; i < m0 + nx; i++) for (let j = -nz; j < nz; j++) for (let q = 0; q < 3; q++) {
    const r = (s) => noise(i * 7.13 + q * 3.7 + 0.5, j * 5.31 + 0.5, 600 + s), k = (r(1) * 7919) % 1, u = (i + 0.14 + 0.72 * ((r(2) * 6131) % 1)) * GX, v = (j + 0.14 + 0.72 * ((r(3) * 5237) % 1)) * GZ; REGION[id](u, v, R); if (R.sea > 0) continue; let h = planTall(id, u, v, (r(4) * 3571) % 1);
    if (h < 0) { const t = R.tall * R.tall; h = k < t * 0.8 ? 38 + (id === 'us' ? 120 : 90) * t * ((r(5) * 4447) % 1) + 30 * t : k < R.city * 0.12 ? 14 + 16 * ((r(5) * 4447) % 1) : 0; }
    if (h > 12) { if (h < 30 && k > 0.3) continue; const w = h > 34 ? 17 + 13 * k : 15 + 9 * k; put(u, v, w, h, h > 34 ? w * (0.75 + 0.5 * ((k * 17) % 1)) : 13 + 8 * ((k * 13) % 1), k, 1, k); } else if (q === 0 && k < R.city * 0.3) put(u, v, 11 + 16 * ((k * 23) % 1), 5.5 + 3 * ((k * 31) % 1), 10 + 6 * ((k * 41) % 1), k, 0, k);
  }
  if (id === 'jp') { const [U, V] = [300, -416], P = [[37, 10], [22, 22], [14, 34], [9, 40], [5, 44]]; let y = 0; for (const [w, h] of P) { put(U, V, w, h, w, 0, 2, y / 200, 0.66, y); y += h; } put(U, V, 21, 8, 21, 0, 1, 0.01, 1, 66); }
  return { at: Float32Array.from(at), size: Float32Array.from(size), info: Float32Array.from(info), n: at.length / 4 };
}
