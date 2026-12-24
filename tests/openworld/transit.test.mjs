// 早い移動: 駅の一覧・電車の道すじ・運賃・タクシー・乗っている電車で駅まで進める
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALK, ahead, byRail, nearStop, skip, stopsOf, taxi, trip, walkMin } from '../../openworld/src/play/transit-rules.js';
import { CARS, GAP, createRail } from '../../openworld/src/life/rail.js';
import { LANDS } from '../../openworld/src/world/lands.js';

const J = LANDS.jp(), S = stopsOf(J), MID = ((CARS - 1) / 2) * GAP;
test('駅は日本に 4 つ。アメリカには無い', () => { assert.equal(S.length, 4); assert.deepEqual(new Set(S.map((s) => s.name)).size, 4); assert.equal(stopsOf(LANDS.us()).length, 0); });
test('遠いほど、運賃と時間が増える。乗りかえは時間が増える', () => { const [a, b, c] = [S.find((s) => s.name === '東星渡駅'), S.find((s) => s.name === 'みなと新都心駅'), S.find((s) => s.name === 'ひかり台駅')]; assert.ok(a && b && c); const p = trip(a, b), q = trip(b, c); assert.ok(q.fare > p.fare && q.min > p.min && p.fare >= 180); assert.ok(!p.change); assert.ok(trip(S[0], b).change); assert.ok(taxi(8000).fare > trip(b, c).fare * 5, 'タクシーは電車より高い'); assert.ok(taxi(300).min >= 3 && walkMin(800) === 10); });
test('電車は、両方の駅が近くて、遠まわりにならない時だけすすめる', () => { const a = S.find((s) => s.name === '東星渡駅'), b = S.find((s) => s.name === 'ひかり台駅'), r = byRail(S, { x: a.x + 200, z: a.z }, { x: b.x - 300, z: b.z }); assert.equal(r.a, a); assert.equal(r.b, b); assert.ok(r.min > trip(a, b).min); assert.equal(byRail(S, a, { x: a.x + 500, z: a.z }), null); assert.equal(byRail(S, { x: -3000, z: 3000 }, b), null); assert.equal(byRail([], a, b), null); assert.ok(nearStop(S, a).d < 1 && WALK > 800); });
test('乗っている電車: 選んだ駅の手前まで進み、その駅に止まる。ほかの電車とぶつからない', () => {
  const R = createRail(J.ring, J.stations, { y: J.railY, more: J.lines }), t = R.trains.find((q) => q.stops.length === 3); for (let k = 0; k < 600; k++) R.step(1 / 30); for (const pick of [0, 1, 2]) { const L = ahead(t, MID), q = L[Math.min(pick, L.length - 1)]; assert.ok(L.every((e, i) => !i || e.m >= L[i - 1].m) && q.min >= 1); skip(R.trains, t, q.m); let k = 0; for (; k < 30 * 90 && !(t.wait > 0); k++) R.step(1 / 30); assert.equal(t.stops[t.last].name, q.name); assert.ok(k < 30 * 60, `${k / 30} 秒`); for (const o of R.trains) if (o !== t && o.L === t.L) { const d = Math.abs(o.s - t.s), g = Math.min(d, t.L.len - d); assert.ok(g > CARS * GAP, '電車が重なる'); } for (let i = 0; i < 30 * 30; i++) R.step(1 / 30); }
});
