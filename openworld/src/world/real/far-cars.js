// 遠くの道を走る車の置き場所（純ロジック）: 道のつながりの表（net.js）から、車線ごとに「まっすぐな区間・速さ・ずれ」を作る。動かすのは描く側（render/far-cars.js）
import { lanesOf } from './net.js';

/** 車 1 台 = [始まり x, y, z, 区間の長さ | 向き x, z, 坂, 速さ（0 = 止まっている）| ずれ 0..1, 種類 0 乗用車・1 箱の車とバス, 色の番号, 0] */
export const CAR = 12;
const hash = (a, b, c) => { let h = Math.imul(a * 73856093 ^ b * 19349663 ^ c * 83492791, 1540483477); h ^= h >>> 15; h = Math.imul(h, 2654435761 | 0); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** 道の格ごとの、車と車の間 m と、速さ m/s */
const GAP = [0, 70, 46, 30, 22, 19, 17, 26], SPEED = [0, 5, 6.5, 8.5, 10, 11, 11.5, 21];
/** N = 道の表、(x, z) = まん中、R = 広さ、cap = 台数。high = 地面の高さ、us = アメリカ（路上に止めた車もある）→ { n, d } */
export function collectCars(N, x, z, R, cap, { high, us }, out = new Float32Array(cap * CAR)) {
  const { m, P0, pts, rank, high: H, len, W } = N, near = []; for (let e = 0; e < m; e++) { if (!rank[e]) continue; const i = (P0[e] + P0[e + 1] - 1) >> 1, d = Math.hypot(pts[i * 2] - x, pts[i * 2 + 1] - z); if (d < R + len[e] * 0.3) near.push([d, e]); } near.sort((a, b) => a[0] - b[0]);
  let n = 0; const put = (px, y, pz, l, ux, uz, k, v, ph, kind, tone) => { const o = n++ * CAR; out[o] = px; out[o + 1] = y; out[o + 2] = pz; out[o + 3] = l; out[o + 4] = ux; out[o + 5] = uz; out[o + 6] = k; out[o + 7] = v; out[o + 8] = ph; out[o + 9] = kind; out[o + 10] = tone; out[o + 11] = 0; };
  for (const pass of us ? [0, 1] : [0]) for (const [, e] of near) { const y0 = H.get(e); if (pass && (y0 || rank[e] > 5 || W[e] < 8)) continue;
    for (const g of [0, 1]) { const h = e * 2 + g; if (!N.drive(h)) continue; const { n: lanes, off } = lanesOf(N, h, us), a = P0[e], b = P0[e + 1] - 1;
      for (let i = a; i < b; i++) { const p = g ? i + 1 : i, q = g ? i : i + 1, ax = pts[p * 2], az = pts[p * 2 + 1], dx = pts[q * 2] - ax, dz = pts[q * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 9) continue; const ux = dx / l, uz = dz / l, ya = y0 ? y0[p - a] : NaN, yb = y0 ? y0[q - a] : NaN;
        const lane = (o, from, to, v, ph, kind, tone) => { const sx = ax + ux * from + uz * o, sz = az + uz * from - ux * o, tx = ax + ux * to + uz * o, tz = az + uz * to - ux * o, y = y0 ? ya + ((yb - ya) * from) / l : high(sx, sz), y2 = y0 ? ya + ((yb - ya) * to) / l : high(tx, tz); put(sx, y, sz, to - from, ux, uz, (y2 - y) / Math.max(1, to - from), v, ph, kind, tone); };
        if (!pass) { for (let k = 0; k < lanes; k++) { const want = l / GAP[rank[e]], c = Math.floor(want + hash(h, i, k)); for (let j = 0; j < c; j++) { if (n >= cap) return { n, d: out }; const r = hash(h * 7 + j, i, k + 9); lane(off(k), 2, l - 2, SPEED[rank[e]] * (0.8 + 0.3 * hash(h, i, k + 5)), (j + 0.3 + 0.4 * r) / c, hash(h + j, i, k + 21) < 0.1 ? 1 : 0, hash(h + j * 3, i, k + 33)); } } }
        else for (let s = 9; s < l - 9; s += 6.2) { if (n >= cap) return { n, d: out }; if (hash(h, i, Math.round(s)) > 0.62) continue; const w = W[e] / 2 - 1.15, o = N.mid[e] * (g ? -1 : 1) + (N.way[e] ? (Math.round(s * 10) % 2 ? w : -w) : -w); lane(o, s, s + 0.01, 0, 0, hash(h, i, Math.round(s) + 40) < 0.06 ? 1 : 0, hash(h, i, Math.round(s) + 80)); }
      } if (pass && N.way[e]) break; } }
  return { n, d: out };
}
