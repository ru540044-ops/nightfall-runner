import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, generateLayout, siteBox, footprint, STORE } from '../addons/layout.js';

const cellsOf = (s) => { const o = []; for (let i = s.i0; i <= s.i1; i++) for (let j = s.j0; j <= s.j1; j++) o.push(i + ',' + j); return o; };

test('集落のセル範囲は互いに重ならず、野営地・大通りを塞がない', () => {
  const seen = new Map();
  for (const s of SITES) for (const c of cellsOf(s)) {
    assert.ok(!seen.has(c), `${c} が ${seen.get(c)} と ${s.id} で重複`);
    seen.set(c, s.id);
    const [i, j] = c.split(',').map(Number);
    if (s.id !== 'camp') {
      assert.ok(!(i === 0 && j * 26 > -212 && j * 26 < 30), `${s.id} が大通りを塞ぐ`);
      assert.ok(!(Math.abs(i) === 1 && j >= -5 && j <= -3), `${s.id} が通りを塞ぐ`);
    }
  }
});

test('サイズ: 中 3x3 / 大 4x4 / 巨大 6x6', () => {
  const dim = (id) => { const s = SITES.find((x) => x.id === id); return [s.i1 - s.i0 + 1, s.j1 - s.j0 + 1]; };
  assert.deepEqual(dim('hamlet'), [3, 3]);
  assert.deepEqual(dim('village'), [4, 4]);
  assert.deepEqual(dim('fort'), [4, 4]);
  assert.deepEqual(dim('citadel'), [6, 6]);
  const c = siteBox(SITES.find((x) => x.id === 'citadel'));
  assert.equal(c.x1 - c.x0, 144); assert.equal(c.z1 - c.z0, 156);
});

for (const s of SITES.filter((x) => x.id !== 'camp')) {
  test(`${s.id}: 配置が範囲内・重ならない・門前が空き・店がある`, () => {
    const L = generateLayout(s), b = siteBox(s);
    const items = L.placed;
    for (const r of items) {
      assert.ok(Math.abs(r.x) + r.w / 2 <= b.hw - 3 && Math.abs(r.z) + r.d / 2 <= b.hd - 3, `${r.kind} が壁に近すぎ/範囲外`);
      assert.ok(Math.abs(r.x) - r.w / 2 >= 4.5, `${r.kind} が南北の門前レーンを塞ぐ`);
      assert.ok(Math.abs(r.z) - r.d / 2 >= 4.5, `${r.kind} が東西の門前レーンを塞ぐ`);
      if (r.kind !== 'stall') assert.ok(Math.abs(r.x) - r.w / 2 >= 8 || Math.abs(r.z) - r.d / 2 >= 8, `${r.kind} が中央の焚き火/UV柱に近すぎ`);
    }
    for (let a = 0; a < items.length; a++) for (let c = a + 1; c < items.length; c++) {
      const p = items[a], q = items[c];
      const hit = Math.abs(p.x - q.x) < (p.w + q.w) / 2 && Math.abs(p.z - q.z) < (p.d + q.d) / 2;
      assert.ok(!hit, `${p.kind}(${p.x},${p.z}) と ${q.kind}(${q.x},${q.z}) が重なる`);
    }
    assert.ok(L.homes.length >= Math.round(s.pop / 5.5) * 0.6, `家が少なすぎ ${L.homes.length}`);
    assert.ok(L.stalls.some((x) => x[0] === 'merchant') && L.stalls.some((x) => x[0] === 'cook'), '露店の役が欠ける');
    const st = STORE[s.size]; assert.equal(L.store.w, st.w);
    // 店は広場(中心)の外側
    assert.ok(Math.abs(L.store.z) - L.store.d / 2 > 8, '店が広場に被る');
  });
}

test('決定的: 同じ入力は同じ配置', () => {
  const s = SITES[1];
  assert.deepEqual(generateLayout(s).homes, generateLayout(s).homes);
});

test('footprint は回転で縦横が入れ替わる', () => {
  assert.deepEqual(footprint(0, 0), [3, 6]);
  assert.deepEqual(footprint(0, 1), [6, 3]);
});
