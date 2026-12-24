// 遊び場: 店の部屋（歩ける・壊れた値が無い）、扉の場所、ボウリング・ダーツ・玉つき・バッティング・映画の決まり
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolids } from '../../openworld/src/world/solids.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { createKit } from '../../openworld/src/world/home/kit.js';
import { createMesher } from '../../openworld/src/world/jp/mesh.js';
import { pack } from '../../openworld/src/world/chunk.js';
import { FUNS } from '../../openworld/src/world/fun/plans.js';
import { FUN, FUN_IDS, funDoors, funOpen } from '../../openworld/src/world/fun/sites.js';
import { TOYS } from '../../openworld/src/world/fun/parts.js';
import { FUNS2 } from '../../openworld/src/world/fun/plans2.js';
import { TOYS2 } from '../../openworld/src/world/fun/parts2.js';
import { TOYS3 } from '../../openworld/src/world/fun/parts3.js';
import { Z_ART, Z_TALL, funRect } from '../../openworld/src/world/fun/art.js';
import { LANE, createLane, score, turnOf } from '../../openworld/src/play/fun/bowling-rules.js';
import { aimFor, hitAt, spotOf, spread, take301 } from '../../openworld/src/play/fun/darts-rules.js';
import { TABLE, createTable, judge9, pickShot } from '../../openworld/src/play/fun/pool-rules.js';
import { PITCH, carry, flightOf, pointsOf, swing } from '../../openworld/src/play/fun/batting-rules.js';
import { FILMS, drawFilm, lengthOf } from '../../openworld/src/play/fun/films.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
for (const [n, P] of Object.entries({ ...FUNS, ...FUNS2 })) test(`${n}: 入口から全部の遊びへ歩ける・形が壊れていない・重すぎない`, () => {
  const h = buildRoom(P, P.tone, [100, 500, 200], 'fun' + n), S = createSolids(() => 0); S.add('h', h.solids); for (const v of h.solid.pos) assert.ok(Number.isFinite(v)); assert.ok(h.solid.pos.length / 9 < 95_000, String(h.solid.pos.length / 9)); assert.ok(P.bulbs.length <= 8);
  const [dx, , dz] = h.door, pts = [], seen = new Set(), q = [[0, 0]]; while (q.length) { const [i, k] = q.pop(), key = i + ',' + k; if (seen.has(key)) continue; seen.add(key); const p = { x: dx + i * 0.2, z: dz + k * 0.2 }; if (p.x < 100 || p.x > 100 + P.w || p.z < 200 || p.z > 200 + P.d || S.push({ ...p }, 0.2, 500.45, 501.7)) continue; pts.push(p); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, k + b]); }
  for (const [a, x, z] of P.spots) { const d = Math.min(99, ...pts.map((p) => Math.hypot(p.x - 100 - x, p.z - 200 - z))); assert.ok(d < 1.2, `${a} まで ${d.toFixed(2)} m`); }
});
test('扉: 日本とアメリカに 4 軒ずつ。近すぎない。開いている時間', () => {
  for (const land of ['jp', 'us']) { const D = funDoors(land).filter((d) => d.id !== 'aqua'); assert.deepEqual(D.map((d) => d.id).sort(), [...FUN_IDS].sort()); for (const a of D) for (const b of D) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 8); } for (const k of FUN_IDS) { assert.ok(FUN[k].name && FUN[k].hi && FUNS[k]); let n = 0; for (let h = 0; h < 24; h++) n += funOpen(k, h) ? 1 : 0; assert.ok(n >= 7 && n < 24, k + n); }
});
test('道具の形と絵: 壊れた値が無い。絵は紙の中', () => {
  for (const [k, f] of Object.entries({ ...TOYS, ...TOYS2, ...TOYS3 })) { const M = createMesher(0, 0); f(createKit(M, M, { wood: 1, dark: 1 }, () => 0.5)); const g = pack(M); assert.ok(g.pos.length > 0, k); for (const v of g.pos) assert.ok(Number.isFinite(v), k); for (let i = 3; i < g.col.length; i += 4) assert.ok(g.col[i] < 250, k + ' の質感の名前がちがう'); } for (const id of ['zn0', 'zn1', 'zn2', 'zn3', 'zd0', 'zp0', 'zp4', 'zs0', 'zs2']) { const [x, y, w, h] = Object.values(funRect(id)).flat(); assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1.0001 && y + h <= 1.0001, id); }
});
test('ボウリング: 点の数え方と、玉の動き', () => {
  assert.equal(score(Array(12).fill(10), 10).total, 300); assert.equal(score([...Array(20).fill(9).map((v, i) => (i % 2 ? 1 : 9)), 9], 10).total, 190); assert.equal(score(Array(20).fill(4), 10).total, 80); assert.equal(turnOf(Array(12).fill(10), 10), null); assert.equal(turnOf([], 5).frame, 0);
  let most = 0; for (const x of [0, 0.06, 0.1, 0.2]) for (const aim of [-0.02, 0, 0.01]) { const L = createLane(); L.rack(true); L.roll({ x, aim, speed: 7.8, hook: 0 }); let n = 0; while (L.on && n++ < 1200) L.step(1 / 60); assert.ok(!L.on, '止まらない'); most = Math.max(most, 10 - L.standing()); } assert.ok(most >= 9, String(most)); const G = createLane(); G.rack(true); G.roll({ x: 0.45, aim: 0.06, speed: 7.8, hook: 0 }); for (let i = 0; i < 900 && G.on; i++) G.step(1 / 60); assert.equal(G.standing(), 10); assert.ok(LANE.L > 18);
});
test('ダーツ: 当たった所と点、301、相手のねらい', () => {
  for (let n = 1; n <= 20; n++) for (const m of [1, 2, 3]) { const h = hitAt(...spotOf(n, m)); assert.equal(h.n, n * m); } assert.equal(hitAt(0, 0).n, 50); assert.equal(hitAt(0.22, 0).n, 0); assert.deepEqual(take301(20, { n: 20 }), { left: 0, win: true }); assert.ok(take301(10, { n: 20 }).bust); assert.equal(take301(301, { n: 60 }).left, 241);
  for (let l = 1; l <= 301; l++) { const h = hitAt(...aimFor('301', l)); assert.ok(h.n > 0 && (l <= 1 || h.n <= l), l + ' → ' + h.n); } const r = seeded(7); let a = 0, b = 0; for (let i = 0; i < 800; i++) { const p = spread(0.3, r), q = spread(0.9, r); assert.ok(Number.isFinite(p[0])); a += Math.hypot(...p); b += Math.hypot(...q); } assert.ok(b < a * 0.6);
});
test('玉つき: 玉は台から出ない・必ず止まる・判定', () => {
  const r = seeded(11), T = createTable(r); for (let k = 0; k < 14; k++) { const s = pickShot(T, 0.5, r); T.shoot(s.ang, s.v); let n = 0; while (T.live && n++ < 2400) { T.step(1 / 60); for (const b of T.balls) if (b.on) assert.ok(Math.abs(b.x) < TABLE.W + 0.08 && Math.abs(b.z) < TABLE.D + 0.08 && Number.isFinite(b.x), `玉 ${b.n}`); } assert.ok(!T.live, '止まらない'); if (T.log.in.includes(0)) T.spot(); if (!T.balls[9].on) T.back(9); if (T.left() < 2) T.rack(); }
  assert.deepEqual([judge9({ first: 1, in: [9] }, 1).win, judge9({ first: 2, in: [9] }, 1).back9, judge9({ first: 1, in: [0, 3] }, 1).foul, judge9({ first: 1, in: [3] }, 1).keep], [true, true, true, true]); T.rack(); const v = T.sight(0); assert.equal(v.ball.n, 1); assert.ok(Math.abs(v.tx) < 0.01 && v.tz < -0.99);
});
test('バッティング: 早いと左、おそいと右。芯ほど飛ぶ', () => {
  const m = () => 0.5; assert.ok(swing(-0.05, 110, m).deg < -15); assert.ok(swing(0.05, 110, m).deg > 15); assert.ok(!swing(0.2, 110, m).hit); const best = swing(0, 110, m); assert.ok(best.dist >= 105, String(best.dist)); assert.equal(pointsOf(best), 10); assert.ok(swing(0.03, 110, m).dist < best.dist); assert.ok(carry(46, 30) > carry(30, 30)); for (const [, v] of PITCH) assert.ok(flightOf(v) > 0.38 && flightOf(v) < 0.9); assert.equal(pointsOf(swing(0.2, 80, m)), 0);
});
test('映画: 3 本とも、最後まで絵が描ける', () => {
  const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : (...a) => { for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), String(k)); }), set: (t, k, v) => { t[k] = v; return true; } }); assert.equal(FILMS.length, 3);
  for (const f of FILMS) { const L = lengthOf(f); assert.ok(L >= 40 && L <= 60); for (let t = 0; t < L; t += 0.25) assert.equal(drawFilm(g, 640, 268, f, t), true); assert.equal(drawFilm(g, 640, 268, f, L + 0.1), false); }
});
