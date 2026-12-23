// 日本の木・竹・茂み・草の形（純ロジック）。M = 幹（写真の木の皮）、F = 葉（jp-leaves.js の絵を貼った小さな板）。
// 葉の板の向き（法線）は「かたまりの中心から外」に向ける。1 枚ずつではなく、ふわっとした 1 つの丸みとして光が当たる
import { layerOf } from './layers.js';
import { seeded } from './city-parts.js';

export const CELLS = ['leaf', 'sakura', 'maple', 'ginkgo', 'matsu', 'sugi', 'take', 'grass', 'palm', 'palmall', 'oak', 'dry'], LEAF_COLS = 4, LEAF_ROWS = 3;
const TB = { bark: layerOf('kawa'), wall: layerOf('shikkui') }, BARK = { sakura: 0x5a4640, maple: 0x6a5a4c, leaf: 0x5c4b3b, ginkgo: 0x77695a, matsu: 0x5a4334, sugi: 0x6a4838 };
/** 葉の板 1 枚。中心 c・大きさ s・向き（yaw, pitch, roll）。hub = かたまりの中心（ここから外へ光る）。k 明るさ */
export function card(F, cell, c, sx, sy, yaw, pitch, roll, hub, k, tint = 0xffffff, up = 0.35) {
  const u0 = (cell % LEAF_COLS) / LEAF_COLS, v0 = Math.floor(cell / LEAF_COLS) / LEAF_ROWS, e = 0.004, cy = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), id = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x0 = a * sx * 0.5, y0 = b * sy * 0.5, x = x0 * cr - y0 * sr, y = x0 * sr + y0 * cr, py = y * cp, pz = y * sp, p = [c[0] + x * cy + pz * sn, c[1] + py, c[2] - x * sn + pz * cy]; let n = [p[0] - hub[0], p[1] - hub[1] + up * sx, p[2] - hub[2]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    id.push(F.vert(p[0], p[1], p[2], n[0], n[1], n[2], u0 + e + (a + 1) * 0.5 * (1 / LEAF_COLS - 2 * e), v0 + e + (1 - (b + 1) * 0.5) * (1 / LEAF_ROWS - 2 * e), tint, 0, k));
  }
  F.tri(id[0], id[1], id[2]).tri(id[0], id[2], id[3]);
}
/** 葉のかたまり: 中心 hub・半径 [横, たて] に n 枚 */
function clump(F, cell, hub, rx, ry, n, size, r, tints) {
  for (let i = 0; i < n; i++) { const a = r() * 6.28319, b = Math.acos(1 - 2 * r()) - 1.5708, q = 0.55 + 0.45 * r(), c = [hub[0] + Math.cos(a) * Math.cos(b) * rx * q, hub[1] + Math.sin(b) * ry * q, hub[2] + Math.sin(a) * Math.cos(b) * rx * q], low = (c[1] - hub[1]) / Math.max(0.1, ry); const s = size * (0.8 + r() * 0.45); card(F, cell, c, s, s, r() * 6.28, (r() - 0.5) * 1.5, r() * 6.28, hub, 0.8 + 0.2 * low + r() * 0.12, tints[Math.floor(r() * tints.length)]); }
}
/** 曲がった枝。始点 a・終点 b・たるみ */
const limb = (M, a, b, r0, r1, bend, c, r, sides = 6, seg = 4) => { const pts = []; const nx = (r() - 0.5) * bend, nz = (r() - 0.5) * bend; for (let i = 0; i <= seg; i++) { const t = i / seg, w = Math.sin(t * 3.14159); pts.push([a[0] + (b[0] - a[0]) * t + nx * w, a[1] + (b[1] - a[1]) * t + Math.abs(bend) * 0.12 * w, a[2] + (b[2] - a[2]) * t + nz * w]); } M.tube(pts, pts.map((_, i) => r0 + (r1 - r0) * (i / seg)), sides, c, TB.bark, { cap: [0, 0] }); return pts; };
const LEAF_TINT = { sakura: [0xffffff, 0xfff0f4, 0xffe2ea, 0xf6d3de], maple: [0xffffff, 0xffd9b8, 0xf0b8a0, 0xffc890], leaf: [0xffffff, 0xe2ecc8, 0xd0dcb8, 0xf4f2cc], ginkgo: [0xffffff, 0xf0f4c0, 0xdce4b0], matsu: [0xffffff, 0xe0ead8, 0xd0dcd0], sugi: [0xffffff, 0xdce6d0, 0xc8d4c0] };

/** 桜・もみじ・いちょう・広葉樹。o = { kind, h, seed } */
function broad(M, F, { kind, h, seed }) {
  const r = seeded(seed + 11), c = BARK[kind], cell = CELLS.indexOf(kind), wide = kind === 'sakura' ? 1.15 : kind === 'ginkgo' ? 0.7 : 0.95, R0 = kind === 'sakura' ? 0.07 + h * 0.018 : 0.035 + h * 0.0125, fork = h * (kind === 'sakura' ? 0.24 : 0.36), lean = (r() - 0.5) * h * 0.09, top = [lean, fork, (r() - 0.5) * h * 0.09];
  limb(M, [0, -0.1, 0], top, R0 * 1.4, R0, h * 0.04, c, r, 8, 3); const n = kind === 'ginkgo' ? 4 : 5, turn = r() * 6.28, hubs = [];
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.28319 + (r() - 0.5) * 0.5, L = h * wide * (0.3 + r() * 0.1), rise = h * (kind === 'sakura' ? 0.42 + r() * 0.16 : 0.44 + r() * 0.2), b = [top[0] + Math.cos(a) * L, fork + rise, top[2] + Math.sin(a) * L], p = limb(M, top, b, R0 * 0.72, R0 * 0.2, h * 0.09, c, r, 5, 3); hubs.push([b, h * 0.17 * wide]);
    const m = p[2], d = [m[0] + Math.cos(a + 0.9) * L * 0.55, m[1] + h * 0.12, m[2] + Math.sin(a + 0.9) * L * 0.55]; limb(M, m, d, R0 * 0.34, R0 * 0.12, h * 0.05, c, r, 4, 2); hubs.push([d, h * 0.14 * wide]);
  }
  hubs.push([[top[0], h * 0.86, top[2]], h * 0.17 * wide]); limb(M, top, [top[0], h * 0.8, top[2]], R0 * 0.6, R0 * 0.15, h * 0.08, c, r, 5, 3);
  for (const [p, q] of hubs) clump(F, cell, p, q * 1.2, q * 0.85, kind === 'sakura' ? 15 : 13, h * 0.19, r, LEAF_TINT[kind]);
}
/** 松: 曲がった幹と、段になった平たい葉 */
function matsu(M, F, { h, seed }) {
  const r = seeded(seed + 23), c = BARK.matsu, R0 = 0.1 + h * 0.02, a0 = r() * 6.28, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5, w = Math.sin(t * 4.4 + r() * 0.3) * h * 0.09; pts.push([Math.cos(a0) * w, h * 0.9 * t - 0.1 * (1 - t), Math.sin(a0) * w]); } M.tube(pts, pts.map((_, i) => R0 * 1.4 * (1 - i / 6.4)), 7, c, TB.bark, { cap: [0, 0] });
  for (let i = 0; i < 6; i++) { const t = 0.42 + i * 0.115, q = pts[Math.min(5, Math.round(t * 5))], a = a0 + i * 2.3 + r() * 0.5, L = i === 5 ? 0 : h * (0.32 - i * 0.032), y = h * t, b = [q[0] + Math.cos(a) * L, y + h * 0.04, q[2] + Math.sin(a) * L]; if (L) limb(M, [q[0], y - h * 0.05, q[2]], b, R0 * 0.5, R0 * 0.18, h * 0.08, c, r, 5, 3); const w = h * (0.19 - i * 0.012), hub = [b[0], b[1] - w * 0.35, b[2]]; for (let k = 0; k < 11; k++) { const g = r() * 6.28, e = Math.sqrt(r()) * w * 1.1; card(F, 4, [b[0] + Math.cos(g) * e, b[1] + (1 - (e / w) ** 2) * w * 0.32 + (r() - 0.5) * 0.12, b[2] + Math.sin(g) * e], h * 0.17, h * 0.17, r() * 6.28, 0.9 + (r() - 0.5) * 1.1, r() * 6.28, hub, 0.82 + r() * 0.25, LEAF_TINT.matsu[k % 3], 0.6); } }
}
/** 杉: まっすぐな幹と、下がった枝 */
function sugi(M, F, { h, seed }) {
  const r = seeded(seed + 31), R0 = 0.1 + h * 0.017; M.tube([[0, -0.1, 0], [0, h * 0.35, 0], [0, h * 0.95, 0]], [R0 * 1.4, R0 * 0.95, R0 * 0.2], 7, BARK.sugi, TB.bark, { cap: [0, 0] }); const n = 12;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = h * (0.2 + 0.8 * t), w = h * 0.21 * (1 - t * 0.86) + 0.15, m = i > 9 ? 3 : 5, turn = i * 1.1 + r(); for (let k = 0; k < m; k++) { const a = turn + (k / m) * 6.28319 + (r() - 0.5) * 0.4, s = w * 1.75; card(F, 5, [Math.cos(a) * w * 0.62, y - w * 0.16, Math.sin(a) * w * 0.62], s, s * 1.05, 1.5708 - a, -0.65 - r() * 0.3, (r() - 0.5) * 0.4, [0, y - w * 0.7, 0], 0.72 + 0.28 * t + r() * 0.14, LEAF_TINT.sugi[(i + k) % 3], 0.2); } }
}
/** 竹 1 本。o = { h, seed, lean: [x, z] } */
export function takeShape(M, F, { h, seed, lean = [0, 0], c = 0x7f9c48 }) {
  const r = seeded(seed + 41), R = 0.055 + r() * 0.03, n = 7, pts = [], at = (t) => [lean[0] * t * t, h * t, lean[1] * t * t]; for (let i = 0; i <= n; i++) pts.push(at(i / n)); M.tube(pts, pts.map((_, i) => R * (1 - 0.65 * (i / n) ** 2)), 6, c, TB.wall, { cap: [0, 0], k: pts.map((_, i) => 0.62 + 0.42 * (i / n)) }); for (let i = 1; i < n; i++) M.tube([at(i / n), at(i / n + 0.006)], R * 1.16, 6, 0xb9c48a, TB.wall, { cap: [0, 0] });
  for (let k = 0; k < 10; k++) { const t = 0.5 + r() * 0.5, p = at(t), a = r() * 6.28, d = 0.3 + r() * 0.7, s = 1.5 + r() * 0.7; card(F, 6, [p[0] + Math.cos(a) * d, p[1] - 0.1, p[2] + Math.sin(a) * d], s, s, 1.5708 - a, -0.4 - r() * 0.5, (r() - 0.5) * 0.6, [p[0], p[1] - 0.8, p[2]], 0.75 + t * 0.3, [0xffffff, 0xe6efc8, 0xd6e2b8][k % 3], 0.4); }
}
/** ヤシ。輪の筋のある細い幹と、しだれる葉 */
function palm(M, F, { h, seed }) {
  const r = seeded(seed + 53), a0 = r() * 6.28, bend = h * (0.02 + r() * 0.07), pts = [0, 0.3, 0.6, 0.85, 1].map((t) => [Math.cos(a0) * bend * t * t, h * t - 0.1 * (1 - t), Math.sin(a0) * bend * t * t]), top = pts[4], n = 17, u0 = (8 % LEAF_COLS) / LEAF_COLS, v0 = 2 / LEAF_ROWS, uw = 1 / LEAF_COLS, vh = 1 / LEAF_ROWS;
  M.tube(pts, [0.27, 0.19, 0.16, 0.15, 0.19].map((q) => q * (0.7 + h * 0.03)), 8, 0x8a7a66, TB.bark, { cap: [0, 0], k: [0.8, 0.95, 1, 0.9, 0.7] }); M.tube([[top[0], top[1] - 1.1, top[2]], [top[0], top[1] - 0.1, top[2]]], [0.24, 0.36], 7, 0x9a7a4a, TB.bark, { cap: [0, 0], k: 0.8 });
  for (let k = 0; k < n; k++) { const old = k >= 13, a = a0 + k * 2.399, L = (old ? 1.7 : 2.5) + r() * 0.7, up = old ? -0.7 : 1.15 - (k / 13) * 1.35, c = Math.cos(a), s = Math.sin(a), id = [], w = 0.62 + r() * 0.16, t = old ? 0xc9b07a : [0xffffff, 0xe6efc8, 0xf4f2cc][k % 3]; let x = 0, y = 0, ang = up; for (let i = 0; i <= 4; i++) { const q = i / 4, sag = w * 0.3; for (const e of [-1, 0, 1]) id.push(F.vert(top[0] + c * x - s * e * w, top[1] + y - Math.abs(e) * sag, top[2] + s * x + c * e * w, c * 0.3 - s * e * 0.4, 0.85, s * 0.3 + c * e * 0.4, u0 + uw * (0.03 + 0.94 * (e + 1) * 0.5), v0 + vh * (0.985 - 0.97 * q), t, 0, 0.78 + 0.3 * q)); x += Math.cos(ang) * (L / 4); y += Math.sin(ang) * (L / 4); ang -= 0.42; } for (let i = 0; i < 4; i++) for (const e of [0, 1]) { const b = i * 3 + e; F.tri(id[b], id[b + 1], id[b + 4]).tri(id[b], id[b + 4], id[b + 3]); } }
}
export function treeShape(M, o, F) { if (o.kind === 'palm') palm(M, F, o); else if (o.kind === 'pine') (o.h > 7.4 ? sugi : matsu)(M, F, o); else broad(M, F, { ...o, kind: BARK[o.kind] ? o.kind : 'leaf' }); }
/** 低い茂み */
export function bushShape(M, { h, seed }, F) { const r = seeded(seed + 5); clump(F, 0, [0, h * 0.42, 0], h * 0.62, h * 0.4, 9, h * 0.85, r, LEAF_TINT.leaf); }
/** 草の株 */
export function weedShape(M, { h, a, dry = 0 }, F) { const t = a < 0.4 ? 0xf0dca0 : a < 0.75 ? 0xd8e0a8 : 0xffffff; for (let k = 0; k < 2; k++) card(F, 7, [k * 0.1, h * 0.28, 0], 0.5 + h * 0.42, h * 0.62, a * 6.28 + k * 1.57, 0, 0, [0, -1, 0], 0.85 + a * 0.25, dry ? 0xf0dca0 : t, 1); }
