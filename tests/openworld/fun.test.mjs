// 遊び: バスケの投げ方・ドリフトの点・まわりの音の決まり
import assert from 'node:assert/strict';
import test from 'node:test';
import { arc, createShot, pointsAt, rimOf, wideAt } from '../../openworld/src/play/basket.js';
import { createDrift } from '../../openworld/src/play/drift.js';
import { LEVELS, chartOf, createJudge, rankOf } from '../../openworld/src/play/chart.js';
import { seaNear } from '../../openworld/src/audio/scene.js';
import { LANDS } from '../../openworld/src/world/lands.js';

test('バスケ: 入る球は輪のまん中を通り、外れた球は通らない。最後は床に落ちて止まる', () => {
  const rim = rimOf({ x: 10, y: 0.1, z: 5, yaw: Math.PI / 2 }); assert.ok(Math.abs(rim.x - 11.62) < 0.01 && Math.abs(rim.z - 5) < 0.01);
  for (const d of [2, 4.6, 7, 9]) for (const ok of [true, false]) { const S = createShot(), a = { x: rim.x + d, y: 2.2, z: rim.z }; S.throw(a, rim, ok, 0.1, () => 0.3); let ev = [], near = 9, top = 0; for (let k = 0; k < 400 && S.on; k++) { const e = S.step(1 / 60, () => 0.3); if (e) ev.push(e); top = Math.max(top, S.p.y); if (e === 'in' || e === 'rim') near = Math.hypot(S.p.x - rim.x, S.p.y - rim.y, S.p.z - rim.z); } assert.equal(ev[0], ok ? 'in' : 'rim'); assert.ok(near < 0.62, d + ' ' + near); assert.ok(top > rim.y + 0.25, '輪より高く上がる ' + d); assert.ok(!S.on && S.p.y >= 0.1); }
  assert.ok(wideAt(2) > wideAt(8) && wideAt(20) >= 0.1); assert.equal(pointsAt(5), 2); assert.equal(pointsAt(7), 3); const v = arc({ x: 0, y: 0, z: 0 }, { x: 3, y: 1, z: 0 }, 1); assert.ok(Math.abs(v[1] - 5.9) < 1e-9);
});
test('ドリフト: すべっている間だけ点が増え、ぶつかると消え、やめると決まる', () => {
  const D = createDrift(); for (let k = 0; k < 120; k++) assert.equal(D.step(1 / 60, { v: 16, slip: 0.6, crash: 0 }), null); const s = D.score; assert.ok(s > 150 && s < 3000, s); assert.equal(D.chain, 2); let e = null; for (let k = 0; k < 80 && !e; k++) e = D.step(1 / 60, { v: 16, slip: 0, crash: 0 }); assert.deepEqual(e, { ev: 'end', score: s }); assert.equal(D.on, false);
  for (let k = 0; k < 60; k++) D.step(1 / 60, { v: 16, slip: 0.6, crash: 0 }); assert.equal(D.step(1 / 60, { v: 3, slip: 0, crash: 9 }).ev, 'crash'); assert.equal(D.score, 0); for (let k = 0; k < 90; k++) assert.equal(D.step(1 / 60, { v: 3, slip: 0.9, crash: 0 }), null);
});
test('波の音: 海や川の近くだけで聞こえる', () => { const us = LANDS.us(), jp = LANDS.jp(); assert.equal(seaNear(us, 0, 0), 0); assert.ok(jp.green(30, -1120) > jp.green(0, 0) && us.green(-200, -1300) > us.green(0, 0)); assert.ok(seaNear(us, -1120, 0) > 0.3); assert.equal(seaNear(jp, 0, 0), 0); });
test('太鼓ゲーム: 譜面は拍に合い、ぴったりたたけば 100 点、何もしなければ 0 点', () => {
  for (const L of LEVELS) for (const seed of [1, 7, 300]) { const c = chartOf(L.id, 124, seed), s = 60 / 124 / 4; assert.ok(c.length > 18 && c.length < 160, L.id + c.length); for (let i = 0; i < c.length; i++) { const k = c[i].t / s; assert.ok(Math.abs(k - Math.round(k)) < 1e-6); if (i) assert.ok(c[i].t - c[i - 1].t > 0.1, '近すぎる'); } const J = createJudge(c); for (const n of c) { J.step(n.t); assert.equal(J.tap(n.t + 0.02, n.kind), '良'); } J.step(1e3); assert.equal(J.score, 100); assert.equal(J.best, c.length); assert.ok(J.done); const Z = createJudge(c); assert.equal(Z.tap(c[0].t, 1 - c[0].kind), c[1] && c[1].kind !== c[0].kind && c[1].t - c[0].t < 0.12 ? '良' : ''); Z.step(1e3); assert.equal(Z.score, 0); assert.equal(Z.miss, c.length); }
  assert.ok(chartOf('hard', 124, 3).length > chartOf('easy', 124, 3).length); assert.equal(rankOf(96), 'S'); assert.equal(rankOf(10), 'C');
});
test('釣りは、川・港・アメリカの浜と桟橋でできて、街の中ではできない', async () => {
  const { waterAhead } = await import('../../openworld/src/play/fishing.js'), { LANDS: L } = await import('../../openworld/src/world/lands.js'), jp = L.jp(), us = L.us(), at = (l, x, y, z, yaw) => waterAhead(l, { x, y, z, yaw });
  assert.ok(at(jp, 120, 0, 812, 0) || at(jp, 80, 0, 820, 0), '川'); assert.ok(at(jp, 560, 0.1, 1193, 0), '港'); assert.ok(at(us, -1100, -0.7, 60, -Math.PI / 2), '浜'); assert.ok(!at(jp, 9, 0.1, 30, 0)); assert.ok(!at(jp, 560, 0.1, 1193, Math.PI)); assert.ok(!at(us, 11, 0.1, 40, 0));
});
