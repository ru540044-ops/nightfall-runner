// 近くのビルの壁から出っぱる物の場所（純ロジック）: 窓の台・まぐさ・柱・帯・室外機・配管・ひさし・日よけ。描くのは render/trims.js（箱を 1 回でまとめて描く）
// 窓の位置と「無い窓」の決まりは render/facade.js と同じ式にする（ここだけ変えると、窓とずれる）
import { STYLES, STYLE_NAMES } from './styles.js';

/** 壁 1 枚 = 16 個の数: [始まり x, z, 向き x, z, 長さ, 2 階の床の高さ, 階の高さ, 階の数, 間口の数, 見た目の番号, 乱数, 色, 1 階の種類, 1 階の高さ, 印（1 正面・2 アメリカ・4 すぐ前にとなりの建物・8 下があいている（道の上など）・16 道や歩道に出る壁）, 店を出せない所（印 8 の時は、壁の下のはしの高さ）] */
export const WALL = 16;
/** 箱の種類: 0 石や金物・1 窓のエアコン・2 室外機・3 丸い配管・4 日よけ・5 つやのある金物・6 店の灯り */
export const KIND = { stone: 0, window: 1, unit: 2, pipe: 3, awning: 4, metal: 5, lamp: 6 };
const f = Math.fround, fr = (v) => f(v - Math.floor(v));
/** シェーダーの hh() と同じ乱数 */
export function hash(x, y) { let a = fr(f(f(x) * f(123.34))), b = fr(f(f(y) * f(345.45))); const d = f(f(a * f(a + f(34.345))) + f(b * f(b + f(34.345)))); a = f(a + d); b = f(b + d); return fr(f(a * b)); }
const lin = (c, i) => Math.pow(((c >> (16 - i * 8)) & 255) / 255, 2.2), mix = (a, b, k) => a + (b - a) * k, STONE = [0.56, 0.5, 0.4], T = STYLE_NAMES.map((n) => STYLES[n]);
export const createTrimList = (cap) => ({ cap, n: 0, m: new Float32Array(cap * 16), d: new Float32Array(cap * 4), c: new Float32Array(cap * 3) });
/** 店 1 軒ぶんの割り方（facade-shop.js と同じ）: [軒の数, 1 軒の間口 m] */
export const shopSplit = (bays, W, B) => { const n = Math.max(1, Math.floor((bays * W) / 5.4 + 0.5)); return [n, (bays * B) / n]; };
/** lists = 壁の表の集まり、(cx, cy, cz) = 目、R = 近さ m。out に箱を書く。近い方の半分を先に入れる */
export function expandTrims(lists, cx, cy, cz, R, out) {
  out.n = 0; let ax, az, dx, dz, nx, nz, low = 0; const K = [1, 1, 1];
  const put = (s, y, o, w, h, d, kind, r, g, b, rise = 0) => { if (out.n >= out.cap || y + h * 0.5 < low) return; const i = out.n++, m = i * 16, M = out.m; M[m] = -dx * w; M[m + 1] = -rise; M[m + 2] = -dz * w; M[m + 3] = 0; M[m + 4] = 0; M[m + 5] = h; M[m + 6] = 0; M[m + 7] = 0; M[m + 8] = nx * d; M[m + 9] = 0; M[m + 10] = nz * d; M[m + 11] = 0; M[m + 12] = ax + dx * s + nx * o; M[m + 13] = y; M[m + 14] = az + dz * s + nz * o; M[m + 15] = 1; out.d[i * 4] = w; out.d[i * 4 + 1] = h; out.d[i * 4 + 2] = d; out.d[i * 4 + 3] = kind; out.c[i * 3] = r; out.c[i * 3 + 1] = g; out.c[i * 3 + 2] = b; };
  for (let pass = 0; pass < 2; pass++) { const r0 = pass ? R * 0.5 : -1, r1 = pass ? R : R * 0.5; for (const L of lists) for (let q = 0; q < L.length; q += WALL) {
    ax = L[q]; az = L[q + 1]; dx = L[q + 2]; dz = L[q + 3]; nx = dz; nz = -dx; const len = L[q + 4], ex = cx - ax, ez = cz - az, face = ex * nx + ez * nz; if (face < -6 || face > r1) continue; const along = ex * dx + ez * dz; if (along < -r1 || along > len + r1) continue;
    const Y = L[q + 5], fh = L[q + 6], floors = L[q + 7], bays = L[q + 8], S = T[L[q + 9]], seed = L[q + 10], col = L[q + 11], door = L[q + 12], G = L[q + 13], us = L[q + 14] & 2, front = L[q + 14] & 1, up8 = L[q + 14] & 8, shut = up8 ? 0 : L[q + 15], [W, , , [wx0, wx1, wy0, wy1], , , , type, none, zone] = S, B = len / bays, f2 = face * face; low = up8 ? L[q + 15] : -1e9; K[0] = lin(col, 0); K[1] = lin(col, 1); K[2] = lin(col, 2);
    const near = (s) => { const e = along - s, v = Math.sqrt(f2 + e * e); return v > r0 && v <= r1; }, near0 = near(Math.max(0, Math.min(len, along))), reach = Math.sqrt(Math.max(0, r1 * r1 - f2)), lo = Math.max(0, along - reach), hi = Math.min(len, along + reach), y1 = Math.min(Y + floors * fh, cy + R), stone = (k) => mix(STONE[k], K[k] * 1.3, 0.45) * 0.9, sr = stone(0), sg = stone(1), sb = stone(2);
    const line = (y, h, d, r, g, b, kind = 0) => { if (near0 && hi - lo > 0.4 && Math.abs(y - cy) < R) put((lo + hi) / 2, y, 0, hi - lo, h, d, kind, r, g, b); }, pole = (s, w, d, kind, r, g, b, y0 = Y, top = y1) => { y0 = Math.max(y0, low); if (near(s) && top - y0 > 0.5) put(s, y0, 0, w, top - y0, d, kind, r, g, b); };
    // 窓ごと
    const sill = type === 5 || zone === 1, small = type === 0 && !us; if (floors > 0 && (sill || small || type === 0)) for (let i = 0; i < bays; i++) { const s = (i + (wx0 + wx1) / 2) * B; if (!near(s)) continue; const e = along - s, v = Math.sqrt(Math.max(0, R * R - f2 - e * e)), a = Math.max(0, Math.floor((cy - v - Y) / fh)), z = Math.min(floors - 1, Math.floor((cy + v - Y) / fh)), w = (wx1 - wx0) * B;
      for (let j = a; j <= z; j++) { if (none && hash(i + seed * 1.7, j + seed * 1.7) < none) continue; const y = Y + j * fh; if (sill) { put(s, y + wy0 * fh - 0.1, 0, w + 0.26, 0.1, 0.15, 0, sr, sg, sb); put(s, y + wy1 * fh, 0, w + 0.3, type === 5 ? 0.24 : 0.14, 0.07, 0, sr, sg, sb); } else put(s, y + wy0 * fh - 0.05, 0, w + 0.1, 0.05, 0.09, 5, 0.34, 0.35, 0.35);
        if (zone === 1 && hash(i + seed + 9, j + seed + 9) > 0.7) put(s, y + wy0 * fh, 0, 0.66, 0.44, 0.36, 1, 0.46, 0.45, 0.41); } }
    if (floors > 0 && type === 1) for (let j = Math.max(0, Math.floor((cy - R - Y) / fh)); j <= Math.min(floors, Math.floor((cy + R - Y) / fh)); j++) { line(Y + j * fh - 0.06, 0.2, 0.16, K[0] * 1.02, K[1] * 1.02, K[2] * 1.02); if (j < floors) line(Y + (j + 0.36) * fh, 0.05, 0.1, 0.42, 0.43, 0.43, 5); }   // ベランダのふちと手すり
    if (floors > 0 && type === 1) for (let i = 0; i <= bays; i++) pole(Math.min(len - 0.06, Math.max(0.06, i * B)), 0.12, 0.13, 0, K[0] * 0.96, K[1] * 0.96, K[2] * 0.96);
    if (floors > 0 && type === 2) for (let j = Math.max(0, Math.floor((cy - R - Y) / fh)); j < Math.min(floors, (cy + R - Y) / fh); j++) { line(Y + (j + wy0) * fh - 0.07, 0.07, 0.13, 0.36, 0.36, 0.35, 5); line(Y + (j + wy1) * fh, 0.09, 0.2, K[0], K[1], K[2]); }
    if (floors > 0 && type === 4) for (let i = 0; i <= bays; i++) pole(Math.min(len - 0.1, Math.max(0.1, i * B)), 0.2, 0.32, 0, K[0] * 1.04, K[1] * 1.04, K[2] * 1.04);
    if (floors > 0 && type === 3) { for (let i = 0; i <= bays; i++) pole(Math.min(len - 0.03, Math.max(0.03, i * B)), 0.055, 0.09, 5, 0.3, 0.31, 0.32); for (let j = Math.max(0, Math.floor((cy - R - Y) / fh)); j <= Math.min(floors, (cy + R - Y) / fh); j++) line(Y + j * fh - 0.04, 0.08, 0.07, 0.3, 0.31, 0.32, 5); }
    // 石の帯と、付け柱（アメリカの古いビル）
    if (zone === 1 && floors > 4.5) { const z = floors > 16 ? 3 : floors > 8 ? 2 : 1, t = floors > 20 ? 3 : floors > 8 ? 2 : 1, some = fr(f(seed * f(0.137))) >= 0.16; if (some) { line(Y + (z - 0.02) * fh, 0.3, 0.2, sr * 1.1, sg * 1.1, sb * 1.1); line(Y + (floors - t - 0.02) * fh, 0.34, 0.24, sr * 1.1, sg * 1.1, sb * 1.1); } if (type === 5 && some && seed % 3 === 0) for (let i = 0; i <= bays; i += bays > 8 ? 2 : 1) pole(Math.min(len - 0.24, Math.max(0.24, i * B)), 0.46, 0.13, 0, sr, sg, sb, Y + z * fh, Math.min(y1, Y + (floors - t) * fh)); }
    // 配管・室外機・換気口（横と裏の壁）
    const bare = !front && !(L[q + 14] & 4) && door !== 1 && door !== 2; if (floors > 0 && bare && len > 3 && type !== 3) { const u = hash(seed + 0.5, len), p = 0.22 + u * 0.5; pole(p, 0.11, 0.13, 3, us ? 0.1 : 0.5, us ? 0.09 : 0.49, us ? 0.08 : 0.46, Y - G - 2); if (len > 9) pole(len - p, 0.09, 0.11, 3, us ? 0.14 : 0.56, us ? 0.13 : 0.55, us ? 0.12 : 0.52, Y - G - 2);
      for (let j = Math.max(0, Math.floor((cy - R - Y) / fh)); j < Math.min(floors, (cy + R - Y) / fh); j++) for (let i = 0; i < bays; i++) { const s = (i + 0.12) * B + 0.3, h = hash(i + seed + 3, j + 7.3); if (!near(s) || s > len - 0.6) continue; if (h < (us ? 0.05 : 0.17)) { put(s, Y + j * fh + 0.35, 0.06, 0.8, 0.58, 0.32, 2, 0.6, 0.58, 0.52); put(s, Y + j * fh + 0.29, 0, 0.7, 0.05, 0.4, 5, 0.3, 0.3, 0.3); } else if (h > 0.86) put(s, Y + (j + 0.82) * fh, 0, 0.24, 0.24, 0.16, 5, 0.42, 0.43, 0.42); } }
    // 外階段（日本の雑居ビルの横）: 踊り場・ななめの段・手すり・柱。坂で宙に浮かないように、地面の下へも 1 つ続ける（j = -2）
    if (!us && bare && !up8 && !(L[q + 14] & 16) && type === 0 && floors > 2.5 && floors < 10 && len > 6.5 && hash(seed + 0.25, len + 3) < 0.34) { const c = len * 0.5, w = 2.5, mr = 0.3, mg = 0.31, mb = 0.31; if (near(c)) { for (let j = Math.max(-2, Math.floor((cy - R - Y) / fh)); j < Math.min(floors - 1, (cy + R - Y) / fh); j++) { const y = j < -1 ? Y - G - 3.5 : j < 0 ? Y - G : Y + j * fh, up = (j < -1 ? 3.5 : j < 0 ? G : fh) - 0.12, e = j % 2 ? -1 : 1; put(c, y + up / 2 - 0.05, 0.08, w, 0.16, 0.86, 5, mr, mg, mb, up * e); put(c + (e * (w + 0.9)) / 2, y + up, 0, 0.95, 0.09, 1.02, 5, mr, mg, mb); if (j < -1) continue; put(c, y + up / 2 + 0.85, 0.9, w, 0.05, 0.05, 5, mr, mg, mb, up * e); put(c + (e * (w + 0.9)) / 2, y + up + 0.95, 0.94, 0.95, 0.05, 0.05, 5, mr, mg, mb); } for (const e of [-1, 1]) put(c + e * (w / 2 + 0.88), Y - G - 3, 0.92, 0.09, Math.min(floors - 1, 8) * fh + G + 3, 0.09, 3, mr, mg, mb); } }
    // 店の日よけと灯り・玄関のひさし
    if (door === 1 && near0) { const [n, uw] = shopSplit(bays, W, B); for (let i = 0; i < n; i++) { const s = (i + 0.5) * uw; if ((shut >> i) & 1 || !near(s)) continue; const h = hash(i * 3.7 + seed + 21, seed * 1.3 + 5), F = Y - G; if (h < (us ? 0.42 : 0.26)) { const k = Math.floor(h * 977) % 6, C = AWN[k]; put(s, F + 2.12, 0.02, uw - 0.4, 0.66, 1.15, 4, C[0], C[1], C[2]); } else if (h < (us ? 0.78 : 0.5)) for (let j = 0, m = Math.max(2, Math.round(uw / 1.5)); j < m; j++) put(s + ((j + 0.5) / m - 0.5) * (uw - 0.8), F + Math.min(G - 0.1, 3.72), 0, 0.1, 0.1, 0.42, 6, 0.05, 0.05, 0.05); } }
    if (door === 2 && front && near(len / 2) && !(shut & 1)) put(len / 2, Y - G + Math.min(3, G - 0.5), 0, Math.min(5, len * 0.5), 0.2, 1.7, 5, 0.2, 0.2, 0.2);
  } }
  return out;
}
const AWN = [[0.3, 0.03, 0.03], [0.03, 0.12, 0.06], [0.03, 0.06, 0.17], [0.36, 0.2, 0.04], [0.05, 0.05, 0.055], [0.2, 0.05, 0.12]];
