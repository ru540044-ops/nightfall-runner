// スマホの規則と倉庫（純ロジック）
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeCheck, COOLDOWN_MS, rideLabel, rideList, toward, isNight } from '../addons/phone-logic.js';
import { emptyStore, normalize, depositWeapon, withdrawWeapon, depositMat, withdrawMat, moveBandages, setParked, loadGarage, saveGarage, BAG_WEAPONS, used, GARAGE_KEY } from '../addons/garage-logic.js';

test('家に帰る: 地下・運転中・追跡中・もう家にいる・待ち時間は不可。無料なら通る', () => {
  const ok = { deep: false, driving: false, chased: false, atHome: false, last: 0, now: 1e6 };
  assert.equal(homeCheck(ok).ok, true);
  for (const k of ['deep', 'driving', 'chased', 'atHome']) assert.equal(homeCheck({ ...ok, [k]: true }).ok, false, k);
  const w = homeCheck({ ...ok, last: 1e6 - 1000 }); assert.equal(w.ok, false); assert.match(w.msg, /あと \d+ 秒/);
  assert.equal(homeCheck({ ...ok, last: 1e6 - COOLDOWN_MS - 1 }).ok, true);
  assert.equal(homeCheck({ ...ok, deep: true, chased: true, last: 1e6, free: true }).ok, true);
});
test('乗り物の名前・方角と距離・夜の判定', () => {
  const types = { car: { names: ['ボロ車', '乗用車', 'スーパーカー'] }, bike: { names: ['自転車', 'バイク', 'レーサー'] } };
  assert.deepEqual(rideLabel('car.std', types), { type: 'car', grade: 'std', label: '乗用車' });
  assert.equal(rideLabel('boat.std', types), null); assert.equal(rideLabel('car.zzz', types), null); assert.equal(rideLabel('__proto__.std', types), null);
  assert.equal(rideList(['car.std', 'x.y', 'bike.rich'], types).length, 2);
  assert.deepEqual(toward({ x: 0, z: 0 }, { x: 0, z: -10 }), { dist: 10, dir: '北' }); assert.equal(toward({ x: 0, z: 0 }, { x: 10, z: 0 }).dir, '東'); assert.equal(toward({ x: 0, z: 0 }, { x: 0, z: 10 }).dir, '南');
  assert.equal(isNight(' night '), true); assert.equal(isNight('DAY'), false);
});
test('倉庫: 武器は最後の 1 本を残す・上限・出し入れで数が変わらない・包帯と素材', () => {
  const bag = { weapons: [{ type: 'pipe', grade: 'a' }, { type: 'axe', grade: 'b' }], mats: { wood: 5 }, bandages: 3, index: 1 };
  const d = depositWeapon(bag, emptyStore(), 0, 5); assert.equal(d.ok, true); assert.equal(d.bag.weapons.length, 1); assert.equal(d.store.weapons.length, 1);
  assert.equal(bag.weapons.length, 2, '元の持ち物は書きかえない');
  assert.equal(depositWeapon(d.bag, d.store, 0, 5).ok, false, '最後の 1 本は預けられない');
  assert.equal(depositWeapon(bag, normalize({ weapons: [1, 2, 3].map((n) => ({ type: 'w' + n })) }), 0, 3).ok, false, '倉庫がいっぱい');
  const back = withdrawWeapon(d.bag, d.store, 0); assert.equal(back.ok, true); assert.equal(back.bag.weapons.length, 2); assert.equal(used(back.store), 0);
  const full = { weapons: Array.from({ length: BAG_WEAPONS }, (_, i) => ({ type: 'w' + i })), mats: {}, bandages: 0 };
  assert.equal(withdrawWeapon(full, normalize({ weapons: [{ type: 'x' }] }), 0).ok, false, '持ち物がいっぱい');
  const m = depositMat(bag, emptyStore(), 'wood', 3, 5); assert.equal(m.bag.mats.wood, 2); assert.equal(m.store.mats.wood, 3);
  const m2 = withdrawMat(m.bag, m.store, 'wood', 99); assert.equal(m2.bag.mats.wood, 5); assert.equal(m2.store.mats.wood, undefined);
  assert.equal(depositMat(bag, emptyStore(), 'iron', 1, 5).ok, false);
  const b = moveBandages(bag, emptyStore(), 2, true); assert.equal(b.bag.bandages, 1); assert.equal(b.store.bandages, 2); assert.equal(moveBandages(bag, emptyStore(), 1, false).ok, false);
  assert.equal(depositWeapon(bag, emptyStore(), -1, 5).ok, false); assert.equal(depositWeapon(bag, emptyStore(), 1.5, 5).ok, false);
});
test('倉庫の保存・復元・壊れた値・駐車の記録', () => {
  const m = new Map(); const st = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
  const s = setParked(emptyStore(), 'car.std', true); assert.deepEqual(s.parked, ['car.std']); assert.deepEqual(setParked(s, 'car.std', false).parked, []);
  assert.equal(saveGarage(st, s), true); assert.deepEqual(loadGarage(st).parked, ['car.std']);
  m.set(GARAGE_KEY, '{oops'); assert.deepEqual(loadGarage(st), emptyStore());
  assert.deepEqual(normalize({ weapons: 5, mats: { a: -3, b: 'x' }, bandages: -1, parked: [1, 'ok'] }).mats, {}); assert.equal(normalize(null).bandages, 0);
});
