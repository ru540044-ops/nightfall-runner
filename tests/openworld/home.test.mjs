// 家の中: 8 軒とも、玄関から全部の場所へ歩いて行けて、形がこわれていない
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHome } from '../../openworld/src/world/home/build.js';
import { PLANS, TONES } from '../../openworld/src/world/home/plans.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { HOMES } from '../../openworld/src/play/data.js';

const ST = 0.1;
for (const id in PLANS) test(`${id}: 玄関から全部の場所へ行ける`, () => {
  const h = buildHome(id, [100, 500, 200]), S = createSolids(() => 0), P = PLANS[id]; S.add('h', h.solids); assert.ok(h.solid.pos.every(Number.isFinite)); assert.ok(h.solid.idx.length / 3 < 32000, '三角形が多すぎる');
  const seen = new Set(), reach = [], q = [[0, 0]], [dx, dy, dz] = h.door; while (q.length) { const [i, j] = q.pop(), k = i + ',' + j; if (seen.has(k)) continue; seen.add(k); const p = { x: dx + i * ST, z: dz + j * ST }; if (S.push(p, 0.24, dy + 0.46, dy + 1.74)) continue; reach.push([dx + i * ST, dz + j * ST]); assert.ok(p.x > 99.5 && p.x < 100.5 + P.w && p.z > 199.5 && p.z < 200.5 + P.d, '壁をぬけた'); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  for (const s of h.spots) assert.ok(reach.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < 0.5), `${s.act} へ行けない`); assert.ok(Math.abs(S.ground(dx, dz, dy + 0.4) - 500) < 0.01, '床が無い'); for (const a of ['bed', 'cook', 'wear', 'pc', 'bath']) assert.ok(h.spots.some((s) => s.act === a), a + ' が無い');
  assert.ok(h.bulbs.length <= 8 && h.wins.length <= 8 && h.wins.length > 0);
});
test('家の表と間取りが合っている', () => { for (const h of HOMES) assert.ok(PLANS[h.plan || h.id], h.id); assert.ok(TONES.length >= 4); for (let t = 0; t < TONES.length; t++) buildHome('jp2', [0, 500, 0], t); });
