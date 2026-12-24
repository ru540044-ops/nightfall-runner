// 料理: 店の品書き・料理の形・レシピ・材料・星と料理レベル
import assert from 'node:assert/strict';
import test from 'node:test';
import { MENUS, menuOf, served } from '../../openworld/src/play/menus.js';
import { FISHES, FOODS, RECIPES, STEPS, freshCook, lacks, levelOf, mealOf, starsOf, stepOf, sum, tally, use } from '../../openworld/src/play/recipes.js';
import { ACTS } from '../../openworld/src/play/stream-rules.js';
import { KIND_OF, SHOP } from '../../openworld/src/play/shops.js';
import { FULL, fill } from '../../openworld/src/play/wallet.js';
import { COOKING } from '../../openworld/src/world/shop/cooking.js';
import { DISHES } from '../../openworld/src/world/shop/dishes.js';
import { createKit } from '../../openworld/src/world/home/kit.js';
import { createMesher } from '../../openworld/src/world/jp/mesh.js';
import { pack } from '../../openworld/src/world/chunk.js';

const build = (f, ...a) => { const M = createMesher(0, 0); M.at(0, 0, 0, 0); f(createKit(M, M, { wood: 0x6a4830, dark: 0x1c1f24 }, () => 0.5), ...a); return pack(M); };
test('料理の形は 130 種類以上。壊れた点・向きの無い点が無く、重すぎない', () => {
  assert.ok(Object.keys(DISHES).length >= 130); const all = [...Object.entries(DISHES).map(([k, f]) => [k, build(f)]), ...Object.entries(COOKING).map(([k, f]) => [k, build(f, [0xf0803a, 0xb8dc8a])])];
  for (const [k, g] of all) { assert.ok(g.idx.length / 3 < 12000, `${k} 三角形 ${g.idx.length / 3}`); for (let i = 0; i < g.pos.length; i++) assert.ok(Number.isFinite(g.pos[i]), k); for (let i = 0; i < g.nor.length; i += 4) assert.ok(g.nor[i] || g.nor[i + 1] || g.nor[i + 2], k + ' 向きが無い'); for (let i = 1; i < g.pos.length; i += 3) assert.ok(g.pos[i] > -0.02 && g.pos[i] < 0.3, k + ' 高さ ' + g.pos[i]); }
});
test('店の品書きは 150 品以上。全部に形があり、同じ店に同じ品が無い', () => {
  let n = 0; for (const [k, L] of Object.entries(MENUS)) { assert.ok(SHOP[k], k); assert.ok(L.length >= 3, k); assert.equal(new Set(L.map((q) => q[0])).size, L.length, k); for (const it of menuOf(k)) { n++; assert.ok(DISHES[it.dish], `${k} ${it.t}: ${it.dish}`); assert.ok(it.yen > 0 && it.food > 0 && it.food <= 100 && it.mood > 0, it.t); } for (let h = 0; h < 24; h++) assert.ok(menuOf(k).filter((it) => served(it, h)).length >= 3, `${k} ${h} 時に出せる物が少ない`); }
  assert.ok(n >= 150, '品の数 ' + n); for (const land of ['jp', 'us']) assert.ok(new Set(KIND_OF[land].filter((k) => MENUS[k])).size >= 9, land);
});
test('朝だけの品は朝に、夜だけの品は夜と真夜中に出る', () => { const am = { when: [5, 11] }, night = { when: [17, 29] }; assert.deepEqual([4, 5, 10, 11, 20].map((h) => served(am, h)), [false, true, true, false, false]); assert.deepEqual([12, 17, 23, 2, 6].map((h) => served(night, h)), [false, true, true, true, false]); });
test('全部のレシピが、売っている材料と魚で作れて、形と手順がある', () => {
  assert.ok(RECIPES.length >= 24); assert.equal(new Set(RECIPES.map((q) => q.id)).size, RECIPES.length);
  for (const q of RECIPES) { assert.ok(DISHES[q.dish], q.id); assert.ok(q.steps.length >= 2 && q.steps.length <= 4, q.id); for (const k of q.need) assert.ok(k === 'fish' || FOODS[k], `${q.id} ${k}`); for (const s of q.steps) { const [k, what] = s.split(':'); assert.ok(STEPS[k], s); if (what) assert.ok(q.need.includes(what), `${q.id}: 使わない材料 ${what} を切っている`); const o = stepOf(s, 1); assert.ok(!o.title.includes('%') && o.times > 0 && o.wide > 0.1 && o.wide < 0.4, s); assert.ok(!o.prop || COOKING[o.prop], s); } }
  for (let l = 1; l <= 5; l++) assert.ok(RECIPES.some((q) => q.lv === l), 'レベル ' + l); for (const k in FOODS) assert.ok(RECIPES.some((q) => q.need.includes(k)), '使い道の無い材料 ' + k); assert.ok(RECIPES.some((q) => q.lv === 1 && q.need.every((k) => k !== 'fish' && FOODS[k][3])), 'コンビニだけで作れる品が無い');
});
test('材料: 足りない物が分かり、作ると減る。魚は安い物から使う', () => {
  const q = RECIPES.find((v) => v.id === 'kaisen'), pantry = { rice: 1, shrimp: 2, egg: 1 }, bag = {}; assert.deepEqual(lacks(q, pantry, bag), ['fish']); assert.equal(use(q, pantry, bag), false); assert.deepEqual(pantry, { rice: 1, shrimp: 2, egg: 1 }); Object.assign(bag, { maguro: 1, aji: 1 }); assert.ok(use(q, pantry, bag)); assert.deepEqual(pantry, { shrimp: 1 }); assert.deepEqual(bag, { maguro: 1 });
  const two = RECIPES.find((v) => v.id === 'onigiri'); assert.deepEqual(lacks(two, { rice: 1 }, {}), ['rice']); assert.deepEqual(tally(two.need), ['米 × 2']); assert.equal(sum(two.need), 360); assert.deepEqual(FISHES[0], 'aji');
});
test('星が多いほど回復し、作るほど料理レベルが上がる。自分で作ると、店より安い', () => {
  assert.deepEqual([starsOf(6, 6), starsOf(4, 6), starsOf(1, 6)], [3, 2, 1]); const q = RECIPES[0], a = mealOf(q, 1), b = mealOf(q, 2), c = mealOf(q, 3); assert.ok(a.food < b.food && b.food < c.food && a.mood < c.mood); assert.deepEqual([0, 5, 14, 30, 54, 999].map(levelOf), [1, 2, 3, 4, 5, 5]);
  const cost = sum(RECIPES.find((v) => v.id === 'yakimeshi').need); assert.ok(cost < 780, 'チャーハンの材料 ' + cost); assert.ok(ACTS.cook.heat < 0);
});
test('古いセーブに、冷蔵庫と料理の腕前が足される', () => { const s = fill({ homes: [], yen: 1, bag: { bento: 2 } }); assert.deepEqual(s.pantry, {}); assert.deepEqual(s.cook, freshCook()); assert.equal(s.bag.bento, 2); s.cook = { xp: 9 }; fill(s); assert.deepEqual(s.cook, { xp: 9, best: {}, made: 0 }); assert.notEqual(s.pantry, FULL.pantry); });
