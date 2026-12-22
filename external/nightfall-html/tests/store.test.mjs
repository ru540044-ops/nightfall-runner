import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { storePlan, storeSpec, DOOR_W, WALL } from '../addons/store-plan.js';
import { storeGoods } from '../addons/store-goods.js';
import { CELLS, PACKS, packsOf } from '../addons/store-print.js';
import { buildStore } from '../addons/store3d.js';
import { MATS } from '../addons/home-mats.js';
import { decodeModel } from '../addons/home-models.js';
import { STORE } from '../addons/layout.js';

const FOODS = JSON.parse(fs.readFileSync(new URL('../assets/store/foods.json', import.meta.url))), SIZES = Object.entries(STORE);

test('店の形: 材質が実在し、数が多すぎない', () => {
  for (const [k, S] of SIZES) { const p = storePlan(S); assert.ok(p.boxes.length < 420, k); for (const b of p.boxes) { assert.ok(MATS[b[6]], b[6]); assert.ok(b.slice(0, 6).every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0); } }
});
test('店の中: 入口から、棚の間・冷蔵ケースの前・青果の台の前まで歩いて行ける', () => {
  for (const [k, S] of SIZES) {
    const { solids, spec: s } = storePlan(S), R = 0.36, st = 0.1, hit = (x, z) => solids.some((b) => b[1] - b[4] / 2 < 1.6 && b[1] + b[4] / 2 > 0.3 && Math.abs(x - b[0]) < b[3] / 2 + R && Math.abs(z - b[2]) < b[5] / 2 + R);
    const seen = new Set(), q = [[Math.round(s.doorX * 10) / 10, Math.round(s.zf * 10 + 15) / 10]], key = (x, z) => Math.round(x / st) + ',' + Math.round(z / st); seen.add(key(...q[0]));
    while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const X = Math.round((x + a) * 10) / 10, Z = Math.round((z + b) * 10) / 10, kk = key(X, Z); if (seen.has(kk) || Math.abs(X) > s.xr - WALL || Z < s.zb || Z > s.zf + 1.6 || hit(X, Z)) continue; seen.add(kk); q.push([X, Z]); } }
    const near = (x, z) => { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (seen.has(key(x + a * st, z + b * st))) return true; return false; };
    assert.ok(near(s.doorX, s.zf - 1), k + ': 入口'); assert.ok(near(s.doorX, s.zb + WALL + s.cold + 0.55), k + ': 冷蔵ケース'); assert.ok(near(s.xr - 1.5, s.zb + WALL + s.cold + 0.55), k + ': 奥の右'); assert.ok(near(s.winX, s.zf - 1.2), k + ': レジの内側');
    for (const z of s.rows) assert.ok(near(s.xr - 2, z + 1) && near(s.doorX, z), k + ': 棚の前');
  }
});
test('買い物の窓口と店員の場所は前の版と同じ。箱は当たり判定だけ', () => {
  const h = [], st = []; delete globalThis.__nrStores; const r = buildStore((...a) => h.push(a), st, () => 0.5, { x: 3, z: -5, w: 15, d: 9 }, 100, 200);
  assert.deepEqual(st, [{ role: 'grocer', x: 103 + 15 / 4, z: 195 + 4.5 - 1.1, yaw: 0 }]); assert.deepEqual(r.door, { x: 103 - 15 / 4, z: 199.5 }); assert.ok(h.every((a) => a[6] === 'nr-solid' && a[7] === true));
  assert.deepEqual(globalThis.__nrStores, [{ x: 103, z: 195, w: 15, d: 9 }]); buildStore(() => {}, [], () => 0.5, { x: 3, z: -5, w: 15, d: 9 }, 100, 200); assert.equal(globalThis.__nrStores.length, 1, '同じ店は 1 度だけ'); delete globalThis.__nrStores;
  assert.ok(!h.some((a) => Math.abs(a[0] - r.door.x) < DOOR_W / 2 - 0.1 && Math.abs(a[2] - r.door.z) < 0.4 && a[1] - a[4] / 2 < 2.5), '入口がふさがっている');
});
test('商品: 絵の枠が実在し、店の中に収まり、棚や壁にめり込まない。毎回同じ並び', () => {
  for (const [k, S] of SIZES) {
    const g = storeGoods(S), s = g.plan.spec; assert.deepEqual(g.prints, storeGoods(S).prints); assert.ok(g.prints.length > 300 && g.prints.length < 2800, k + ' ' + g.prints.length);
    for (const p of g.prints) { assert.ok(CELLS[p.cell], p.cell); if (p.inside) assert.ok(Math.abs(p.x) + p.w / 2 < s.xr - WALL + 0.02 && p.z > s.zb + WALL && p.z < s.zf - WALL + 0.01 && p.y + p.h / 2 < 3.9, `${k} ${p.cell} ${p.x} ${p.z}`); }
    for (const f of g.foods) { assert.ok(FOODS[f.m], f.m); assert.ok(f.y > 0.3 && f.y < 0.8); } assert.ok(g.foods.length < 900); let t = 0; for (const f of g.foods) t += FOODS[f.m].tris; assert.ok(t < 110000, `${k} の果物が重い ${t}`);
  }
});
test('絵の枠どうしが重ならず、1 枚に収まる。果物の形が正しい', () => {
  const L = Object.entries(CELLS); assert.equal(PACKS.length, 33); for (const k of ['b', 'c', 't']) assert.ok(packsOf(k).length >= 5);
  L.forEach(([n, a], i) => { assert.ok(a[0] >= 0 && a[1] >= 0 && a[0] + a[2] <= 1.0001 && a[1] + a[3] <= 1.0001, n); for (const [m, b] of L.slice(i + 1)) assert.ok(a[0] + a[2] <= b[0] + 1e-6 || b[0] + b[2] <= a[0] + 1e-6 || a[1] + a[3] <= b[1] + 1e-6 || b[1] + b[3] <= a[1] + 1e-6, `${n} と ${m}`); });
  for (const [n, e] of Object.entries(FOODS)) { const d = decodeModel(e); assert.ok(Math.max(...d.idx) < e.n && d.pos.every(Number.isFinite), n); }
  assert.equal(storeSpec(STORE.M).rows.length >= 1, true);
});
