// 旅館と温泉: 間取り（歩ける・めりこまない・壊れた値が無い）、お風呂の決まり、宿の段取り、撮影禁止
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createSolids } from '../../openworld/src/world/solids.js';
import { buildRoom } from '../../openworld/src/world/home/build.js';
import { INNS, innPlan } from '../../openworld/src/world/ryokan/plans.js';
import { bathPlan } from '../../openworld/src/world/ryokan/baths.js';
import { COURSES, MORNING } from '../../openworld/src/world/shop/dishes-ryokan.js';
import { ROBES, robeOf } from '../../openworld/src/people/yukata.js';
import { FOOT_SIGN, INN_SIGN, JP_NAMES, JP_TALLNESS, jpRect } from '../../openworld/src/world/jp/art.js';
import { freshBody, move, over, priceOf, roomOf, soak } from '../../openworld/src/play/ryokan-rules.js';
import { FULL, fill } from '../../openworld/src/play/wallet.js';

const ALL = []; for (const k of [0, 1, 2]) { for (const m of ['', 'day', 'night']) ALL.push([`inn${k}${m}`, innPlan(k, m, m === 'night')]); ALL.push(['uchi' + k, bathPlan('uchi', k)], ['roten' + k, bathPlan('roten', k)]); } ALL.push(['sento', bathPlan('sento')]);
for (const [n, P] of ALL) test(`${n}: 入口から全部の場所へ歩ける・形が壊れていない`, () => {
  const h = buildRoom(P, P.tone, [100, 500, 200], n), S = createSolids(() => 0); S.add('h', h.solids); for (const v of h.solid.pos) assert.ok(Number.isFinite(v)); const N = h.solid.nor, st = N.length / (h.solid.pos.length / 3); for (let i = 0; i < N.length; i += st) assert.ok(N[i] || N[i + 1] || N[i + 2], '長さ 0 の向き'); assert.ok(h.solid.idx.length / 3 < 90000); assert.ok(P.bulbs.length <= 8);
  const [dx, , dz] = h.door, pts = [], seen = new Set(), q = [[0, 0]]; while (q.length) { const [i, k] = q.pop(), key = i + ',' + k; if (seen.has(key)) continue; seen.add(key); const p = { x: dx + i * 0.15, z: dz + k * 0.15 }; if (p.x < 100 || p.x > 100 + P.w || p.z < 200 || p.z > 200 + P.d || S.push({ ...p }, 0.28, 500.45, 501.7)) continue; pts.push(p); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, k + b]); }
  const far = (x, z) => Math.min(99, ...pts.map((p) => Math.hypot(p.x - 100 - x, p.z - 200 - z))); for (const [a, x, z] of P.spots) assert.ok(far(x, z) < 0.6, `${a} まで ${far(x, z).toFixed(2)} m`); for (const f of P.folk || []) assert.ok(!S.push({ x: 100 + f[2], z: 200 + f[3] }, 0.2, 500.45, 501.7), f[0] + ' がめりこんでいる');
  if (P.fromBath) for (const s of [P.fromBath, P.inRoom]) if (n.length > 4) assert.ok(far(s[0], s[1]) < 0.4, 'もどる場所');
});
test('お風呂には、だれも出ない。撮影と配信もできない', () => {
  for (const [n, P] of ALL) if (!n.startsWith('inn')) { assert.equal(P.folk, undefined); assert.ok(P.items.some((q) => q[0] === 'nophoto'), n); } const read = (f) => readFileSync(new URL('../../openworld/src/play/' + f, import.meta.url), 'utf8'); const b = read('bathing.js'); assert.ok(!/people\(|folk/.test(b)); assert.match(b, /P\.stream\.on \?/); assert.match(b, /G\.cam\.first = true;/); assert.match(read('sns.js'), /P\.bathing\.on\) return/); assert.match(read('stream.js'), /P\.bathing\.on\) return/);
});
test('ととのう: サウナ → 水風呂 → 休む、の順だけ', () => {
  const b = freshBody(), run = (at, sec) => { move(b); const L = []; for (let t = 0; t < sec; t += 0.1) { const e = soak(b, at, 0.1); if (e) L.push(e); assert.ok(b.heat >= 0 && b.heat <= 100 && Number.isFinite(b.mood)); } return L; }; assert.deepEqual(run('rest', 20), []); assert.deepEqual(run('sauna', 14), ['warm']); assert.deepEqual(run('mizu', 7), ['cool']); assert.deepEqual(run('rest', 8), ['calm']); assert.deepEqual(run('mizu', 5), []); assert.deepEqual(run('rest', 9), []); assert.equal(b.rounds, 1);
  const c = freshBody(); let hot = 0, dizzy = 0; for (let t = 0; t < 45; t += 0.1) { const e = soak(c, 'yu', 0.1); if (e === 'hot') hot++; if (e === 'dizzy') { dizzy++; break; } } assert.equal(hot, 1); assert.equal(dizzy, 1); assert.ok(c.mood < 0);
});
test('宿の段取りと値段・古いセーブ', () => { assert.equal(roomOf({}), ''); assert.equal(roomOf({ step: 'in' }), 'day'); assert.equal(roomOf({ step: 'ate' }), 'night'); assert.equal(roomOf({ step: 'slept' }), 'day'); assert.ok(!over({}, 99)); assert.ok(!over({ step: 'in', day: 3 }, 5)); assert.ok(over({ step: 'in', day: 3 }, 6)); assert.equal(priceOf(INNS[0], true), INNS[0].stay * 2); const s = fill({ ...structuredClone(FULL), homes: [], inn: undefined, calm: undefined, robe: undefined }); assert.deepEqual(s.inn, {}); assert.equal(s.calm, 0); assert.equal(s.robe, 1); assert.equal(COURSES.length, 3); assert.equal(typeof MORNING, 'function'); });
test('入口の名前の板は、温泉の町にたくさんある。絵の場所も、紙の中', () => {
  for (let n = INN_SIGN; n <= FOOT_SIGN; n++) { const [u, v, w, h] = jpRect('n' + n); assert.ok(JP_NAMES[n] && u >= 0 && v >= 0 && u + w <= 1.0001 && v + h <= 1.0001, n + ' ' + v); } assert.ok(JP_TALLNESS >= 2048 + Math.ceil(JP_NAMES.length / 4) * 142);
});
test('ゆかた: 形が壊れていない・色が決まっている', () => {
  const B = { H: 1.74, zc: 0.01, piv: Array.from({ length: 21 }, () => [0, 0, 0]), r: () => 0.15, front: () => 0.13, back: () => -0.12, shoulder: () => 1.42 }; Object.assign(B.piv, { 0: [0, 0.95, 0], 1: [0, 1.05, 0], 3: [0, 1.46, 0], 6: [0.18, 1.4, 0], 7: [0.22, 1.12, 0], 8: [0.24, 0.86, 0.02], 13: [0.09, 0.92, 0], 14: [0.09, 0.5, 0] });
  for (const id of Object.keys(ROBES)) { const g = robeOf(id, B); for (const k of ['pos', 'nor', 'col', 'bone', 'mat', 'edge']) for (const v of g[k]) assert.ok(Number.isFinite(v), id + k); for (let i = 0; i < g.nor.length; i += 3) assert.ok(Math.hypot(g.nor[i], g.nor[i + 1], g.nor[i + 2]) > 0.5, id); for (let i = 0; i < g.bone.length; i += 4) assert.ok(g.bone[i] < 10 && g.bone[i + 1] < 10); assert.ok(g.hard > 0 && g.hard < g.idx.length); assert.ok(g.idx.length / 3 < 9000, id + ' ' + g.idx.length / 3); }
});
