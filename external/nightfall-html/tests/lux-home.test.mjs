// 豪華な家（タワマン・地下シェルター・セキュリティーハウス）の間取りと箱の表（純ロジック）
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, tierOf, elevOf, ELEV, garageW } from '../addons/home-tiers.js';
import { layoutOf, roomsOf, bedroomCount } from '../addons/lux-layout.js';
import { luxBoxes, liftPos, floorY, deckRect } from '../addons/lux-gen.js';
import { boxesOf, bays, plot, blocked, findSpot, ESTATE, GROUND_Y } from '../addons/home-plan.js';

const LUX = TIERS.filter((t) => t.lux);
test('豪華な家は 3 種。値段の順に並び、どれも寝室が 10 ある', () => {
  assert.deepEqual(LUX.map((t) => t.id), ['tower', 'shelter', 'secure']);
  for (let i = 1; i < LUX.length; i++) assert.ok(LUX[i].price > LUX[i - 1].price);
  for (const t of LUX) assert.equal(bedroomCount(t.id), 10, t.id);
  assert.equal(tierOf('secure').price, 3000000000); assert.equal(tierOf('tower').floors, 6); assert.equal(tierOf('secure').floors, 2);
});
test('部屋: 寝室 10・サウナ・発電所・大浴場・更衣室・食料庫・玄関の広間がそろっている', () => {
  for (const t of LUX) { const kinds = new Set(roomsOf(t.id).map((r) => r.kind)); for (const k of ['bedroom', 'sauna', 'power', 'bath', 'changing', 'food', 'hall']) assert.ok(kinds.has(k), `${t.id} に ${k}`); }
});
test('部屋は本体の中に収まり、同じ階の壁のある部屋どうしは重ならない。列の幅の合計 = 本体の幅', () => {
  for (const t of LUX) {
    const L = layoutOf(t.id); assert.equal(L.floors.length, t.floors, t.id);
    L.floors.forEach((f) => { for (const s of f.strips) assert.ok(Math.abs(s.items.reduce((a, i) => a + i[1], 0) - t.w) < 1e-9, `${t.id} の列の幅`); });
    const rs = roomsOf(t.id).filter((r) => !r.open || r.kind !== 'lounge');
    for (const r of roomsOf(t.id)) { assert.ok(r.x0 >= -t.w / 2 - 1e-9 && r.x1 <= t.w / 2 + 1e-9 && r.z0 >= -t.d / 2 - 1e-9 && r.z1 <= t.d / 2 + 1e-9, `${t.id} ${r.kind} が本体の外`); assert.ok(r.x1 - r.x0 >= 3 && r.z1 - r.z0 >= 4, `${t.id} ${r.kind} が狭すぎる`); }
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j]; if (a.floor !== b.floor) continue; assert.ok(a.x1 <= b.x0 + 1e-9 || b.x1 <= a.x0 + 1e-9 || a.z1 <= b.z0 + 1e-9 || b.z1 <= a.z0 + 1e-9, `${t.id} 階${a.floor} ${a.kind}/${b.kind} が重なる`); }
  }
});
test('箱の表: 数は多すぎない・数値は有限・材質は 15 種以内・固体の数は抑える・玄関と戸口は通れる', () => {
  for (const t of LUX) {
    const list = boxesOf(t.id); assert.equal(list.length, luxBoxes(t.id).length);
    assert.ok(list.length > 150 && list.length < 420, `${t.id} ${list.length}`);
    for (const b of list) { assert.equal(b.length, 8); assert.ok(b.slice(0, 6).every(Number.isFinite), t.id); assert.ok(b[3] > 0 && b[4] > 0 && b[5] > 0, t.id); }
    assert.ok(new Set(list.map((b) => b[6])).size <= 15, '材質'); const solid = list.filter((b) => b[7]).length; assert.ok(solid >= 40 && solid <= 110, `${t.id} 固体 ${solid}`);
    // 玄関（本体の手前 z=+d/2、x∈[-1,1]、高さ 0.3〜2.2）に固体がない
    const door = list.filter((b) => b[7] && Math.abs(b[2] - t.d / 2) < 0.6 && b[0] - b[3] / 2 < 1 && b[0] + b[3] / 2 > -1 && b[1] - b[4] / 2 < 2.2 && b[1] + b[4] / 2 > 0.3);
    assert.deepEqual(door, [], `${t.id} の玄関がふさがっている`);
  }
});
test('各部屋の戸口は 1.2 m 以上あいている（廊下に向く壁を横切って、ひとつは通れる）', () => {
  for (const t of LUX) {
    const list = luxBoxes(t.id).filter((b) => b[7]);
    for (const r of roomsOf(t.id)) {
      if (r.kind === 'lounge' && r.open && !r.inner) continue; const f = r.floor, y = f * t.fh + 1.0, zi = r.inner === 's' ? r.z1 : r.z0;
      if (r.open && r.kind === 'lounge') continue;   // 壁のない広場
      const hit = list.filter((b) => Math.abs(b[2] - zi) < 0.15 && b[5] < 0.5 && b[1] - b[4] / 2 < y && b[1] + b[4] / 2 > y && b[0] + b[3] / 2 > r.x0 + 1e-6 && b[0] - b[3] / 2 < r.x1 - 1e-6).sort((a, c) => a[0] - c[0]);
      let gap = 0, cur = r.x0; for (const b of hit) { gap = Math.max(gap, b[0] - b[3] / 2 - cur); cur = Math.max(cur, b[0] + b[3] / 2); } gap = Math.max(gap, r.x1 - cur);
      assert.ok(gap >= 1.2, `${t.id} 階${f} ${r.kind} の戸口 ${gap.toFixed(2)} m`);
    }
  }
});
test('エレベーター: 2 階以上の家だけ・乗り場は本体の中・各階に光る床。床の高さは階ごとに上がる', () => {
  assert.equal(liftPos('shelter'), null);
  for (const id of ['tower', 'secure']) { const t = tierOf(id), L = liftPos(id); assert.ok(Math.abs(L.x) < t.w / 2 - 1 && Math.abs(L.z) < t.d / 2 - 1); assert.equal(luxBoxes(id).filter((b) => b[6] === 'term' && Math.abs(b[0] - L.x) < 0.01 && Math.abs(b[2] - L.z) < 0.01).length, t.floors); }
  assert.equal(floorY('tower', 0), 0); assert.equal(floorY('tower', 5), 20);
});
test('ガレージ: 台数ぶんの置き場が家の外（東）に並び、2 行になる家は行の間が 7 m', () => {
  assert.equal(bays('tower').length, 4); assert.equal(bays('secure').length, 8); const s = bays('secure'); assert.equal(new Set(s.map((b) => b.z)).size, 2); assert.ok(Math.abs(Math.abs(s[0].z - s[4].z) - 7) < 1e-9);
  for (const t of LUX) for (const b of bays(t.id)) assert.ok(b.x > t.w / 2 && b.z < t.d / 2 && b.z > t.d / 2 - t.gd, t.id);
});
test('置き場所: 豪華な家は自分の大きさ（塀・庭の余白つき）。大きい家ほど広い', () => {
  const area = (id) => { const p = plot(id, 3); return (p.x1 - p.x0) * (p.z1 - p.z0); };
  assert.ok(area('secure') > area('tower') && area('shelter') > area('l'));
  assert.equal(GROUND_Y, -18);
});
test('空中の邸宅: 豪華な家は街の建物より高い台の上。どの建物にもぶつからず、置き場所は決まっている', () => {
  assert.ok(ELEV > 40, '街でいちばん高い建物（約 +21）より上'); assert.equal(elevOf('s'), 0); assert.equal(elevOf('l'), 0);
  const wall = { x: -200, X: 200, y: -18, Y: 30, z: -200, Z: 200 };   // 街じゅうを覆う大きな壁があっても
  for (const t of LUX) { assert.equal(elevOf(t.id), ELEV); assert.equal(blocked([wall], t.id, ESTATE.x, ESTATE.z, {}), false, t.id); assert.deepEqual(findSpot([wall], t.id, { x: 0, z: 6 }, {}), { x: ESTATE.x, z: ESTATE.z, r: 0 }); }
  assert.equal(blocked([wall], 'l', 0, 0, {}), true, '小・中・大は今までどおり、道路の上にぶつからない所を探す');
});
test('空中の台: 家・庭・ガレージの全部を載せる固体の床（上面 y=0）、縁に高い手すり、下に光', () => {
  for (const t of LUX) {
    const r = deckRect(t), list = luxBoxes(t.id), solid = list.filter((b) => b[7]);
    assert.ok(r.x0 < -t.w / 2 && r.x1 > t.w / 2 + garageW(t) && r.z0 < -t.d / 2 && r.z1 > t.d / 2, t.id + ' 台は家とガレージより広い');
    const slab = solid.find((b) => b[4] === 3 && b[3] === r.x1 - r.x0 && b[5] === r.z1 - r.z0); assert.ok(slab, t.id + ' 台の床'); assert.ok(Math.abs(slab[1] + slab[4] / 2) < 1e-9, '床の上面は y=0');
    const rails = solid.filter((b) => b[6] === 'dark' && b[4] === 2.6); assert.equal(rails.length, 4, t.id + ' 手すりは 4 辺'); assert.ok(list.some((b) => b[6] === 'warm' && b[1] < -2), t.id + ' 台の下の光');
    // 家の箱はすべて台の上（外へはみ出さない）。塀・見張りの塔も含めて
    for (const b of list) if (b[6] !== 'dark' || b[1] > 0) assert.ok(b[0] - b[3] / 2 >= r.x0 - 0.01 && b[0] + b[3] / 2 <= r.x1 + 0.01 && b[2] - b[5] / 2 >= r.z0 - 0.01 && b[2] + b[5] / 2 <= r.z1 + 0.01, t.id + ' はみ出し ' + JSON.stringify(b));
  }
});
