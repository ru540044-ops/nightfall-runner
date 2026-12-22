// 家の暮らし（部屋の効果・食料庫・デリバリー・犬）の純ロジック
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyLife, normalizeLife } from '../addons/life-state.js';
import { CHAINS, MAX_OPEN, mealOf, priceOf, waitOf, placeOrder, arriveOrders, pickupBox, eatMeal, pantryCount } from '../addons/delivery-logic.js';
import { roomAt, roomFloor, bonusRate, sleepClock, BASE_RATE, ROOM_RATE, CYCLE } from '../addons/rooms-logic.js';
import { makeDogs, stepDog, pickFollowers, ringPoint, biteDmg, DOG, DOG_NAMES } from '../addons/dogs-logic.js';
import { roomsOf } from '../addons/lux-layout.js';
import { deckRect } from '../addons/lux-yard.js';
import { tierOf } from '../addons/home-tiers.js';

test('保存データ: 壊れた・細工された値は安全な形に直る', () => {
  assert.deepEqual(normalizeLife(null), emptyLife()); assert.deepEqual(normalizeLife('x'), emptyLife());
  const s = normalizeLife({ power: false, pantry: { 'ramen.zen': 3, 'x y': 5, 'bigb.single': -2, 'cafe.latte': 1e9 }, orders: [{ id: 1, key: 'cafe.latte', ready: 5 }, { id: 'a', key: 'bad key', ready: 1 }], boxes: [{ id: 2, key: 'bigb.double' }, { id: 0, key: 'bigb.double' }], follow: [1, 1, 3, 4, 99, 'x'], seq: -5 });
  assert.equal(s.power, false); assert.deepEqual(s.pantry, { 'ramen.zen': 3 }); assert.equal(s.orders.length, 1); assert.equal(s.boxes.length, 1); assert.deepEqual(s.follow, [1, 3]); assert.equal(s.seq, 1);
  assert.equal(normalizeLife({}).power, true);
});

test('チェーンは架空の 5 社・各 3 品。値段と回復が上の品ほど大きい', () => {
  assert.equal(CHAINS.length, 5); const real = /マクドナルド|マック|ケンタッキー|スターバックス|モス|サブウェイ|ドミノ|ピザハット|吉野家/;
  for (const c of CHAINS) { assert.ok(!real.test(c.name), c.name); assert.equal(c.items.length, 3); for (let i = 1; i < 3; i++) { assert.ok(c.items[i].price > c.items[i - 1].price); assert.ok(c.items[i].hp >= c.items[i - 1].hp); } for (const it of c.items) { assert.ok(it.hp > 0 && it.hp <= 1 && it.en > 0 && it.en <= 1); assert.ok(mealOf(`${c.id}.${it.id}`)); } }
  assert.equal(mealOf('nope.x'), null); assert.equal(mealOf('bigb.zzz'), null);
});

test('注文: 夜は 1.5 倍・遅い。yen が足りない・同時に頼みすぎ・知らない品は断る', () => {
  const k = 'bigb.double', m = mealOf(k); assert.equal(priceOf(m, false), 900); assert.equal(priceOf(m, true), 1350);
  assert.ok(waitOf(m, 0, true) > waitOf(m, 0, false)); assert.ok(waitOf(m, 400, false) > waitOf(m, 0, false)); assert.ok(waitOf(m, 1e6, false) <= 120);
  const L = emptyLife(), a = placeOrder(L, { key: k, balance: 5000, now: 1000, dist: 0, night: false }); assert.ok(a.ok); assert.equal(a.cost, 900); assert.equal(L.orders.length, 0, '元は変わらない'); assert.equal(a.life.orders[0].ready, 1000 + a.wait * 1000);
  assert.ok(!placeOrder(L, { key: k, balance: 899, now: 0 }).ok); assert.ok(!placeOrder(L, { key: 'x.y', balance: 1e9, now: 0 }).ok);
  let cur = L; for (let i = 0; i < MAX_OPEN; i++) { const r = placeOrder(cur, { key: k, balance: 1e9, now: 0 }); assert.ok(r.ok); cur = r.life; } assert.ok(!placeOrder(cur, { key: k, balance: 1e9, now: 0 }).ok);
  assert.equal(new Set(cur.orders.map((o) => o.id)).size, MAX_OPEN, '番号は重ならない');
});

test('届く → 受け取る → 食べる。食料庫がいっぱいなら受け取れない・食べすぎで HP を超えない', () => {
  const r = placeOrder(emptyLife(), { key: 'ramen.zen', balance: 1e6, now: 0 }); const early = arriveOrders(r.life, 1000); assert.equal(early.arrived.length, 0);
  const got = arriveOrders(r.life, 1e9); assert.equal(got.arrived[0].name, '全部のせ'); assert.equal(got.life.orders.length, 0); assert.equal(got.life.boxes.length, 1);
  const id = got.life.boxes[0].id; assert.ok(!pickupBox(got.life, 999, 10).ok); assert.ok(!pickupBox(got.life, id, 0).ok, '食料庫がいっぱい');
  const p = pickupBox(got.life, id, 10); assert.ok(p.ok); assert.equal(p.life.boxes.length, 0); assert.equal(pantryCount(p.life), 1);
  const e = eatMeal(p.life, 'ramen.zen', { hp: 10, maxHp: 100, en: 0.9 }); assert.ok(e.ok); assert.equal(e.addHp, 75); assert.ok(Math.abs(e.addEn - 0.1) < 1e-9, 'スタミナは 1 まで'); assert.equal(pantryCount(e.life), 0);
  const full = eatMeal(p.life, 'ramen.zen', { hp: 100, maxHp: 100, en: 1 }); assert.equal(full.addHp, 0); assert.equal(full.addEn, 0); assert.ok(!eatMeal(emptyLife(), 'ramen.zen', { hp: 1, maxHp: 2, en: 0 }).ok);
});

test('部屋: 豪華な家の寝室・サウナ・大浴場・発電所が見つかる。小・中・大と部屋の外は null', () => {
  for (const id of ['tower', 'shelter', 'secure']) {
    const t = tierOf(id); for (const kind of ['bedroom', 'sauna', 'bath', 'power', 'food', 'changing']) { const r = roomsOf(id).find((x) => x.kind === kind); assert.ok(r, `${id} ${kind}`); const f = r.floor, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; const at = roomAt(id, cx, cz, f * t.fh + 0.1); assert.ok(at && at.kind === kind, `${id} ${kind} 中`); }
    assert.equal(roomAt(id, 9999, 9999, 0.1), null);
  }
  assert.equal(roomAt('s', 0, 0, 0.1), null); assert.equal(roomFloor('tower', 4.1), 1); assert.equal(roomFloor('tower', 999), 5); assert.equal(roomFloor('tower', -9), 0);
});

test('回復: 寝室・サウナ・大浴場は家の中より速い。サウナと大浴場は電気が切れると止まる', () => {
  const at = (k) => ({ kind: k }); for (const k of ['bedroom', 'sauna', 'bath']) { assert.ok(ROOM_RATE[k].hp > BASE_RATE.hp); assert.ok(ROOM_RATE[k].en > BASE_RATE.en); }
  assert.ok(bonusRate(at('sauna'), true).hp > 0); assert.deepEqual(bonusRate(at('sauna'), false), { hp: 0, en: 0 }); assert.deepEqual(bonusRate(at('bath'), false), { hp: 0, en: 0 });
  assert.ok(bonusRate(at('bedroom'), false).hp > 0, 'ベッドに電気は要らない'); assert.deepEqual(bonusRate(at('hall'), true), { hp: 0, en: 0 }); assert.deepEqual(bonusRate(null, true), { hp: 0, en: 0 });
});

test('寝る: 昼は寝られない。夕方〜夜は夜明け（次の周回の 360 秒）へ進む', () => {
  assert.ok(!sleepClock(10).ok); assert.ok(!sleepClock(149.9).ok); assert.ok(!sleepClock(CYCLE - 5).ok, 'もうすぐ朝');
  const a = sleepClock(200); assert.ok(a.ok); assert.equal(a.to, 360); const b = sleepClock(CYCLE * 3 + 250); assert.equal(b.to, CYCLE * 3 + 360); assert.ok(sleepClock(150).ok);
  assert.ok(a.to % CYCLE >= 340, '夜明け');
});

test('犬: 10 匹・名前あり。ついてくるのは最大 2 匹', () => {
  assert.equal(DOG_NAMES.length, 10); assert.equal(new Set(DOG_NAMES).size, 10);
  assert.deepEqual(pickFollowers([3, 3, 5, 7]), [3, 5]); assert.deepEqual(pickFollowers([-1, 12, 'a', 2]), [2]); assert.deepEqual(pickFollowers(null), []);
  assert.ok(biteDmg(20) > biteDmg(1));
  const rect = deckRect(tierOf('tower')), dogs = makeDogs(rect, 100, 200, 44); assert.equal(dogs.length, 10);
  for (const d of dogs) { assert.ok(d.x > 100 + rect.x0 && d.x < 100 + rect.x1 && d.z > 200 + rect.z0 && d.z < 200 + rect.z1, '台の上'); assert.equal(d.y, 44); }
  assert.ok(new Set(dogs.map((d) => `${d.x.toFixed(1)},${d.z.toFixed(1)}`)).size === 10, '重ならない');
  for (let u = 0; u < 1; u += 0.07) { const p = ringPoint(rect, 2.2, u); assert.ok(p.x >= rect.x0 + 2.2 - 1e-9 && p.x <= rect.x1 - 2.2 + 1e-9 && p.z >= rect.z0 + 2.2 - 1e-9 && p.z <= rect.z1 - 2.2 + 1e-9); }
});

test('犬の動き: 見回りは台の上、敵が近づくと追って噛む（間隔つき）、ついてくる犬はプレイヤーの近くに戻る', () => {
  const rect = deckRect(tierOf('tower')), mk = () => makeDogs(rect, 0, 0, 44)[0], base = { rect, cx: 0, cz: 0, baseY: 44, player: { x: 500, y: -18, z: 500 }, foes: [] };
  const p = mk(), x0 = p.x, z0 = p.z; for (let i = 0; i < 20; i++) assert.equal(stepDog(p, 0.1, base), null); assert.ok(Math.hypot(p.x - x0, p.z - z0) > 1, '動く'); assert.equal(p.state, 'patrol'); assert.equal(p.y, 44);
  const c = mk(), foe = { ref: { id: 1 }, x: c.x + 6, y: 44, z: c.z, }; let bit = 0; for (let i = 0; i < 40; i++) { const r = stepDog(c, 0.1, { ...base, foes: [{ ...foe, x: foe.x, z: foe.z }] }); if (r) bit++; }
  assert.ok(bit >= 2 && bit <= 5, `噛む回数 ${bit}`); assert.equal(c.state, 'chase');
  const below = mk(); for (let i = 0; i < 30; i++) assert.equal(stepDog(below, 0.1, { ...base, foes: [{ ref: {}, x: below.x + 3, y: 44 - 62, z: below.z }] }), null); assert.equal(below.state, 'patrol', '62 m 下の街の敵は追わない');
  const far = mk(); stepDog(far, 0.1, { ...base, foes: [{ ref: {}, x: 9999, y: 0, z: 9999 }] }); assert.equal(far.state, 'patrol', '遠い敵は追わない');
  const f = mk(); f.follow = true; f.x = 0; f.z = 0; const ctx = { ...base, player: { x: 80, y: -18, z: 80 } }; stepDog(f, 0.1, ctx); assert.ok(Math.hypot(f.x - 80, f.z - 80) < 8, '遠すぎたら隣へ'); assert.equal(f.y, -18);
  for (let i = 0; i < 30; i++) stepDog(f, 0.1, { ...ctx, player: { x: 90, y: -18, z: 80 } }); assert.ok(Math.hypot(f.x - 90, f.z - 80) < DOG.hold + 1.5, 'ついていく');
});
