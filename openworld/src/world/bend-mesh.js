// 区画の形を、道の曲がりと坂に合わせて曲げる（純ロジック。Worker の中で動く）
// 大きな面は、マス目の線（24 × 26 m）と、ななめの線で切ってから曲げる。どの形も同じ線で折れるので、壁と窓・道と歩道がずれない。
import { CX, CZ } from './jp/grid.js';
import { BEND as B } from './bend.js';

// 折れる線: 横 x / 24、たて z / 26、ななめ（横 − たて）が整数の所。BIG より小さい三角形は、切らずに曲げる
const BIG = 4 / CX, FLAT = 2.4 / CX, RIM = 0.3 / CX, FAR = 26 / CX, HIGH = 62 / CX;
/** g = pack() の結果（中心 (cx, cz) からの位置）。cuts = 三角形の番号の切れ目（切った後の番号に直す）。far = 遠景（26 m より大きい面だけ切る） → 曲げた g と、見える座標での中心 wx, wz */
export function bendPack(g, cx, cz, cuts = [], far = false) {
  if (!g) return g; const { pos, nor, uv, col, idx } = g, n0 = pos.length / 3, xp = [], xn = [], xu = [], xc = [], out = [], made = new Map(); let n = n0;
  const read = (src, more, w, i, k) => (i < n0 ? src[i * w + k] : more[(i - n0) * w + k]), on = (i, ax) => { const x = (read(pos, xp, 3, i, 0) + cx) / CX, z = (read(pos, xp, 3, i, 2) + cz) / CZ; return ax === 0 ? x : ax === 1 ? z : x - z; };
  /** 辺 i-j の、線 line の上に点を足す（となりの三角形と同じ点を使う） */
  const split = (i, j, ax, line) => {
    if (i > j) [i, j] = [j, i]; const key = i + ',' + j + ',' + ax + ',' + line, got = made.get(key); if (got !== undefined) return got; const a = on(i, ax), t = (line - a) / (on(j, ax) - a);
    for (const [src, more, w] of [[pos, xp, 3], [nor, xn, 4], [uv, xu, 2], [col, xc, 4]]) { const add = []; for (let k = 0; k < w; k++) { const p = read(src, more, w, i, k); add.push(src === col && k === 3 ? p : p + (read(src, more, w, j, k) - p) * t); } more.push(...add); } made.set(key, n); return n++;
  };
  let tall = false; function cut(a, b, c, deep) {
    if (deep < 40) for (let ax = 0; ax < 3; ax++) {
      const p = on(a, ax), q = on(b, ax), r = on(c, ax), lo = Math.min(p, q, r), hi = Math.max(p, q, r); if (hi - lo < (far ? (tall ? HIGH : FAR) : a < n0 && nor[a * 4 + 1] > 110 ? FLAT : BIG)) continue; const line = Math.ceil(lo + RIM); if (line > hi - RIM) continue;
      const d = [p - line, q - line, r - line].map((v) => (Math.abs(v) < 1e-5 ? 0 : v)), V = [a, b, c], o = d.findIndex((v, i) => v !== 0 && v * d[(i + 1) % 3] <= 0 && v * d[(i + 2) % 3] <= 0); if (o < 0) continue; const A = V[o], M = V[(o + 1) % 3], N = V[(o + 2) % 3], x = d[(o + 1) % 3] === 0 ? M : split(A, M, ax, line), y = d[(o + 2) % 3] === 0 ? N : split(A, N, ax, line);
      cut(A, x, y, deep + 1); if (x !== M) { cut(x, M, N, deep + 1); if (y !== N) cut(x, N, y, deep + 1); } else if (y !== N) cut(M, N, y, deep + 1); return;
    }
    out.push(a, b, c);
  }
  /** 遠景では見えない、地面の細い線（幅 28 cm より細い）や、低い段の横の面か */
  const thin = (a, b, c) => { const A = a * 3, B = b * 3, C = c * 3; if (Math.max(pos[A + 1], pos[B + 1], pos[C + 1]) > 0.3) return false; if (Math.abs(nor[a * 4 + 1]) < 60 && Math.min(pos[A + 1], pos[B + 1], pos[C + 1]) > -0.7) return true; const x = pos[B] - pos[A], y = pos[B + 1] - pos[A + 1], z = pos[B + 2] - pos[A + 2], u = pos[C] - pos[A], v = pos[C + 1] - pos[A + 1], w = pos[C + 2] - pos[A + 2]; return Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) < 0.28 * Math.max(Math.hypot(x, y, z), Math.hypot(u, v, w)); };
  const marks = new Map(cuts.map((v) => [v, 0])); for (let i = 0; i < idx.length; i += 3) { if (marks.has(i)) marks.set(i, out.length); if (far) { if (thin(idx[i], idx[i + 1], idx[i + 2])) continue; tall = Math.min(pos[idx[i] * 3 + 1], pos[idx[i + 1] * 3 + 1], pos[idx[i + 2] * 3 + 1]) > 1; } cut(idx[i], idx[i + 1], idx[i + 2], 0); } if (marks.has(idx.length)) marks.set(idx.length, out.length);
  const P = new Float32Array(n * 3), Q = new nor.constructor(n * 4), U = new Float32Array(n * 2), K = new Uint8Array(n * 4); P.set(pos); P.set(xp, n0 * 3); Q.set(nor); for (let i = 0; i < xn.length; i++) Q[n0 * 4 + i] = Math.round(xn[i]); U.set(uv); U.set(xu, n0 * 2); K.set(col); for (let i = 0; i < xc.length; i++) K[n0 * 4 + i] = Math.round(xc[i]);
  const mid = B.to(cx, 0, cz, {}), o = {}, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) {
    const e = i * 3, f = i * 4, x = P[e] + cx, z = P[e + 2] + cz, J = B.slope(x, z), nx = Q[f] - J[4] * Q[f + 1], nz = Q[f + 2] - J[5] * Q[f + 1], D = J[0] * J[3] - J[1] * J[2], ax = (J[3] * nx - J[2] * nz) / D, az = (J[0] * nz - J[1] * nx) / D, l = 127 / (Math.hypot(ax, Q[f + 1], az) || 1); Q[f] = Math.round(ax * l); Q[f + 1] = Math.round(Q[f + 1] * l); Q[f + 2] = Math.round(az * l);
    B.to(x, P[e + 1], z, o); P[e] = o.x - mid.x; P[e + 1] = o.y; P[e + 2] = o.z - mid.z; for (let k = 0; k < 3; k++) { const v = P[e + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  }
  return { ...g, pos: P, nor: Q, uv: U, col: K, idx: n > 65535 ? Uint32Array.from(out) : Uint16Array.from(out), verts: n, tris: out.length / 3, wx: mid.x, wz: mid.z, ball: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2], main: marks.get(g.main) ?? g.main, big: marks.get(g.big) ?? g.big, cuts: cuts.map((v) => marks.get(v)) };
}
