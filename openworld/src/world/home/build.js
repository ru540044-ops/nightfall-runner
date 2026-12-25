// 間取り（plans.js）→ 形・当たり判定・灯り・窓。角と家具の足元は暗くして、本物の部屋のように見せる（純ロジック）
import { createMesher } from '../jp/mesh.js';
import { layerOf } from '../jp/layers.js';
import { seeded } from '../jp/city-parts.js';
import { pack } from '../chunk.js';
import { APARTS } from '../air/parts.js';
import { FIX } from '../shop/fixtures.js';
import { BANKFIX } from '../corner/bank.js';
import { CORNER } from '../corner/fixtures.js';
import { BATH } from '../ryokan/bath.js';
import { RYOKAN } from '../ryokan/fixtures.js';
import { FUNKIT } from '../fun/parts.js';
import { FUNKIT2 } from '../fun/parts2.js';
import { FUNKIT3 } from '../fun/parts3.js';
import { RAIDKIT } from '../raid/parts.js';
import { CIVICKIT } from '../civic/parts.js';
import { STATIONKIT } from '../station/parts.js';
import { FURN } from './furniture.js';
import { createKit } from './kit.js';
import { PLANS, TONES } from './plans.js';

const TH = 0.14, L = (n) => layerOf(n), sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, DOOR = 2.06;
/** 間取りを 180 度回す（窓を反対の向きにする） */
export function turnPlan(P) {
  const { w, d } = P, T = Math.PI, cut = (len) => (o) => (Array.isArray(o) ? [o[0], len - o[1], ...o.slice(2)] : o);
  return { ...P, turn: 0, door: [w - P.door[0], d - P.door[1], P.door[2] + T], floors: P.floors.map(([a, b, c, e, ...r]) => [w - b, w - a, d - e, d - c, ...r]), walls: P.walls.map(([a, b, c, e, ...r]) => [w - c, d - e, w - a, d - b, ...r.map(cut(b === e ? c - a : e - b))]), items: P.items.map(([n, x, z, y, ...r]) => [n, w - x, d - z, y + T, ...r]), spots: P.spots.map(([a, x, z]) => [a, w - x, d - z]), bulbs: P.bulbs.map(([x, y, z, ...r]) => [w - x, y, d - z, ...r]) };
}
/** 使う間取り */
export const planOf = (id) => (PLANS[id].turn ? turnPlan(PLANS[id]) : PLANS[id]);
/** id = 家、at = [x, y, z]（間取りの左上の角の、世界での位置）、tone = 模様替えの番号 */
export function buildHome(id, at, tone = 0) { const P = planOf(id), T = { ...P.tone, ...(TONES[tone]?.[1] || {}) }; if (tone && P.tone.wl !== 'paint') T.wl = 'cloth'; return buildRoom(P, T, at, id); }
const ALL = { ...FURN, ...FIX, ...CORNER, ...BANKFIX, ...APARTS, ...RYOKAN, ...BATH, ...FUNKIT, ...FUNKIT2, ...FUNKIT3, ...RAIDKIT, ...CIVICKIT, ...STATIONKIT };
/** P = 間取り、T = 色。家・店・機内で使う */
export function buildRoom(P, T, at, id = 'room') {
  const [X, Y, Z] = at, M = createMesher(X, Z), rnd = seeded(id.charCodeAt(0) * 91 + id.charCodeAt(2) * 7 + 3), solids = [], feet = [], wins = [], sides = {}, segs = [], arts = [];
  const solid = (x0, x1, y0, y1, z0, z1) => solids.push((x0 + x1) / 2 + X, (y0 + y1) / 2 + Y, (z0 + z1) / 2 + Z, x1 - x0, y1 - y0, z1 - z0), at0 = () => M.at(X, Y, Z, 0);
  for (const [name, x, z, yaw, o = {}, y = 0] of P.items) { M.at(X + x, Y + y, Z + z, yaw); const K = createKit(M, M, T, rnd), sy = Math.sin(yaw), cy = Math.cos(yaw); K.art = (q, ax, ay, az, aw, ah, turn = 0, flat = 0) => { arts.push([q, X + x + ax * cy + az * sy, Y + y + ay, Z + z - ax * sy + az * cy, aw, ah, yaw + turn, flat]); return K; }; const [w, d, h] = ALL[name](K, o); if (!w) continue; const odd = Math.abs(Math.sin(yaw)) > 0.5, a = (odd ? d : w) / 2, b = (odd ? w : d) / 2; feet.push([x - a, x + a, z - b, z + b]); solid(x - a, x + a, y, y + h, z - b, z + b); }
  for (const [x0, z0, x1, z1, ...rest] of P.walls) {
    const own = rest.find((q) => !Array.isArray(q)), op = rest.filter(Array.isArray).sort((a, b) => a[1] - b[1]), along = z0 === z1, len = along ? x1 - x0 : z1 - z0, out = along ? z0 === 0 || z0 === P.d : x0 === 0 || x0 === P.w, c = own?.c ?? T.wall, l = L(own?.l ?? T.wl), t = out ? TH * 1.4 : TH; at0(); let p = out ? -t / 2 : 0; const cuts = [], glassy = (k) => k === 'w' || (P.shop && out);
    const slab = (a, b, y0, y1) => { if (out && y1 === P.h) y1 = P.h + 0.2; if (b - a < 0.01 || y1 - y0 < 0.01) return; const m = (a + b) / 2, k = [0.8 + (0.2 * y0) / P.h, 0.8 + (0.2 * Math.min(y1, P.h)) / P.h]; if (along) M.box(x0 + m, (y0 + y1) / 2, z0, b - a, y1 - y0, t, c, l, null, k); else M.box(x0, (y0 + y1) / 2, z0 + m, t, y1 - y0, b - a, c, l, null, k); if (along) solid(x0 + a, x0 + b, y0, y1, z0 - t / 2, z0 + t / 2); else solid(x0 - t / 2, x0 + t / 2, y0, y1, z0 + a, z0 + b); };
    const bar = (a, y0, y1, w, c1, lay = 'oak', dp = t + 0.05) => { const e = [a, (y0 + y1) / 2]; if (along) M.box(x0 + e[0], e[1], z0, w, y1 - y0, dp, c1, L(lay)); else M.box(x0, e[1], z0 + e[0], dp, y1 - y0, w, c1, L(lay)); };
    for (const [kind, m, w, y0 = 0, y1 = DOOR] of op) {
      const a = m - w / 2, b = m + w / 2;
      // 'o' = 露天風呂の、ガラスの無い大きな開き口（低いへいの上は、外の景色）
      if (kind === 'o') { slab(a, b, 0, y0); p = b; cuts.push([a, b, kind]); const side = along ? (z0 === 0 ? 'N' : 'S') : x0 === 0 ? 'W' : 'E'; wins.push({ side, x: X + (along ? x0 + m : x0), y: Y + (y0 + P.h) / 2, z: Z + (along ? z0 : z0 + m), nx: along ? 0 : x0 === 0 ? 1 : -1, nz: along ? (z0 === 0 ? 1 : -1) : 0, w, h: P.h - y0, oval: -1 }); if (along) solid(x0 + a, x0 + b, y0, P.h, z0 - 0.03, z0 + 0.03); else solid(x0 - 0.03, x0 + 0.03, y0, P.h, z0 + a, z0 + b); continue; }
      slab(p, a, 0, P.h); if (kind === 'w') slab(a, b, 0, y0); slab(a, b, y1, P.h); p = b; cuts.push([a, b, kind]); const f = P.shop ? T.metal ?? T.dark : kind === 'w' && T.wall !== 0x9a5a48 ? 0xf2f0ea : T.wood; bar(a + 0.02, y0, y1, 0.05, f); bar(b - 0.02, y0, y1, 0.05, f); bar(m, y1 - 0.05, y1, w, f);
      if (glassy(kind)) { bar(m, y0, y0 + 0.05, w, f, 'oak', t + 0.1); const n = Math.max(1, Math.round(w / 1.25)); for (let i = 1; i < n; i++) bar(a + (w / n) * i, y0, y1, 0.045, f, 'oak', 0.06); if (y1 - y0 > 1.5 && P.h < 2.9 && w < 2.2) bar(m, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, w, f, 'oak', 0.05); const side = along ? (z0 === 0 ? 'N' : 'S') : x0 === 0 ? 'W' : 'E', wx = along ? x0 + m : x0, wz = along ? z0 : z0 + m, nx = along ? 0 : x0 === 0 ? 1 : -1, nz = along ? (z0 === 0 ? 1 : -1) : 0; wins.push({ side, x: wx + X, y: (y0 + y1) / 2 + Y, z: wz + Z, nx, nz, w, h: y1 - y0 }); (sides[side] ||= []).push([a, b, y0, y1]); if (along) solid(x0 + a, x0 + b, y0, y1, z0 - 0.03, z0 + 0.03); else solid(x0 - 0.03, x0 + 0.03, y0, y1, z0 + a, z0 + b); }
      else if (out) { const dz = 0.045; if (along) M.box(x0 + m, DOOR / 2, z0, w - 0.06, DOOR - 0.05, dz, T.dark, L('oak')).box(x0 + b - 0.14, 1, z0 + (z0 ? -0.05 : 0.05), 0.12, 0.022, 0.05, 0xc4c8ca, 67); else M.box(x0, DOOR / 2, z0 + m, dz, DOOR - 0.05, w - 0.06, T.dark, L('oak')).box(x0 + (x0 ? -0.05 : 0.05), 1, z0 + b - 0.14, 0.05, 0.022, 0.12, 0xc4c8ca, 67); if (along) solid(x0 + a, x0 + b, 0, DOOR, z0 - 0.05, z0 + 0.05); else solid(x0 - 0.05, x0 + 0.05, 0, DOOR, z0 + a, z0 + b); }
    }
    slab(p, len + (out ? t / 2 : 0), 0, P.h); let q = 0; for (const [a, b, k] of [...cuts.filter((v) => v[2] === 'd'), [len, len, 'd']]) { if (a - q > 0.05) for (const s of out ? [along ? (z0 ? -1 : 1) : x0 ? -1 : 1] : [-1, 1]) { const o = s * (t / 2 + 0.008), m = (q + a) / 2; if (along) M.box(x0 + m, 0.045, z0 + o, a - q, 0.09, 0.016, T.wood, L('oak')); else M.box(x0 + o, 0.045, z0 + m, 0.016, 0.09, a - q, T.wood, L('oak')); } q = b; void k; }
    segs.push(...[...cuts.filter((v) => v[2] === 'd'), [len, len]].reduce((r, [a, b]) => { r.list.push(along ? [x0 + r.p, x0 + a, z0, z0] : [x0, x0, z0 + r.p, z0 + a]); r.p = b; return r; }, { p: 0, list: [] }).list);
  }
  const near = (list, x, z) => { let d = 9; for (const [a, b, c, e] of list) d = Math.min(d, Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - e))); return d; }, dark = (x, z, f) => (0.6 + 0.4 * sm(0, 0.8, near(segs, x, z))) * (f ? 0.5 + 0.5 * sm(-0.02, 0.34, near(feet, x, z)) : 1);
  at0(); for (const [x0, x1, z0, z1, l, c] of P.floors) { const g = P.grid || 0.24, nx = Math.max(2, Math.round((x1 - x0) / g)), nz = Math.max(2, Math.round((z1 - z0) / g)), y = 0.002 * P.floors.findIndex((q) => q[0] === x0 && q[2] === z0 && q[4] === l); M.sheet(nx, nz, (i, j) => { const x = x0 + ((x1 - x0) * i) / nx, z = z1 - ((z1 - z0) * j) / nz; return [x, y, z, x, z, dark(x, z, 1)]; }, c ?? (l === 'tile' ? T.bath : T.floor), L(l)); }
  if (P.open) { wins.push({ side: 'R', x: X + P.w / 2, y: Y + P.h, z: Z + P.d / 2, nx: 0, nz: 0, w: P.w + 0.4, h: P.d + 0.4, oval: -1 }); solid(-0.3, P.w + 0.3, -0.4, 0, -0.3, P.d + 0.3); } else { const g = P.grid ? 0.9 : 0.45, nx = Math.round(P.w / g), nz = Math.round(P.d / g); M.sheet(nx, nz, (i, j) => { const x = (P.w * i) / nx, z = (P.d * j) / nz; return [x, P.h, z, x, z, dark(x, z, 0)]; }, T.ceil, L(T.cl || 'paint')); M.box(P.w / 2, P.h + 0.24, P.d / 2, P.w + 0.5, 0.4, P.d + 0.5, 0x8a8a86, L('concrete')); solid(-0.3, P.w + 0.3, -0.4, 0, -0.3, P.d + 0.3); solid(-0.3, P.w + 0.3, P.h, P.h + 0.3, -0.3, P.d + 0.3); }
  if (!P.open) for (const [x, y, z, k, fire] of P.bulbs) if (y > P.h - 0.6 && !fire) M.at(X + x, Y + P.h - 0.05, Z + z).lathe([[0.2, 0], [0.21, 0.05]], 18, 0xf4f2ec, 62, { flat: false }).lathe([[0, 0.002], [0.19, 0.002]], 18, 0xfff0d6, 61, { flat: false });
  return { id, plan: P, open: !!P.open, arts, solid: pack(M), solids: Float32Array.from(solids), wins, sides, at, bulbs: P.bulbs.map(([x, y, z, k, fire]) => ({ x: X + x, y: Y + y, z: Z + z, k, fire: !!fire })), spots: (P.spots || []).map(([act, x, z]) => ({ act, x: X + x, y: Y, z: Z + z })), door: [X + P.door[0], Y + 0.02, Z + P.door[1], P.door[2]], box: [X - 0.5, Y - 0.3, Z - 0.5, X + P.w + 0.5, Y + P.h + 0.4, Z + P.d + 0.5] };
}
