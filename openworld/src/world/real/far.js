// 本物の街の、地平線までの景色（純ロジック。Worker で 1 回だけ作る）: 土地・海・緑の面 1 枚と、遠くの建物の箱
import { BEND } from '../bend.js';
import { CHUNK_D as D, CHUNK_W as W } from '../jp/grid.js';
import { noise, ridges } from '../relief.js';
import { keepHeight } from './marks/index.js';

const STEP = 126, SEA = -1.6, OUT = 15500;
/** 東京から見える富士山。本物は 99 km 先なので、同じ大きさに見えるように縮めて、近くに置く [x, z, 高さ, すその半径] */
const PEAK = { tokyo: [-19400, 7360, 790, 4300] };
function ticks(half) { const n = Math.ceil(half / STEP), a = []; for (let i = 0; i <= n; i++) a.push((half * i) / n); let d = STEP; while (a[a.length - 1] < half + OUT) { d = Math.min(620, d * 1.3); a.push(a[a.length - 1] + d); } return [...a.slice(1).reverse().map((v) => -v), ...a]; }
/** cover = 区画ごとの割合（水・芝生・森・建物）、sky = 高い順の建物の表、max = 描く建物の数 → world/horizon.js の buildHorizon と同じ形 */
export function buildRealHorizon(id, info, cover, sky, max) {
  const [x0, z0, x1, z1] = info.bounds, { n0, t0, nn, nt } = info.cover, X = ticks((x1 - x0) / 2), Z = ticks((z1 - z0) / 2), n = X.length, m = Z.length, N = n * m, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), kind = new Uint8Array(N * 4), more = new Uint8Array(N * 4), log = new Float32Array(N * 2), idx = [], size = nn * nt, P = PEAK[id], by = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const part = (k, x, z) => { const a = Math.max(1, Math.min(nn - 2, Math.floor(x / W) - n0)), b = Math.max(1, Math.min(nt - 2, Math.floor(z / D) - t0)); let s = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) s += cover[k * size + (b + j) * nn + a + i]; return s / 9; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = X[i], z = Z[j], k = j * n + i, gone = Math.max(Math.abs(x) - x1, Math.abs(z) - z1, 0), q = gone > 0 ? 420 * (noise(x / 900, z / 900, 3) - 0.5) : 0, water = part(0, x + q, z + q), green = part(1, x + q, z - q), wood = part(2, x - q, z + q), built = part(3, x + q, z + q), wet = water > 118; let h = BEND.high(x, z) + (gone > 0 ? Math.min(1, gone / 2500) * 26 * Math.max(0, noise(x / 2600, z / 2600, 8) - 0.35) : 0), snow = 0, rock = 0;
    if (P) { const d = Math.hypot(x - P[0], z - P[1]) / P[3], c = Math.max(0, 1 - d); if (c > 0) { h = Math.max(h, P[2] * c ** 1.9 * (0.96 + 0.08 * ridges(x / 1500, z / 1500, 5, 3))); rock = Math.min(1, c * 2.2); snow = h > P[2] * 0.52 ? 255 : 0; } }
    pos[k * 3] = x; pos[k * 3 + 1] = wet ? SEA : h - 0.75; pos[k * 3 + 2] = z; log[k * 2] = x; log[k * 2 + 1] = z; kind.set([by((40 + built * 1.6) * (1 - rock)), by(green * (1 - rock)), by(wood * 1.3 + rock * 40), by(rock * 200)], k * 4); more.set([wet ? 255 : 0, 0, snow, gone > 0 ? 255 : 0], k * 4);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, l = j * n + Math.max(0, i - 1), r = j * n + Math.min(n - 1, i + 1), t = Math.max(0, j - 1) * n + i, b = Math.min(m - 1, j + 1) * n + i, y = (q) => Math.max(0, pos[q * 3 + 1]), gx = (y(r) - y(l)) / (pos[r * 3] - pos[l * 3]), gz = (y(b) - y(t)) / (pos[b * 3 + 2] - pos[t * 3 + 2]), d = Math.hypot(gx, 1, gz); nor.set([(-gx / d) * 127, (1 / d) * 127, (-gz / d) * 127, 0], k * 4); }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, d, a, d, b); }
  return { pos, nor, kind, more, log, idx: Uint32Array.from(idx), box: boxes(id, info.sky, sky, max) };
}
function boxes(id, all, sky, max) {
  const v = new Int16Array(sky.buffer.slice(sky.byteOffset, sky.byteOffset + all * 14)), n = Math.min(all, max || all), at = new Float32Array(n * 4), size = new Float32Array(n * 4), info = new Float32Array(n * 4), g = (k, i) => v[k * all + i];
  for (let i = 0; i < n; i++) { const x = g(0, i) / 2, z = g(1, i) / 2, h = keepHeight(id, x, z, g(4, i) / 10) || 0.01; /* 目印の所は、どける */ at.set([x, BEND.high(x, z), z, (g(5, i) / 1000) * Math.PI], i * 4); size.set([g(2, i) / 10, h, g(3, i) / 10, h > 10.5 ? 1 : 0], i * 4); info.set([x, z, ((x * 13.7 + z * 7.3) % 1 + 1) % 1, 1], i * 4); }
  return { at, size, info, n };
}
