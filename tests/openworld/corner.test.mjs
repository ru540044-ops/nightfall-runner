// 街の店の中（コンビニ・喫茶店・ダイナー・ラーメン屋・ゲーセン）: 形が作れて、入口からレジ・席・出口まで歩ける
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolids } from '../../openworld/src/world/solids.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { CORNERS, ROOM_OF } from '../../openworld/src/world/corner/plans.js';
import { DISHES } from '../../openworld/src/world/shop/dishes.js';
import { KIND_OF, SHOP } from '../../openworld/src/play/shops.js';

for (const [id, P] of Object.entries(CORNERS)) test(`${id}: 入口から全部の場所へ歩ける`, () => {
  const items = P.items.map((q) => (q[4]?.id === '*' ? [q[0], q[1], q[2], q[3], { ...q[4], id: 'h3' }, q[5] || 0] : q)), h = buildRoom({ ...P, items }, P.tone, [100, 500, 200], id), S = createSolids(() => 0); S.add('h', h.solids); for (const v of h.solid.pos) assert.ok(Number.isFinite(v)); assert.ok(h.solid.idx.length / 3 < 140000, '三角形 ' + h.solid.idx.length / 3);
  const [dx, , dz] = h.door, pts = [], seen = new Set(), q = [[0, 0]]; while (q.length) { const [i, k] = q.pop(), key = i + ',' + k; if (seen.has(key)) continue; seen.add(key); const p = { x: dx + i * 0.15, z: dz + k * 0.15 }; if (p.x < 100 || p.x > 100 + P.w || p.z < 200 || p.z > 200 + P.d || S.push({ ...p }, 0.28, 500.45, 501.7)) continue; pts.push(p); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, k + b]); }
  assert.ok(pts.length > 60, '入口がふさがっている'); const far = (x, z) => Math.min(...pts.map((p) => Math.hypot(p.x - 100 - x, p.z - 200 - z))); for (const [, x, z, t] of P.spots) assert.ok(far(x, z) < 0.6, `${t} まで ${far(x, z).toFixed(2)} m`); for (const [x, z] of P.seats) assert.ok(far(x, z) < 1.05, `席 ${x},${z} まで ${far(x, z).toFixed(2)} m`);
  for (const s of P.staff) assert.ok(!S.push({ x: 100 + s[1], z: 200 + s[2] }, 0.2, 500.45, 501.7), '店員が物にめりこんでいる ' + s);
});
test('店の種類は全部あって、料理の形も全部ある', () => { for (const [k, r] of Object.entries(ROOM_OF)) { assert.ok(SHOP[k] && CORNERS[r], k); for (const it of SHOP[k].items) if (it.food && CORNERS[r].seats.length) assert.ok(DISHES[it.dish], k + it.t); } for (const land of ['jp', 'us']) assert.ok(KIND_OF[land].filter((k) => ROOM_OF[k]).length >= 14, land); });
