import test from 'node:test';
import assert from 'node:assert/strict';
import { packRoots, unpackRoots, pickFollowers, ring } from '../addons/deep-sync.js';
import { nearGate, gatePlan } from '../addons/deep-gate.js';

test('UV の根の保存形式: 往復できて、壊れた値は全部 OFF', () => {
  const roots = [{ on: true }, { on: false }, { on: true }];
  assert.equal(packRoots(roots), '101'); assert.deepEqual(unpackRoots('101', 3), [true, false, true]);
  assert.deepEqual(unpackRoots(null, 3), [false, false, false]); assert.deepEqual(unpackRoots(42, 2), [false, false]); assert.deepEqual(unpackRoots('1', 3), [true, false, false]);
});
test('追ってくる敵: 追跡中・生存・近い・同じ高さのものを、近い順に上限まで', () => {
  const p = { x: 0, y: -18, z: 0 }, mk = (x, o = {}) => ({ p: { x, y: -18, z: 0 }, hunt: true, dead: false, gone: false, ...o });
  const list = [mk(5), mk(20), mk(50), mk(3, { dead: true }), mk(4, { hunt: false }), mk(6, { p: { x: 6, y: 0, z: 0 } }), mk(2)];
  assert.deepEqual(pickFollowers(list, p, { max: 2 }).map((a) => a.p.x), [2, 5]);
  assert.equal(pickFollowers(list, p, { max: 9 }).length, 3);
  assert.deepEqual(pickFollowers([], p), []);
});
test('出口のまわりに敵を並べる: 全員が出口から同じ距離', () => {
  const r = ring(10, 20, 5, 7); assert.equal(r.length, 5);
  for (const q of r) assert.ok(Math.abs(Math.hypot(q.x - 10, q.z - 20) - 7) < 1e-9);
  assert.deepEqual(ring(0, 0, 0), []);
});
test('入口: 集落ごとに 1 つ・camp には置かない・踏んだら近い入口を返す', () => {
  const sites = [{ id: 'camp', x: 48, z: 0 }, { id: 'hamlet', x: -96, z: 78, x1: -60, name: 'ふたば' }, { id: 'village', x: 180, z: -221 }, { id: 'fort', x: -252, z: -247 }, { id: 'citadel', x: 156, z: 10 }];
  const g = gatePlan(sites); assert.equal(g.length, 4); assert.ok(!g.some((x) => x.id === 'gate-camp'));
  assert.deepEqual(g[0], { id: 'gate-hamlet', name: 'ふたば', x: -40, y: -18, z: 78 });
  assert.equal(nearGate(g, { x: -40.5, y: -18, z: 78.5 }).id, 'gate-hamlet');
  assert.equal(nearGate(g, { x: -40, y: 0, z: 78 }), null, '屋上の高さでは反応しない');
  assert.equal(nearGate(g, { x: 0, y: -18, z: 0 }), null);
  assert.deepEqual(gatePlan([]), []);
});
