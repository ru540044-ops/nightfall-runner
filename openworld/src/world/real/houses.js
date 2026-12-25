// 本物の街の建物: 足もとの形から、壁・屋根・屋上の物を作る（純ロジック）。窓や店の表は、壁の情報を見て render/facade.js が描く
import { layerOf } from '../jp/layers.js';
import { frontOf, openSide } from './front.js';
import { area, fill, inRing, middle } from './poly.js';
import { TOWER, buildPylon } from './pylon.js';
import { DOOR, STYLES, STYLE_NAMES, look, styleOf } from './styles.js';

const L = Object.fromEntries(['concrete', 'stain', 'kawara', 'paint', 'gloss', 'metal', 'flat', 'shingle'].map((k) => [k, layerOf(k)])), EDGE = [0, 0, 0, 0];
/** 場所から決まる乱数 0..1（k = 何番目か） */
export const chance = (x, z, k) => { let h = Math.imul(Math.round(x * 8) + 7919 * k, 73856093) ^ Math.imul(Math.round(z * 8) + 104729 * k, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** 壁 1 周。r = 輪、y0..y1 = 高さ（見える座標）、W = { base 1 階の床, fh 階の高さ, s 種類, c 色, side, sc, seed, front 正面の辺, door, G 1 階の高さ, all どの面も正面 }、hole = 穴の内側 */
function walls(S, r, y0, y1, W, hole = false) {
  const n = r.length / 2, L0 = [], turn = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; L0.push(Math.hypot(r[j * 2] - r[i * 2], r[j * 2 + 1] - r[i * 2 + 1])); }
  const dir = (i) => { const a = (i + n) % n, j = (a + 1) % n; return [(r[j * 2] - r[a * 2]) / (L0[a] || 1), (r[j * 2 + 1] - r[a * 2 + 1]) / (L0[a] || 1)]; }; for (let i = 0; i < n; i++) { const a = dir(i - 1), b = dir(i); turn.push(a[0] * b[0] + a[1] * b[1]); }
  const f = W.front >= 0 && W.front < n ? dir(W.front) : null, floors = Math.max(0, Math.min(250, Math.round((y1 - W.base - W.G) / W.fh - 0.12))); let run = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, len = L0[i]; if (len < 0.05) continue; const [dx, dz] = dir(i), ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], sg = hole ? -1 : 1, nx = dz * sg, nz = -dx * sg, along = f ? Math.abs(dx * f[0] + dz * f[1]) : 1, sideways = !!W.side && !!f && along < 0.6, name = sideways ? W.side : W.s, T = STYLES[name];
    const bend = len < T[0] * 1.6 && (turn[i] > 0.86 || turn[j] > 0.86), bays = Math.max(1, Math.round(len / T[0])), show = i === W.front || (W.all && along > -1 && len > 5); let u0 = 0, u1 = bays; if (bend) { if (turn[i] <= 0.86) run = 0; u0 = run / T[0]; run += len; u1 = run / T[0]; }
    const plain = !bend && len < T[0] * 0.55, door = hole ? DOOR.wall : show ? W.door : W.door === DOOR.shutter ? DOOR.shutter : DOOR.wall; S.wall(plain ? 0 : floors, W.seed, plain ? 0 : door, Math.min(255, Math.round((W.G / W.fh) * 32)));
    const v0 = (y0 - W.base - W.G) / W.fh, v1 = (y1 - W.base - W.G) / W.fh, c = sideways && W.sc !== undefined ? W.sc : W.c, l = styleOf(name), a = hole ? [ax, az, u0, bx, bz, u1] : [bx, bz, u1, ax, az, u0];
    const p = S.vert(a[0], y0, a[1], nx, 0, nz, a[2], v0, c, l), q = S.vert(a[3], y0, a[4], nx, 0, nz, a[5], v0, c, l), s = S.vert(a[3], y1, a[4], nx, 0, nz, a[5], v1, c, l), t = S.vert(a[0], y1, a[1], nx, 0, nz, a[2], v1, c, l); S.tri(p, q, s).tri(p, s, t);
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
/** 屋上の物: 階段室・室外機・水のタンク */
function gear(S, put, r, y, a, b, us, k, x, z) {
  const yaw = Math.atan2(r[2] - r[0], r[3] - r[1]), R = Math.sqrt(a), c = us ? 0x8f8b84 : 0xc4c6c2; if (!inRing(r, x, z)) return; const ok = (u, v) => inRing(r, u, v) && [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([p, q]) => inRing(r, u + p, v + q));
  if (us && b.h > 17 && b.h < 80 && k(5) < 0.5 && ok(x, z)) { put('tank', x, y, z, { r: 1.5 + k(6) * 0.6, h: 2.8 + k(7), leg: 2.4 + k(8) * 2 }, k(9) * 6); return; }
  if (a > 60) S.box(x, y, z, Math.min(6, R * 0.32), 2.7, Math.min(4.4, R * 0.24), yaw, c, L.concrete); const n = Math.min(9, Math.floor(a / 90)); for (let i = 0; i < n; i++) { const t = 6.283 * k(20 + i), d = R * (0.2 + 0.24 * k(40 + i)), u = x + Math.sin(t) * d, v = z + Math.cos(t) * d; if (ok(u, v)) S.box(u, y, v, 1.1 + k(60 + i) * 2.4, 1 + k(80 + i) * 1, 1 + k(70 + i), yaw, i % 3 ? 0xb9bcbc : 0x8d9296, L.gloss); }
}
/** list = 建物、us = アメリカ、high(x, z) = 地面の高さ、near = 近くの細かい物も作る。put(形, x, y, z, 大きさ, 向き) = 形の表の物を置く、shops = 店の表の場所を書きためる、town = { busy(x, z) にぎやかさ, street(x, z) 道か歩道か, block(x, z) 建物の中か } */
export function buildHouses(S, list, us, high, near, put, shops = [], town = null) {
  for (const b of list) {
    if (b.use === TOWER) { buildPylon(S, b, us, high); continue; }
    const r = b.rings[0], a = Math.abs(area(r)), [x, z] = middle(r); if (r.length < 6 || (!near && (a < 14 || b.h - b.y0 < 2.4))) continue; const k = (i) => chance(x, z, i), o = look(us, b, a, [k(1), k(2), k(3)]), T = STYLES[o.s], n = r.length / 2, i0 = b.front >= 0 && b.front < n ? b.front : -1, i = town && i0 >= 0 && b.y0 < 1 ? frontOf(town, b, r, i0) : i0, j = i < 0 ? 0 : (i + 1) % n;
    const base = i < 0 ? high(x, z) + 0.12 : high((r[i * 2] + r[j * 2]) / 2, (r[i * 2 + 1] + r[j * 2 + 1]) / 2) + 0.14; let floor = 1e9; for (let q = 0; q < r.length; q += 2) floor = Math.min(floor, high(r[q], r[q + 1])); floor -= 0.7;
    const top = base + b.low, big = b.h - b.y0, cap = o.tilt ? 0.1 : big > 7 ? 0.8 : 0.25, G = Math.min(T[2], Math.max(2.4, big - 0.4)), up = b.h - G - cap, fh = up > T[1] * 0.6 ? up / Math.max(1, Math.round(up / T[1])) : T[1], W = { base, fh, G, s: o.s, c: o.c, side: o.side, sc: o.sc, seed: Math.floor(k(4) * 255), front: b.y0 > 1 ? -1 : i, door: o.door, all: a > 900 || (us && a > 420) };
    const y0 = b.y0 > 1 ? base + b.y0 : floor; if (top - y0 > 0.3) { walls(S, r, y0, top, W); for (let q = 1; q < b.rings.length; q++) walls(S, b.rings[q], y0, top, { ...W, front: -1, all: false }, true); }
    const tilt = o.tilt && n === 4 && !b.parts && b.rings.length === 1 && a < 260; if (tilt) hip(S, r, top, o.roof, o.c, k(10), k(11) < 0.55 && !us ? L.kawara : L.shingle);
    else { const deck = near && big > 7 && !b.parts ? 0.7 : 0; S.top(fill(b.rings), top - deck, o.roof, k(12) < 0.4 ? L.stain : L.concrete); if (deck) { for (const q of b.rings) if (q === r) rim(S, q, top - deck, top, o.c); } if (near && big > 11 && a > 45) gear(S, put, r, top - deck, a, b, us, k, x, z); }
    for (const p of b.parts || []) { walls(S, p.r, top - 0.1, base + (p.hs ? Math.min(...p.hs) : p.h), { ...W, front: -1, all: false }); if (p.hs) slope(S, p, base, W, o); else S.top(fill([p.r]), base + p.h, o.roof, L.concrete); }
    if ((near || town) && i >= 0 && b.y0 < 1) { const B = town ? town.busy(x, z) : 0, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], len = Math.hypot(dx, dz); shops.push({ x: (r[i * 2] + r[j * 2]) / 2, z: (r[i * 2 + 1] + r[j * 2 + 1]) / 2, y: 0.14, len, nx: dz / len, nz: -dx / len, h: b.low, a, G, fh, door: o.door, use: b.use, near: b.near, s: o.s, k, busy: B });
      if (B >= 1) for (let q = 0; q < n; q++) { const e = (q + 1) % n, ex = r[e * 2] - r[q * 2], ez = r[e * 2 + 1] - r[q * 2 + 1], el = Math.hypot(ex, ez), mx = (r[q * 2] + r[e * 2]) / 2, mz = (r[q * 2 + 1] + r[e * 2 + 1]) / 2, nx = ez / el, nz = -ex / el; if (q === i || el < 6 || !town.street(mx + nx * 3, mz + nz * 3) || !openSide(town, b, r, q)) continue; shops.push({ x: mx, z: mz, y: 0.14, len: el, nx, nz, h: b.low, a, G, fh, door: o.door, use: b.use, near: 2, s: o.s, k: (v) => k(v + 300 * (q + 1)), busy: B, extra: 1 }); }
      if (near && us && o.s === 'tenement' && b.h > 11 && b.h < 26 && len > 5.5 && k(13) < 0.55) put('escape', (r[i * 2] + r[j * 2]) / 2, base + G + 0.2, (r[i * 2 + 1] + r[j * 2 + 1]) / 2, { n: Math.max(2, Math.round((b.h - G) / fh)), fl: fh, w: 3.4 }, Math.atan2(dz, -dx)); }
  }
}
/** ななめの屋根の面と、その下の壁 */
function slope(S, p, base, W, o) {
  const r = p.r, n = r.length / 2, lo = base + Math.min(...p.hs), f = fill([r]), ys = p.hs.map((h) => base + h), [a, b, c] = [f.i[0], f.i[2], f.i[1]]; if (a === undefined) return; const v = (i) => [r[i * 2], ys[i], r[i * 2 + 1]], A = v(a), B = v(b), C = v(c), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], t = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], N = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], d = Math.hypot(...N) || 1;
  S.top(f, ys, o.roof, L.metal, 1, N[0] / d, N[1] / d, N[2] / d); for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], len = Math.hypot(bx - ax, bz - az); if (len < 0.2 || Math.max(ys[i], ys[j]) - lo < 0.1) continue; S.quad([bx, lo, bz], [ax, lo, az], [ax, ys[i], az], [bx, ys[j], bz], (bz - az) / len, 0, -(bx - ax) / len, [[len, 0], [0, 0], [0, lo - ys[i]], [len, lo - ys[j]]], W.c, L.paint); }
}
export { STYLE_NAMES };
