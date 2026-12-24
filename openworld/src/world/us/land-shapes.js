// アメリカの広い土地の形（純ロジック）: 赤い岩山の地面・湖の岸・丸い畑・牛・ヨット。M = mesh.js の道具
import { layerOf } from '../jp/layers.js';
import { reliefAt } from '../relief.js';
import { noise } from './ridge.js';
import { lakeY } from './wide.js';

const L = Object.fromEntries(['desert', 'scrub', 'sand', 'gloss', 'flat', 'window', 'mikage', 'lawn', 'cloth'].map((k) => [k, layerOf(k)]));
const mixHex = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
const BAND = [0xb4603a, 0xc98250, 0x9a4a2e, 0xd2a070, 0xa85a38, 0xbd7046, 0x8f4630], O = [0, 0, 0];
/** 見える高さ（坂の表と同じ式） */
const high = (x, z) => reliefAt('us', x, z, O)[2];
/** 岩山の、地面の色。高さで横のしまになり、平らな所は砂と草 */
export function rockColor(X, Z, y, slope) { const q = y / 8.5 + noise(X / 60, Z / 60) * 1.2, i = Math.floor(q), c = mixHex(BAND[((i % 7) + 7) % 7], BAND[(((i + 1) % 7) + 7) % 7], Math.max(0, (q - i - 0.7) / 0.3)), flat = Math.max(0, Math.min(1, (0.34 - slope) / 0.2)); return mixHex(c, noise(X / 17 + 9, Z / 17) > 0.6 ? 0x9a8f58 : 0xc99a66, flat * 0.85); }
/** 赤い岩山の地面 1 枚。平らに置き、坂は bend が付ける */
export function rocky(M, { x, z, w, d, n = 12 }) {
  const Y = [], id = [], m = n + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) Y.push(high(x + (i / n - 0.5) * w, z + (j / n - 0.5) * d));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * w, b = (j / n - 0.5) * d, X = x + a, Z = z + b, k = j * m + i, gx = (high(X + 14, Z) - high(X - 14, Z)) / 28, gz = (high(X, Z + 14) - high(X, Z - 14)) / 28; id.push(M.vert(a, 0.05, b, 0, 1, 0, X / 14, -Z / 14, rockColor(X, Z, Y[k], Math.hypot(gx, gz)), L.desert, 0.88 + 0.24 * noise(X / 23, Z / 23 + 4))); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = id[j * m + i], b = id[j * m + i + 1], c = id[(j + 1) * m + i + 1], f = id[(j + 1) * m + i]; M.tri(a, f, c).tri(a, c, b); } return M;
}
/** 湖の岸と底 1 枚。水の中は砂、岸の上は草 */
export function bank(M, { x, z, w, d, n = 16 }) {
  const id = [], m = n + 1, e = 2; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * w, b = (j / n - 0.5) * d, X = x + a, Z = z + b, y = lakeY(X, Z), gx = (lakeY(X + e, Z) - lakeY(X - e, Z)) / (2 * e), gz = (lakeY(X, Z + e) - lakeY(X, Z - e)) / (2 * e), q = Math.hypot(gx, 1, gz), wet = Math.min(1, -y / 0.5), c = mixHex(noise(X / 30, Z / 30) > 0.5 ? 0x8a9a56 : 0x9aa062, 0xcdb78a, wet); id.push(M.vert(a, y + 0.05, b, -gx / q, 1 / q, -gz / q, X / 5, -Z / 5, mixHex(c, 0x5a5a40, Math.max(0, Math.min(1, -y / 2.4 - 0.4))), wet > 0.4 ? L.sand : L.scrub)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = id[j * m + i], b = id[j * m + i + 1], c = id[(j + 1) * m + i + 1], f = id[(j + 1) * m + i]; M.tri(a, f, c).tri(a, c, b); } return M;
}
/** 丸い畑（回る水まき機の畑） */
export function disc(M, { r = 40, c = 0x6f8f3a, c2 = 0x86a050, layer = 'scrub', n = 40, rings = 4 }) {
  const l = layerOf(layer); for (let k = 0; k < rings; k++) { const a = (k / rings) * r, b = ((k + 1) / rings) * r, col = k % 2 ? c2 : c; for (let i = 0; i < n; i++) { const p = (i / n) * 6.28319, q = ((i + 1) / n) * 6.28319, P = (t, s) => [Math.sin(t) * s, 0, Math.cos(t) * s], e = [P(p, b), P(q, b), P(q, a), P(p, a)]; M.quad(e, e.map((v) => [v[0] / 5, v[2] / 5]), col, l); } } return M;
}
/** 牛 */
export function cow(M, { c = 0x3a2a20, c2 = 0xf0ece2, down = 0 }) {
  const y = down ? 0.42 : 1.05, g = L.cloth; M.tube([[0, y, -0.95], [0, y + 0.06, -0.8], [0, y + 0.02, 0], [0, y + 0.06, 0.7], [0, y + 0.1, 0.95]], [0.2, 0.42, 0.46, 0.4, 0.22], 10, c, g).tube([[0, y + 0.02, -0.18], [0, y + 0.02, 0.2]], 0.475, 10, c2, g, { cap: [0, 0] });
  const h = down ? 0.95 : 1.42; M.tube([[0, y + 0.16, 0.8], [0, h - 0.04, 1.2]], [0.24, 0.17], 8, c, g).tube([[0, h, 1.12], [0, h - 0.06, 1.42], [0, h - 0.16, 1.66]], [0.17, 0.16, 0.1], 8, c, g).tube([[0, h - 0.15, 1.6], [0, h - 0.18, 1.71]], [0.105, 0.1], 8, 0xd8a89a, g); for (const s of [-1, 1]) { M.tube([[s * 0.12, h + 0.08, 1.14], [s * 0.34, h + 0.1, 1.1]], [0.05, 0.03], 5, c, g).tube([[s * 0.08, h + 0.12, 1.2], [s * 0.18, h + 0.26, 1.2]], [0.03, 0.01], 5, 0xe8dcc0, L.gloss); if (!down) for (const z of [-0.7, 0.66]) M.tube([[s * 0.24, 0, z], [s * 0.25, 0.9, z]], [0.07, 0.13], 6, c, g); } return M.tube([[0, y + 0.3, -0.98], [0, y - 0.4, -1.08]], [0.03, 0.05], 5, c, g);
}
/** 船: 白い船体・部屋・（帆柱）。l = 長さ。へさき = +z。水面 = 0 */
export function yacht(M, { l = 14, c = 0xf4f6f6, c2 = 0x1f3f6a, mast = 0, open = 0 }) {
  const w = l * 0.13, h = l * 0.1, S = [[-0.5, 0.82, 0], [-0.2, 1, 0], [0.1, 1, 0.04], [0.32, 0.72, 0.14], [0.5, 0.02, 0.3]], at = (k, s, y) => { const [z, a, up] = S[k]; return [s * w * a * (y > 0 ? 1 : 0.72), y > 0 ? h * (1 + up) : -0.5, z * l * (y > 0 ? 1 : 0.94)]; };
  for (let k = 0; k < 4; k++) { for (const s of [-1, 1]) { const q = [at(k, s, 0), at(k + 1, s, 0), at(k + 1, s, 1), at(k, s, 1)]; M.quad(s < 0 ? q : [q[1], q[0], q[3], q[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], c, L.gloss); } M.quad([at(k, -1, 1), at(k, 1, 1), at(k + 1, 1, 1), at(k + 1, -1, 1)].reverse(), [[0, 0], [1, 0], [1, 2], [0, 2]], 0xb99468, layerOf('ita')); } M.quad([at(0, 1, 0), at(0, -1, 0), at(0, -1, 1), at(0, 1, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], c, L.gloss);
  const y = h; if (open) { for (const z of [-0.22, 0.05]) M.box(0, y + 0.1, z * l, w * 1.7, 0.08, 0.34, 0xe6d8b8, L.gloss); return M; } M.box(0, y + l * 0.05, -l * 0.04, w * 1.3, l * 0.1, l * 0.4, c, L.gloss).box(0, y + l * 0.066, -l * 0.02, w * 1.33, l * 0.036, l * 0.36, 0x1a2730, L.gloss); if (!mast) M.box(0, y + l * 0.135, -l * 0.09, w * 1.05, l * 0.07, l * 0.22, c, L.gloss).box(0, y + l * 0.14, -l * 0.07, w * 1.08, l * 0.03, l * 0.19, 0x1a2730, L.gloss).tube([[0, y + l * 0.17, -l * 0.12], [0, y + l * 0.26, -l * 0.14]], 0.05, 6, 0xd9dde0, L.gloss);
  else M.tube([[0, y, l * 0.08], [0, y + l * 1.15, l * 0.08]], 0.08, 6, 0xe6eaec, L.gloss).tube([[0, y + l * 0.13, l * 0.06], [0, y + l * 0.14, -l * 0.4]], 0.16, 7, c2, L.cloth).tube([[0, y + l * 1.12, l * 0.08], [0, h * 1.3, l * 0.48]], 0.02, 4, 0xb9bec2, L.gloss); for (const s of [-1, 1]) M.quad(s < 0 ? [[-w * 1.012, h * 0.55, -l * 0.2], [-w * 1.012, h * 0.55, l * 0.1], [-w * 1.012, h * 0.8, l * 0.1], [-w * 1.012, h * 0.8, -l * 0.2]] : [[w * 1.012, h * 0.55, l * 0.1], [w * 1.012, h * 0.55, -l * 0.2], [w * 1.012, h * 0.8, -l * 0.2], [w * 1.012, h * 0.8, l * 0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], c2, L.gloss); return M;
}
/** ぐるりと閉じた岩の面。f(i, j) = 点。高さで横のしまになる。lift = 地面の高さ（しまを地面とそろえる） */
function stone(M, nu, nv, f, lift, seed) {
  const P = [], id = [], m = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i % nu, j)); const at = (i, j) => P[Math.max(0, Math.min(nv, j)) * m + ((i + nu) % nu)];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = P[j * m + i], a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), y = lift + p[1], q = y / 3.1 + noise(p[0] / 9 + seed, p[2] / 9) * 0.9, k = Math.floor(q), col = mixHex(BAND[((k % 7) + 7) % 7], BAND[(((k + 1) % 7) + 7) % 7], Math.max(0, (q - k - 0.6) / 0.4)); id.push(M.vert(p[0], p[1], p[2], l > 1e-6 ? n[0] / l : 0, l > 1e-6 ? n[1] / l : 1, l > 1e-6 ? n[2] / l : 0, (i / nu) * 3, -p[1] / 11, col, L.desert, 0.84 + 0.36 * noise(p[1] / 2.3 + seed, i * 0.9))); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * m + i], b = id[j * m + i + 1], c = id[(j + 1) * m + i + 1], d = id[(j + 1) * m + i]; M.tri(a, b, c).tri(a, c, d); } return M;
}
/** 層ごとに、でこぼこした太さ */
const ledge = (y, s) => 0.8 + 0.34 * noise(y / 3.1 + s * 3, s) + 0.12 * noise(y / 1.1 + s, s + 5);
/** 立った岩（けずり残り）: 細い首の上に、大きな頭。すそは広い */
export function column(M, { w = 12, h = 30, seed = 1, lift = 0 }) {
  return stone(M, 14, 15, (i, j) => { const a = (i / 14) * 6.28319, t = Math.min(1, j / 14), y = t * h, foot = Math.max(0, 1 - t / 0.3), head = Math.sin(Math.max(0, Math.min(1, (t - 0.55) / 0.42)) * 3.1416), r = j === 15 ? 0 : (w / 2) * (0.66 - 0.16 * t + 0.95 * foot * foot + 0.14 * head) * (t > 0.96 ? 0.7 : 1) * ledge(y, seed) * (1 + 0.6 * (noise(Math.sin(a) * 1.5 + seed, Math.cos(a) * 1.5 + y / 17) - 0.5)); return [Math.sin(a) * r + Math.sin(t * 2.4 + seed) * w * 0.1, y - 1.2, Math.cos(a) * r]; }, lift, seed);
}
/** 岩の橋（アーチ）。x 方向にわたる。R = 半分の幅 */
export function bridge(M, { R = 14, h = 17, t = 5, seed = 1, lift = 0 }) {
  return stone(M, 10, 24, (i, j) => { const a = (-i / 10) * 6.28319, k = j / 24, p = k * Math.PI, leg = Math.abs(Math.cos(p)), s = t * (0.62 + 0.95 * leg ** 3) * (0.86 + 0.34 * noise(j * 0.7 + seed, i * 0.8)), cx = -Math.cos(p) * R, cy = Math.sin(p) ** 0.8 * h - 1.4, nx = -Math.cos(p) * h, ny = Math.sin(p) * R, l = Math.hypot(nx, ny); return [cx + (nx / l) * Math.sin(a) * s, cy + (ny / l) * Math.sin(a) * s, Math.cos(a) * s * 0.85]; }, lift, seed);
}
export const LAND_SHAPES = { rocky, bank, disc, cow, yacht, column, bridge };
