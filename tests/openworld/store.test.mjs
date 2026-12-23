// 店・紙袋・端末の決まり（表のまちがいと、性能の差を調べる）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEV, deskPay, drain, freshDev, getDev, phoneOf, toolOf } from '../../openworld/src/play/devices.js';
import { LUXE, STOCK, chicOf, madeBy, outfit } from '../../openworld/src/play/goods.js';
import { FULL, add, fill } from '../../openworld/src/play/wallet.js';
import { fresh } from '../../openworld/src/core/save.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { BRANDS, BRAND_IDS, brandDoors } from '../../openworld/src/world/shop/brands.js';
import { SHOPS } from '../../openworld/src/world/shop/plans.js';
import { createSolids } from '../../openworld/src/world/solids.js';

test('7 つの店の売り場と、売り物の表が合っている', () => {
  assert.equal(BRAND_IDS.length, 7);
  for (const id of BRAND_IDS) { const sells = SHOPS[id].sell.map((s) => s[0]); assert.deepEqual([...sells].sort(), madeBy(id).sort(), id); for (const k of sells) assert.ok(STOCK[k].yen > 0 && STOCK[k].n, k); }
});
test('両方の国に、7 つの店が 1 軒ずつある', () => { for (const land of ['jp', 'us']) { const d = brandDoors(land); assert.deepEqual(d.map((q) => q.id).sort(), [...BRAND_IDS].sort()); for (const q of d) assert.ok([q.x, q.z, q.yaw].every(Number.isFinite)); } });
test('店の中は、入口から全部の売り場とレジまで歩ける', () => {
  for (const id of BRAND_IDS) {
    const P = { ...SHOPS[id], shop: 1 }, h = buildRoom(P, P.tone, [100, 500, 200], id), S = createSolids(() => 0); S.add('h', h.solids); for (const v of h.solid.pos) assert.ok(Number.isFinite(v)); const seen = new Set(), pts = [], q = [[0, 0]], [dx, , dz] = h.door;
    while (q.length) { const [i, j] = q.pop(), k = i * 4096 + j; if (seen.has(k)) continue; seen.add(k); const p = { x: dx + i * 0.12, z: dz + j * 0.12 }; if (p.x < 100 || p.z < 200 || p.x > 100 + P.w || p.z > 200 + P.d || S.push(p, 0.24, 500.46, 501.74)) continue; pts.push([dx + i * 0.12 - 100, dz + j * 0.12 - 200]); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    for (const [k, x, z] of [...P.sell, ['till', ...P.till]]) assert.ok(pts.some(([u, v]) => Math.hypot(u - x, v - z) < 0.5), `${id} ${k}`);
  }
});
test('紙袋の色は、高級・ふつう・手ごろで、はっきり違う', () => { const lum = (c) => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255, of = (r) => BRAND_IDS.filter((k) => BRANDS[k].rank === r).map((k) => BRANDS[k].bag); for (const b of of('lux')) { assert.ok(lum(b[0]) < 0.3); assert.equal(b[3], 1); } for (const b of of('norm')) assert.ok(lum(b[0]) > 0.85); for (const b of of('low')) assert.equal(b[3], 2); });
test('端末は、高いほど性能がよい', () => {
  const by = (t) => Object.keys(DEV).filter((k) => DEV[k].type === t && k !== 'old').sort((a, b) => STOCK[a].yen - STOCK[b].yen); assert.equal(by('phone').length, 4); assert.equal(by('pad').length, 2); assert.equal(by('pc').length, 3);
  for (const t of ['phone', 'pad', 'pc']) { const L = by(t).map((k) => DEV[k]); for (let i = 1; i < L.length; i++) for (const q of ['cam', 'batt', 'speed', 'work']) if (L[0][q]) assert.ok(L[i][q] >= L[i - 1][q], t + q); } assert.ok(DEV.phoneMax.batt > DEV.phonePro.batt);
});
test('電話を買うと使い始め、電池が減り、充電できる。置き型のパソコンは家だけ', () => {
  const s = fill(fresh()); assert.equal(s.dev.phone, 'old'); assert.ok(getDev(s, 'phonePro')); assert.equal(s.dev.phone, 'phonePro'); assert.equal(getDev(s, 'phonePro'), false); drain(s, phoneOf(s).batt / 2, false); assert.ok(Math.abs(s.dev.batt - 50) < 1e-6); drain(s, 99, false); assert.equal(s.dev.batt, 0); drain(s, 9, true); assert.equal(s.dev.batt, 100);
  assert.equal(toolOf(s, true), null); getDev(s, 'bookAir'); getDev(s, 'studio'); assert.equal(toolOf(s, false), 'bookAir'); assert.equal(toolOf(s, true), 'studio'); assert.ok(deskPay(s, 'studio', 5000) > deskPay(s, 'bookAir', 5000)); assert.deepEqual(freshDev().have, ['old']); assert.ok(FULL.dev.have.length === 1);
});
test('服は体の型ごとにあり、ブランド品はおしゃれ度になる。質屋の値段は買った時より安い', () => { for (const [k, g] of Object.entries(STOCK)) if (g.wear) for (const w of [true, false]) assert.ok(outfit(k, w)[0]); const s = fill(fresh()); assert.equal(chicOf(s), 0); add(s, 'moon'); add(s, 'tote'); assert.ok(chicOf(s) > 60 && chicOf(s) <= 100); for (const k in LUXE) assert.ok(LUXE[k][1] < STOCK[k].yen); });
