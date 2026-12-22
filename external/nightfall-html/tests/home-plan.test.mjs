// 自宅の設計（純ロジック）。大きさの段階・箱の表・置き場所の探し方・ガレージ・倉庫
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, tierOf, nextTier, garageW, elevOf, BASIC } from '../addons/home-tiers.js';
import { plot, inside, bays, boxesOf, ESTATE, GROUND_Y, doorFront, terminal } from '../addons/home-plan.js';

test('段階: 小は無料・値段は上がる・ガレージと倉庫が増える・知らない id は小', () => {
  assert.equal(TIERS[0].price, 0); assert.deepEqual(TIERS.map((t) => t.id), ['s', 'm', 'l', 'tower', 'shelter', 'secure']); assert.deepEqual(BASIC, ['s', 'm', 'l']);
  for (let i = 1; i < TIERS.length; i++) { assert.ok(TIERS[i].price > TIERS[i - 1].price); assert.ok(TIERS[i].bays >= TIERS[i - 1].bays); assert.ok(TIERS[i].storage > TIERS[i - 1].storage); if (!TIERS[i].lux) assert.ok(TIERS[i].w > TIERS[i - 1].w); }
  assert.equal(tierOf('zzz').id, 's'); assert.equal(nextTier('s').id, 'm'); assert.equal(nextTier('secure'), null); assert.equal(nextTier('l').id, 'tower'); assert.equal(tierOf('secure').price, 3000000000);
  assert.ok(tierOf('s').w * tierOf('s').d >= 14 * 11, '前の家より広い');
});
test('箱の表: 数は少なく（ドローコールを抑える）・数値は有限・固体は壁などだけ', () => {
  for (const t of TIERS) {
    const list = boxesOf(t.id); assert.ok(list.length > 20 && list.length < (t.lux ? 4600 : 1300), t.id + ' ' + list.length);
    for (const b of list) { assert.equal(b.length, 8); assert.ok(b.slice(0, 6).every(Number.isFinite), t.id); assert.ok(b[3] > 0 && b[4] > 0 && b[5] > 0); }
    const solid = list.filter((b) => b[7]).length; assert.ok(solid >= 6 && solid < list.length, `固体 ${solid}`);
  }
});
test('ガレージ: 台数ぶんの置き場があり、家の中にある（大きいほど多い）', () => {
  for (const t of TIERS) { const b = bays(t.id); assert.equal(b.length, t.bays); for (const s of b) { assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z)); assert.equal(inside(t.id, { x: 0, z: 0 }, s.x, s.z, 0.5), true, t.id); } }
  assert.ok(garageW(tierOf('l')) > garageW(tierOf('s')));
  assert.equal(inside('s', { x: 0, z: 0 }, 500, 500), false);
  const d = doorFront('s'); assert.ok(d.z > tierOf('s').d / 2 + 2, '玄関の前は本体の外側'); assert.equal(inside('s', { x: 0, z: 0 }, d.x, d.z, 0), true, '玄関の前は台の上');
  assert.ok(Number.isFinite(terminal('s').x));
});
test('置き場所: どの段階も、街のいちばん高い建物（約 +21）より上の空中。場所は 1 つに決まっている', () => {
  assert.equal(GROUND_Y, -18); assert.deepEqual(ESTATE, { x: -10, z: -70 }); for (const t of TIERS) assert.equal(GROUND_Y + elevOf(t.id), 44, t.id);
});
