// 目印（東京タワーや自由の女神など）の形を作る道具（純ロジック）。まん中が (0, 0)、地面が y = 0。正面は +z。置く場所と向きは list.js
//   M = 曲がった物・細い棒（world/jp/mesh.js）、S = 窓のある壁（shell.js）。最後に 1 つにまとめる
import { FLOOD, layerOf } from '../../jp/layers.js';
import { meshChunk } from '../../chunk.js';
import { createParts } from '../../jp/city-parts.js';
import { createMesher } from '../../jp/mesh.js';
import { fill } from '../poly.js';
import { createShell, join } from '../shell.js';
import { FACADE, STYLES, styleOf } from '../styles.js';

export const L = Object.fromEntries(['flat', 'paint', 'gloss', 'metal', 'concrete', 'stain', 'mikage', 'ishi', 'granite', 'marble', 'shikkui', 'brick', 'tile', 'window', 'lamp', 'neon', 'kawara', 'shingle', 'ita', 'pave', 'cloth'].map((k) => [k, layerOf(k)]));
/** 長方形の輪（上から見て時計回り = 壁の外が表） */
export const rect = (w, d, x = 0, z = 0) => [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2];
/** 角の数 n の輪。turn = 回す分（1 で角 1 つ分） */
export const round = (n, r, turn = 0, x = 0, z = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (((i >> 1) + turn) / n) * 6.28319; return i % 2 ? z - Math.cos(a) * r : x + Math.sin(a) * r; });
/** 点の表 [[y, 値], …] を、なめらかにつなぐ */
export function curve(T) { return (y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], d = b[0] - a[0], t = Math.max(0, Math.min(1, (y - a[0]) / d)), m0 = i ? (b[1] - T[i - 1][1]) / (b[0] - T[i - 1][0]) : (b[1] - a[1]) / d, m1 = i < T.length - 2 ? (T[i + 2][1] - a[1]) / (T[i + 2][0] - a[0]) : (b[1] - a[1]) / d, q = t * t, c = q * t; return (2 * c - 3 * q + 1) * a[1] + (c - 2 * q + t) * d * m0 + (3 * q - 2 * c) * b[1] + (c - q) * d * m1; }; }

/** shapes = 屋根・柱などの形の表（jp・us） */
export function createKit(shapes = {}) {
  const M = createMesher(0, 0), S = createShell(0, 0), more = [], tint = []; let lit = 0;
  const K = {
    M, S, get tris() { return M.tris + S.tris; },
    /** これから作る物を、夜に照らすか。c = 照らす色（無ければ電球の色） */
    flood(on, c = 0) { lit = on ? FLOOD : 0; M.flood(on); tint.push([M.verts, S.verts, on ? c : 0]); return K; },
    /** 日本の建物の部品（world/jp/city-parts.js）で組む。f(P) */
    parts(f) { const P = createParts(); f(P); const g = meshChunk(P.list, shapes, 0, 0, () => lit > 0); for (const q of [g.solid, g.leaf]) if (q) more.push(q); return K; },
    /** まっすぐな角棒（a から b へ。太さ w × d）。ふたは無し */
    bar(a, b, w, c, l = L.flat, d = w) {
      const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...t) || 1, T = t.map((v) => v / n), up = Math.abs(T[1]) > 0.96 ? [0, 0, 1] : [0, 1, 0], s = [up[1] * T[2] - up[2] * T[1], up[2] * T[0] - up[0] * T[2], up[0] * T[1] - up[1] * T[0]], m = Math.hypot(...s) || 1, U = s.map((v) => (v / m) * (w / 2)), V = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]].map((v) => (v * d) / w), P = (q, i, j) => [q[0] + U[0] * i + V[0] * j, q[1] + U[1] * i + V[1] * j, q[2] + U[2] * i + V[2] * j];
      const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (let i = 0; i < 4; i++) { const [p, q] = [C[i], C[(i + 1) % 4]]; M.quad([P(a, ...p), P(a, ...q), P(b, ...q), P(b, ...p)], [[0, 0], [0, w], [n, w], [n, 0]], c, l); } return K;
    },
    /** 底の高さ y から積む箱 */
    block(x, y, z, w, h, d, c, l = L.flat) { M.box(x, y + h / 2, z, w, h, d, c, l); return K; },
    /** 点の列を棒でつなぐ */
    line(P, w, c, l = L.flat) { for (let i = 1; i < P.length; i++) K.bar(P[i - 1], P[i], w, c, l); return K; },
    /** 窓のある壁 1 周。style = styles.js の名前、door = 1 階の種類（無ければ窓だけ） */
    walls(r, y0, y1, style, c, { seed = 7, door = null } = {}) {
      const T = STYLES[style], G = door === null ? 0 : T[2], n = r.length / 2, floors = Math.max(1, Math.min(250, Math.round((y1 - y0 - G) / T[1]))), fh = (y1 - y0 - G) / floors; for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], len = Math.hypot(bx - ax, bz - az); if (len < 0.05) continue; const nx = (bz - az) / len, nz = -(bx - ax) / len, u = Math.max(1, Math.round(len / T[0])), v0 = -G / fh; S.wall(floors, seed, door || 0, Math.min(255, Math.round((G / fh) * 32)));
        const l = styleOf(style) + lit, p = S.vert(bx, y0, bz, nx, 0, nz, u, v0, c, l), q = S.vert(ax, y0, az, nx, 0, nz, 0, v0, c, l), s = S.vert(ax, y1, az, nx, 0, nz, 0, floors, c, l), t = S.vert(bx, y1, bz, nx, 0, nz, u, floors, c, l); S.tri(p, q, s).tri(p, s, t); } S.wall(); return K;
    },
    /** 窓のある、好きな向きの平らな面（表から見て左回りの点 3 つか 4 つ）。階は高さ base から数える */
    facet(p, style, col, { base = p[0][1], floors = 200, seed = 7 } = {}) {
      const T = STYLES[style], e = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = e(p[0], p[1]), v = e(p[0], p[2]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = Math.hypot(...N) || 1, h = Math.hypot(N[0], N[2]) || 1, U = [N[2] / h, -N[0] / h], l = styleOf(style) + lit; S.wall(floors, seed, 0, 0);
      const i = p.map((q) => S.vert(q[0], q[1], q[2], N[0] / n, N[1] / n, N[2] / n, (q[0] * U[0] + q[2] * U[1]) / T[0], (q[1] - base) / T[1], col, l)); S.tri(i[0], i[1], i[2]); if (i[3] !== undefined) S.tri(i[0], i[2], i[3]); S.wall(); return K;
    },
    /** アーチの穴のある壁（正面 +z）。w × h × d、穴の幅 o、まっすぐな所の高さ v */
    arch(x, y, z, w, h, d, o, v, c, l = L.marble, n = 12, back = true) {
      const r = o / 2, f = z + d / 2, b = z - d / 2, Q = (p, q) => M.quad(p, p.map((k) => (Math.abs(p[0][2] - p[2][2]) < 1e-6 ? [k[0], -k[1]] : [k[2], -k[1]])), c, l, q), A = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - (i / n) * Math.PI; return [x + Math.cos(t) * r, y + v + Math.sin(t) * r]; }), T = y + h;
      for (const [e, s] of back ? [[f, 1], [b, -1]] : [[f, 1]]) { const F = (p) => Q((s > 0 ? p : [...p].reverse()).map(([a, k]) => [a, k, e])); F([[x - w / 2, y], [x - r, y], [x - r, T], [x - w / 2, T]]); F([[x + r, y], [x + w / 2, y], [x + w / 2, T], [x + r, T]]); for (let i = 0; i < n; i++) F([A[i], A[i + 1], [A[i + 1][0], T], [A[i][0], T]]); }
      M.quad([[x - w / 2, y, b], [x - w / 2, y, f], [x - w / 2, T, f], [x - w / 2, T, b]], [[b, -y], [f, -y], [f, -T], [b, -T]], c, l).quad([[x + w / 2, y, f], [x + w / 2, y, b], [x + w / 2, T, b], [x + w / 2, T, f]], [[f, -y], [b, -y], [b, -T], [f, -T]], c, l); const I = [[x - r, y], ...A, [x + r, y]]; for (let i = 1; i < I.length; i++) { const [p, q] = [I[i - 1], I[i]], g = Math.hypot(q[0] - p[0], q[1] - p[1]); M.quad([[p[0], p[1], f], [p[0], p[1], b], [q[0], q[1], b], [q[0], q[1], f]], [[0, 0], [d, 0], [d, g], [0, g]], c, l, 0.8); } return K;
    },
    /** アーチの形の平らな面（窓や時計）。(x, y) = 下のまん中 */
    lunette(x, y, z, o, v, c, l = L.window, n = 12) { const r = o / 2; M.quad([[x - r, y, z], [x + r, y, z], [x + r, y + v, z], [x - r, y + v, z]], [[0, 0], [o, 0], [o, v], [0, v]], c, l); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, p = [x + Math.cos(a) * r, y + v + Math.sin(a) * r, z], q = [x + Math.cos(b) * r, y + v + Math.sin(b) * r, z]; M.quad([[x, y + v, z], p, q, q], [[0, 0], [1, 0], [1, 1], [1, 1]], c, l); } return K; },
    /** まるい柱 */
    column(x, y, z, r, h, c, l = L.marble, n = 10) { M.at(x, y, z).lathe([[r * 1.35, 0], [r * 1.35, r * 0.6], [r, r * 0.9], [r * 0.88, h - r * 1.3], [r * 1.3, h - r * 0.6], [r * 1.3, h]], n, c, l, { flat: false }); M.at(0, 0, 0); return K; },
    /** 球（少しつぶすなら ry） */
    ball(x, y, z, r, c, l = L.flat, ry = r, n = 12) { const P = []; for (let i = 0; i <= n / 2; i++) { const t = -Math.PI / 2 + (i / (n / 2)) * Math.PI; P.push([Math.max(0.001, Math.cos(t) * r), Math.sin(t) * ry]); } M.at(x, y, z).lathe(P, n, c, l, { flat: false }); M.at(0, 0, 0); return K; },
    /** 平らな屋上 */
    roof(r, y, c, l = L.concrete) { S.top(fill([r]), y, c, l); return K; },
    done() {
      const paint = (g, k) => { if (!g) return g; if (!g.ext) g.ext = new Uint8Array(g.verts * 4); tint.forEach(([m, s, c], i) => { if (!c) return; const a = k ? s : m, b = tint[i + 1] ? tint[i + 1][k ? 1 : 0] : g.verts; for (let v = a; v < b; v++) if (g.col[v * 4 + 3] - FLOOD < FACADE) { g.ext[v * 4] = c >> 16; g.ext[v * 4 + 1] = (c >> 8) & 255; g.ext[v * 4 + 2] = c & 255; } }); return g; };
      return join([S.verts ? paint(S.done(), 1) : null, M.verts ? paint(M.done(), 0) : null, ...more]);
    },
  }; return K;
}
