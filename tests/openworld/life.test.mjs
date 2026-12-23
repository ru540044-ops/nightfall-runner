// 新しいゲーム（openworld/）の「街の動き」の決まりを確かめる: 信号・車の流れ・歩行者・環状線
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCrowd } from '../../openworld/src/life/crowd.js';
import { createRail } from '../../openworld/src/life/rail.js';
import { signalState } from '../../openworld/src/life/signals.js';
import { createTraffic } from '../../openworld/src/life/traffic.js';
import { LANDS, walkHeight } from '../../openworld/src/world/lands.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647), jp = LANDS.jp();
test('信号: 南北と東西の車が同時に青にならず、人が渡る間は横切る車が赤', () => {
  for (const all of [false, true]) for (let t = 0; t < 140; t += 0.25) { const s = signalState(3, -2, t, all), go = (q) => q === 'g' || q === 'y' || q === 'a'; assert.ok(!(go(s.v) && go(s.h)), `t=${t}`); if (s.pv === 'g' && !s.all) assert.equal(s.h, 'r'); if (s.ph === 'g' && !s.all) assert.equal(s.v, 'r'); if (s.all === 'g') assert.ok(s.v === 'r' && s.h === 'r'); }
});
test('車の流れ: 2 分走っても重ならず、止まりっぱなしにならない', () => {
  const T = createTraffic(jp.roads, { rnd: seeded(5), cap: 40 }); T.fill(10, 20, true); let over = 0, moving = 0, n = 0; assert.ok(T.cars.length > 30);
  for (let i = 0; i < 30 * 120; i++) { T.step(1 / 30, 10, 20); if (i % 10 === 0) T.fill(10, 20); if (i % 30 === 0) for (const a of T.cars) { n++; if (a.v > 1) moving++; for (const b of T.cars) if (a.id < b.id) { const dx = b.x - a.x, dz = b.z - a.z, f = Math.abs(dx * a.hx + dz * a.hz), s = Math.abs(dx * a.hz - dz * a.hx); if (f < (a.len + b.len) * 0.42 && s < 1.2 && Math.abs(a.hx * b.hx + a.hz * b.hz) > 0.9) over++; } } }
  assert.ok(over <= 2, `重なり ${over}`); assert.ok(moving / n > 0.3, `動いている割合 ${moving / n}`);
});
test('歩行者: 車道にはみ出さず、渡るのは横断歩道だけ。車にほとんどひかれない', () => {
  const rnd = seeded(9), T = createTraffic(jp.roads, { rnd, cap: 34 }), C = createCrowd(jp.roads, { rnd, cap: 60 }), h = walkHeight(jp); T.fill(10, 20, true); C.fill(10, 20, true); let hit = 0, off = 0, n = 0; const env = { cars: T.cars, player: { x: 1e9, z: 0, r: 0 }, walkY: h };
  for (let i = 0; i < 30 * 100; i++) { const things = C.list.filter((p) => p.on).map((p) => ({ x: p.x, z: p.z, r: 0.35 })); T.step(1 / 30, 10, 20, things, C.onCross); C.step(1 / 30, 10, 20, env); if (i % 10 === 0) { T.fill(10, 20); C.fill(10, 20); } if (i % 15 === 0) for (const p of C.list) { n++; const q = jp.roads.node(Math.round(p.x / 24), Math.floor(p.z / 26)); if (!p.on && q.arm[1] === 3 && Math.abs(p.x - q.x) < 6.6 && Math.abs(p.z - jp.roads.nearest(p.x, p.z).z) > 14) off++; for (const c of T.cars) { const dx = p.x - c.x, dz = p.z - c.z; if (c.v > 1 && Math.abs(dx * c.hx + dz * c.hz) < c.len / 2 && Math.abs(dx * c.hz - dz * c.hx) < 0.9) hit++; } } }
  assert.ok(C.list.length > 30); assert.equal(off, 0); assert.ok(hit <= 4, `ひかれた ${hit}`); assert.ok(n > 1000);
});
test('歩行者: おどろくと離れ、時間がたつと落ち着く', () => { const C = createCrowd(jp.roads, { rnd: seeded(3), cap: 30 }); C.fill(10, 20, true); const env = { cars: [], player: { x: 1e9, z: 0, r: 0 }, walkY: () => 0 }, p = C.list[0], d0 = 1; C.scare(p.x + 0.5, p.z, 6); assert.ok(p.fear > 0); const x = p.fx, z = p.fz; for (let i = 0; i < 60; i++) C.step(1 / 30, 10, 20, env); assert.ok(Math.hypot(p.x - x, p.z - z) > d0 + 2); for (let i = 0; i < 400; i++) C.step(1 / 30, 10, 20, env); assert.ok(p.fear <= 0); });
test('環状線: 電車どうしがぶつからず、駅で止まり、また走る', () => {
  const R = createRail(jp.ring, jp.stations, { y: jp.railY }); let stops = 0; for (let i = 0; i < 30 * 480; i++) { const w = R.trains.map((t) => t.wait > 0); R.step(1 / 30); R.trains.forEach((t, k) => { if (!w[k] && t.wait > 0) { stops++; const mid = t.cars.reduce((s, c) => s + c.x, 0) / t.cars.length; assert.ok(Math.abs(mid) < 3, `ホームのまん中 ${mid}`); } }); if (i % 60 === 0) for (const a of R.trains) for (const b of R.trains) if (a !== b && a.way === b.way) assert.ok(Math.hypot(a.cars[0].x - b.cars[5].x, a.cars[0].z - b.cars[5].z) > 15); }
  assert.ok(stops >= 8 && stops <= 14, `停車 ${stops}`); for (const t of R.trains) assert.ok(t.v >= 0);
});
