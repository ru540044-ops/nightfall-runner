// 日本の街で使い回す小物と、部品を置く道具（純ロジック）。座標は日本の中の (u, 高さ, v)。
import { JP_NAMES } from './art.js';
import { createParts, shift } from './city-parts.js';
import { GY } from './grid.js';
import { JX, JZ } from './plan.js';
import { VEND_COLOR } from './vend.js';

/** 部品置き場。city-parts の道具に、看板の絵 art と、丸い土の山 hill を足したもの */
export function jpKit() {
  const W = createParts(), Q = shift(W, JX, JZ); Q.out = W; Q.arts = []; Q.zones = [];
  /** 絵 id を、中心 (u, y, v)・幅 w・高さ h・向き yaw（0 = 南向き）で貼る。flat = 地面に寝かせる */
  Q.art = (id, u, y, v, w, h, yaw = 0, flat = 0) => { Q.arts.push([id, u + JX, y + GY, v + JZ, w, h, yaw, flat]); return Q; };
  /** 建物の名前。板は city-parts、文字は看板の絵の 1 枚 */
  const plate = Q.sign; Q.sign = (text, sub, u, y, v, w, yaw = 0, bg) => { plate(text, sub, u, y, v, w, yaw, bg); const n = JP_NAMES.findIndex((q) => q[0] === text); if (n >= 0) Q.art('n' + n, u + Math.sin(yaw) * 0.02, y, v + Math.cos(yaw) * 0.02, w, w / 3.6, yaw); return Q; };
  // 車と街灯は、細かい形の時は jp-props.js の形で描く
  const car = Q.car, lamp = Q.lamp; Q.car = (c, u, v, along = 'z', o = {}) => { const L = o.len || 4, s = Math.abs(Math.round(u * 3 + v * 5)); Q.mesh('car', u, 0, v, { c, len: L, kind: L < 3.6 ? 'kei' : s % 5 < 2 ? 'van' : s % 5 === 2 ? 'kei' : 'sedan' }, (along === 'x' ? Math.PI / 2 : 0) + (s % 2 ? Math.PI : 0)); return Q.low(() => car(c, u, v, along, o)); };
  Q.lamp = (u, v, h = 8, dx = 1, dz = 0) => { if (h < 5) Q.mesh('scan', u, 0, v, { id: 'lampA', s: h / 3.9 }).mesh('glow', u, h * 0.86, v, { w: 0.2, h: 0.26 }); else Q.mesh('lamp', u, 0, v, { h }, Math.atan2(-dz, dx)); return Q.low(() => lamp(u, v, h, dx, dz)); };
  Q.hill = (c, u, y, v, w, h, d, turn = 0) => { W.list.push({ t: 'hill', c, x: u + JX, y, z: v + JZ, w, h, d, r: [0, turn, 0] }); return Q; };
  return Q;
}
/** 建物を「正面 = 手前（+z）」で組み立てて、4 方向に回して置く道具。dir: 0 南・1 東・2 北・3 西 向き */
export function turned(P, u, v, dir) {
  const S = [0, 1, 0, -1][dir], C = [1, 0, -1, 0][dir], odd = dir % 2, X = (x, z) => u + x * C + z * S, Z = (x, z) => v - x * S + z * C;
  const spin = (r) => (!r ? undefined : dir === 0 ? r : dir === 1 ? [r[2], r[1], -r[0]] : dir === 2 ? [-r[0], r[1], -r[2]] : [-r[2], r[1], r[0]]), opt = (o) => (o && o.r ? { ...o, r: spin(o.r) } : o || {});
  const T = {
    X, Z, dir, low(f) { P.low(f); return T; }, fine(f) { P.fine(f); return T; },
    mesh(k, x, y, z, o, yaw = 0) { P.mesh(k, X(x, z), y, Z(x, z), o, yaw + [0, Math.PI / 2, Math.PI, -Math.PI / 2][dir]); return T; },
    box(c, x, y, z, w, h, d, o) { P.box(c, X(x, z), y, Z(x, z), odd ? d : w, h, odd ? w : d, opt(o)); return T; },
    block(c, x, y, z, w, h, d, o) { return T.box(c, x, y + h / 2, z, w, h, d, { s: 1, ...o }); },
    floor(c, x, z, w, d, lay, m) { P.floor(c, X(x, z), Z(x, z), odd ? d : w, odd ? w : d, lay, m); return T; },
    pipe(c, r, a, b, m = 'plain') { P.pipe(c, r, [X(a[0], a[2]), a[1], Z(a[0], a[2])], [X(b[0], b[2]), b[1], Z(b[0], b[2])], m); return T; },
    drum(c, x, y, z, r, h, o) { P.drum(c, X(x, z), y, Z(x, z), r, h, o || { m: 'plain' }); return T; },
    solid(x, y, z, w, h, d) { P.solid(X(x, z), y, Z(x, z), odd ? d : w, h, odd ? w : d); return T; },
    ladder(x, z, nx, nz, top) { P.ladder(X(x, z), Z(x, z), nx * C + nz * S, -nx * S + nz * C, top); return T; },
    art(id, x, y, z, w, h, yaw = 0, flat = 0) { P.art(id, X(x, z), y, Z(x, z), w, h, yaw + [0, Math.PI / 2, Math.PI, -Math.PI / 2][dir], flat); return T; },
    tree(k, x, z, h, s) { P.tree(k, X(x, z), Z(x, z), h, s); return T; },
    bushes(x, z, w, d, n, rnd) { const a = X(x, z), b = Z(x, z), p = (odd ? d : w) / 2, q = (odd ? w : d) / 2; P.bushes(a - p, a + p, b - q, b + q, n, rnd); return T; },
    car(c, x, z, along = 'z', o) { P.car(c, X(x, z), Z(x, z), odd ? (along === 'z' ? 'x' : 'z') : along, o); return T; },
    crate(x, y, z, k) { P.crate(X(x, z), y, Z(x, z), k); return T; },
  };
  return T;
}
export const pickOf = (list, r) => list[Math.floor(r() * list.length) % list.length];
export const JP_CARS = [0xe8e8e4, 0xe8e8e4, 0x2a2d31, 0x9aa1a6, 0x8c1f22, 0x2f4d7c, 0xc9c3b4, 0x3f5a4a];

/** 自動販売機。dir = 向き（turned と同じ） */
export function vending(P, u, v, dir, k = 0) {
  const T = turned(P, u, v, dir), c = VEND_COLOR[k % 4]; T.mesh('vend', 0, 0, 0, { c, k }).solid(0, 0.93, 0, 1.05, 1.86, 0.74); T.low(() => vendingLow(T, c, k)); return P;
}
function vendingLow(T, c, k) {
  T.box(c, 0, 0.93, 0, 1.05, 1.86, 0.74, { m: 'plain' });
  T.box(0xeaf6ff, 0, 1.34, 0.375, 0.9, 0.74, 0.03, { m: 'neon' }); for (let q = 0; q < 2; q++) for (let i = 0; i < 6; i++) T.box([0xd8432e, 0x2f8f57, 0x2a62b8, 0xe6b52e, 0x5a3a28, 0xf0f0f0][(i * 5 + q * 3 + k) % 6], -0.36 + i * 0.145, 1.5 - q * 0.33, 0.395, 0.085, 0.2, 0.03, {});
  T.box(0x23272b, 0, 0.36, 0.38, 0.72, 0.2, 0.02, {}).box(0x1b1d20, 0.32, 0.86, 0.38, 0.16, 0.24, 0.02, {}).box(0x6fe08a, 0.32, 0.92, 0.395, 0.1, 0.05, 0.01, { m: 'neon' });
}
/** 赤ちょうちん */
export const chochin = (P, u, y, v, c = 0xff4a2a, s = 1) => P.pipe(c, 0.23 * s, [u, y - 0.27 * s, v], [u, y + 0.27 * s, v], 'neon').box(0x17181a, u, y + 0.3 * s, v, 0.28 * s, 0.07, 0.28 * s, {}).box(0x17181a, u, y - 0.3 * s, v, 0.28 * s, 0.07, 0.28 * s, {});
/** のれん（店の入口の布） */
export function noren(T, x, y, z, w, c) { const n = Math.max(3, Math.round(w / 0.62)); T.pipe(0x6b4a34, 0.03, [x - w / 2 - 0.1, y, z], [x + w / 2 + 0.1, y, z]); for (let k = 0; k < n; k++) T.box(c, x - w / 2 + (w / n) * (k + 0.5), y - 0.36, z, w / n - 0.05, 0.7, 0.03, { r: [((k * 7) % 5) * 0.02 - 0.04, 0, 0] }); return T; }
/** エアコンの室外機 */
export const aircon = (T, x, y, z) => T.mesh('scan', x, y - 0.29, z - 0.02, { id: 'aircon', s: [0.78, 0.94, 1.3], k: 1.12 }).low(() => T.box(0xd9d9d2, x, y, z, 0.8, 0.58, 0.32, {}).box(0x3a3f44, x - 0.12, y, z + 0.165, 0.44, 0.44, 0.02, {}));
/** 電柱（変圧器つき） */
export function pole(P, u, v, h = 9.4, tank = 0) { P.mesh('pole', u, 0, v, { h, tank: tank ? 1 : 0, seed: Math.abs(Math.round(u + v)) }).solid(u, 2, v, 0.34, 4, 0.34); return P.low(() => poleLow(P, u, v, h, tank)); }
function poleLow(P, u, v, h, tank) {
  P.pipe(0x9a978e, 0.15, [u, 0, v], [u, h, v], 'plain'); for (const [y, w] of [[h - 0.4, 1.7], [h - 1.3, 1.9]]) P.box(0x6d7276, u, y, v, w, 0.1, 0.1, { m: 'plain' }); for (const y of [h - 0.4, h - 1.3]) for (const s of [-0.75, 0, 0.75]) P.box(0xdedbd2, u + s, y + 0.13, v, 0.1, 0.2, 0.1, {});
  if (tank) P.pipe(0xa3a69f, 0.27, [u + 0.45, h - 3.1, v], [u + 0.45, h - 2.2, v], 'plain'); P.box(0xe0b92e, u, 1.3, v, 0.36, 0.9, 0.36, {}).box(0x23272b, u, 1.3, v, 0.37, 0.2, 0.37, {}); return P;
}
/** 電線 4 本。たるみのある 3 本つなぎ */
export function jpWires(P, u, v0, v1, h = 9.4) { for (const [s, y] of [[-0.75, h - 0.25], [0.75, h - 0.25], [-0.75, h - 1.15], [0.1, h - 1.9]]) { const at = (t) => [u + s, y - Math.sin(t * Math.PI) * 0.55, v0 + (v1 - v0) * t]; for (let k = 0; k < 3; k++) P.pipe(0x15171a, 0.02, at(k / 3), at((k + 1) / 3), 'plain'); } return P; }
/** 石灯籠 */
export const toro = (P, u, v, s = 1, y = 0) => P.low(() => P.box(0x8f8d84, u, y + 0.14 * s, v, 0.7 * s, 0.28 * s, 0.7 * s, { m: 'plain' }).pipe(0x98968c, 0.14 * s, [u, y + 0.2 * s, v], [u, y + 1.1 * s, v], 'plain').box(0x8f8d84, u, y + 1.18 * s, v, 0.6 * s, 0.16 * s, 0.6 * s, {}).box(0xffdf9a, u, y + 1.44 * s, v, 0.34 * s, 0.36 * s, 0.34 * s, { m: 'neon' }).box(0x7d7b72, u, y + 1.7 * s, v, 0.86 * s, 0.16 * s, 0.86 * s, {}).box(0x7d7b72, u, y + 1.86 * s, v, 0.4 * s, 0.2 * s, 0.4 * s, {})).mesh('toro', u, y, v, { s }).solid(u, y + 0.9 * s, v, 0.6 * s, 1.8 * s, 0.6 * s);
/** 鳥居。(u, v) = まん中、w = 柱の間、along = 横木の向き（'x' = 東西） */
export function torii(P, u, v, w, h, along = 'x', y = 0, c = 0xc23a26) {
  P.mesh('torii', u, y, v, { w, h, c, rope: w > 5 && w < 5.7 ? 0 : 1, plate: w > 7 ? 1 : 0 }, along === 'x' ? 0 : Math.PI / 2); return P.low(() => toriiLow(P, u, v, w, h, along, y, c));
}
function toriiLow(P, u, v, w, h, along, y, c) {
  const at = (s, q = 0) => (along === 'x' ? [u + s, v + q] : [u + q, v + s]), B = (col, s, yy, L, t, d) => { const [a, b] = at(s); P.box(col, a, y + yy, b, along === 'x' ? L : d, t, along === 'x' ? d : L, {}); }, r = w * 0.055;
  for (const s of [-1, 1]) { const [a, b] = at((s * w) / 2); P.pipe(c, r, [a, y, b], [a - (along === 'x' ? s * w * 0.03 : 0), y + h, b - (along === 'x' ? 0 : s * w * 0.03)], 'plain').pipe(0x1c1a18, r * 1.25, [a, y, b], [a, y + 0.42, b], 'plain').solid(a, y + h / 2, b, r * 2, h, r * 2); }
  B(c, 0, h + r * 0.2, w * 1.36, r * 2, r * 2.4); B(0x23211f, 0, h + r * 1.7, w * 1.46, r * 1.1, r * 3); for (const s of [-1, 1]) B(0x23211f, s * w * 0.71, h + r * 2.4, w * 0.1, r * 0.9, r * 3); B(c, 0, h * 0.8, w * 1.14, r * 1.7, r * 1.3); B(c, 0, h * 0.9, r * 2, h * 0.13, r); return P;
}
/** 自転車 */
export const bicycle = (T, x, z, c) => T.mesh('bike', x, 0.08, z, { c }).low(() => bicycleLow(T, x, z, c));
function bicycleLow(T, x, z, c) { for (const s of [-0.5, 0.5]) { T.box(0x17181a, x, 0.33, z + s, 0.05, 0.62, 0.24, {}).box(0x17181a, x, 0.33, z + s, 0.05, 0.24, 0.62, {}); } T.pipe(c, 0.03, [x, 0.36, z - 0.48], [x, 0.78, z - 0.1]).pipe(c, 0.03, [x, 0.34, z], [x, 0.8, z + 0.4]).pipe(c, 0.03, [x, 0.78, z - 0.1], [x, 0.84, z + 0.4]).pipe(0x9aa1a6, 0.025, [x - 0.26, 1, z + 0.44], [x + 0.26, 1, z + 0.44]).box(0x23272b, x, 0.86, z - 0.12, 0.16, 0.07, 0.26, {}).box(0x9aa1a6, x, 0.88, z + 0.62, 0.32, 0.24, 0.26, {}); return T; }
/** かわら屋根（切妻）。すじ・棟・妻の白壁つき。棟は x の向き。y = 軒の高さ */
export function kawara(T, x, y, z, w, d, rise, c, gableC = 0xe9e4d6, ribs = 7) {
  T.mesh('gable', x, y, z, { w, d, rise, caps: 0.8, c: litTile(c), wall: gableC }).solid(x, y + rise * 0.14, z, w, rise * 0.28, d * 0.86).solid(x, y + rise * 0.4, z, w, rise * 0.8, d * 0.42); return T.low(() => kawaraLow(T, x, y, z, w, d, rise, c, gableC, ribs));
}
/** 写真の瓦に掛ける色。簡単な形の色より明るくする */
export const litTile = (c) => [16, 8, 0].reduce((s, q) => s + (Math.min(255, ((c >> q) & 255) * 1.6) << q), 0);
function kawaraLow(T, x, y, z, w, d, rise, c, gableC, ribs) {
  const half = d / 2 + 0.55, a = Math.atan2(rise, d / 2), L = half / Math.cos(a), W = w + 1.1, top = y + rise;
  for (const s of [-1, 1]) {
    const cy = top - (Math.sin(a) * L) / 2, cz = z + (s * half) / 2; T.box(c, x, cy, cz, W, 0.16, L, { r: [s * a, 0, 0] }); for (let k = 0; k <= ribs; k++) T.box(c, x - W / 2 + (W / ribs) * k, cy + 0.12 * Math.cos(a), cz + s * 0.12 * Math.sin(a), 0.13, 0.1, L, { r: [s * a, 0, 0] });
    T.box(0x4a3a2e, x, y - 0.1 - Math.tan(a) * 0.4, z + s * (half - 0.08), W, 0.12, 0.1, {});
  }
  T.box(c, x, top + 0.16, z, W + 0.2, 0.34, 0.34, {}); for (const s of [-1, 1]) T.box(c, x + (s * W) / 2, top + 0.3, z, 0.24, 0.6, 0.5, {});
  const n = Math.max(3, Math.round(rise / 0.5)); for (const s of [-1, 1]) for (let k = 0; k < n; k++) T.box(gableC, x + s * (w / 2 - 0.1), y + (rise / n) * (k + 0.5), z, 0.2, rise / n + 0.01, d * (1 - (k + 0.62) / n), {});
  return T;
}
