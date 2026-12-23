// 日本の街を、区画（2 × 2 マス）ごとに組み立てる（純ロジック）。近づいた時に、その場で作る。いつ作っても同じ形になる。
import { CX, CZ } from './city-bounds.js';
import { byChunk, seeded } from './city-parts.js';
import { JP_SITES, jpTownAt } from './site-list3.js';
import { HALF, JX, JZ, cellSeed, chunkCell, isRiver, kindOf, lotOf, railCell, zoneOf } from './jp-plan.js';
import { jpKit, pickOf, turned, vending } from './jp-bits.js';
import { apart, modern, oldHouse, shopHouse } from './jp-house.js';
import { izakaya, mansion, office, screenTower, zakkyo } from './jp-town.js';
import { edgeHill, field, hokora, konbini, park, parkingLot } from './jp-park.js';
import { jpRail, railCorners, river, roads } from './jp-road.js';
import { jpLandmarks } from './jp-marks.js';

/** 看板を選んで貼る関数を作る。kind 'h' = 横長（幅 w）・'v' = たて長（幅 w、高さは 4 倍）・それ以外 = 絵の名前（w × 指定） */
export const artist = (r, set = null) => (T, kind, x, y, z, w, yaw = 0, n = null) => { if (kind === 'h') { const k = set ? pickOf(set, r) : Math.floor(r() * 32); T.art('h' + k, x, y, z, w, w / 4, yaw); } else if (kind === 'v') { const k = n === null ? Math.floor(r() * 16) : Math.abs(n * 5 + 3) % 16; T.art('v' + k, x, y, z, w, w * 4, yaw); } };
const DENKI = [7, 8, 9, 13, 18, 27, 28, 29, 17, 2], FOOD = [0, 1, 4, 5, 6, 10, 16, 25, 26, 30];

/** 土地の、いちばん広い道に面した向き（0 南・1 東・2 北・3 西） */
const jpFacing = (l, a, b) => { const s = [l.s, l.e, l.n, l.w], m = Math.max(...s); const c = [0, 1, 2, 3].filter((k) => s[k] === m); return c[(a * 3 + b) % c.length < 0 ? 0 : (a * 3 + b) % c.length]; };
/** 土地 rect を dir 向きの道具にする。戻り値 { T, W, D }（W = 間口） */
const plotOf = (P, [u0, u1, v0, v1], dir) => { const w = u1 - u0, d = v1 - v0, odd = dir % 2; return { T: turned(P, (u0 + u1) / 2, (v0 + v1) / 2, dir), W: odd ? d : w, D: odd ? w : d }; };

function homes(P, l, r) {
  const [u0, u1, v0, v1] = l.r, cut = v1 - v0 > 14 && u1 - u0 > 12, m = (v0 + v1) / 2, plots = cut ? [[[u0, u1, v0, m], 2], [[u0, u1, m, v1], 0]] : [[l.r, l.s ? 0 : 2]];
  for (const [rect, dir] of plots) { const { T, W, D } = plotOf(P, rect, dir), k = r(); if (W < 11.5) { shopHouse(T, W, D, r, artist(r, FOOD)); continue; } if (k < 0.4) modern(T, W, D, r); else if (k < 0.78) oldHouse(T, W, D, r); else if (k < 0.9) apart(T, W, D, r); else shopHouse(T, W, D, r, artist(r)); }
}
function building(P, kind, l, a, b, r) {
  const dir = jpFacing(l, a, b), { T, W, D } = plotOf(P, l.r, dir), denki = a >= 14 && b >= 2 && b <= 13, art = artist(r, denki ? DENKI : null), near = Math.max(0, 1 - Math.hypot(a, b) / 16);
  if (kind === 'tower') return office(T, W - 1.6, D - 1.6, 9 + Math.floor(r() * 6 + near * 12), r, art, { ladder: r() < 0.5 });
  if (kind === 'screen') return screenTower(T, W - 1.6, D - 1.6, 9 + Math.floor(r() * 5), r, art, Math.abs(a * 2 + b));
  if (kind === 'mansion') { const south = plotOf(P, l.r, 0); return mansion(south.T, south.W - 2.8, south.D - 0.6, 4 + Math.floor(r() * 6), r, { ladder: r() < 0.6 }); }
  const floors = () => 3 + Math.floor(r() * 3 + near * 5); if (W > 12) { const w = W / 2, lad = r() < 0.7; for (const s of [-1, 1]) zakkyo(turned(P, T.X((s * w) / 2, 0), T.Z((s * w) / 2, 0), dir), w - 0.5, D - 1 - r() * 1.6, floors(), r, art, { ladder: lad && s > 0 }); return 0; }
  return zakkyo(T, W - 0.6, D - 1, floors(), r, art, { ladder: r() < 0.6 });
}
/** マス 1 つ分 */
export function cell(P, a, b) {
  const kind = kindOf(a, b), r = seeded(cellSeed(a, b)), cu = a * CX + CX / 2, cv = b * CZ + CZ / 2; if (kind === 'none') return;
  if (!isRiver(b)) P.box(0x696760, cu, -0.3, cv, CX, 0.6, CZ, { m: 'street' }); if (kind === 'edge') return void edgeHill(P, cu, cv, r); roads(P, a, b, r); if (kind === 'river') return void river(P, a, b, r);
  const l = lotOf(a, b), [u0, u1, v0, v1] = l.r, W = u1 - u0, D = v1 - v0, u = (u0 + u1) / 2, v = (v0 + v1) / 2, x0 = a * CX + HALF[l.w], x1 = (a + 1) * CX - HALF[l.e], z0 = b * CZ + HALF[l.n], z1 = (b + 1) * CZ - HALF[l.s], wide = Math.max(l.w, l.e, l.n, l.s) > 1;
  if (kind === 'town') return;   // 人の住む町は、集落のしくみが建てる（site-list3.js）
  if (kind === 'zone') { P.floor(zoneOf(a, b).ground, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 2, 'concrete'); return; }
  P.floor(wide ? 0xa3a19a : 0x8d8c86, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 2, 'concrete');
  if (kind === 'rail') return void jpRail(P, a, b, railCell(a, b) === 'h' ? 'u' : 'v', r, (Q, along, x, y) => { for (const s of [-1, 1]) { const k = 'h' + pickOf(FOOD, r); if (along === 'u') Q.art(k, x, 3.4, y + s * 3.5, 4.4, 1.1, s > 0 ? 0 : Math.PI); else Q.art(k, x + s * 3.5, 3.4, y, 4.4, 1.1, (s * Math.PI) / 2); } });
  if (kind === 'railcorner') { P.floor(0x6f7a55, u, v, W, D, 3, 'concrete'); if (r() < 0.5) P.weeds(u0, u1, v0, v1, 12, r); return; }
  const f = jpFacing(l, a, b), q = plotOf(P, l.r, f);
  if (kind === 'house') { P.floor(0x7f7d6c, u, v, W, D, 3, 'concrete'); homes(P, l, r); } else if (kind === 'konbini') konbini(q.T, q.W, q.D, r); else if (kind === 'parking') parkingLot(q.T, q.W, q.D, r); else if (kind === 'park') park(P, u, v, W, D, r); else if (kind === 'shrine') hokora(P, u, v, W, D, r); else if (kind === 'field') field(P, u, v, W, D, r);
  else if (kind === 'yoko') { const h = D / 2 - 1.1; for (const s of [-1, 1]) izakaya(turned(P, u, v + s * (h / 2 + 1.1), s > 0 ? 2 : 0), W, h, r, artist(r, FOOD)); P.floor(0x77736a, u, v, W, 2.2, 5, 'stone'); for (let k = 0; k < 4; k++) P.box(0xd8481e, u - W / 2 + 2 + k * (W / 4), 3.3, v, 0.34, 0.46, 0.34, { m: 'neon' }); P.pipe(0x17191c, 0.02, [u0, 3.6, v], [u1, 3.6, v], 'plain'); } else building(P, kind, l, a, b, r);
  if (r() < 0.24 && l.s) vending(P, u1 - 1, v1 + 0.5, 0, Math.floor(r() * 4)); if (r() < 0.12 && l.w) vending(P, u0 - 0.5, v0 + 2, 3, Math.floor(r() * 4));
}
/** 人の住む町の塀の中にかかる、道ばたの物（電柱など）は置かない。道の面だけ残す */
const outOfTown = (p) => { const x = p.x ?? (p.a[0] + p.b[0]) / 2, z = p.z ?? (p.a[2] + p.b[2]) / 2, t = jpTownAt(Math.floor((x - JX) / CX), Math.floor((z - JZ) / CZ)); return !t || (p.t === 'box' && p.y + p.h / 2 < 0.3); };
/** 目印（一度だけ作って、区画ごとに分ける）と、マスの部品 */
export function createJpBuild() {
  let marks = null; const cache = new Map();
  const landmarks = () => { if (!marks) { const P = jpKit(); railCorners(P); jpLandmarks(P); const arts = new Map(); for (const s of P.arts) { const k = Math.floor((s[1] + CX / 2) / (2 * CX)) + ',' + Math.floor((s[3] + CZ / 2) / (2 * CZ)); if (!arts.has(k)) arts.set(k, []); arts.get(k).push(s); } marks = { P, by: byChunk(P.out.list, CX, CZ), arts, loot: P.out.loot, lifts: P.out.lifts }; } return marks; };
  return {
    landmarks,
    /** 区画 (n, t) の部品と看板 { list, arts } */
    chunk(n, t) { const [a, b] = chunkCell(n, t), P = jpKit(), k = n + ',' + t, L = landmarks(); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) cell(P, a + i, b + j); const town = JP_SITES.some((s) => a + 2 >= s.a0 && a - 1 <= s.a1 && b + 2 >= s.b0 && b - 1 <= s.b1), out = { list: [...(town ? P.out.list.filter(outOfTown) : P.out.list), ...(L.by.get(k) || [])], arts: [...P.arts, ...(L.arts.get(k) || [])], loot: P.out.loot }; cache.set(k, out.arts); return out; },
    drop(k) { cache.delete(k); }, arts: cache,
  };
}
