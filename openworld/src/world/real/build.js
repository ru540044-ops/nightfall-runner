// 本物の街を、区画ごとに組み立てる（Worker の中で動く）。データ（store.js）→ 建物・高架・地面・道ばたの物 → 1 回で描ける束
import { coverWalls } from './cover.js';
import { BEND } from '../bend.js';
import { bendPack } from '../bend-mesh.js';
import { meshFar } from '../chunk.js';
import { createMesher } from '../jp/mesh.js';
import { CHUNK_D as D, CHUNK_W as W } from '../jp/grid.js';
import { stepBack } from './crown.js';
import { buildDecks, deckAt, deckOf, piers, railed } from './decks.js';
import { NW, STEP, buildGround, buildPaint, rasterOf } from './ground.js';
import { createBlock, reachable, townOf } from './front.js';
import { buildHouses } from './houses.js';
import { buildRealHorizon } from './far.js';
import { fillLamps } from './lamps.js';
import { buildProps, parked } from './props.js';
import { TOWER, gapOf, pylonForms } from './pylon.js';
import { buildSigns } from './signs.js';
import { lively } from './busy.js';
import { atBay, bayPaint, clearFronts, overFront } from './marks/fronts.js';
import { buildMark, cutHouses, farMarks, markArts } from './marks/index.js';
import { createPlatformIndex } from './platform-index.js';
import { createShell, join } from './shell.js';
import { createStore } from './store.js';
import { slim } from './slim.js';
import { WALL, shopSplit } from './trim.js';
import { STYLES, STYLE_NAMES } from './styles.js';

const FAR = 4, high = (x, z) => BEND.high(x, z), done = (M) => (M.verts ? M.done() : null), BIG = new Set(['tank', 'escape']);
/** 足もとの種類を調べる道具（高架の柱を、車道に立てないため）。find(n, t) = 区画 */
const footing = (find) => { const R = new Map(); return (x, z) => { const n = Math.floor(x / W), t = Math.floor(z / D), k = n * 4096 + t; let r = R.get(k); if (r === undefined) { const c = find(n, t); R.set(k, (r = c ? rasterOf(c.g, n * W, t * D) : null)); } return r ? r[Math.floor((z - t * D) / STEP) * NW + Math.floor((x - n * W) / STEP)] : 0; }; };
/** 低い線路は土手: 横の壁を、地面まで下ろす */
const deckIn = (q) => { const d = deckOf(q); if (d.kind === 'rail' && d.rank) { const h = (d.h0 + d.h1) / 2 - high(d.x, d.z); if (h < 4.4) d.thick = Math.max(d.thick, h + 0.8); } return d; };
/** 建物と高架の、当たり判定の形 */
function formsOf(c, decks, all, us, kind) {
  const roads = all.filter((d) => d.kind === 'road' && d.rank);
  const out = []; for (const b of c.b) { if (b.use === TOWER) { out.push(...pylonForms(b, high)); continue; } const r = b.rings[0]; let y = 0; const n = r.length / 2, i = b.front >= 0 && b.front < n ? b.front : -1, j = (i + 1) % n, base = i < 0 ? high(...mid(r)) + 0.12 : high((r[i * 2] + r[j * 2]) / 2, (r[i * 2 + 1] + r[j * 2 + 1]) / 2) + 0.14; y = base + b.low; const y0 = b.y0 > 1 ? base + b.y0 : base - 9, gap = roads.length ? gapOf(b, roads) : null; if (gap && gap[0] < y && gap[1] > y0) { if (gap[0] > y0 + 0.5) out.push({ rings: b.rings, y0, y1: gap[0] }); if (gap[1] < y - 0.5) out.push({ rings: b.rings, y0: gap[1], y1: y }); } else out.push({ rings: b.rings, y0, y1: y }); for (const p of b.parts || []) if (p.h - b.low > 0.5) out.push({ rings: [p.r], y0: y, y1: base + (p.hs ? Math.min(...p.hs) * 0.5 + p.h * 0.5 : p.h) }); }
  for (const d of decks) { if (d.kind === 'rail' && !d.rank) continue; const hw = d.w / 2, e = 0.3 + d.w * 0.05, L = d.len / 2 + e, P = (a, s) => [d.x + d.ux * a + d.uz * s, d.z + d.uz * a - d.ux * s], k = (d.h1 - d.h0) / d.len, S = { sx: d.ux * k, sz: d.uz * k, ox: d.x, oz: d.z }, m = (d.h0 + d.h1) / 2, quad = (s0, s1) => [[...P(-L, s0), ...P(-L, s1), ...P(L, s1), ...P(L, s0)]]; out.push({ rings: quad(-hw, hw), y1: m, y0: m, thick: d.thick, ...S }); for (const s of [-1, 1]) if (railed(d, s, all, high)) out.push({ rings: quad(s * hw - 0.12, s * hw + 0.12), y1: m + (d.kind === 'foot' ? 1.1 : 1), y0: m, thick: d.thick + 1, ...S }); for (const [x, z, w] of piers(d, us, high, kind)) out.push({ rings: [[x - w / 2, z - w / 2, x + w / 2, z - w / 2, x + w / 2, z + w / 2, x - w / 2, z + w / 2]], y0: high(x, z) - 3, y1: m - d.thick - 0.2 }); }
  return out;
}
const mid = (r) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return [(x * 2) / r.length, (z * 2) / r.length]; };

/** 店・駅・公共の建物の入口がある所には、日よけを出さない印を付ける。となりの建物がすぐ前にある壁には、室外機や階段を付けない印（+4）、道や歩道に出る壁には、階段を付けない印（+16）を付ける */
function keepFronts(id, L, block, street) { for (let q = 0; q < L.length; q += WALL) { const door = L[q + 12]; if (!(L[q + 14] & 1) && [0.15, 0.5, 0.85].some((t) => [0.08, 0.45, 1.15].some((o) => block(L[q] + L[q + 2] * L[q + 4] * t + L[q + 3] * o, L[q + 1] + L[q + 3] * L[q + 4] * t - L[q + 2] * o)))) L[q + 14] += 4; if ([0.35, 0.5, 0.65].some((t) => street(L[q] + L[q + 2] * L[q + 4] * t + L[q + 3], L[q + 1] + L[q + 3] * L[q + 4] * t - L[q + 2]))) L[q + 14] += 16; if (door !== 1 && door !== 2) continue; const len = L[q + 4], bays = L[q + 8], [n, w] = door === 1 ? shopSplit(bays, STYLES[STYLE_NAMES[L[q + 9]]][0], len / bays) : [1, len]; let m = 0; for (let i = 0; i < Math.min(n, 24); i++) for (const t of [0.15, 0.5, 0.85]) { const s = (i + t) * w, x = L[q] + L[q + 2] * s, z = L[q + 1] + L[q + 3] * s; if (overFront(id, x, z) || atBay(id, x + L[q + 3] * 1.5, z - L[q + 2] * 1.5)) m |= 1 << i; } L[q + 15] = m; } }
const busyOf = (id) => (a, b) => lively(id, a, b);
export function createReal(id, base, shapes) {
  const store = createStore(base, id, undefined, (b, n, t) => { const l = cutHouses(id, b), o = stops ? stops.open(l, n, t) : l; return us ? o.map((h) => (h.legs ? h : stepBack(slim(h)))) : o.map(slim); }), us = id === 'newyork'; let stops = null, first = null;
  /** はじめに 1 回: 一覧・土地の高さ・線路（駅のホームの場所） */
  const ready = () => (first ||= (async () => { await store.open(); const rail = JSON.parse(new TextDecoder().decode(await store.unzip('rail.bin'))); BEND.use(id); stops = createPlatformIndex(id, rail, high); })().catch((e) => { first = null; throw e; }));
  return {
    id, real: true, store,
    async near(n, t) {
      await ready(); const c = await store.chunk(n, t), x0 = n * W, z0 = t * D, x = x0 + W / 2, z = z0 + D / 2; if (!c) return { n, t, x, z, solid: null, leaf: null, arts: [], solids: new Float32Array(0), lights: new Float32Array(0), forms: [], raster: null, marks: [] };
      const nine = await Promise.all([-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => store.chunk(n + i, t + j)))), around = nine.filter(Boolean), kind = footing((a, b) => nine[(a - n + 1) * 3 + b - t + 1]); BEND.use(id); const all = around.flatMap((q) => q.d.map(deckIn)), decks = c.d.map(deckIn);
      const S = createShell(x, z), T = createShell(x, z), A = createShell(x, z), M = createMesher(x, z), N = createMesher(x, z), F = createMesher(x, z), boxes = [], lights = [], marks = [], fronts = [], light = (a, b, q, k, r) => lights.push(a, b, q[0] * k, q[1] * k, q[2] * k, r), put = (kind, a, y, b, o, yaw = 0) => { if (kind === 'escape' && overFront(id, a, b)) return; F.at(a, y, b, yaw); shapes[kind]((BIG.has(kind) ? M : N).at(a, y, b, yaw), o, F); };
      const raster = rasterOf(c.g, x0, z0), env = { S: T, put, us, taken: (a, b) => atBay(id, a, b), raster, x0, z0, high, marks, light, box: (a, y, b, w, h, d) => boxes.push(a, y, b, w, h, d), tree(kind, a, y, b, h, seed, thin) { if (thin) return plant.push({ t: 'tree', kind, x: a, z: b, h, seed, y0: y }); put('tree', a, y, b, { kind, h, seed }); } }, plant = [];
      const block = createBlock(around.flatMap((q) => q.b), x0, z0); const walls = []; const place = townOf(busyOf(id), raster, x0, z0, block); buildHouses(S, c.b, us, high, true, put, fronts, place, walls); keepFronts(id, walls, block, place.street); buildDecks(S, decks, all, us, high, 1, kind); buildGround(A, c.g, us, x0, z0, true); buildPaint(A, [...c.p, ...bayPaint(id, x0, z0, W, D)], us); buildProps(c.t, env); fillLamps(env, lights, lively(id, x, z)); parked(c.g, env); const halls = []; stops.build(T, n, t, { put, high, kind, light, marks, arts: halls }, all, c.b); meshFar(plant, shapes, x, z, N, F);
      const arts = [...clearFronts(id, reachable(buildSigns(fronts, us, high, light), high, block)), ...halls], g = bendPack(A.done(), x, z), solid = join([done(S), done(M), done(T), g, done(N)]), leaf = join([done(F)]); if (solid) { solid.big = solid.cuts[2]; solid.main = solid.cuts[4]; solid.wx = x; solid.wz = z; } if (leaf) { leaf.big = leaf.main = leaf.idx.length; leaf.wx = x; leaf.wz = z; }
      return { n, t, x, z, solid, leaf, arts, solids: Float32Array.from(boxes), forms: [...formsOf(c, decks, all, us, kind), ...stops.forms(n, t)], raster, lights: Float32Array.from(lights), marks, walls: Float32Array.from(coverWalls(walls, arts, high)) };
    },
    async far(N0, T0) {
      await ready(); const x = (N0 + 0.5) * FAR * W, z = (T0 + 0.5) * FAR * D, L = await Promise.all(Array.from({ length: 16 }, (_, k) => store.chunk(N0 * FAR + Math.floor(k / 4), T0 * FAR + (k % 4)))); BEND.use(id); const parts = [], leaves = [], arts = [], kind = footing((a, b) => (a >= N0 * FAR && a < (N0 + 1) * FAR && b >= T0 * FAR && b < (T0 + 1) * FAR ? L[(a - N0 * FAR) * FAR + b - T0 * FAR] : null));
      L.forEach((c, k) => { if (!c) { parts.push(null, null); leaves.push(null); return; } const S = createShell(x, z), A = createShell(x, z), F = createMesher(x, z), M = createMesher(x, z), n = N0 * FAR + Math.floor(k / 4), t = T0 * FAR + (k % 4); const lit = lively(id, n * W + W / 2, t * D + D / 2) >= 1, fronts = []; buildHouses(S, c.b, us, high, false, () => {}, fronts, lit ? townOf(busyOf(id), rasterOf(c.g, n * W, t * D), n * W, t * D, createBlock(c.b, n * W, t * D)) : null); if (lit) for (const q of buildSigns(fronts, us, high, () => {})) if (q[4] * q[5] > 30) arts.push(q); buildDecks(S, c.d.map(deckIn), [], us, high, 0, kind); stops.far(S, n, t); buildGround(A, c.g, us, n * W, t * D, false);
        meshFar(c.t.filter((q) => q[0] === 'tree' || q[0] === 'wood').map((q) => ({ t: 'tree', kind: 'leaf', x: q[1], z: q[2], h: q[0] === 'wood' ? 10 : 8, seed: 1, y0: high(q[1], q[2]) })), shapes, x, z, M, F); parts.push(done(S), bendPack(A.done(), x, z, [], true)); leaves.push(done(F)); });
      const solid = join(parts), leaf = join(leaves); if (solid) { solid.wx = x; solid.wz = z; solid.main = solid.big = solid.idx.length; } if (leaf) { leaf.wx = x; leaf.wz = z; leaf.main = leaf.big = leaf.idx.length; } return { N: N0, T: T0, x, z, solid, leaf, cuts: [solid ? solid.cuts.filter((_, i) => i % 2 === 0) : [0], leaf ? leaf.cuts : [0]], arts };
    },
    /** 目印: 遠くの形を全部 / 近くの細かい形 1 つ */
    async marks() { await store.open(); BEND.use(id); return { marks: farMarks(id, shapes), arts: markArts(id) }; },
    async mark(i) { await store.open(); BEND.use(id); return { i, pack: buildMark(id, i, true, shapes) }; },
    async horizon(max) { await store.open(); const [cover, sky] = await Promise.all([store.unzip('cover.bin'), store.unzip('skyline.bin')]); BEND.use(id); return buildRealHorizon(id, store.info, cover, sky, max); },
  };
}
export { deckAt };
