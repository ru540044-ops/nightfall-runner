// 本物の街の、建物の頭の形（純ロジック）: 上に行くほど細くなる段々・とがった屋根・軒と帯の出っぱり
import { layerOf } from '../jp/layers.js';
import { centerOf, towerDice } from './dice.js';
import { area } from './poly.js';
import { look } from './styles.js';

const STONE = layerOf('concrete'), COPPER = layerOf('metal'), SKIP = new Set([8, 9, 10, 11]);
/** まん中へ向けて縮めても、元の形からはみ出さない形か（どの辺も、まん中から見て同じ向き） */
export function starry(r, cx, cz) { let s = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const k = (r[j] - cx) * (r[i + 1] - cz) - (r[i] - cx) * (r[j + 1] - cz); if (Math.abs(k) < 0.5) return false; if (s && Math.sign(k) !== s) return false; s = Math.sign(k); } return true; }
const shrink = (r, cx, cz, k) => r.map((v, i) => (i & 1 ? cz + (v - cz) * k : cx + (v - cx) * k));
/** 段の表: [その段の上の高さ（全体に対する割合）, 太さ] を下から。何も無ければ段なし。look の種類 s・高さ h・広さ a・乱数 q で決まる */
export function steps(s, h, a, q) {
  if (h < 58 || a < 420 || a > 9000) return null; const R = Math.sqrt(a) / 2, k = (m, lo) => Math.max(lo, 1 - m / R);
  if (s === 'prewar' || s === 'hotel') return h < 86 ? [[0.62 + 0.12 * q, 1], [1, k(3.6, 0.72)]] : h < 130 ? [[0.46 + 0.12 * q, 1], [0.8, k(3.6, 0.76)], [1, k(7, 0.6)]] : [[0.36 + 0.1 * q, 1], [0.62, k(4, 0.8)], [0.86, k(7.4, 0.66)], [1, k(10.6, 0.54)]];
  if (q < 0.42) return [[Math.min(0.42, (15 + 14 * q) / h), 1], [1, k(6, 0.66)]]; return null;
}
/** 頭がとがった屋根になるか（古い高いビルだけ）→ 屋根の高さ m（0 = 平ら） */
export const spireOf = (s, h, a, q) => (s === 'prewar' && h > 96 && a < 2600 && q > 0.66 ? Math.min(h * 0.2, Math.sqrt(a) * 0.62) : 0);
/** データが 1 つの箱だけのニューヨークの高いビルに、段を付ける。足もとの形と、いちばん上の高さは変えない */
export function stepBack(b) {
  if (b.parts || b.y0 > 1 || b.h < 58 || b.rings.length > 1 || SKIP.has(b.use)) return b; const r = b.rings[0], a = Math.abs(area(r)), [cx, cz] = centerOf(r), k = towerDice(cx, cz), s = look(true, b, a, k).s, T = steps(s, b.h, a, k[2]); if (!T || !starry(r, cx, cz)) return b;
  const up = spireOf(s, b.h, a, k[2]), full = b.h - up; return { ...b, low: T[0][0] * full, parts: T.slice(1).map(([t, m]) => ({ r: shrink(r, cx, cz, m), h: t * full })), spire: up };
}
/** とがった屋根（銅の緑・石の色） */
export function spire(S, r, y, h, k) { const [cx, cz] = centerOf(r), c = k < 0.6 ? 0x7f9d8b : 0x8a7a64, n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.2) continue; const nx = (bz - az) / l, nz = -(bx - ax) / l, d = Math.max(0.5, (ax - cx) * nx + (az - cz) * nz), m = Math.hypot(h, d), p = S.vert(bx, y, bz, (nx * h) / m, d / m, (nz * h) / m, l / 1.6, 0, c, COPPER), q = S.vert(ax, y, az, (nx * h) / m, d / m, (nz * h) / m, 0, 0, c, COPPER), t = S.vert(cx, y + h, cz, (nx * h) / m, d / m, (nz * h) / m, l / 3.2, -m / 1.6, c, COPPER); S.tri(p, q, t); } }
/** 壁から外へ出た、横長の石。(ax, az)-(bx, bz) = 壁の線、n = 外の向き、y = 下、h = 高さ、d = 出っぱり */
export function ledge(S, ax, az, bx, bz, nx, nz, y, h, d, c) {
  const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, A = [ax - ux * d, az - uz * d], B = [bx + ux * d, bz + uz * d], C = [B[0] + nx * d, B[1] + nz * d], D = [A[0] + nx * d, A[1] + nz * d], L = l + d * 2, V = (p, v) => [p[0], v, p[1]];
  S.quad(V(C, y), V(D, y), V(D, y + h), V(C, y + h), nx, 0, nz, [[L, 0], [0, 0], [0, -h], [L, -h]], c, STONE); S.quad(V(A, y + h), V(B, y + h), V(C, y + h), V(D, y + h), 0, 1, 0, [[0, 0], [L, 0], [L, d], [0, d]], c, STONE); S.quad(V(D, y), V(C, y), V(B, y), V(A, y), 0, -1, 0, [[0, 0], [L, 0], [L, d], [0, d]], c, STONE, 0.7);
  S.quad(V(D, y), V(A, y), V(A, y + h), V(D, y + h), -ux, 0, -uz, [[0, 0], [d, 0], [d, -h], [0, -h]], c, STONE); S.quad(V(B, y), V(C, y), V(C, y + h), V(B, y + h), ux, 0, uz, [[0, 0], [d, 0], [d, -h], [0, -h]], c, STONE);
}
const OLD = new Set(['tenement', 'prewar', 'hotel', 'brown']);
/** 古い建物の軒と、足もとの帯。r = 輪、W = 壁の情報（houses.js）、top = 壁の上、tall = 高さ */
export function cornice(S, r, W, top, tall) {
  if (!OLD.has(W.s) || W.front < 0 || tall > 110) return; const n = r.length / 2, d = Math.min(0.75, 0.28 + tall * 0.012), h = Math.min(1.1, 0.5 + tall * 0.012), c = W.s === 'brown' || (W.s === 'tenement' && W.seed % 3 === 0) ? 0x5c4a3e : W.seed % 5 === 0 ? 0x6f7f74 : 0xc6b999, G = W.base + W.G;
  for (let i = 0; i < n; i++) { if (i !== W.front && !W.all) continue; const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], l = Math.hypot(bx - ax, bz - az); if (l < 3.4) continue; const nx = (bz - az) / l, nz = -(bx - ax) / l; ledge(S, ax, az, bx, bz, nx, nz, top - h * 0.86, h, d, c); if (tall > 15 && i === W.front) ledge(S, ax, az, bx, bz, nx, nz, G - 0.28, 0.32, 0.2, c); }
}
