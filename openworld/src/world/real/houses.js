// 本物の街の建物: 足もとの形から、壁・屋根・屋上の物を作る（純ロジック）。窓や店の表は、壁の情報を見て render/facade.js が描く
import { layerOf } from '../jp/layers.js';
import { cornice, spire } from './crown.js';
import { TOWERS, centerOf, chance, towerDice } from './dice.js';
import { frontOf, openSide } from './front.js';
import { area, fill, middle } from './poly.js';
import { TOWER, buildPylon } from './pylon.js';
import { ROOF, deckInfo, roofWork, yawOf } from './roof.js';
import { packDoor } from './shopfront.js';
import { DOOR, STYLES, STYLE_NAMES, look, styleOf } from './styles.js';

const L = Object.fromEntries(['concrete', 'stain', 'kawara', 'paint', 'gloss', 'metal', 'flat', 'shingle'].map((k) => [k, layerOf(k)])), EDGE = [0, 0, 0, 0];

/** 壁 1 周。r = 輪、y0..y1 = 高さ（見える座標）、W = { base 1 階の床, fh 階の高さ, s 種類, c 色, side, sc, seed, front 正面の辺, door, G 1 階の高さ, all どの面も正面 }、hole = 穴の内側 */
function walls(S, r, y0, y1, W, hole = false) {
  const n = r.length / 2, L0 = [], turn = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; L0.push(Math.hypot(r[j * 2] - r[i * 2], r[j * 2 + 1] - r[i * 2 + 1])); }
  const dir = (i) => { const a = (i + n) % n, j = (a + 1) % n; return [(r[j * 2] - r[a * 2]) / (L0[a] || 1), (r[j * 2 + 1] - r[a * 2 + 1]) / (L0[a] || 1)]; }; for (let i = 0; i < n; i++) { const a = dir(i - 1), b = dir(i); turn.push(a[0] * b[0] + a[1] * b[1]); }
  const f = W.front >= 0 && W.front < n ? dir(W.front) : null, floors = Math.max(0, Math.min(250, Math.round((y1 - W.base - W.G) / W.fh - 0.12))); let run = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, len = L0[i]; if (len < 0.05) continue; const [dx, dz] = dir(i), ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], sg = hole ? -1 : 1, nx = dz * sg, nz = -dx * sg, along = f ? Math.abs(dx * f[0] + dz * f[1]) : 1, sideways = !!W.side && !!f && along < 0.6, name = sideways ? W.side : W.s, T = STYLES[name];
    const bend = len < T[0] * 1.6 && (turn[i] > 0.86 || turn[j] > 0.86), bays = Math.max(1, Math.round(len / T[0])), show = i === W.front || (W.all && along > -1 && len > 5); let u0 = 0, u1 = bays; if (bend) { if (turn[i] <= 0.86) run = 0; u0 = run / T[0]; run += len; u1 = run / T[0]; }
    const plain = !bend && len < T[0] * 0.55, door = hole ? DOOR.wall : show ? W.door : W.door === DOOR.shutter ? DOOR.shutter : DOOR.wall; S.wall(plain ? 0 : floors, W.seed, plain ? 0 : packDoor(door, bend ? 0 : bays), Math.min(255, Math.round((W.G / W.fh) * 32)));
    const v0 = (y0 - W.base - W.G) / W.fh, v1 = (y1 - W.base - W.G) / W.fh, c = sideways && W.sc !== undefined ? W.sc : W.c, l = styleOf(name), a = hole ? [ax, az, u0, bx, bz, u1] : [bx, bz, u1, ax, az, u0];
    const p = S.vert(a[0], y0, a[1], nx, 0, nz, a[2], v0, c, l), q = S.vert(a[3], y0, a[4], nx, 0, nz, a[5], v0, c, l), s = S.vert(a[3], y1, a[4], nx, 0, nz, a[5], v1, c, l), t = S.vert(a[0], y1, a[1], nx, 0, nz, a[2], v1, c, l); S.tri(p, q, s).tri(p, s, t); if (W.list && !hole && !bend && !plain && len > 1.4) W.list.push(ax, az, dx, dz, len, W.base + W.G, W.fh, floors, bays, STYLE_NAMES.indexOf(name), W.seed, c, y0 > W.base + 1 ? 0 : door, W.G, (i === W.front ? 1 : 0) + (W.us ? 2 : 0) + (y0 > W.base + 1 ? 8 : 0), y0 > W.base + 1 ? y0 : 0);
  } S.wall(...EDGE);
}
/** 屋上のふちの、内がわの面 */
function rim(S, r, y0, y1, c) { const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], len = Math.hypot(bx - ax, bz - az); if (len < 0.3) continue; const nx = -(bz - az) / len, nz = (bx - ax) / len; S.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], nx, 0, nz, [[0, 0], [len, 0], [len, y0 - y1], [0, y0 - y1]], c, L.concrete, 0.8); } }
/** 三角の屋根（4 つ角の家）。寄棟か切妻。のきは 40 cm 出す */
function hip(S, r, y, c, wall, k, l) {
  let p = [0, 1, 2, 3].map((i) => [r[i * 2], r[i * 2 + 1]]); const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]); if (len(p[0], p[1]) < len(p[1], p[2])) p = [p[1], p[2], p[3], p[0]];   // 0-1 と 2-3 が長い辺
  const w = (len(p[1], p[2]) + len(p[3], p[0])) / 2, long = (len(p[0], p[1]) + len(p[2], p[3])) / 2, m = [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4], out = p.map((q) => { const d = len(m, q) || 1, e = 0.56 / d; return [q[0] + (q[0] - m[0]) * e, q[1] + (q[1] - m[1]) * e]; });
  const a = [(out[1][0] + out[2][0]) / 2, (out[1][1] + out[2][1]) / 2], b = [(out[3][0] + out[0][0]) / 2, (out[3][1] + out[0][1]) / 2], in_ = k < 0.5 ? Math.min(0.49, (w * 0.5) / long) : 0, A = [a[0] + (b[0] - a[0]) * in_, a[1] + (b[1] - a[1]) * in_], B = [b[0] + (a[0] - b[0]) * in_, b[1] + (a[1] - b[1]) * in_], h = Math.min(2.6, w * (0.2 + 0.12 * k)), e = y - 0.12, V = (q, yy) => [q[0], yy, q[1]];
  const face = (...v) => { const u = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], t = v[v.length - 1], q = [t[0] - v[0][0], t[1] - v[0][1], t[2] - v[0][2]], N = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]], d = Math.hypot(...N) || 1, W = Math.hypot(...u), H = Math.hypot(...q); const f = v.length === 4 ? v : [v[0], v[1], v[2], v[2]]; S.quad(...f, N[0] / d, N[1] / d, N[2] / d, [[0, 0], [W, 0], [W, -H], [0, -H]], c, l); };
  face(V(out[1], e), V(out[0], e), V(B, y + h), V(A, y + h)); face(V(out[3], e), V(out[2], e), V(A, y + h), V(B, y + h)); if (in_) { face(V(out[2], e), V(out[1], e), V(A, y + h)); face(V(out[0], e), V(out[3], e), V(B, y + h)); }
  else for (const [s, t, q] of [[p[2], p[1], a], [p[0], p[3], b]]) { const W = len(s, t) || 1, nx = -(t[1] - s[1]) / W, nz = (t[0] - s[0]) / W, g = [q[0] - nx * 0.4, q[1] - nz * 0.4]; S.quad(V(s, y), V(t, y), V(g, y + h - 0.1), V(g, y + h - 0.1), nx, 0, nz, [[0, 0], [W, 0], [W / 2, -h], [W / 2, -h]], wall, L.paint); }
}
/** 屋上の広告の大きさ m（0 = 無し）。正面に近い、平らな屋上だけ */
const adOf = (b, len, a, B, us, k) => (b.parts || b.low < 11 || b.low > (us ? 48 : 60) || len < 9 || a < 130 || k(240) > (us ? 0.07 + 0.11 * Math.min(2, B) : B >= 1 ? 0.3 : 0.05) ? 0 : Math.min(len * 0.62, 6 + k(241) * 4));
/** 広告の骨組みと、裏の板 */
function adFrame(S, f, base, yaw) { const w = f.ad, y = base + f.h, P = (s, o) => [f.x - f.nz * s - f.nx * o, f.z + f.nx * s - f.nz * o]; let p = P(0, 1.62); S.box(p[0], y + 1.25, p[1], w + 0.3, w + 0.3, 0.16, yaw, 0x3a3835, L.metal); for (const s of [-0.42, 0, 0.42]) { p = P(s * w, 1.8); S.box(p[0], y - 0.6, p[1], 0.18, w + 2, 0.18, yaw, 0x44413c, L.metal); p = P(s * w, 3.1); S.box(p[0], y - 0.6, p[1], 0.14, w * 0.7, 0.14, yaw, 0x44413c, L.metal); } p = P(0, 1.2); S.box(p[0], y + 1.02, p[1], w, 0.1, 0.9, yaw, 0x55524c, L.metal); }
/** list = 建物、us = アメリカ、high(x, z) = 地面の高さ、near = 近くの細かい物も作る。put(形, x, y, z, 大きさ, 向き) = 形の表の物を置く、shops = 店の表の場所を書きためる、town = { busy(x, z) にぎやかさ, street(x, z) 道か歩道か, block(x, z) 建物の中か }、trims = 近くの出っぱりのために、壁の表を書きためる（trim.js の WALL） */
export function buildHouses(S, list, us, high, near, put, shops = [], town = null, trims = null) {
  for (const b of list) {
    if (b.use === TOWER) { buildPylon(S, b, us, high); continue; }
    const r = b.rings[0], a = Math.abs(area(r)), [x, z] = middle(r); if (r.length < 6 || (!near && (a < 14 || b.h - b.y0 < 2.4))) continue; const k = (i) => chance(x, z, i), o = look(us, b, a, b.h > TOWERS ? towerDice(...centerOf(r)) : [k(1), k(2), k(3)]), T = STYLES[o.s], n = r.length / 2, i0 = b.front >= 0 && b.front < n ? b.front : -1, i = town && i0 >= 0 && b.y0 < 1 ? frontOf(town, b, r, i0) : i0, j = i < 0 ? 0 : (i + 1) % n;
    const base = i < 0 ? high(x, z) + 0.12 : high((r[i * 2] + r[j * 2]) / 2, (r[i * 2 + 1] + r[j * 2 + 1]) / 2) + 0.14; let floor = 1e9; for (let q = 0; q < r.length; q += 2) floor = Math.min(floor, high(r[q], r[q + 1])); floor -= 0.7;
    const top = base + b.low, big = b.h - b.y0, cap = o.tilt ? 0.1 : big > 7 ? 0.8 : 0.25, G = Math.min(T[2], Math.max(2.4, big - 0.4)), up = b.h - G - cap, fh = up > T[1] * 0.6 ? up / Math.max(1, Math.round(up / T[1])) : T[1], W = { base, fh, G, s: o.s, c: o.c, side: o.side, sc: o.sc, seed: Math.floor(k(4) * 255), front: b.y0 > 1 ? -1 : i, door: o.door, all: a > 900 || (us && a > 420) || (a > 120 && !!town && town.busy(x, z) >= 1), us, list: trims };
    const y0 = b.y0 > 1 ? base + b.y0 : floor; if (top - y0 > 0.3) { walls(S, r, y0, top, W); for (let q = 1; q < b.rings.length; q++) walls(S, b.rings[q], y0, top, { ...W, front: -1, all: false }, true); }
    const tilt = o.tilt && n === 4 && !b.parts && b.rings.length === 1 && a < 260; if (tilt) hip(S, r, top, o.roof, o.c, k(10), k(11) < 0.55 && !us ? L.kawara : L.shingle);
    else { const deck = near && big > 7 ? 0.7 : 0, yaw = yawOf(r), info = deckInfo(us, k, yaw, near || big < 7 ? 0 : 1), flat = (rings, y, d) => { S.wall(...info); S.top(fill(rings), y - d, o.roof, ROOF); S.wall(...EDGE); if (d) for (const q of rings) if (q === rings[0]) rim(S, q, y - d, y, o.c); };
      flat(b.rings, top, deck); if (near && us) cornice(S, r, W, top, b.low); let high1 = null; for (const p of b.parts || []) if (!p.hs) { const last = !high1 || p.h > high1.h ? p : high1; high1 = last; }
      for (const p of b.parts || []) if (!p.hs) { const y = base + p.h, end = p === high1; if (end && b.spire) spire(S, p.r, y, b.spire, k(17)); else flat([p.r], y, near && p.h - b.low > 2 ? 0.7 : 0); }
      const main = high1 && Math.abs(area(high1.r)) > 60 ? high1.r : r, open = main === r ? !b.parts : !b.spire; if (big > 9 && open) roofWork(S, put, main, main === r ? top - deck : base + high1.h - (near && high1.h - b.low > 2 ? 0.7 : 0), { b, a: Math.abs(area(main)), us, k, c: o.c, near, s: o.s }); }
    for (const p of b.parts || []) { walls(S, p.r, top - 0.1, base + (p.hs ? Math.min(...p.hs) : p.h), { ...W, front: -1, all: false }); if (p.hs) slope(S, p, base, W, o); }
    if ((near || town) && i >= 0 && b.y0 < 1) { const B = town ? town.busy(x, z) : 0, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], len = Math.hypot(dx, dz); shops.push({ x: (r[i * 2] + r[j * 2]) / 2, z: (r[i * 2 + 1] + r[j * 2 + 1]) / 2, y: 0.14, len, nx: dz / len, nz: -dx / len, h: b.low, a, G, fh, door: o.door, use: b.use, near: b.near, s: o.s, k, busy: B, ad: adOf(b, len, a, B, us, k) }); const f0 = shops[shops.length - 1]; if (f0.ad && near) adFrame(S, f0, base, yawOf([r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1]]));
      if (B >= 1) for (let q = 0; q < n; q++) { const e = (q + 1) % n, ex = r[e * 2] - r[q * 2], ez = r[e * 2 + 1] - r[q * 2 + 1], el = Math.hypot(ex, ez), mx = (r[q * 2] + r[e * 2]) / 2, mz = (r[q * 2 + 1] + r[e * 2 + 1]) / 2, nx = ez / el, nz = -ex / el; if (q === i || el < 6 || !town.street(mx + nx * 3, mz + nz * 3) || !openSide(town, b, r, q)) continue; shops.push({ x: mx, z: mz, y: 0.14, len: el, nx, nz, h: b.low, a, G, fh, door: o.door, use: b.use, near: 2, s: o.s, k: (v) => k(v + 300 * (q + 1)), busy: B, extra: 1 }); }
      if (near && us && o.s === 'tenement' && b.h > 11 && b.h < 26 && len > 5.5 && k(13) < 0.55) put('escape', (r[i * 2] + r[j * 2]) / 2, base + G + 0.2, (r[i * 2 + 1] + r[j * 2 + 1]) / 2, { n: Math.max(2, Math.round((b.h - G) / fh)), fl: fh, w: 3.4 }, Math.atan2(dz, -dx)); }
  }
}
/** ななめの屋根の面と、その下の壁 */
function slope(S, p, base, W, o) {
  const r = p.r, n = r.length / 2, lo = base + Math.min(...p.hs), f = fill([r]), ys = p.hs.map((h) => base + h), [a, b, c] = [f.i[0], f.i[2], f.i[1]]; if (a === undefined) return; const v = (i) => [r[i * 2], ys[i], r[i * 2 + 1]], A = v(a), B = v(b), C = v(c), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], t = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], N = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], d = Math.hypot(...N) || 1;
  S.top(f, ys, o.roof, L.metal, 1, N[0] / d, N[1] / d, N[2] / d); for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], len = Math.hypot(bx - ax, bz - az); if (len < 0.2 || Math.max(ys[i], ys[j]) - lo < 0.1) continue; S.quad([bx, lo, bz], [ax, lo, az], [ax, ys[i], az], [bx, ys[j], bz], (bz - az) / len, 0, -(bx - ax) / len, [[len, 0], [0, 0], [0, lo - ys[i]], [len, lo - ys[j]]], W.c, L.paint); }
}
export { STYLE_NAMES, chance };
