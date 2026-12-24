// 現実の街の物: 交番・郵便局・病院の部屋と決まり、路線バス、踏切、道ばたの物
import assert from 'node:assert/strict';
import test from 'node:test';
import { createBuses, createLoopLine } from '../../openworld/src/life/bus.js';
import { createLocal } from '../../openworld/src/life/local.js';
import { createTraffic } from '../../openworld/src/life/traffic.js';
import { COST, LETTERS, checkup, freshCivic, half, mail, replies, reward, walletYen } from '../../openworld/src/play/civic-rules.js';
import { fresh } from '../../openworld/src/core/save.js';
import { fill } from '../../openworld/src/play/wallet.js';
import { LINES, shelters } from '../../openworld/src/world/bus-line.js';
import { nearChunk } from '../../openworld/src/world/chunk.js';
import { X_ART, X_TALL, civicRect } from '../../openworld/src/world/civic/art.js';
import { BRIDGES, bridgeAt, usable } from '../../openworld/src/world/civic/places.js';
import { CIVIC_ROOMS } from '../../openworld/src/world/civic/plans.js';
import { CIVIC, CIVIC_SITES, civicDoors, civicOpen, nearCivic } from '../../openworld/src/world/civic/sites.js';
import { createJp } from '../../openworld/src/world/jp/index.js';
import { LOCAL, crossings } from '../../openworld/src/world/jp/local.js';
import { kindOf, streetH, streetV } from '../../openworld/src/world/jp/plan.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { createUs } from '../../openworld/src/world/us/index.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, ROOMS = Object.entries(CIVIC_ROOMS);
for (const [n, P] of ROOMS) test(`${n}: 入口から、話す所へ全部歩ける・形が壊れていない・重すぎない`, () => {
  const h = buildRoom(P, P.tone, [100, 500, 200], 'civ' + n), S = createSolids(() => 0); S.add('h', h.solids); for (const v of h.solid.pos) assert.ok(Number.isFinite(v)); assert.ok(h.solid.pos.length / 9 < 30_000); assert.ok(P.bulbs.length <= 8);
  const [dx, , dz] = h.door, pts = [], seen = new Set(), q = [[0, 0]]; while (q.length) { const [i, k] = q.pop(), key = i + ',' + k; if (seen.has(key)) continue; seen.add(key); const p = { x: dx + i * 0.2, z: dz + k * 0.2 }; if (p.x < 100 || p.x > 100 + P.w || p.z < 200 || p.z > 200 + P.d || S.push({ ...p }, 0.2, 500.45, 501.7)) continue; pts.push(p); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, k + b]); }
  for (const [a, x, z, t] of P.spots) { assert.ok(t); assert.ok(Math.min(99, ...pts.map((p) => Math.hypot(p.x - 100 - x, p.z - 200 - z))) < 0.6, a); }
});
test('公共の建物: どちらの国にも交番（警察）・郵便局・病院がある。入口は歩道のきわ', () => {
  for (const land of ['jp', 'us']) { const D = civicDoors(land), S = createSolids(() => 0), src = land === 'jp' ? createJp() : createUs(); for (const k of [['koban', 'police'], ['post', 'uspost'], ['hosp', 'ushosp']]) assert.ok(nearCivic(land, k, 0, 0)); for (const d of D) { assert.ok(CIVIC[d.id].name); const n = Math.floor(d.x / 48), t = Math.floor(d.z / 52); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (!S.has?.(`${n + i},${t + j}`)) S.add(`${n + i},${t + j}`, nearChunk(src, n + i, t + j).solids); const p = { x: d.x, z: d.z }; if (CIVIC[d.id].room) { S.push(p, 0.3, 0.6, 1.7); assert.ok(Math.hypot(p.x - d.x, p.z - d.z) < 1.4, d.id + ' の入口がふさがっている'); } } }
  assert.equal(new Set(Object.keys(CIVIC_SITES.jp)).size, Object.keys(CIVIC_SITES.jp).length); assert.ok(civicOpen('koban', 3) && !civicOpen('post', 3) && civicOpen('post', 12) && civicOpen('hosp', 23));
});
test('看板の絵: はみ出さない・重ならない', () => {
  const R = [...Array(12)].flatMap((_, i) => ['xn' + i, 'xk' + i]).concat(['xp0', 'xp1', 'xp2', 'xp3', 'xb0', 'xb1', 'xb2', 'xb3']).map((k) => [k, civicRect(k)]); for (const [k, [u, v, w, h]] of R) assert.ok(u >= 0 && v >= 0 && u + w <= 1 && v + h <= 1.0001, k); for (const [a, p] of R) for (const [b, q] of R) if (a < b) assert.ok(p[0] + p[2] <= q[0] + 1e-9 || q[0] + q[2] <= p[0] + 1e-9 || p[1] + p[3] <= q[1] + 1e-9 || q[1] + q[3] <= p[1] + 1e-9, `${a} と ${b}`); assert.ok(X_ART <= 2048 && X_TALL <= 2048);
});
test('手紙: 1 人に 1 日 1 通。次の日に返事。古いセーブにも足される', () => {
  const s = fill({ ...fresh(), friends: { a: { name: 'A' }, b: { name: 'B' } } }); assert.deepEqual(s.civic, freshCivic()); assert.ok(mail(s, 'a', 3)); assert.ok(!mail(s, 'a', 3)); assert.ok(mail(s, 'b', 3)); assert.equal(replies(s, 3).length, 0); delete s.friends.b; const r = replies(s, 4); assert.deepEqual(r.map((q) => q[0]), ['a']); assert.equal(s.civic.back.length, 0); assert.ok(mail(s, 'a', 4)); for (const [, , c] of LETTERS) assert.ok(COST[c] > 0);
  const old = fill({ ...fresh(), civic: { found: 2 } }); assert.equal(old.civic.found, 2); assert.deepEqual(old.civic.mail, {});
});
test('落とし物のお礼は 1〜2 割。自首は罰金が半分。健康診断は 4 つ', () => {
  const rnd = seeded(5); for (let i = 0; i < 200; i++) { const y = walletYen(rnd), r = reward(y, rnd); assert.ok(y >= 3000 && y <= 45000 && r >= y * 0.09 && r <= y * 0.21); } assert.equal(half(30000), 15000); const good = checkup({ food: 90, mood: 90, fit: 15 }, 1), bad = checkup({ food: 5, mood: 5, fit: 0 }, 0.2); assert.equal(good.grade, 'A'); assert.equal(bad.grade, 'D'); assert.equal(good.lines.length, 4);
});
for (const id of ['jp', 'us']) test(`路線バス（${id}）: 1 周つながっている・停留所で止まる・ほかの車と走れる`, () => {
  const R = LANDS[id]().roads, P = [0, 0, 0, 0], Q = [0, 0, 0, 0]; for (const back of [false, true]) { const L = createLoopLine(id, R, back); assert.equal(L.stops.length, LINES[id].stops.length); for (let s = 0; s < L.len; s += 1) { L.pose(s, P); L.pose(s + 1, Q); assert.ok(Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 1.9, `${back} ${s}`); } for (const q of L.stops) { assert.ok(q.miss < 0.5, q.name); const o = Math.hypot(q.px - q.x, q.pz - q.z); assert.ok(o > 2.5 && o < 8, q.name + o); } for (let i = 1; i < L.stops.length; i++) assert.ok(L.stops[i].s - L.stops[i - 1].s > 80); }
  const T = createTraffic(R, { rnd: seeded(9), cap: 36, reach: 210, ...(LANDS[id]().kinds ? { kinds: LANDS[id]().kinds } : {}) }), B = createBuses(id, R, T), q = B.lines[0].stops[2]; T.fill(q.px, q.pz, true); let came = 0, was = null; for (let i = 0; i < 30 * 420; i++) { B.step(1 / 30, q.px, q.pz); T.step(1 / 30, q.px, q.pz); if (i % 12 === 0) T.fill(q.px, q.pz); for (const b of B.list) if (b.at === q && b.car && b !== was) { was = b; came++; assert.ok(Math.hypot(b.x - q.x, b.z - q.z) < 2.2, '止まる所がずれている'); } } assert.ok(came >= 2, '来たバス ' + came);
  const w = B.due(q, false); assert.ok(w.sec > 0 && w.sec < 400); B.skip(q, false); assert.ok(B.due(q, false).sec < 14); B.clear(); assert.ok(!T.cars.some((c) => c.line)); for (const p of shelters(id, R)) assert.ok(Number.isFinite(p.px + p.pz + p.yaw));
});
test('踏切: 電車が来る前に必ず閉まって、通りすぎたら開く。閉まっている時だけ車を止める', () => {
  const L = createLocal(), n = new Map(); assert.ok(crossings().length >= 10); let shut = 0, t = 0; for (; t < 600; t += 1 / 30) { L.step(1 / 30); for (const g of L.gates) { const [a, b] = L.ends; if (g.x > a - 1 && g.x < b + 1 && L.train.v > 1) assert.ok(g.k > 0.99, '開いたまま電車が通った'); if (g.shut && !n.get(g)) shut++; n.set(g, g.shut); } } assert.ok(shut >= L.gates.length * 2); assert.ok(L.gates.some((g) => !g.shut));
  const g = L.gates[4]; g.shut = 0; assert.equal(L.blocks([], g.x, g.z).filter((b) => Math.abs(b.x - g.x) < 5).length, 0); g.shut = 1; assert.equal(L.blocks([], g.x, g.z).filter((b) => Math.abs(b.x - g.x) < 5).length, 2); for (const c of crossings()) assert.ok(streetV(c.x / 24, Math.floor(LOCAL.z / 26)) > 0);
});
test('道ばたの物: 街の中で見つかる。歩道橋は大通りの上', () => {
  const count = (land, kinds) => { const seen = new Set(); for (let x = -420; x <= 420; x += 24) for (let z = -300; z <= 420; z += 26) for (const q of usable(land, x, z)) { assert.ok(Number.isFinite(q.x + q.z + q.yaw)); seen.add(q.kind + Math.round(q.x) + ',' + Math.round(q.z)); } return kinds.map((k) => [...seen].filter((s) => s.startsWith(k)).length); };
  const [k, b, w] = count('jp', ['kitchen', 'booth', 'wc']); assert.ok(k >= 5 && b >= 3 && w >= 2, [k, b, w].join()); assert.ok(count('us', ['dog'])[0] >= 8); for (const s of BRIDGES) { const [a, c] = s.split(',').map(Number); assert.ok(bridgeAt(a, c) && streetH(c, a) === 3 && !['river', 'rail', 'zone'].includes(kindOf(a, c)), s); }
});
test('管理者が車を 0 にしたら、バスも出てこない', () => {
  const R = LANDS.jp().roads, T = createTraffic(R, { rnd: seeded(3), cap: 0, reach: 210 }), B = createBuses('jp', R, T), q = B.lines[0].stops[2]; B.off = true; for (let i = 0; i < 900; i++) { B.step(1 / 30, q.px, q.pz); T.step(1 / 30, q.px, q.pz); } assert.equal(T.cars.length, 0); B.off = false; for (let i = 0; i < 30 * 240 && !T.cars.length; i++) { B.step(1 / 30, q.px, q.pz); T.step(1 / 30, q.px, q.pz); } assert.ok(T.cars.length > 0);
});
