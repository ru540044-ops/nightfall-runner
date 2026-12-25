// 地図: 場所の表・さがす・行った所・道案内。大きな建物: スタジアム（PK）・アメリカの水族館
import assert from 'node:assert/strict';
import test from 'node:test';
import { fresh } from '../../openworld/src/core/save.js';
import { findRoute } from '../../openworld/src/life/route.js';
import { createWalker } from '../../openworld/src/player/walker.js';
import { SHOTS, aimAt, after, ballAt, guess, judge, kick, powerAt } from '../../openworld/src/play/fun/pk-rules.js';
import { cue, dist, guideOf, turnsOf } from '../../openworld/src/play/guide-rules.js';
import { CATS, counted, far, findPlaces, openNow, placeAt, placesOf, plain, shopsNear } from '../../openworld/src/play/places.js';
import { fill } from '../../openworld/src/play/wallet.js';
import { nearChunk } from '../../openworld/src/world/chunk.js';
import { AQUA_US } from '../../openworld/src/world/fun/aqua-us.js';
import { funDoors } from '../../openworld/src/world/fun/sites.js';
import { GOAL, STADIUM, STADIUM_GATE } from '../../openworld/src/world/fun/stadium.js';
import { createJp } from '../../openworld/src/world/jp/index.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { createUs } from '../../openworld/src/world/us/index.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, L = { jp: LANDS.jp(), us: LANDS.us() }, P = { jp: placesOf(L.jp, [{ name: '市役所前', px: 10, pz: 20 }]), us: placesOf(L.us) };
for (const k of ['jp', 'us']) test(`場所の表（${k}）: 番号が重ならない・地図の中・種類が全部ある・案内の線が引ける`, () => {
  const b = L[k].bounds; assert.equal(new Set(P[k].map((q) => q.id)).size, P[k].length); assert.ok(P[k].length > 50); for (const c of ['shop', 'fun', 'ride', 'life', 'charge', 'area']) assert.ok(P[k].some((q) => q.cat === c), c);
  for (const q of P[k]) { assert.ok(q.name && CATS[q.cat] && q.mark && q.color); assert.ok(q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1, q.name); } const [x, , z] = L[k].start; for (const q of P[k].filter((v) => v.cat === 'fun' || v.cat === 'life')) { const r = findRoute(L[k].roads, x, z, q.x, q.z, 2600); assert.ok(r.length, q.name); assert.ok(turnsOf([[x, z], ...r.map((n) => [n.x, n.z]), [q.x, q.z]]).all > 0); }
});
test('さがす: ひらがな・大文字小文字・種類の言葉・近い順・お気に入り・同じ店は 2 軒まで', () => {
  assert.equal(findPlaces(P.jp, { text: 'すたーぼうる' })[0].q.name, 'スターボウル'); assert.ok(findPlaces(P.us, { text: 'luna coaster' }).length); assert.ok(findPlaces(P.jp, { text: '充電' }).length > 5); assert.ok(findPlaces(P.jp, { text: '駅' }).some(({ q }) => q.name.includes('駅'))); assert.equal(findPlaces(P.jp, { text: 'ぬぬぬ' }).length, 0); assert.equal(plain('カッとばし・センター'), plain('かっとばしせんたー'));
  const D = findPlaces(P.jp, { cat: 'charge', x: 500, z: 100 }).map((r) => r.d); assert.deepEqual(D, [...D].sort((a, b) => a - b)); const id = P.jp[3].id; assert.deepEqual(findPlaces(P.jp, { cat: 'fav', fav: [id] }).map((r) => r.q.id), [id]); assert.equal(findPlaces(P.jp, {}).some(({ q }) => q.minor), false); assert.ok(findPlaces(P.jp, { cat: 'ride' }).some(({ q }) => q.minor));
  const signs = Array.from({ length: 6 }, (_, i) => ['h1', i * 20, 3, 0, 3, 1, 0]), N = shopsNear({ id: 'jp', base: 'jp' }, signs, { ramen: 'ラーメン屋' }); assert.equal(N.length, 6); assert.deepEqual(N[0].cats, ['food', 'work']); assert.equal(findPlaces(N, { cat: 'food' }).length, 2); assert.equal(openNow(N[0], 12), true); assert.equal(openNow(N[0], 5), false); assert.equal(far(1234), '1.2 km'); assert.equal(far(87), '90 m');
});
test('行った所: 近くに来ると見つかる。広い所は、中に入った時。古いセーブにも入れ物が足される', () => {
  for (const k of ['jp', 'us']) for (const q of counted(P[k])) assert.ok(placeAt(P[k], q.x, q.z), q.name); assert.ok(!counted(P.jp).some((q) => q.name.startsWith('バス停'))); const s = fill({ ...fresh(), map: { fav: ['a'] } }); assert.deepEqual(s.map, { fav: ['a'], seen: {}, size: 1 }); assert.deepEqual(fill(fresh()).map, { fav: [], seen: {}, size: 1 });
});
test('道案内: 右と左・まっすぐ・もどる・もうすぐ。細かいずれは曲がり角にしない', () => {
  assert.equal(guideOf([[0, 0], [50, 0], [50, 60]]).way, 'right'); assert.equal(guideOf([[0, 0], [50, 0], [50, -60]]).way, 'left'); assert.equal(guideOf([[0, 0], [0, -50], [60, -50]]).way, 'right'); assert.equal(guideOf([[0, 0], [90, 4], [180, 0]]).way, 'up'); assert.equal(guideOf([[0, 0], [90, 0]], [-1, 0]).way, 'back'); assert.equal(guideOf([[0, 0], [20, 0]]).way, 'goal'); assert.equal(guideOf(null), null); assert.equal(guideOf([[0, 0], [50, 0], [50, 60]]).d, 50);
  assert.equal(dist(37), '35 m'); assert.equal(dist(430), '430 m'); assert.equal(dist(2600), '2.6 km'); assert.equal(cue({ way: 'left', d: 40 }, true), 'near'); assert.equal(cue({ way: 'left', d: 30 }, false), 'far'); assert.equal(cue({ way: 'up', d: 5 }, true), '');
});
test('PK: ねらった所へ飛ぶ・外れる・止められる。うまくねらえば半分より多く入る', () => {
  const O = [0, 0, 0], q = kick(2.8, 0.6); ballAt(q, q.T, O); assert.ok(Math.abs(O[0] - 2.8) < 1e-9 && Math.abs(O[1] - q.y) < 1e-6 && Math.abs(O[2] - 11) < 1e-9); assert.equal(judge(kick(4.2, 0.5), 0), 'wide'); assert.equal(judge(kick(0, 1), 0), 'over'); assert.equal(judge(kick(1, 0.5), 1), 'save'); assert.equal(judge(kick(3, 0.8), -2), 'goal'); assert.equal(judge(kick(3.66, 0.4), 0), 'post');
  const rnd = seeded(11); let n = 0; for (let i = 0; i < 2000; i++) { const s = kick((rnd() < 0.5 ? -1 : 1) * (2.4 + rnd() * 0.9), 0.5 + rnd() * 0.35); if (judge(s, guess(s, i % SHOTS, rnd)) === 'goal') n++; } assert.ok(n > 1000 && n < 1900, n); for (let t = 0; t < 30; t += 0.1) { assert.ok(Math.abs(aimAt(t, 4)) <= 4.3); const k = powerAt(t, 4); assert.ok(k >= 0 && k <= 1); }
  const B = { x: 3, y: 1, z: -11, vx: 5, vy: 0, vz: -20 }; for (let i = 0; i < 120; i++) after(B, 'goal', 1 / 60); assert.ok(B.z > -13 && B.y < 0.6 && Number.isFinite(B.x));
});
test('スタジアム: 入口からピッチと PK の所まで歩けて、客席を上までのぼれる', () => {
  const S = createSolids((x, z) => 0), src = createJp(); for (let i = 50; i <= 54; i++) for (let j = 18; j <= 22; j++) { const g = nearChunk(src, i, j); assert.ok(g.solid.pos.every(Number.isFinite)); S.add(`${i},${j}`, g.solids); } const go = (m, x, z, sec) => { for (let i = 0; i < sec * 30; i++) { const dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz); if (l < 0.3) return true; m.step(1 / 30, dx / l, dz / l, false, false); } return false; };
  const m = createWalker(S, [...[STADIUM_GATE[0], 0.2, STADIUM_GATE[1]], 0]); assert.ok(go(m, STADIUM.x, STADIUM.z + 40, 60), `ピッチへ入れない ${m.x} ${m.z}`); assert.ok(go(m, GOAL.x, GOAL.spot, 90)); assert.ok(go(m, STADIUM.x + 20, STADIUM.z + 20, 60)); go(m, STADIUM.x + 48, STADIUM.z + 20, 30); assert.ok(m.y > 3.6, `客席にのぼれない ${m.y}`);
});
test('アメリカの水族館: 入口は 1 つで、建物の南。ふさがっていない', () => {
  const d = funDoors('us').filter((q) => q.id === 'aqua'); assert.equal(d.length, 1); assert.ok(Math.abs(d[0].z - AQUA_US.z - AQUA_US.d / 2) < 1.5); const S = createSolids(() => 0), n = Math.floor(d[0].x / 48), t = Math.floor(d[0].z / 52); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) S.add(`${i},${j}`, nearChunk(createUs(), n + i, t + j).solids); const p = { x: d[0].x, z: d[0].z + 0.6 }; S.push(p, 0.3, 0.6, 1.7); assert.ok(Math.hypot(p.x - d[0].x, p.z - d[0].z - 0.6) < 0.6);
});
