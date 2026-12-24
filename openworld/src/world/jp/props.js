// 日本の街の小物の形: 車・電柱・信号・街灯・写し取ったモデル（岩・室外機・ベンチなど）。純ロジック
import { layerOf } from './layers.js';

const PK = { gloss: layerOf('gloss'), glow: layerOf('glow'), flat: layerOf('flat'), stone: layerOf('mikage'), wall: layerOf('shikkui') }, clamp01 = (v) => Math.max(0, Math.min(1, v));
/** 点 [[t, 値], …] を、なめらかにつないだ値 */
const carCurve = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, p] = list[i], [b, q] = list[i + 1], k = clamp01((t - a) / (b - a)), s = k * k * (3 - 2 * k); return p + (q - p) * s; };
// 車の形。t = 0 前 → 1 後ろ。belt = 窓の下の高さ、roof = 屋根 [t, 高さ]、cab = 窓のある範囲
const CAR_FORMS = {
  sedan: { belt: [[0, 0.62], [0.05, 0.74], [0.3, 0.9], [0.8, 0.95], [0.96, 0.9], [1, 0.7]], cab: [0.24, 0.88], top: [0.42, 0.7], roof: 1.42, w: 0.88 },
  kei: { belt: [[0, 0.6], [0.04, 0.82], [0.16, 0.98], [0.9, 1], [0.98, 0.96], [1, 0.7]], cab: [0.13, 0.985], top: [0.26, 0.95], roof: 1.74, w: 0.8 },
  van: { belt: [[0, 0.62], [0.03, 0.86], [0.12, 1.02], [0.92, 1.04], [0.99, 1], [1, 0.7]], cab: [0.09, 0.99], top: [0.24, 0.965], roof: 1.92, w: 0.9 },
};
/** 車。正面 = +z。o = { c 色, len, kind } */
export function carShape(M, { c, len = 4, kind = 'sedan' }) {
  const S = CAR_FORMS[kind], L = len, W = S.w, zs = [0, 0.02, 0.07, 0.16, 0.3, 0.45, 0.6, 0.75, 0.86, 0.94, 0.985, 1], Z = (t) => L / 2 - t * L, wide = (t) => W * (1 - 0.24 * (1 - clamp01(t / 0.12)) ** 2 - 0.16 * (1 - clamp01((1 - t) / 0.1)) ** 2), low = (t) => 0.24 + 0.1 * (1 - clamp01(t / 0.08)) + 0.12 * (1 - clamp01((1 - t) / 0.1));
  // 車体: 右の下 → 上 → 左の下
  M.sheet(10, zs.length - 1, (i, j) => { const t = zs[j], w = wide(t), y0 = low(t), y1 = carCurve(S.belt, t), P = [[0.93, y0], [1, y0 + (y1 - y0) * 0.35], [0.985, y0 + (y1 - y0) * 0.68], [0.95, y1 - 0.07], [0.84, y1], [0, y1 + 0.035]], q = i <= 5 ? P[i] : P[10 - i], s = i <= 5 ? 1 : -1, end = t === 0 || t === 1; return [s * q[0] * w, end ? y0 + (q[1] - y0) * 0.9 : q[1], Z(t), i, t * L, [0.42, 0.8, 0.92, 1, 1.05, 1.08][i <= 5 ? i : 10 - i]]; }, c, PK.gloss, true);
  for (const e of [0, 1]) { const w = wide(e), y0 = low(e), y1 = carCurve(S.belt, e), z = Z(e), s = e ? -1 : 1, h = (y1 - y0) * 0.9; M.quad([[-s * w * 0.95, y0, z], [s * w * 0.95, y0, z], [s * w * 0.84, y0 + h, z], [-s * w * 0.84, y0 + h, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], c, PK.gloss, 0.8); }
  // 窓と屋根
  const g = [S.cab[0], S.cab[0] + (S.top[0] - S.cab[0]) * 0.5, S.top[0], (S.top[0] + S.top[1]) / 2, S.top[1], S.top[1] + (S.cab[1] - S.top[1]) * 0.5, S.cab[1]], up = (t) => { const b = carCurve(S.belt, t); return t < S.top[0] ? b + (S.roof - b) * ((t - S.cab[0]) / (S.top[0] - S.cab[0])) : t > S.top[1] ? b + (S.roof - 0.04 - b) * ((S.cab[1] - t) / (S.cab[1] - S.top[1])) : S.roof + 0.03 * Math.sin(((t - S.top[0]) / (S.top[1] - S.top[0])) * 3.14); };
  const ring = (t, k, out = 0) => { const b = carCurve(S.belt, t) - 0.01, y = up(t), h = (y - b) / (S.roof - b), w0 = wide(t) * 0.86, w1 = w0 * (1 - 0.17 * h); return [[w0 + out, b], [w1 + out, y - 0.05 * h], [w1 * 0.86, y + out * 0.7]][k]; };
  M.sheet(5, g.length - 1, (i, j) => { const k = i <= 2 ? i : 5 - i, [x, y] = ring(g[j], k); return [i <= 2 ? x : -x, y, Z(g[j]), i, j, 1]; }, 0x1b2227, PK.gloss, true);
  const tp = [S.top[0] - 0.015, (S.top[0] + S.top[1]) / 2, S.top[1] + 0.01]; M.sheet(3, 2, (i, j) => { const k = i === 0 || i === 3 ? 1 : 2, [x, y] = ring(tp[j], k, 0.012); return [i < 2 ? x : -x, y + 0.012, Z(tp[j]), i, j, 1.04]; }, c, PK.gloss, true);
  for (const s of [-1, 1]) {
    const pil = (t0, t1, r) => { const [a, b] = ring(t0, 0, 0.005), [p, q] = ring(t1, 1, 0.005); M.tube([[s * a, b, Z(t0)], [s * p, q, Z(t1)]], r, 4, c, PK.gloss, { cap: [0, 0], k: 0.95 }); }; pil(S.cab[0] + 0.005, S.top[0], 0.035); pil(S.cab[1] - 0.005, S.top[1], 0.05); pil((S.cab[0] + S.cab[1]) / 2 + 0.02, (S.top[0] + S.top[1]) / 2, 0.03);
    M.box(s * (wide(0.3) * 0.98 + 0.06), carCurve(S.belt, 0.3) + 0.07, Z(S.cab[0] + 0.1), 0.16, 0.12, 0.09, c, PK.gloss); for (const t of [0.44, 0.64]) M.box(s * W * 0.985, carCurve(S.belt, t) - 0.14, Z(t), 0.03, 0.03, 0.16, 0xb9bec0, PK.gloss);
    M.box(s * W * 0.66, low(0) + 0.3, Z(0) - 0.035, 0.36, 0.13, 0.1, 0xfff4dc, PK.glow).box(s * W * 0.7, low(1) + 0.34, Z(1) + 0.03, 0.26, 0.2, 0.09, 0xb01c14, PK.glow);
    for (const t of [0.17, 0.81]) { const x = s * (W - 0.1), z = Z(t); M.tube([[x - s * 0.02, 0.36, z], [x + s * 0.115, 0.36, z]], 0.375, 11, 0x0c0d0e, PK.flat, { cap: [0, 1] }).tube([[x - s * 0.02, 0.31, z], [x + s * 0.13, 0.31, z]], 0.31, 11, 0x17181a, PK.flat, { cap: [0, 1] }).tube([[x, 0.31, z], [x + s * 0.137, 0.31, z]], 0.19, 8, 0xa9aeb1, PK.gloss, { cap: [0, 1] }).tube([[x, 0.31, z], [x + s * 0.142, 0.31, z]], 0.07, 5, 0x33383b, PK.gloss, { cap: [0, 1] }); }
  }
  M.box(0, low(0) + 0.13, Z(0) + 0.005, 0.34, 0.17, 0.03, 0xe9e9e4, PK.flat).box(0, low(1) + 0.2, Z(1) - 0.005, 0.34, 0.17, 0.03, 0xe9e9e4, PK.flat).box(0, low(0) + 0.3, Z(0) + 0.002, W * 0.8, 0.09, 0.03, 0x17191b, PK.flat); return M;
}
/** コンクリートの電柱。横木は x の向き */
export function poleShape(M, { h, tank = 0, seed = 0 }) {
  const c = 0x9b978c, m = 0x7f868a, w = 0xdcd8cc, dark = 0x2a2d30; M.tube([[0, -0.1, 0], [0, h * 0.5, 0], [0, h, 0]], [0.19, 0.155, 0.12], 8, c, PK.wall, { cap: [0, 1], k: [0.8, 1, 1.02] }); for (let k = 0; k < 9; k++) { const s = k % 2 ? 1 : -1, y = 1.9 + k * 0.62; if (y < h - 2) M.tube([[s * 0.13, y, 0], [s * 0.3, y, 0]], 0.014, 3, m, PK.gloss, { cap: [0, 0] }); }
  for (const [y, L] of [[h - 0.4, 1.8], [h - 1.3, 2]]) { M.box(0, y, 0.13, L, 0.085, 0.085, m, PK.gloss); for (const s of [-1, 1]) M.tube([[s * L * 0.34, y - 0.03, 0.13], [0, y - 0.42, 0.13]], 0.018, 3, m, PK.gloss, { cap: [0, 0] }); for (const x of [-0.75, 0, 0.75]) M.at2(x, y + 0.04, 0.13, () => M.lathe([[0.065, 0], [0.04, 0.09], [0.06, 0.12], [0.01, 0.22]], 5, w, PK.gloss, { flat: false })); }
  M.lathe([[0.215, 0.7, 1], [0.215, 1.9, 1]], 8, 0xe0b92e, PK.flat, { flat: false }); for (let k = 0; k < 3; k++) M.lathe([[0.219, 0.84 + k * 0.4], [0.219, 1 + k * 0.4]], 8, 0x1f2123, PK.flat, { flat: false });
  if (tank) { M.box(0.28, h - 2.75, 0, 0.3, 0.07, 0.3, m, PK.gloss).at2(0.52, h - 3.2, 0, () => { M.lathe([[0.01, 0], [0.26, 0.02], [0.28, 0.06], [0.28, 0.86], [0.24, 0.93], [0.01, 0.97]], 10, 0xa6a9a2, PK.gloss, { flat: false }); for (let k = 0; k < 6; k++) { const a = k * 1.047; M.box(Math.sin(a) * 0.3, 0.44, Math.cos(a) * 0.3, 0.03, 0.66, 0.07, 0x949890, PK.gloss, [0, a, 0]); } for (const x of [-0.12, 0.12]) M.tube([[x, 0.95, 0], [x, 1.18, 0]], [0.045, 0.03], 6, w, PK.gloss); }); M.tube([[0.4, h - 2.05, 0], [0.3, h - 1.6, 0.1], [0, h - 1.3, 0.13]], 0.014, 4, dark, PK.flat, { cap: [0, 0] }); }
  M.box(-0.24, 3.4 + (seed % 3) * 0.3, 0, 0.2, 0.42, 0.3, 0xc3c5c0, PK.gloss).tube([[-0.17, 0.1, 0.08], [-0.17, 3.2, 0.08]], 0.03, 5, 0x55595c, PK.flat); M.box(0, 4.9, 0, 0.36, 0.26, 0.34, dark, PK.flat).tube([[-0.5, h - 1.95, 0.05], [0.5, h - 1.95, 0.05]], 0.06, 6, dark, PK.flat); return M;
}
/** 街灯。dx = 腕の向き（+x へ長さ 1.4）。glow の色で光る */
export function lampShape(M, { h }) {
  const c = 0x4a5157, a = 1.35; M.lathe([[0.17, 0], [0.17, 0.12], [0.11, 0.2], [0.1, 1], [0.075, 1.05]], 10, c, PK.gloss, { flat: false }).tube([[0, 1, 0], [0, h - 0.7, 0], [0.12, h - 0.2, 0], [0.5, h + 0.02, 0], [a, h + 0.08, 0]], [0.075, 0.055, 0.05, 0.045, 0.04], 8, c, PK.gloss, { cap: [0, 1] });
  return M.box(a + 0.1, h + 0.05, 0, 0.72, 0.1, 0.26, 0xb9bec0, PK.gloss).box(a + 0.12, h - 0.02, 0, 0.56, 0.05, 0.2, 0xfff0cc, PK.glow);
}
/** 信号機。+x へ長さ arm の腕を出し、灯は +z を向く。光る所は life/signals.js が重ねる。歩行者用の箱 2 つつき */
export function signalShape(M, { arm = 3 }) {
  const c = 0x8d9296, x0 = arm; M.tube([[0, 0, 0], [0, 5.9, 0]], [0.11, 0.075], 9, c, PK.gloss).tube([[0, 5.35, 0], [x0 + 0.5, 5.62, 0]], 0.045, 7, c, PK.gloss).tube([[0, 5.7, 0], [x0 + 0.3, 5.66, 0]], 0.03, 6, c, PK.gloss).box(0.02, 1.4, 0.12, 0.3, 0.44, 0.16, 0xb9bec0, PK.gloss);
  M.box(x0, 5.4, 0, 1.34, 0.46, 0.2, 0x4a5458, PK.gloss); for (let k = 0; k < 3; k++) { const x = x0 + (k - 1) * 0.42; M.tube([[x, 5.4, 0.09], [x, 5.4, 0.125]], 0.165, 10, [0x123a2a, 0x3a3010, 0x3a1410][k], PK.gloss, { cap: [0, 1] }); for (let q = -1; q <= 1; q++) M.box(x + Math.sin(q * 0.8) * 0.18, 5.4 + Math.cos(q * 0.8) * 0.18, 0.2, 0.17, 0.015, 0.24, 0x2f3639, PK.flat, [0, 0, -q * 0.8]); }
  return M.box(0.26, 2.75, 0, 0.3, 0.62, 0.26, 0x3a4246, PK.gloss).box(0, 2.75, 0.26, 0.26, 0.62, 0.3, 0x3a4246, PK.gloss);
}
// --- 写し取ったモデル（assets/japan/props.json） ---
let scanRaw = null; const scanned = new Map(), scanBytes = (b) => { const s = atob(b), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; };
export const setScans = (d) => { scanRaw = d; scanned.clear(); }, hasScan = (n) => !!(scanRaw && scanRaw[n]);
const scanOf = (n) => { if (!scanned.has(n)) { const m = scanRaw[n]; scanned.set(n, { ...m, v: new Int16Array(scanBytes(m.v).buffer), nr: new Int8Array(scanBytes(m.nr).buffer), c: scanBytes(m.c), i: new Uint16Array(scanBytes(m.i).buffer) }); } return scanned.get(n); };
/** 写し取ったモデルを置く。s = 倍率（数か [x, y, z]）、tint = 色を掛ける、stone = 石の質感も重ねる */
export function scanShape(M, { id, s = 1, k = 1, tint = 0xffffff, stone = 0, gloss = 0, mul = null }) {
  if (!hasScan(id)) return M; const m = scanOf(id), e = m.ext / 32767, [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s], l = stone ? PK.stone : gloss ? PK.gloss : PK.flat, base = M.verts, T = mul || [(tint >> 16) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255];
  for (let i = 0; i < m.n; i++) { const a = i * 3, x = m.v[a] * e * sx, y = m.v[a + 1] * e * sy, z = m.v[a + 2] * e * sz; M.vert(x, y, z, m.nr[a] / 127, m.nr[a + 1] / 127, m.nr[a + 2] / 127, (x * 0.8 + z * 0.6) / 2.6, (y + (x * 0.6 - z * 0.8) * 0.5) / 2.6, (Math.min(255, m.c[a] * T[0]) << 16) | (Math.min(255, m.c[a + 1] * T[1]) << 8) | Math.min(255, m.c[a + 2] * T[2]), l, k); }
  for (let i = 0; i < m.i.length; i += 3) M.tri(base + m.i[i], base + m.i[i + 1], base + m.i[i + 2]); return M;
}
/** 岩 1 つ（w × h × d m）。どの岩かは seed で決まる。red = 赤い砂漠の岩 */
export function rockShape(M, { w, h, d, seed = 0, c = 0x8d897e, red = 0 }) {
  const id = ['rockA', 'rockB', 'rockC', 'rockD', 'rockE'][Math.abs(Math.floor(seed * 7)) % 5]; if (hasScan(id)) { const b = scanOf(id).box; return scanShape(M, { id, s: [w / b[0], (h * 1.12) / b[1], d / b[2]], stone: 1, k: 1.15, mul: red ? [2.3, 1.42, 1.02] : null }); }
  return M.sheet(9, 5, (i, j) => { const a = ((i % 9) / 9) * 6.283, b = (j / 5) * 1.5708, q = 1 + 0.14 * Math.sin(a * 3 + seed * 5 + b * 2); return [Math.sin(a) * Math.cos(b) * w * 0.5 * q, Math.sin(b) * h * q, Math.cos(a) * Math.cos(b) * d * 0.5 * q, i * 0.3, -j * 0.3, 0.75 + 0.05 * j]; }, c, PK.stone);
}
