// 小・中・大の家（純ロジック）: 壁の位置は前と同じ・全部の部屋へ歩いて行ける・家具と材質は表にある物だけ
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TIERS, BASIC, WALL_T } from '../addons/home-tiers.js';
import { planOf, bays, terminal, doorFront } from '../addons/home-plan.js';
import { partitions } from '../addons/basic-plan.js';
import { MATS, HIDDEN } from '../addons/home-mats.js';
import { deckRect } from '../addons/lux-yard.js';
import { walk } from './walk-grid.mjs';

const MODELS = JSON.parse(fs.readFileSync(new URL('../assets/home/models.json', import.meta.url))), HOMES = TIERS.filter((t) => BASIC.includes(t.id));
test('外壁と間仕切りの当たり判定は、前と同じ場所。玄関のすきまは 2.2 m', () => {
  assert.deepEqual(partitions('s').map((x) => +x.toFixed(2)), [-2.33]); assert.deepEqual(partitions('m'), [-5, 5]); assert.deepEqual(partitions('l').map((x) => +x.toFixed(2)), [-9.33, 0, 9.33]);
  for (const t of HOMES) {
    const s = planOf(t.id).boxes.filter((b) => b[6] === HIDDEN && b[4] === t.h), has = (x, z, w, d) => s.some((b) => Math.abs(b[0] - x) < 1e-9 && Math.abs(b[2] - z) < 1e-9 && Math.abs(b[3] - w) < 1e-9 && Math.abs(b[5] - d) < 1e-9);
    assert.ok(has(0, -t.d / 2, t.w, WALL_T) && has(-t.w / 2, 0, WALL_T, t.d) && has(t.w / 2, 0, WALL_T, t.d), t.id); for (const q of [-1, 1]) assert.ok(has(q * (t.w / 4 + 0.55), t.d / 2, t.w / 2 - 1.1, WALL_T), t.id + ' 玄関の横');
  }
});
test('材質と家具は表にある物だけ。家具は台の上に収まる。数は軽いスマホ向けの範囲', () => {
  for (const t of HOMES) {
    const p = planOf(t.id), r = deckRect(t); assert.equal(p.tags.length, p.boxes.length); for (const b of p.boxes) assert.ok(b[6] === HIDDEN || MATS[b[6]], `${t.id} ${b[6]}`);
    assert.ok(p.items.length > 40 && p.items.length < 190, `${t.id} ${p.items.length}`); for (const i of p.items) { assert.ok(MODELS[i.m], i.m); assert.ok(i.x > r.x0 + 0.5 && i.x < r.x1 - 0.5 && i.z > r.z0 + 0.5 && i.z < r.z1 - 0.5 && i.y > -0.1 && i.y < t.h + 0.1, `${t.id} ${i.m} ${i.x.toFixed(1)},${i.z.toFixed(1)}`); }
  }
});
test('歩けるか: 玄関の前から、どの部屋にも・ガレージの置き場にも・端末の前にも行ける', () => {
  for (const t of HOMES) {
    const solid = planOf(t.id).boxes.filter((b) => b[7]), s = doorFront(t.id), r = deckRect(t), g = walk(solid, r.x0, r.x1, r.z0, r.z1, 0, s.x, s.z), xs = [-t.w / 2, ...partitions(t.id), t.w / 2], zi = t.d / 2 - 4.5;
    for (let i = 1; i < xs.length; i++) { const v = g.ok({ x0: xs[i - 1], x1: xs[i], z0: -t.d / 2, z1: zi }); assert.ok(v > 0.2, `${t.id} 部屋 ${i} 歩ける ${(v * 100).toFixed(0)}%`); }
    assert.ok(g.ok({ x0: -t.w / 2, x1: t.w / 2, z0: zi, z1: t.d / 2 }) > 0.25, t.id + ' 居間');
    for (const b of bays(t.id)) assert.ok(g.ok({ x0: b.x - 1.4, x1: b.x + 1.4, z0: b.z - 2.4, z1: b.z + 2.4 }) > 0.9, `${t.id} 乗り物の置き場がふさがっている`);
    const m = terminal(t.id); assert.ok(g.ok({ x0: m.x - 0.25, x1: m.x + 0.25, z0: m.z - 0.05, z1: m.z + 0.5 }) > 0.5, t.id + ' 端末の前');
  }
});
