// 本物の街の、屋上の物（純ロジック）: 階段室・給水塔・室外機の列・ダクト・天窓・えんとつ・看板の骨組み・アンテナ。どれも、屋上の中にだけ置く
import { layerOf } from '../jp/layers.js';
import { inRing } from './poly.js';

export const ROOF = layerOf('roof');
const [CON, GLOSS, METAL, BRICK, FLAT] = ['concrete', 'gloss', 'metal', 'brick', 'flat'].map(layerOf);
/** いちばん長い辺の向き */
export function yawOf(r) { let m = 0, y = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = dx * dx + dz * dz; if (l > m) { m = l; y = Math.atan2(-dz, dx); } } return y; }
/** 屋上の床の情報（render/roof-map.js が読む）: [種類, 乱数, 向き, 遠くか（機械を絵で描く）]。種類 0 砂利と防水の紙・1 白い膜・2 四角い板・3 緑の塗り */
export const deckInfo = (us, k, yaw, far = 0) => [us ? (k(14) < 0.45 ? 0 : k(14) < 0.75 ? 1 : 2) : k(14) < 0.3 ? 3 : k(14) < 0.7 ? 2 : 1, Math.floor(k(15) * 255), Math.floor((((yaw % Math.PI) + Math.PI) % Math.PI) / Math.PI * 255), far];
/** 置き場所を決める道具。spot(w, d, 何番目) → [x, z] か null。前に置いた物とは重ならない */
function placer(r, yaw, k) {
  const C = Math.cos(yaw), N = Math.sin(yaw), at = (u, v) => [u * C + v * N, -u * N + v * C]; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < r.length; i += 2) { const u = r[i] * C - r[i + 1] * N, v = r[i] * N + r[i + 1] * C; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const used = []; const free = (u, v, w, d) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const p = at(u + (a * w) / 2, v + (b * d) / 2); if (!inRing(r, p[0], p[1])) return false; } return used.every((q) => Math.abs(u - q[0]) > (w + q[2]) / 2 + 0.4 || Math.abs(v - q[1]) > (d + q[3]) / 2 + 0.4); };
  return { at, U: u1 - u0, V: v1 - v0, spot(w, d, n) { if (w > u1 - u0 - 1 || d > v1 - v0 - 1) return null; for (let t = 0; t < 4; t++) { const u = u0 + 0.5 + w / 2 + (u1 - u0 - 1 - w) * k(200 + n * 9 + t * 2), v = v0 + 0.5 + d / 2 + (v1 - v0 - 1 - d) * k(201 + n * 9 + t * 2); if (free(u, v, w, d)) { used.push([u, v, w, d]); const p = at(u, v); p.u = u; p.v = v; return p; } } return null; } };
}
/** r = 屋上の輪、y = 床、b = 建物、a = 広さ、c = 壁の色、near = 細かい物も置く */
export function roofWork(S, put, r, y, { b, a, us, k, c, near, s }) {
  if (a < 42) return; const yaw = yawOf(r), P = placer(r, yaw, k), R = Math.sqrt(a), tall = b.h > 45, hut = us ? ((c >> 1) & 0x7f7f7f) + 0x3a3631 : 0xb4b2aa, bw = Math.min(tall ? 16 : 6.5, Math.max(2.2, R * (tall ? 0.44 : 0.27))), bd = Math.min(tall ? 11 : 4.6, Math.max(2, R * (tall ? 0.3 : 0.2))), bh = tall ? 3.6 + k(21) * 3 : 2.5 + k(21) * 0.8;
  const main = a > 60 ? P.spot(bw, bd, 0) : null; if (main) { S.box(main[0], y, main[1], bw, bh, bd, yaw, hut, us && !tall ? BRICK : CON, 0.92); if (near) { S.box(main[0], y + bh, main[1], bw + 0.3, 0.16, bd + 0.3, yaw, us ? 0xb9ae9a : 0xd6d4cc, CON); const q = P.at(main.u + bw * 0.2, main.v + bd / 2 + 0.03); S.box(q[0], y, q[1], 0.95, 2.05, 0.08, yaw, us ? 0x4a3a30 : 0x8a9296, GLOSS); } }
  if (!near) return; let n = 1; const spot = (w, d) => P.spot(w, d, n++);
  if (us) {
    if (b.h > 17 && b.h < 95 && k(5) < 0.62) for (let i = 0; i < (a > 420 && k(16) < 0.45 ? 2 : 1); i++) { const w = 1.5 + k(6 + i) * 0.6, p = spot(w * 2, w * 2); if (p) put('tank', p[0], y, p[1], { r: w, h: 2.8 + k(7 + i), leg: 2.4 + k(8 + i) * 2 }, k(9) * 6); }
    if (s === 'tenement' || s === 'brown') for (let i = 0; i < 2; i++) { const p = spot(0.8, 1.3); if (p) S.box(p[0], y, p[1], 0.8, 1.5 + k(23 + i) * 0.8, 1.3, yaw, 0x7a4f3e, BRICK); }
    if (b.h < 32 && a > 90) for (let i = 0; i < 1 + Math.floor(k(26) * 2.4); i++) { const p = spot(1.3, 2.1); if (p) { S.box(p[0], y, p[1], 1.3, 0.4, 2.1, yaw, 0x9a968c, METAL); S.box(p[0], y + 0.4, p[1], 1.1, 0.09, 1.9, yaw, 0x4a5a62, GLOSS); } }
  } else {
    if (b.h < 45 && k(5) < 0.55) { const p = spot(2.6, 1.7); if (p) { S.box(p[0], y, p[1], 2.2, 0.5, 1.4, yaw, 0x8f9294, METAL); S.box(p[0], y + 0.5, p[1], 2.4, 1.7, 1.5, yaw, 0xe2dcc6, GLOSS); } }
    if (a > 200) { const p = spot(3, 1.2); if (p) S.box(p[0], y, p[1], 2.8, 2.1, 1, yaw, 0xc4c2b2, METAL); }
  }
  const rows = Math.min(6, 1 + Math.floor(a / 420)); for (let i = 0; i < rows; i++) {   // 室外機の列。大きい建物は、ふとい箱とダクト
    const big = a > 330 && (us || k(30 + i) < 0.6), w = big ? 2.2 : us ? 1.2 : 0.95, d = big ? 1.9 : us ? 1.1 : 0.42, h = big ? 1.7 : us ? 1 : 1.25, m = Math.min(big ? 3 : 5, 1 + Math.floor(P.U / (w * 4) + k(33 + i) * 2)), p = spot(m * (w + 0.5), d); if (!p) continue;
    for (let j = 0; j < m; j++) { const q = P.at(p.u + (j - (m - 1) / 2) * (w + 0.5), p.v); S.box(q[0], y + 0.25, q[1], w, h, d, yaw, j % 3 === 2 ? 0x9da19f : 0xc3c2ba, METAL); if (big) S.box(q[0], y + 0.25 + h, q[1], w * 0.66, 0.12, d * 0.72, yaw, 0x34383a, FLAT); }
    if (big) { const l = Math.min(9, P.U * 0.3), q = spot(l, 0.8); if (q) S.box(q[0], y + 0.45, q[1], l, 0.7, 0.7, yaw, 0xb4b8b6, GLOSS); }
  }
  if (tall && k(27) < 0.45) { const p = spot(1, 1); if (p) { const h = 6 + k(28) * 9; for (let i = 0; i < 3; i++) S.box(p[0], y + (h * i) / 3, p[1], 0.34 - i * 0.08, h / 3, 0.34 - i * 0.08, yaw, !us && i % 2 === 0 ? 0xc23a28 : 0xc9cbc8, METAL); } }
  if (us && !tall && b.h > 14 && a > 170 && k(29) < 0.09) { const p = spot(7, 1.4); if (p) { for (const t of [-2.8, 0, 2.8]) { const q = P.at(p.u + t, p.v); S.box(q[0], y, q[1], 0.16, 5.4, 0.16, yaw, 0x3c3a36, METAL); } for (const t of [1.6, 3.2, 5]) S.box(p[0], y + t, p[1], 6.4, 0.12, 0.14, yaw, 0x3c3a36, METAL); S.box(p[0], y + 1.9, p[1], 6.6, 3, 0.1, yaw, [0xb9432f, 0x2f6f8a, 0xd8cdb4, 0xc79a3a][Math.floor(k(31) * 4)], METAL); } }
}
