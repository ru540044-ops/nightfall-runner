// 自宅の設計（純ロジック）。大きさの段階・箱の表・置き場所の探し方・ガレージ・倉庫
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, tierOf, nextTier, garageW, BASIC } from '../addons/home-tiers.js';
import { plot, inside, bays, boxesOf, blocked, findSpot, GROUND_Y, doorFront, terminal } from '../addons/home-plan.js';

test('段階: 小は無料・値段は上がる・ガレージと倉庫が増える・知らない id は小', () => {
  assert.equal(TIERS[0].price, 0); assert.deepEqual(TIERS.map((t) => t.id), ['s', 'm', 'l', 'tower', 'shelter', 'secure']); assert.deepEqual(BASIC, ['s', 'm', 'l']);
  for (let i = 1; i < TIERS.length; i++) { assert.ok(TIERS[i].price > TIERS[i - 1].price); assert.ok(TIERS[i].bays >= TIERS[i - 1].bays); assert.ok(TIERS[i].storage > TIERS[i - 1].storage); if (!TIERS[i].lux) assert.ok(TIERS[i].w > TIERS[i - 1].w); }
  assert.equal(tierOf('zzz').id, 's'); assert.equal(nextTier('s').id, 'm'); assert.equal(nextTier('secure'), null); assert.equal(nextTier('l').id, 'tower'); assert.equal(tierOf('secure').price, 3000000000);
  assert.ok(tierOf('s').w * tierOf('s').d >= 14 * 11, '前の家より広い');
});
test('箱の表: 数は少なく（ドローコールを抑える）・数値は有限・固体は壁などだけ', () => {
  for (const t of TIERS) {
    const list = boxesOf(t.id); assert.ok(list.length > 20 && list.length < (t.lux ? 420 : 120), t.id + ' ' + list.length);
    for (const b of list) { assert.equal(b.length, 8); assert.ok(b.slice(0, 6).every(Number.isFinite), t.id); assert.ok(b[3] > 0 && b[4] > 0 && b[5] > 0); }
    const solid = list.filter((b) => b[7]).length; assert.ok(solid >= 6 && solid < list.length, `固体 ${solid}`);
  }
});
test('ガレージ: 台数ぶんの置き場があり、家の中にある（大きいほど多い）', () => {
  for (const t of TIERS) { const b = bays(t.id); assert.equal(b.length, t.bays); for (const s of b) { assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z)); assert.equal(inside(t.id, { x: 0, z: 0 }, s.x, s.z, 0.5), true, t.id); } }
  assert.ok(garageW(tierOf('l')) > garageW(tierOf('s')));
  assert.equal(inside('s', { x: 0, z: 0 }, 500, 500), false);
  const d = doorFront('s'); assert.equal(inside('s', { x: 0, z: 0 }, d.x, d.z, 0.1), false, '玄関の前は外側');
  assert.ok(Number.isFinite(terminal('s').x));
});
test('置き場所: 道路の高さで、他の建物に重ならず、集落の上を避ける。育てた先（大）の庭も空ける', () => {
  assert.equal(GROUND_Y, -18);
  const roofAbove = { x: -50, X: 50, y: -40, Y: 0, z: -50, Z: 50 };           // 屋上（上面 0）→ 道路から見れば建物の本体
  assert.equal(blocked([roofAbove], 's', 0, 0, {}), true, '建物の中は置けない');
  const ground = { x: -999, X: 999, y: -30, Y: -18, z: -999, Z: 999 };         // 道路の地面（上面 -18）は邪魔にならない
  assert.equal(blocked([ground], 's', 0, 0, {}), false);
  const mine = { x: -3, X: 3, y: -18, Y: -10, z: -3, Z: 3, nrHome: true };
  assert.equal(blocked([mine], 's', 0, 0, {}), false, '自分の家の箱は数えない');
  const wallEast = { x: 24, X: 26, y: -18, Y: -3, z: -2, Z: 2 };   // 小・中・大は大の庭ぶんを先に空ける                // 大の庭（東に広い）にだけ当たる
  assert.equal(blocked([wallEast], 's', 0, 0, { grow: false }), false); assert.equal(blocked([wallEast], 's', 0, 0, { grow: true }), true);
  const site = { x0: -5, x1: 5, z0: -5, z1: 5 }; assert.equal(blocked([], 's', 0, 0, { avoid: [site] }), true);
  assert.equal(blocked([], 's', 200, 0, { avoid: [site] }), false);
});
test('findSpot: いちばん近い空きを返す・全部ふさがれば null・同じ入力は同じ答え', () => {
  const wall = { x: -40, X: 40, y: -40, Y: 0, z: -40, Z: 40 };
  const a = findSpot([wall], 's', { x: 0, z: 6 }, { base: GROUND_Y }), b = findSpot([wall], 's', { x: 0, z: 6 }, { base: GROUND_Y });
  assert.deepEqual(a, b); assert.ok(a && a.r > 40, JSON.stringify(a));
  assert.equal(blocked([wall], 's', a.x, a.z, { base: GROUND_Y }), false);
  assert.equal(findSpot([{ x: -9999, X: 9999, y: -40, Y: 0, z: -9999, Z: 9999 }], 's', { x: 0, z: 0 }, { base: GROUND_Y, maxR: 100 }), null);
});
