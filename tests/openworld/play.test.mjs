// 暮らしの決まりを確かめる: 店の表・仕事・お金・家・友だち・道案内・警察
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fresh, parse } from '../../openworld/src/core/save.js';
import { createPolice, fine } from '../../openworld/src/life/police.js';
import { findRoute, simplify } from '../../openworld/src/life/route.js';
import { HOMES, LOOKS, NEW_CARS, RENT, USED, daily, pickCatch } from '../../openworld/src/play/data.js';
import { goalOf, mathQuiz, startJob, stepJob, tillQuiz } from '../../openworld/src/play/jobs.js';
import { GOODS, KIND_OF, SHOP, isOpen, nearShop, shopOf } from '../../openworld/src/play/shops.js';
import { spotAround, spotAt } from '../../openworld/src/play/spots.js';
import { add, eat, fill, garage, getHome, leaveHome, live, settle, vigor, warm } from '../../openworld/src/play/wallet.js';
import { MODELS } from '../../openworld/src/cars/models.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { createSolids } from '../../openworld/src/world/solids.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647), L = { jp: LANDS.jp(), us: LANDS.us() };
test('店の表: 看板 32 枚ずつに店があり、売り物と持ち物の名前がそろっている', () => {
  for (const k in KIND_OF) { assert.equal(KIND_OF[k].length, 32); for (const s of KIND_OF[k]) assert.ok(SHOP[s], s); } for (const [k, s] of Object.entries(SHOP)) { assert.ok(s.hi, k); for (const i of s.items) { assert.ok(i.yen > 0 && i.t, k); if (i.gift) assert.ok(GOODS[i.gift], i.gift); } } for (const id in GOODS) { const sold = Object.values(SHOP).flatMap((s) => s.items).find((i) => i.gift === id); if (sold) assert.ok(GOODS[id][1] < sold.yen, id + ' を買って売るだけで、もうかってしまう'); }
  assert.equal(shopOf('jp', 'h1'), 'ramen'); assert.equal(shopOf('jp', 'v3'), null); assert.equal(shopOf('us', 'mart'), 'mart'); assert.ok(isOpen('mart', 3) && !isOpen('flower', 3) && isOpen('ramen', 1) && !isOpen('bakery', 23));
  const sign = ['h1', 10, 4, 20, 4, 1, 0]; assert.equal(nearShop('jp', [sign], 10, 21.5)?.kind, 'ramen'); assert.equal(nearShop('jp', [sign], 10, 17), null, '裏からは入れない'); assert.equal(nearShop('jp', [sign], 10, 21.5, 7), null, '高い所からは入れない');
});
test('仕事: 行き先は歩道の上で、受け取り → 届ける で給料が出る。時間切れは失敗', () => {
  for (const k of ['jp', 'us']) for (let s = 1; s < 40; s++) {
    const rnd = seeded(s * 77), land = L[k], x = land.start[0], z = land.start[2]; for (const kind of ['deliver', 'taxi', 'race']) { const j = startJob(kind, { land, rnd, x, z }), b = land.bounds; for (const p of kind === 'race' ? j.pts : [j.a, j.b]) assert.ok(p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && Number.isFinite(p.x + p.z), kind); assert.ok(j.pay > 1000 && j.pay < 200000, kind + j.pay); let done = null; for (let i = 0; i < 40 && !done; i++) { const g = goalOf(j), e = stepJob(j, 0.6, { x: g.x, y: 0, z: g.z, v: 0, car: kind !== 'deliver' }); if (e?.ev === 'done') done = e; assert.notEqual(e?.ev, 'fail'); } assert.ok(done?.pay > 0, kind); }
    const j = startJob('deliver', { land, rnd, x, z }); assert.equal(stepJob(j, 999, { x: 0, y: 0, z: 0, v: 0 }).ev, 'fail'); const t = tillQuiz(rnd, k === 'us'), m = mathQuiz(rnd); assert.ok(t.ok >= 0 && t.picks.length === 3 && m.ok >= 0 && new Set(m.picks).size === 3);
  }
});
test('お金と家: 借りる・ローン・払えない時・売る。おなかは 0〜100 の間', () => {
  const s = fill(fresh()); s.yen = 1e8; assert.ok(getHome(s, 'jp1', 'rent') && !getHome(s, 'jp1', 'rent')); assert.ok(getHome(s, 'jp4', 'loan')); assert.equal(s.homes.length, 2); assert.ok(garage(s) >= 4); const y = s.yen, d = settle(s); assert.equal(y - s.yen, d.due); assert.equal(s.homes[1].left, 59); assert.ok(daily(14_500_000) * 60 > 14_500_000 * 0.9);
  s.yen = 0; for (let i = 0; i < 3; i++) assert.equal(settle(s).lost.length, 0); assert.equal(settle(s).lost.length, 2); assert.equal(s.homes.length, 0); assert.ok(s.yen >= 0); s.yen = 5e7; getHome(s, 'jp2', 'cash'); const b = leaveHome(s, 'jp2'); assert.ok(b < 32_000_000 && b > 25_000_000); assert.equal(getHome({ ...s, yen: 10 }, 'us3', 'cash'), false);
  for (let i = 0; i < 9000; i++) live(s, 1); assert.equal(s.food, 0); assert.ok(vigor(s) > 0.3); eat(s, { food: 900, mood: 900 }); assert.equal(s.food, 100); add(s, 'rose'); add(s, 'rose', -1); assert.deepEqual(s.bag, {});
  const old = fill(parse('{"v":1,"yen":5,"bag":[],"homes":[{"id":"x"}],"skill":{"taxi":4}}')); assert.deepEqual(old.bag, {}); assert.equal(old.homes.length, 0); assert.equal(old.skill.taxi, 4); assert.equal(old.skill.race, 0);
  const f = { v: 0, day: 0, up: 0 }; for (let i = 0; i < 20; i++) warm(f, 10, 3); assert.equal(f.v, 24, '1 日で親友にはなれない');
});
test('車・服・家の表が、実際の車種や街の場所と合っている', () => {
  for (const k of ['jp', 'us']) { for (const c of [...NEW_CARS[k], ...RENT[k].map((q) => q[0])]) assert.ok(MODELS[c]?.name, c); for (const c of NEW_CARS[k]) assert.ok(MODELS[c].price > 0, c); } for (const [c] of USED) assert.ok(MODELS[c]); assert.equal(new Set(LOOKS.map((q) => q[0])).size, LOOKS.length);
  for (const h of HOMES.filter((q) => L[q.land])) { const p = spotAt(L[h.land], ...h.at); assert.ok(Math.hypot(p.x - h.at[0], p.z - h.at[1]) < 180, h.name + ' ' + JSON.stringify(p)); } const n = {}; const r = seeded(3); for (let i = 0; i < 4000; i++) { const c = pickCatch(r)[0]; n[c] = (n[c] || 0) + 1; } assert.ok(n.maguro > 20 && n.maguro < n.tai && n.tai < n.aji);
});
test('道案内: 道のある交差点だけを通って、行き先の近くまで着く', () => {
  for (const k of ['jp', 'us']) for (let s = 1; s < 25; s++) { const land = L[k], r = seeded(s * 31), a = spotAround(land, r, 0, 0, 50, 300), b = spotAround(land, r, a.x, a.z, 300, 1000), p = findRoute(land.roads, a.x, a.z, b.x, b.z); assert.ok(p.length > 2); for (let i = 1; i < p.length; i++) { const da = Math.abs(p[i].a - p[i - 1].a) + Math.abs(p[i].b - p[i - 1].b); assert.equal(da, 1); const d = p[i].a > p[i - 1].a ? 0 : p[i].b > p[i - 1].b ? 1 : p[i].a < p[i - 1].a ? 2 : 3; assert.ok(p[i - 1].arm[d] > 0, '道の無い所を通った'); } const e = p[p.length - 1]; assert.ok(Math.hypot(e.x - b.x, e.z - b.z) < 60, k + s); assert.ok(simplify(p).length <= p.length); }
});
test('警察: 通報 → 追跡 → 止まっているとつかまり、見えなくなると逃げ切れる', () => {
  for (const k of ['jp', 'us']) {
    const land = L[k], so = createSolids(land.floor), p = createPolice(land, so, { rnd: seeded(7) }), me = { x: land.start[0], y: 0, z: land.start[2], v: 0, car: false }, run = (sec) => { for (let t = 0; t < sec; t += 1 / 30) { const e = p.step(1 / 30, me); if (e && e !== 'chase') return [e, t]; } return [null, sec]; }; assert.equal(run(20)[0], null, '何もしなければ来ない'); p.report(1, 1); const a = run(60); assert.equal(a[0], 'busted'); assert.ok(a[1] > 4 && a[1] < 45, String(a[1])); assert.equal(p.units.length, 0);
    p.report(1, 1); p.step(1.1, me); me.x += 9000; assert.equal(run(40)[0], 'lost'); for (const u of p.units) assert.ok(Number.isFinite(u.x + u.z + u.yaw)); } assert.ok(fine(1, 1000) <= 600 && fine(5, 1e9) === 200000);
});
