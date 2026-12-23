// アメリカの街と、飛行機での旅の決まりを確かめる
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { flightPose, TRIPS } from '../../openworld/src/core/travel.js';
import { money } from '../../openworld/src/core/money.js';
import { createCrowd } from '../../openworld/src/life/crowd.js';
import { createFlow } from '../../openworld/src/life/freeway.js';
import { createTraffic } from '../../openworld/src/life/traffic.js';
import { MODELS } from '../../openworld/src/cars/models.js';
import { LANDS, walkHeight } from '../../openworld/src/world/lands.js';
import { farTile, nearChunk } from '../../openworld/src/world/chunk.js';
import { setScans } from '../../openworld/src/world/jp/props.js';
import { createUs } from '../../openworld/src/world/us/index.js';
import * as plan from '../../openworld/src/world/us/plan.js';

setScans(JSON.parse(readFileSync(new URL('../../openworld/public/props.json', import.meta.url), 'utf8')));
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647), us = LANDS.us();
test('街区: どの種類も壊れずに作れて、同じ場所は何度でも同じ形', () => {
  const a = createUs(), b = createUs(), kinds = new Map(); for (let i = plan.I0; i <= plan.I1; i++) for (let j = plan.J0; j <= plan.J1; j++) { const k = plan.kindOf(i, j); if (!kinds.has(k)) kinds.set(k, [i, j]); } assert.ok(kinds.size >= 36, `種類 ${kinds.size}`);
  for (const [k, [i, j]] of kinds) { const c = nearChunk(a, i * 2, j * 2), d = nearChunk(b, i * 2, j * 2); assert.equal(c.solids.length, d.solids.length, k); if (c.solid) { assert.ok(c.solid.pos.every(Number.isFinite), k); assert.equal(c.solid.tris, d.solid.tris, k); assert.ok(c.solid.idx.length / 3 < 26000, `${k} ${c.solid.idx.length / 3}`); } }
  assert.ok(farTile(a, 0, 0).arts.length > 3, '遠くの大看板');
});
test('右側通行: まっすぐ走る車は、道の右側にいる（日本は左）', () => {
  for (const [L, side] of [[us, 1], [LANDS.jp(), -1]]) { const T = createTraffic(L.roads, { rnd: seeded(7), cap: 40, ...(L.kinds ? { kinds: L.kinds } : {}) }); T.fill(10, 20, true); let ok = 0, n = 0; for (let i = 0; i < 900; i++) { T.step(1 / 30, 10, 20); if (i % 30) continue; for (const c of T.cars) { const g = c.path[0]; if (g.t !== 'line' || g.w < 2) continue; const { CX, CZ } = L.roads, v = Math.abs(c.hz) > 0.9, d = v ? c.x - Math.round(c.x / CX) * CX : c.z - Math.round(c.z / CZ) * CZ, right = v ? -c.hz * d : c.hx * d; n++; if (right * side > 0) ok++; } } assert.ok(n > 200); assert.ok(ok / n > 0.97, `${L.id} ${ok}/${n}`); }
});
test('アメリカの車: 重ならず、止まりっぱなしにならない', () => {
  const T = createTraffic(us.roads, { rnd: seeded(5), cap: 40, kinds: us.kinds }); T.fill(10, 20, true); let over = 0, moving = 0, n = 0; assert.ok(T.cars.length > 30); for (const c of T.cars) assert.ok(MODELS[c.kind], c.kind);
  for (let i = 0; i < 30 * 100; i++) { T.step(1 / 30, 10, 20); if (i % 10 === 0) T.fill(10, 20); if (i % 30 === 0) for (const a of T.cars) { n++; if (a.v > 1) moving++; for (const b of T.cars) if (a.id < b.id && Math.hypot(a.x - b.x, a.z - b.z) < 1.7) over++; } } assert.ok(over <= 2, `重なり ${over}`); assert.ok(moving / n > 0.35, `動いている割合 ${moving / n}`);
});
test('アメリカの歩行者: 車道の外を歩き、渡るのは横断歩道', () => {
  const rnd = seeded(9), C = createCrowd(us.roads, { rnd, cap: 50, land: 'us' }), h = walkHeight(us); C.fill(10, 20, true); let off = 0, n = 0; const env = { cars: [], player: { x: 1e9, z: 0, r: 0 }, walkY: h }; for (let i = 0; i < 30 * 60; i++) { C.step(1 / 30, 10, 20, env); if (i % 20 === 0) for (const p of C.list) { n++; if (!p.on && h(p.x, p.z) < 0.02) off++; } } assert.ok(C.list.length > 25); assert.ok(off / n < 0.01, `車道の上 ${off}/${n}`);
});
test('高速道路: 流れが続き、ぶつからない。止まった車の後ろでは止まる', () => {
  const F = createFlow(us.flow, { rnd: seeded(4), cap: 24 }); F.fill(us.flow.x, 0, true); assert.ok(F.cars.length > 18); let over = 0; for (let i = 0; i < 30 * 90; i++) { F.step(1 / 30, us.flow.x, 0); if (i % 6 === 0) F.fill(us.flow.x, 0); if (i % 15 === 0) for (const a of F.cars) for (const b of F.cars) if (a.id < b.id && a.lane === b.lane && Math.abs(a.z - b.z) < (a.len + b.len) / 2) over++; } assert.equal(over, 0); for (const c of F.cars) assert.ok(MODELS[c.kind], c.kind);
  const wall = { x: us.flow.x + us.flow.off[0], y: us.flow.y, z: 0, len: 5 }; F.cars.length = 0; const L = createFlow(us.flow, { rnd: () => 0.01, cap: 1 }); L.fill(us.flow.x, 90, true, 1); for (const c of L.cars) { c.lane = { x: wall.x, dir: -1, top: 28 }; c.x = wall.x; c.hz = -1; c.z = 120; c.v = 26; } for (let i = 0; i < 600; i++) L.step(1 / 30, us.flow.x, 60, [wall]); assert.ok(L.cars.length === 1 && L.cars[0].z > 4 && L.cars[0].v < 0.5, JSON.stringify(L.cars.map((c) => [c.z, c.v])));
});
test('高さ: 高速の坂はなめらかに上がり、山は街の外だけ、浜は海へ下る', () => {
  const q = plan.RAMPS[0], x = plan.FWY.x + q.side * ((plan.FWY.ramp[0] + plan.FWY.ramp[1]) / 2); let max = 0, last = null; for (let z = q.j * plan.BD - 10; z < (q.j + 1) * plan.BD + 10; z += 0.5) { const y = plan.floorY(x, z); if (last !== null && y > 0 && last > 0) max = Math.max(max, Math.abs(y - last)); last = y; } assert.ok(max < 0.12, `段 ${max}`);
  assert.equal(plan.hillY(0, 0), 0); assert.equal(plan.hillY(960, 700), 0); assert.ok(plan.hillY(0, -1300) > 25); assert.ok(plan.shoreY(plan.BEACH.x0) < plan.BEACH.sea && plan.shoreY(plan.BEACH.x1) === 0);
});
test('飛行機: 離陸で上がり、着陸で地面に着く。行き先と帰り先がそろっている', () => {
  assert.ok(flightPose('take', 0)[1] === 0 && flightPose('take', 11)[1] > 50); let y = 1e9; for (let t = 0; t <= 10; t += 0.1) { const p = flightPose('land', t); assert.ok(p[1] <= y + 1e-9); y = p[1]; } assert.equal(y, 0);
  for (const id in TRIPS) { assert.ok(LANDS[TRIPS[id].to]); assert.equal(TRIPS[TRIPS[id].to].to, id); assert.ok(LANDS[id]().air.run.length === 3); }
});
test('お金: 日本は円、アメリカはドルで見せる', () => { assert.equal(money(30000, { money: 'yen' }), '¥30,000'); assert.equal(money(30000, { money: 'usd' }), '$200'); assert.equal(money(748.5, { money: 'usd' }), '$4.99'); });
