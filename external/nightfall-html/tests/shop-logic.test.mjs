import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../addons/shop-logic.js';
import { createShop } from '../addons/shop-ui.js';

// 本物の PANTRY と同じ形（拾える食材と * ドロップ品）
const PANTRY = {
  heal: 'りんご *卵 はちみつ *牛乳缶 赤にんじん 月見草 命の実 黄金りんご 女王の蜜 不死鳥の卵',
  power: 'にんにく *干し肉 しょうが *豆缶 鬼とうがらし *猛牛の缶詰 雷の根 竜の爪の実 炎帝ペッパー 鬼神の角',
};
const ITEMS = new Map();
ITEMS.set('空の実', { name: '空の実', kind: 'glide', grade: 5, loot: false });
for (const [kind, list] of Object.entries(PANTRY)) list.split(' ').forEach((w, i) => {
  const name = w.replace('*', ''); ITEMS.set(name, { name, kind, grade: [1, 1, 2, 2, 3, 3, 4, 5, 6, 7][i], loot: w[0] === '*' });
});
const items = [...ITEMS.values()];

test('ドロップ品と空の実は売らない', () => {
  for (const b of [1, 2, 3, 4, 5]) {
    const names = L.assortment('citadel', 'XL', items, b).map((e) => e.name);
    for (const n of ['卵', '牛乳缶', '干し肉', '豆缶', '猛牛の缶詰', '空の実']) assert.ok(!names.includes(n), n);
  }
});

test('規模ごとの最高ランク: 中3 / 大5 / 巨大7', () => {
  const max = (siteId, size) => Math.max(...[...Array(40).keys()].flatMap((b) => L.assortment(siteId, size, items, b).map((e) => e.grade)));
  assert.equal(max('hamlet', 'M'), 3);
  assert.equal(max('village', 'L'), 5);
  assert.equal(max('citadel', 'XL'), 7);
});

test('価格表と在庫上限（計画どおり）', () => {
  assert.deepEqual(L.PRICE, { 1: 6, 2: 12, 3: 24, 4: 40, 5: 90, 6: 140, 7: 200 });
  const e = L.assortment('citadel', 'XL', items, 1);
  for (const x of e) { assert.equal(x.price, L.PRICE[x.grade]); assert.equal(x.max, L.STOCK_MAX[x.grade]); }
});

test('品揃えは同じ店・同じ時間なら同じ、時間が変わると入れ替わる', () => {
  assert.deepEqual(L.assortment('fort', 'L', items, 7), L.assortment('fort', 'L', items, 7));
  const set = (b) => L.assortment('fort', 'L', items, b).map((e) => e.name).join();
  assert.ok(new Set([...Array(30).keys()].map(set)).size > 3, '入れ替わりが少なすぎる');
  assert.notEqual(L.assortment('fort', 'L', items, 3).map((e) => e.name).join(), L.assortment('village', 'L', items, 3).map((e) => e.name).join() + 'x');
});

test('購入判定: 所持金不足・売り切れ・99個上限', () => {
  const entry = { name: 'りんご', kind: 'heal', grade: 1, price: 6, max: 2 };
  let st = L.freshState(null, 5);
  assert.deepEqual(L.canBuy({ state: st, siteId: 'fort', entry, balance: 5, held: 0 }), { ok: false, reason: 'money' });
  assert.equal(L.canBuy({ state: st, siteId: 'fort', entry, balance: 6, held: 99 }).reason, 'cap');
  assert.equal(L.canBuy({ state: st, siteId: 'fort', entry, balance: 6, held: 0 }).ok, true);
  L.recordSale(st, 'fort', 'りんご'); L.recordSale(st, 'fort', 'りんご');
  assert.equal(L.canBuy({ state: st, siteId: 'fort', entry, balance: 99, held: 0 }).reason, 'soldout');
  assert.equal(L.canBuy({ state: st, siteId: 'village', entry, balance: 99, held: 0 }).ok, true, '店ごとに独立');
  assert.equal(L.remaining(L.freshState(st, 6), 'fort', entry), 2, '時間帯が変わると在庫が戻る');
});

function fakeEnv(scrap) {
  const store = new Map(), bag = {};
  const G = { gear: { data: () => ({ scrap: G._s }), spend: (n) => (G._s < n ? false : (G._s -= n, true)) }, _s: scrap };
  const kitchen = { bag, get: (n, k = 1) => { bag[n] = (bag[n] || 0) + k; } };
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const KINDS = { heal: { name: '回復' }, power: { name: '力' } };
  const TIERS = ['弱い', 'ちょい弱い', 'ちょい普通', '普通', 'ちょい強い', '強い', '最強'];
  return { G, kitchen, storage, KINDS, TIERS, bag, store };
}

test('画面操作: 入店→種類→購入→ネジが減って袋に入り、保存される', () => {
  const env = fakeEnv(100);
  const shop = createShop({ ...env, ITEMS, L, now: () => 5 * L.BUCKET_MS });
  const r = shop.step('groceries', 'village');
  assert.ok(r.text.includes('ネジ 100'));
  const heal = r.buttons.find((b) => b[0] === 'sg:k:heal'); assert.ok(heal);
  const page = shop.step('sg:k:heal', 'village');
  const apple = page.buttons.find((b) => b[0].startsWith('sg:b:heal:りんご')); assert.ok(apple, 'りんごが並ぶ');
  const done = shop.step(apple[0], 'village');
  assert.equal(env.G._s, 94); assert.equal(env.bag['りんご'], 1);
  assert.ok(done.text.includes('まいど'));
  assert.ok(env.store.get('nr-super').includes('りんご'), '売り切れ管理が保存される');
});

test('画面操作: ネジ不足では買えず、袋もネジも変わらない。再読込でも在庫は戻らない', () => {
  const env = fakeEnv(3);
  const mk = () => createShop({ ...env, ITEMS, L, now: () => 5 * L.BUCKET_MS });
  let shop = mk();
  const r = shop.step('sg:b:heal:りんご', 'village');
  assert.ok(r.text.includes('ネジが足りない'));
  assert.equal(env.G._s, 3); assert.equal(env.bag['りんご'], undefined);
  env.G._s = 1000;
  for (let i = 0; i < 5; i++) shop.step('sg:b:heal:りんご', 'village');
  shop = mk();                                        // ページ再読込相当
  const again = shop.step('sg:b:heal:りんご', 'village');
  assert.ok(again.text.includes('売り切れ'), '再読込で在庫が復活しない');
  assert.equal(env.bag['りんご'], 5);
});

test('キャンプ(店なし)では null', () => {
  const env = fakeEnv(10);
  assert.equal(createShop({ ...env, ITEMS, L }).step('groceries', 'camp'), null);
});

test('縄: 店のトップに縄の項目が出て、買うとネジが減って縄が増える（上限・ネジ不足は断る）', () => {
  const env = fakeEnv(100); let n = 0;
  globalThis.__nrRope = { price: 30, cap: 2, count: () => n, add: (k = 1) => { n += k; } };
  try {
    const shop = createShop({ ...env, ITEMS, L, now: () => 5 * L.BUCKET_MS });
    const root = shop.step('groceries', 'village');
    const btn = root.buttons.find((b) => b[0] === 'sg:rope'); assert.ok(btn, '縄の項目がある'); assert.ok(btn[1].includes('30ネジ'));
    const r = shop.step('sg:rope', 'village'); assert.equal(env.G._s, 70); assert.equal(n, 1); assert.ok(r.text.includes('縄を渡した'));
    shop.step('sg:rope', 'village'); assert.equal(n, 2);
    const full = shop.step('sg:rope', 'village'); assert.equal(n, 2); assert.equal(env.G._s, 40); assert.ok(full.text.includes('まで持てる'), '上限');
    n = 0; env.G._s = 10; const poor = shop.step('sg:rope', 'village'); assert.equal(n, 0); assert.ok(poor.text.includes('ネジが足りない'));
  } finally { delete globalThis.__nrRope; }
});
test('縄: 縄の機能がない（試験環境など）なら、店のトップに項目を出さない', () => {
  const shop = createShop({ ...fakeEnv(100), ITEMS, L, now: () => 5 * L.BUCKET_MS });
  assert.ok(!shop.step('groceries', 'village').buttons.some((b) => b[0] === 'sg:rope'));
});
