// 本物の街の駅のホームの形（純ロジック。Worker の中で動く）: 床・点字ブロック・壁・屋根・柱・階段・ベンチ・看板の板。場所は platform.js
import { layerOf } from '../jp/layers.js';
import { VEND_COLOR } from '../jp/vend.js';
import { chance } from './dice.js';
import { EDGE, EVERY, RISE, STAIR, boardsOf, spot, thingAt } from './platform.js';

const L = Object.fromEntries(['pave', 'concrete', 'metal', 'flat', 'gloss', 'lamp', 'ita', 'tile', 'granite', 'siding'].map((k) => [k, layerOf(k)]));
const JP = { floor: 0xb1aea6, front: 0xc4c1b8, edge: 0xcfccc3, slab: 0xb4b1a8, roof: 0x7d888d, under: 0xe2e4e1, post: 0xd3d7d6, wall: 0xe4e0d4, low: 0xb9b4a6, top: L.pave }, US = { floor: 0x8d7a60, front: 0x59605a, edge: 0x7a6a54, slab: 0x4e5a50, roof: 0x59665c, under: 0x8a968c, post: 0x35523f, wall: 0x9fb0a2, low: 0x3d5a49, top: L.ita }, GROUND = { floor: 0xa9a59b, front: 0xb0aca2, edge: 0xbdb9ae, slab: 0xa8a499, top: L.concrete };
/** 屋根のある切れか。アメリカの高架は、まん中だけ */
export const roofed = (P, j) => { const n = P.n - 1; if (/荒川線|Light Rail/.test(P.route)) return Math.abs(j + 0.5 - n / 2) < 1.6; return P.us ? Math.abs(j + 0.5 - n / 2) < n * 0.3 : j > 0 && j < n - 1; };

/** S = 書きためる入れ物（shell）、env = { put, high, kind, light, marks, arts, rails(x, z, y) 線路が下を通るか } */
export function buildPlatform(S, P, j, env) {
  const { put, high, kind, light, marks, arts } = env, us = P.us, p = P.pts[j], q = P.pts[j + 1], side = P.side, len = Math.hypot(q.x - p.x, q.z - p.z), A = spot(P, j * EVERY, 0), B = spot(P, (j + 1) * EVERY - 1e-3, 0), M = spot(P, (j + 0.5) * EVERY, 0), gA = A.y - RISE - high(A.x, A.z), up = M.y - RISE - high(M.x, M.z) > 2.6, C = us ? (up ? US : { ...US, ...GROUND }) : JP, a0 = j * EVERY, isle = p.isle && q.isle, roof = roofed(P, j), hole = j === P.stair; void gA;
  /** 切れの中の点: t = 0..1、d = ふちから m（w = 1 なら奥のふちから）、y = 床から */
  const at = (t, d, y, w = 0) => { const W = A.w + (B.w - A.w) * t, dd = d + (w ? W : 0), e = (EDGE + dd) * side, ux = p.ux + (q.ux - p.ux) * t, uz = p.uz + (q.uz - p.uz) * t; return [p.x + (q.x - p.x) * t - uz * e, A.y + (B.y - A.y) * t + (dd > 0 ? (p.b + (q.b - p.b) * t) * Math.min(1.1, dd / W) : 0) + y, p.z + (q.z - p.z) * t + ux * e]; };
  /** 4 点の面。表 = (nx, ny, nz) の側 */
  const face = (a, b, c, d, nx, ny, nz, uv, col, l, k = 1) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], f = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz; return f > 0 ? S.quad(a, b, c, d, nx, ny, nz, uv, col, l, k) : S.quad(a, d, c, b, nx, ny, nz, [uv[0], uv[3], uv[2], uv[1]], col, l, k); };
  const out = [-M.uz * side, M.ux * side];   // ホームの奥の向き
  /** 上か下を向いた帯 */
  const strip = (d0, d1, y, col, l, w0 = 0, w1 = 0, dn = 1, t0 = 0, t1 = 1, k = 1) => face(at(t0, d0, y, w0), at(t1, d0, y, w0), at(t1, d1, y, w1), at(t0, d1, y, w1), 0, dn, 0, [[a0 + t0 * len, d0], [a0 + t1 * len, d0], [a0 + t1 * len, d1 + (w1 ? 4 : 0)], [a0 + t0 * len, d1 + (w1 ? 4 : 0)]], col, l, k);
  /** 線路にそった、たての面。s = 1 で奥向き・-1 で線路向き */
  const wall = (d, y0, y1, s, col, l, w = 0, k = 1, yb = null) => face(at(0, d, yb ? yb[0] : y0, w), at(1, d, yb ? yb[1] : y0, w), at(1, d, y1, w), at(0, d, y1, w), out[0] * s, 0, out[1] * s, [[a0, -y0], [a0 + len, -y0], [a0 + len, -y1], [a0, -y1]], col, l, k);
  const yaw = Math.atan2(M.ux, M.uz), box = (t, d, y, w, h, dp, col, l, back = 0, k = 1) => { const c = at(t, d, y, back); S.box(c[0], c[1], c[2], w, h, dp, yaw, col, l, k); };   // w = 線路に直角の向き、dp = 線路の向き

  // 床: ふち・白い線・黄色い点字ブロック・奥
  const Y = 0xe6b422, W = 0xf0efe8; if (us) { strip(0, 0.62, 0, Y, L.tile); strip(0.62, hole ? -STAIR.back - STAIR.wide : 0, 0, C.floor, C.top, 0, 1); } else { strip(0, 0.74, 0, C.edge, L.pave); strip(0.74, 0.82, 0, W, L.flat); strip(0.82, 1.14, 0, Y, L.tile); strip(1.14, hole ? -STAIR.back - STAIR.wide : 0, 0, C.floor, C.top, 0, 1); }
  if (hole) { const b = STAIR.back, t0 = STAIR.from / len, t1 = (STAIR.from + STAIR.len) / len; strip(-b, 0, 0, C.floor, C.top, 1, 1); strip(-b - STAIR.wide, -b, 0, C.floor, C.top, 1, 1, 1, 0, t0); strip(-b - STAIR.wide, -b, 0, C.floor, C.top, 1, 1, 1, t1, 1); stairs(t0, t1, b); }
  if (isle) strip(0, 0.26, -0.012, C.floor, C.top, 1, 1);   // となりの半分との、すき間をふさぐ
  // 線路の側の面・下
  wall(0, -RISE - 0.12, 0, -1, C.front, us && up ? L.metal : L.concrete); if (!us || !up) strip(-0.02, 0.0, 0.004, C.edge, L.concrete);
  const deep = 1.75; if (up) { strip(0.02, 0, -deep, C.slab, us ? L.metal : L.concrete, 0, 1, -1, 0, 1, 0.75); if (!isle) wall(0, -deep, 0, 1, C.slab, us ? L.metal : L.concrete, 1); if (j % 2 === 0) { const c = at(0.5, -A.w * 0.45, 0, 1), g = high(c[0], c[2]), h = M.y - deep - g; if (h > 0.6 && kind(c[0], c[2]) !== 1 && !env.rails(c[0], c[2], M.y - deep)) S.box(c[0], g - 2, c[2], us ? 0.5 : 0.9, h + 2, us ? 0.5 : 0.9, yaw, us ? 0x4e5a50 : 0xb0ada4, us ? L.metal : L.concrete); } }
  else if (!isle) { const lo = (t) => { const c = at(t, 0, 0, 1); return high(c[0], c[2]) - c[1] - 0.6; }; wall(0, Math.min(lo(0), lo(1)), 0, 1, C.slab, L.concrete, 1, 0.92, [Math.min(-0.3, lo(0)), Math.min(-0.3, lo(1))]); }
  // 奥の壁: 日本は腰の高さの壁と窓、アメリカは風よけの板
  if (!isle) { const h = us ? 2.3 : 1.9, solid = us ? roof : true; if (solid) { wall(-0.06, 0, 1.05, -1, C.low, us ? L.siding : L.tile, 1); wall(-0.06, 1.05, h, -1, C.wall, us ? L.gloss : L.siding, 1); wall(0, 0, h, 1, C.wall, us ? L.siding : L.siding, 1, 0.94); strip(-0.06, 0, h, C.low, L.flat, 1, 1); } else { for (const y of [0.55, 1.08]) { wall(-0.06, y, y + 0.07, -1, C.post, L.gloss, 1); wall(-0.02, y, y + 0.07, 1, C.post, L.gloss, 1); } for (const t of [0.02, 0.35, 0.68]) box(t, -0.05, 0, 0.06, 1.12, 0.06, C.post, L.gloss, 1); } }
  if (j === 0 || j === P.n - 2) { const t = j ? 0.985 : 0.015, c = at(t, A.w / 2 + 0.1, 0); for (const y of [0.55, 1.05]) S.box(c[0], c[1] + y, c[2], A.w - 0.3, 0.07, 0.06, yaw, C.post, L.gloss); for (const d of [0.3, A.w - 0.15]) box(t, d, 0, 0.07, 1.12, 0.07, C.post, L.gloss); }
  // 屋根・柱・灯り
  if (roof) {
    const y0 = us ? 3.25 : 3.42, y1 = us ? 3.05 : 3.2, over = isle ? 0 : 0.4, line = us ? C.post : P.color; const sheet = (dn, y, col, l, k) => face(at(0, 0.12, y0 + y), at(1, 0.12, y0 + y), at(1, over, y1 + y, 1), at(0, over, y1 + y, 1), 0, dn, 0, [[a0, 0], [a0 + len, 0], [a0 + len, 5], [a0, 5]], col, l, k); sheet(1, 0.12, C.roof, L.metal, 1); sheet(-1, 0, C.under, us ? L.metal : L.gloss, 0.92);
    wall(0.12, y0 - 0.12, y0 + 0.2, -1, line, L.gloss); if (!isle) wall(over, y1 - 0.08, y1 + 0.16, 1, C.roof, L.gloss, 1); const post = us ? 0.24 : 0.2; box(0.5, -0.42, 0, post, y1 + 0.05, post, C.post, us ? L.metal : L.gloss, 1); const e = Math.max(0.6, A.w - 0.8); box(0.5, e / 2 + 0.3, y1 - 0.24, e, 0.22, 0.12, C.post, us ? L.metal : L.gloss);
    for (const t of len > 6 ? [0.25, 0.75] : [0.5]) { const d = Math.min(1.7, A.w * 0.5), w = 0.09, h = 1.25 / len, y = y0 - 0.16; face(at(t - h, d - w, y), at(t + h, d - w, y), at(t + h, d + w, y), at(t - h, d + w, y), 0, -1, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], us ? 0xffe2b4 : 0xf4f8ff, L.lamp); box(t, d, y, 0.24, 0.06, 2.6, C.under, L.gloss); }
    { const c = at(0.5, Math.min(2, A.w * 0.5), 0); light(c[0], c[2], us ? [1, 0.84, 0.6] : [0.94, 0.97, 1], 1.15, 10); }
  } else if (j % 3 === 1) { box(0.5, -0.35, 0, 0.12, 4.2, 0.12, C.post, L.gloss, 1); box(0.5, -0.75, 4.15, 0.9, 0.08, 0.2, us ? 0xffe2b4 : 0xf4f8ff, L.lamp, 1); const c = at(0.5, 1.4, 0); light(c[0], c[2], us ? [1, 0.84, 0.6] : [0.94, 0.97, 1], 0.7, 10); }
  // 置く物
  const t = thingAt(P, j), back = isle ? -0.85 : -0.6, K = (n) => chance(P.i * 7.3 + j, P.s0, n), floor = (c) => c[1] - high(c[0], c[2]);
  if (t === 'bench') { const w = us ? 0x8a6238 : [0x2f6fae, 0x3f8a5a, 0xc8642a, 0x5a646a][P.i % 4]; box(0.5, back, 0.4, 0.44, 0.07, 2.3, w, us ? L.ita : L.gloss, 1); box(0.5, back + 0.24, 0.5, 0.06, 0.42, 2.3, w, us ? L.ita : L.gloss, 1); for (const s of [0.4, 0.6]) box(s, back, 0, 0.36, 0.42, 0.07, 0x4a4f52, L.gloss, 1); }
  else if (t === 'vend') { const g = Math.atan2(-out[0], -out[1]); for (const [s, n] of [[0.42, 1], [0.56, 2]]) { const c = at(s, back + 0.05, 0, 1), k = Math.floor(K(n) * 4), o = { c: VEND_COLOR[k], k }; put('vend', c[0], c[1], c[2], o, g); marks.push({ t: 'mesh', kind: 'vend', x: c[0], y: floor(c), z: c[2], yaw: g, o }); } box(0.7, back, 0, 0.42, 0.82, 0.5, 0x9aa2a6, L.gloss, 1); }
  for (const b of env.boards) if (b.j === j) { const h = b.h + 0.1, w = b.w + 0.1, foot = at(0.5, -0.5, 0, 1)[1]; if (b.t === 'name') { S.box(b.x + out[0] * 0.05, b.y - h / 2, b.z + out[1] * 0.05, w, h, 0.07, b.yaw, us ? 0x15181a : 0xf4f4f0, L.gloss); if (isle || us) for (const s of [-1, 1]) S.box(b.x + M.ux * s * (w / 2 - 0.12), foot, b.z + M.uz * s * (w / 2 - 0.12), 0.07, b.y - foot, 0.07, yaw, us ? 0x35523f : 0x8d9599, L.gloss); } else { S.box(b.x, b.y - h / 2, b.z, w, h, 0.2, b.yaw, 0x14171a, L.gloss); for (const s of [-0.6, 0.6]) S.box(b.x + out[0] * s, b.y + h / 2, b.z + out[1] * s, 0.05, 0.4, 0.05, yaw, 0x8d9599, L.gloss); } }
  if (!isle && !t && !hole && roof && arts) { const c = at(0.5, -0.075, 1.35, 1), y = c[1] - high(c[0], c[2]); arts.push(['w' + Math.floor(K(5) * (us ? 8 : 4)), c[0], y, c[2], 1.15, 1.15, Math.atan2(-out[0], -out[1])]); }

  /** 下の改札へ降りる階段と、まわりのさく */
  function stairs(t0, t1, b) {
    const n = 12, drop = 3.1, tt = (k) => t0 + (t1 - t0) * k, i = -b - STAIR.wide, o = -b, c = us ? 0x6f7a70 : 0xb8b6ae; for (let k = 0; k < n; k++) { const y = (-drop * (k + 1)) / n, y0 = (-drop * k) / n, u = tt(k / n), v = tt((k + 1) / n); strip(i, o, y, c, L.concrete, 1, 1, 1, u, v, 1 - k * 0.055); face(at(u, i, y, 1), at(u, o, y, 1), at(u, o, y0, 1), at(u, i, y0, 1), M.ux, 0, M.uz, [[0, 0], [1.5, 0], [1.5, 0.3], [0, 0.3]], k ? c : Y, L.concrete, 0.8 - k * 0.05); }
    const tall = (d, s, col) => face(at(t0, d, -drop, 1), at(t1, d, -drop, 1), at(t1, d, 0, 1), at(t0, d, 0, 1), out[0] * s, 0, out[1] * s, [[0, drop], [5.4, drop], [5.4, 0], [0, 0]], col, L.tile, 0.7); tall(i, 1, C.wall ?? 0xe4e0d4); tall(o, -1, C.wall ?? 0xe4e0d4); face(at(t1, i, -drop, 1), at(t1, o, -drop, 1), at(t1, o, 0, 1), at(t1, i, 0, 1), -M.ux, 0, -M.uz, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x0c0e10, L.flat);
    const rail = (d, s) => { for (const g of [s, -s]) face(at(t0, d + g * 0.03, 0, 1), at(t1, d + g * 0.03, 0, 1), at(t1, d + g * 0.03, 1.08, 1), at(t0, d + g * 0.03, 1.08, 1), out[0] * g, 0, out[1] * g, [[0, 0], [5.4, 0], [5.4, 1], [0, 1]], us ? 0x3d5a49 : 0xc9d2d4, L.gloss); face(at(t0, d - 0.04, 1.09, 1), at(t1, d - 0.04, 1.09, 1), at(t1, d + 0.04, 1.09, 1), at(t0, d + 0.04, 1.09, 1), 0, 1, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x9aa2a6, L.gloss); }; rail(i, -1); rail(o, 1); const m = at(t1, -b - STAIR.wide / 2, 0, 1); S.box(m[0], m[1], m[2], STAIR.wide, 1.08, 0.06, yaw, us ? 0x3d5a49 : 0xc9d2d4, L.gloss);
    if (roof) { const s = at(t0, -b - STAIR.wide / 2, 2.28, 1); S.box(s[0], s[1], s[2], STAIR.wide + 0.3, 0.42, 0.1, yaw, us ? 0x15181a : 0xe8b820, L.gloss); }
  }
}
/** 建物をくりぬいた所の、角を支える柱 */
export function buildLegs(S, b, base) { const [y0, y1] = b.legs, r = b.rings[0], n = r.length / 2; let last = null; for (let i = 0; i < n; i++) { const x = r[i * 2], z = r[i * 2 + 1]; if (last && Math.hypot(x - last[0], z - last[1]) < 7) continue; last = [x, z]; S.box(x, base + y0 - 1, z, 0.7, y1 - y0 + 1, 0.7, 0, 0xb4b1a8, L.concrete); } }

/** 当たり判定の形: 床・奥の壁・階段のまわり・柱 */
export function platformForms(P, j) {
  const out = [], a = j * EVERY, A = spot(P, a, 0), B = spot(P, a + EVERY - 1e-3, 0), isle = A.isle, len = Math.hypot(B.x - A.x, B.z - A.z) || 1, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len, k = (B.y - A.y) / len, nx = -A.uz * P.side, nz = A.ux * P.side, tilt = (P.pts[j].b + P.pts[j + 1].b) / (A.w + B.w), S = { sx: ux * k + nx * tilt, sz: uz * k + nz * tilt, ox: A.x, oz: A.z }, hole = j === P.stair, w = (t) => A.w + (B.w - A.w) * t, at = (t, d, b = 0) => { const o = spot(P, a + t * EVERY, d + (b ? w(t) : 0)); return [o.x, o.z]; };
  const slab = (d0, d1, b0, b1, y, th, t0 = 0, t1 = 1) => out.push({ rings: [[...at(t0, d0, b0), ...at(t0, d1, b1), ...at(t1, d1, b1), ...at(t1, d0, b0)]], y0: A.y + y, y1: A.y + y, thick: th, ...S });
  slab(0, isle ? 0.3 : 0, 0, 1, 0, RISE + 0.1, -0.03, 1.03); /* 切れ目と、となりの半分とのすき間に落ちないように、少し重ねる */ const us = P.us, wallH = !isle && (!us || roofed(P, j)) ? (us ? 2.3 : 1.9) : 1.15; if (!isle) slab(-0.1, 0.1, 1, 1, wallH, wallH + 1); if (hole) { const t0 = STAIR.from / EVERY, t1 = (STAIR.from + STAIR.len) / EVERY; slab(-STAIR.back - STAIR.wide, -STAIR.back, 1, 1, 1.1, 1.2, t0 + 0.05, t1); }
  if (j === 0) slab(0.1, 0, 0, 1, 1.15, 1.6, 0, 0.02); if (j === P.n - 2) slab(0.1, 0, 0, 1, 1.15, 1.6, 0.98, 1); return out;
}
/** 建物を、ホームと電車の通る高さだけ開ける。segs = その近くのホームの切れ [{ P, j }] */
export function openHouses(list, segs, high, inside) {
  if (!segs.length) return list; const pts = segs.flatMap(({ P, j }) => [0.1, 0.5, 0.9].flatMap((t) => { const o = spot(P, (j + t) * EVERY, 0), e = spot(P, (j + t) * EVERY, o.w * 0.6), c = spot(P, (j + t) * EVERY, -EDGE); return [[o.x, o.z, o.y], [e.x, e.z, o.y], [c.x, c.z, o.y]]; }));
  return list.flatMap((b) => {
    const r = b.rings[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); } let y = -1e9, lo = 1e9; const base = high((x0 + x1) / 2, (z0 + z1) / 2) + 0.12; for (const p of pts) if (p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1 && inside(b.rings, p[0], p[1])) { const h = p[2] - base; if (h - RISE - 0.8 > b.h || h + 4.2 < (b.y0 > 1 ? b.y0 : -99)) continue; y = Math.max(y, h); lo = Math.min(lo, h); } if (y < -1e8) return [b];
    const c0 = lo - RISE - 1.6, c1 = y + 4.4, o = []; if (c0 > 3.4 && b.y0 < c0 - 2) o.push({ ...b, h: Math.min(b.h, c0), low: Math.min(b.low, c0), parts: (b.parts || []).filter((p) => p.h <= c0) }); if (b.low > c1 + 2.6) o.push({ ...b, y0: Math.max(b.y0, c1), front: -1, legs: [Math.max(b.y0 > 1 ? b.y0 : 0, c0 > 3.4 ? c0 : 0), c1] }); return o;
  });
}
