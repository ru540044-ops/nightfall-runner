// 豪華な家（タワマン・地下シェルター・セキュリティーハウス）の間取りと箱の表（純ロジック）
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, tierOf, garageW } from '../addons/home-tiers.js';
import { layoutOf, roomsOf, bedroomCount } from '../addons/lux-layout.js';
import fs from 'node:fs';
import { luxBoxes, luxItems, luxPlan, liftPos, floorY } from '../addons/lux-gen.js';
import { deckRect } from '../addons/lux-yard.js';
import { walk } from './walk-grid.mjs';
import { MATS, BATCHES, HIDDEN } from '../addons/home-mats.js';
import { boxesOf, bays, plot, GROUND_Y } from '../addons/home-plan.js';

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
test('箱の表: 数は多すぎない・数値は有限・材質は表にある物だけ・固体の数は抑える・玄関と戸口は通れる', () => {
  for (const t of LUX) {
    const list = boxesOf(t.id); assert.equal(list.length, luxBoxes(t.id).length);
    assert.ok(list.length > 1500 && list.length < 4600, `${t.id} ${list.length}`);
    for (const b of list) { assert.equal(b.length, 8); assert.ok(b.slice(0, 6).every(Number.isFinite), t.id); assert.ok(b[3] > 0 && b[4] > 0 && b[5] > 0, t.id); }
    for (const m of new Set(list.map((b) => b[6]))) assert.ok(m === HIDDEN || (MATS[m] && BATCHES[MATS[m][0]]), `${t.id} 材質 ${m}`); assert.ok(Object.keys(BATCHES).length <= 20, '描画の組（＝ドローコール）は 20 まで'); const solid = list.filter((b) => b[7]).length; assert.ok(solid >= 40 && solid <= 260, `${t.id} 固体 ${solid}`);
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
test('空中の台: 家・庭・ガレージの全部を載せる固体の床（上面 y=0）、縁に高い手すり、下に光（小・中・大も）', () => {
  for (const t of TIERS) {
    const r = deckRect(t), list = boxesOf(t.id), solid = list.filter((b) => b[7]);
    assert.ok(r.x0 < -t.w / 2 && r.x1 > t.w / 2 + garageW(t) && r.z0 < -t.d / 2 && r.z1 > t.d / 2, t.id + ' 台は家とガレージより広い');
    const slab = solid.find((b) => b[4] === 3 && b[3] === r.x1 - r.x0 && b[5] === r.z1 - r.z0); assert.ok(slab, t.id + ' 台の床'); assert.ok(Math.abs(slab[1] + slab[4] / 2) < 1e-9, '床の上面は y=0');
    const rails = solid.filter((b) => b[6] === HIDDEN && b[4] === 2.6 && (b[3] === slab[3] || b[5] === slab[5])); assert.equal(rails.length, 4, t.id + ' 手すりは 4 辺'); assert.ok(list.some((b) => b[6] === 'strip' && b[1] < -2), t.id + ' 台の下の光');
    // 家の箱はすべて台の上（外へはみ出さない）。塀・見張りの塔も含めて
    for (const b of list) assert.ok(b[0] - b[3] / 2 >= r.x0 - 0.01 && b[0] + b[3] / 2 <= r.x1 + 0.01 && b[2] - b[5] / 2 >= r.z0 - 0.01 && b[2] + b[5] / 2 <= r.z1 + 0.01, t.id + ' はみ出し ' + JSON.stringify(b));
  }
});
const MODELS = JSON.parse(fs.readFileSync(new URL('../assets/home/models.json', import.meta.url)));
test('家具: どのモデルも表にあり、数値は有限で、台の上にある。箱には描く階の印がある', () => {
  for (const t of LUX) {
    const p = luxPlan(t.id), r = deckRect(t); assert.equal(p.tags.length, p.boxes.length); assert.ok(luxItems(t.id).length > 200 && luxItems(t.id).length < 700, t.id);
    for (const i of p.items) { assert.ok(MODELS[i.m], `${t.id} ${i.m}`); assert.ok([i.x, i.y, i.z, i.yaw, i.s].every(Number.isFinite), i.m); assert.ok(i.x > r.x0 && i.x < r.x1 && i.z > r.z0 && i.z < r.z1 && i.y > -0.1, `${t.id} ${i.m} が台の外`); }
    p.tags.forEach((f, k) => assert.ok(f === null || (f >= 0 && f < t.floors), `${t.id} 印 ${f} ${p.boxes[k][6]}`));
    assert.ok(p.boxes.every((b, k) => !b[7] || b[6] !== 'wallW' || p.tags[k] === null), '壁はいつも描く');
  }
});
test('歩けるか: 廊下から全部の部屋に入れて、部屋の広さの 2 割以上を歩ける。玄関の外からも入れる', () => {
  for (const t of LUX) {
    const solid = luxBoxes(t.id).filter((b) => b[7]);
    for (let f = 0; f < t.floors; f++) { const L = liftPos(t.id) || { x: 0, z: 0 }, g = walk(solid, -t.w / 2, t.w / 2, -t.d / 2, t.d / 2, f * t.fh, L.x, L.z); for (const r of roomsOf(t.id).filter((q) => q.floor === f)) { const v = g.ok(r); assert.ok(v > 0.2, `${t.id} 階${f} ${r.kind} x=${r.x0} 歩ける ${(v * 100).toFixed(0)}%`); } }
    const r = deckRect(t), o = walk(solid, r.x0, r.x1, r.z0, r.z1, 0, 0, t.d / 2 + 2.6), hall = roomsOf(t.id).find((q) => q.kind === 'hall'); assert.ok(o.ok(hall) > 0.2, t.id + ' 玄関から入れる');
    for (const [n, a] of [['西', { x0: r.x0 + 1.9, x1: r.x0 + 2.5, z0: r.z0 + 3, z1: r.z1 - 3 }], ['北', { x0: r.x0 + 3, x1: r.x1 - 3, z0: r.z0 + 1.9, z1: r.z0 + 2.5 }], ['南', { x0: r.x0 + 3, x1: r.x1 - 3, z0: r.z1 - 2.5, z1: r.z1 - 1.9 }]]) assert.ok(o.ok(a) > 0.85, `${t.id} 犬の見回り道（${n}）${o.ok(a).toFixed(2)}`);
  }
});
