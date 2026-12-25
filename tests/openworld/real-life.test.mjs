// 本物の街の動き: 道のつながり・車・人・信号の柱・道案内・電車・自動運転
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createCrowd } from '../../openworld/src/life/crowd.js';
import { createRailLines } from '../../openworld/src/life/rail-line.js';
import { signalState } from '../../openworld/src/life/signals.js';
import { createTraffic } from '../../openworld/src/life/traffic.js';
import { createPilot } from '../../openworld/src/player/autopilot.js';
import { ahead, trip } from '../../openworld/src/play/transit-rules.js';
import { BEND } from '../../openworld/src/world/bend.js';
import { deckOf, piers } from '../../openworld/src/world/real/decks.js';
import { createStreets } from '../../openworld/src/world/real/flow.js';
import { createFoot } from '../../openworld/src/world/real/foot.js';
import { local } from '../../openworld/src/world/real/geo.js';
import { NW, STEP, rasterOf } from '../../openworld/src/world/real/ground.js';
import { readNet } from '../../openworld/src/world/real/net.js';
import { planTo } from '../../openworld/src/world/real/pilot.js';
import { inside } from '../../openworld/src/world/real/poly.js';
import { signalPlan } from '../../openworld/src/world/real/poles.js';
import { createStore } from '../../openworld/src/world/real/store.js';
import { createWay } from '../../openworld/src/world/real/way.js';

const CITY = new URL('../../external/nightfall-html/release/city/', import.meta.url).pathname, open = async (u) => { const b = readFileSync(u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; };
const net = {}, town = async (id) => (net[id] ||= (async () => { const st = createStore(CITY, id, open); await st.open(); BEND.use(id); const N = readNet(gunzipSync(readFileSync(`${CITY}${id}/graph.bin`))), S = createStreets(N, { us: id === 'newyork', high: BEND.high }); S.way = createWay(S, { high: BEND.high }); return { N, S, st, rail: JSON.parse(gunzipSync(readFileSync(`${CITY}${id}/rail.bin`))) }; })());
const AT = { tokyo: ['渋谷', 139.7006, 35.6594], newyork: ['タイムズスクエア', -73.9855, 40.758] };
/** まわりの足もとの種類を読む */
async function footing(st, x, z, r = 3) { const ras = new Map(); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const n = Math.floor(x / 48) + a, t = Math.floor(z / 52) + b, c = await st.chunk(n, t); if (c) ras.set(n + ',' + t, rasterOf(c.g, n * 48, t * 52)); } return (u, v) => { const n = Math.floor(u / 48), t = Math.floor(v / 52), q = ras.get(n + ',' + t); return q ? q[Math.floor((v - t * 52) / STEP) * NW + Math.floor((u - n * 48) / STEP)] : -1; }; }

for (const id of ['tokyo', 'newyork']) {
  const [name, lon, lat] = AT[id];
  test(`${id}: 道のつながりが読めて、車線と曲がり道に壊れた所がない`, async () => {
    const { N, S } = await town(id); assert.ok(N.n > 15000 && N.m > 25000); let n = 0;
    for (let h = 0; h < N.m * 2; h += 7) { if (!N.good[h]) continue; const L = S.lanes(h); for (let k = 0; k < L.n; k++) { const g = S.line(h, k); assert.ok(g.len > 0 && g.pts.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])), `道 ${h}`); for (const [q, , a] of S.options(h)) { const c = S.cross(h, k, q, S.laneFor(h, k, q, a)); assert.ok(c.len > 0 && c.len < 90 && Number.isFinite(c.pts[1][0]), `曲がり ${h}→${q}`); n++; } } } assert.ok(n > 3000);
  });
  test(`${id}: ${name}の車は、ぶつからずに信号を守って走る`, async () => {
    const { S } = await town(id), [x, z] = local(id, lon, lat), T = createTraffic(S, { cap: 40, reach: 200 }); T.fill(x, z, true); assert.ok(T.cars.length > 25); let red = 0, pass = 0, hit = 0, v = 0, n = 0; const was = new Map();
    for (let i = 0; i < 30 * 60; i++) { T.step(1 / 30, x, z); if (i % 12 === 0) T.fill(x, z); for (const c of T.cars) { const g = c.path[0], w = was.get(c.id); if (w && w !== g && w.t === 'line' && w.stop && w.node.sig && !w.inner) { pass++; const s = signalState(w.node.a, w.node.b, T.time, w.node.all)[w.axis ? 'h' : 'v']; if (s === 'r') red++; } was.set(c.id, g); v += c.v; n++; } if (i % 30 === 0) for (const a of T.cars) for (const b of T.cars) if (a.id < b.id && Math.abs(a.y - b.y) < 2 && Math.hypot(a.x - b.x, a.z - b.z) < 1.5) hit++; }
    assert.ok(pass > 5, `信号を通った ${pass}`); assert.ok(red <= pass * 0.05, `赤 ${red}/${pass}`); assert.ok(hit < 25, `重なり ${hit}`); assert.ok(v / n > 2.5, `速さ ${v / n}`);
  });
  test(`${id}: ${name}の人は、歩道と横断歩道を歩く`, async () => {
    const { S, st } = await town(id), [x, z] = local(id, lon, lat), kind = await footing(st, x, z), Y = { ...S, foot: createFoot(S, { kind }) }, C = createCrowd(Y, { cap: 60, reach: 78, land: id === 'tokyo' ? 'jp' : 'us' }); C.fill(x, z, true); assert.ok(C.list.length > 40, `${C.list.length} 人`); const env = { cars: [], player: { x: 1e9, z: 0, r: 0 }, walkY: () => 0, solids: null }; let water = 0, n = 0, moved = 0, across = 0; const at = new Map(C.list.map((p) => [p.id, [p.x, p.z]]));
    for (let i = 0; i < 30 * 50; i++) { C.step(1 / 30, x, z, env); if (i % 12 === 0) C.fill(x, z); if (i % 30) continue; for (const p of C.list) { n++; const k = kind(p.x, p.z); if (k === 5 || k === 4) water++; if (p.on) across++; assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z)); } } for (const p of C.list) { const a = at.get(p.id); if (a && Math.hypot(a[0] - p.x, a[1] - p.z) > 8) moved++; }
    assert.ok(water < n * 0.02, `水・線路 ${water}/${n}`); assert.ok(across > 10, `渡った ${across}`); assert.ok(moved > 8, `動いた ${moved}`);
  });
  test(`${id}: 信号の柱は歩道に立ち、来る車のほうを向く`, async () => {
    const { S, st } = await town(id), [x, z] = local(id, lon, lat), kind = await footing(st, x, z, 4), q = signalPlan({ streets: S, kind, floor: () => 0.14 }, x, z, 150); assert.ok(q.cars.length > 4, `車の信号 ${q.cars.length}`); assert.ok(q.walks.length > 6, `人の信号 ${q.walks.length}`); for (const p of [...q.cars, ...q.walks]) assert.ok([2, 3].includes(kind(p.x, p.z)), `歩道の外 ${kind(p.x, p.z)} ${p.x.toFixed(1)},${p.z.toFixed(1)} ${p.arm || '人'}`); for (const p of q.cars) assert.ok(Number.isFinite(p.yaw) && p.arm >= 2);
  });
  test(`${id}: 車線の上に、建物と高架の柱が無い`, async () => {
    const { N, S, st } = await town(id); BEND.use(id); const spots = id === 'tokyo' ? [[139.7006, 35.6594], [139.7628, 35.6745], [139.773, 35.6985]] : [[-73.93, 40.756], [-73.9855, 40.758]]; let n = 0, wall = 0, post = 0, posts = 0;
    for (const ll of spots) { const [x, z] = local(id, ...ll), kind = await footing(st, x, z, 5), B = [], P = []; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const c = await st.chunk(Math.floor(x / 48) + a, Math.floor(z / 52) + b); if (!c) continue; for (const q of c.b) if (!q.y0) { const r = q.rings[0], X = r.filter((_, i) => !(i % 2)), Z = r.filter((_, i) => i % 2); B.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), q.rings]); } for (const d of c.d.map(deckOf)) P.push(...piers(d, id === 'newyork', BEND.high, kind)); } posts += P.length;
      const T = [0, 0, 0, 0, 0], seen = new Set(); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const e of N.around(x + i * 96, z + j * 96)) { if (seen.has(e) || N.up[e] || N.rank[e] < 1) continue; seen.add(e); for (const h of [e * 2, e * 2 + 1]) { if (!N.good[h]) continue; const L = S.lanes(h); for (let k = 0; k < L.n; k++) for (let s = 1; s < N.len[e]; s += 3) { N.at(h, s, L.off(k), T); if (Math.hypot(T[0] - x, T[1] - z) > 210) continue; n++; if (B.some((q) => T[0] > q[0] && T[0] < q[1] && T[1] > q[2] && T[1] < q[3] && inside(q[4], T[0], T[1]))) wall++; if (P.some((q) => Math.hypot(q[0] - T[0], q[1] - T[1]) < q[2] + 0.7)) post++; } } } }
    assert.ok(n > 2000 && posts > 100, `点 ${n} 柱 ${posts}`); assert.ok(wall < n * 0.004, `建物の中 ${wall}/${n}`); assert.ok(post < n * 0.004, `柱に当たる ${post}/${n}`);
  });
  test(`${id}: 道案内は、とぎれずに行き先まで続く`, async () => {
    const { N, S } = await town(id), [x, z] = local(id, lon, lat), to = id === 'tokyo' ? [[139.7655, 35.6812], [139.7955, 35.7115]] : [[-74.0105, 40.7065], [-73.985, 40.69]]; for (const [a, b] of to) for (const how of ['law', 'chase', 'foot']) { const [u, v] = local(id, a, b), end = S.way.edgeAt(u, v, 0, how), r = S.way.find({ x, z }, { x: u, z: v }, how); assert.ok(r?.ok, how); for (let i = 1; i < r.hs.length; i++) { assert.equal(N.from(r.hs[i]), N.to(r.hs[i - 1])); if (how === 'law') assert.ok(N.drive(r.hs[i]), '逆走'); } const p = S.way.points(r, 0, 0, true); assert.ok(Math.hypot(p[p.length - 1][0] - u, p[p.length - 1][1] - v) < end.d + 12, `${how} 行き先から遠い`); }
    const g = local(id, ...to[0]), m = { x, z }, P = S.way.guide(m, { x: g[0], z: g[1] }, false), t = performance.now(); for (let i = 0; i < 200; i++) S.way.guide(m, { x: g[0], z: g[1] }, false); assert.ok(P.length > 20 && performance.now() - t < 200, '作り直しが多すぎる');
  });
  test(`${id}: 電車は線路の上を走り、駅で止まる`, async () => {
    const { rail } = await town(id), R = createRailLines(rail, { high: BEND.high }); assert.ok(R.trains.length > 30); const t = R.trains.find((q) => q.stops.length > 3); let stop = 0; for (let i = 0; i < 30 * 400; i++) { R.step(1 / 30, t.cars[0].x, t.cars[0].z, t); if (t.wait > 19.9) stop++; if (i % 90) continue; for (let k = 1; k < t.cars.length; k++) { const a = t.cars[k - 1], b = t.cars[k]; if (!a.hide && !b.hide) assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 20.1) < 1.6); } } assert.ok(stop > 0, '駅に止まらない'); const L = ahead(t, 0); assert.ok(L.every((q) => q.m > 0) && L.every((q, i) => !i || q.m >= L[i - 1].m));
  });
  test(`${id}: 自動運転は、本物の道で行き先に着く`, async () => {
    const { S } = await town(id), [x, z] = local(id, lon, lat), e = S.way.edgeAt(x, z, 0, 'law'), h = S.N.good[e.e * 2] ? e.e * 2 : e.e * 2 + 1, T = [0, 0, 0, 0, 0]; S.N.at(h, S.N.len[e.e] / 2, S.lanes(h).off(0), T); const r = { x: T[0], y: 0, z: T[1], yaw: Math.atan2(T[2], T[3]), model: { W: 0.92, L: 4.8 } }, [u, v] = id === 'tokyo' ? local(id, 139.7313, 35.6627) : local(id, -73.9772, 40.7527), q = planTo(S, r, { x: u, z: v }); assert.equal(typeof q, 'object', String(q)); const P = q.path; assert.ok(P.n > 500 && P.V[P.n - 1] === 0); for (let i = 1; i < P.n; i++) assert.ok(Math.hypot(P.X[i] - P.X[i - 1], P.Z[i] - P.Z[i - 1]) < 4, `とび ${i}`); assert.ok(createPilot(P).left > 400);
  });
}
test('駅の乗りかえ: 同じ路線があれば、乗りかえ無し', () => { const a = { x: 0, z: 0, line: 0, on: [0, 1] }; assert.equal(trip(a, { x: 900, z: 0, line: 0, on: [1, 4] }).change, false); assert.equal(trip(a, { x: 900, z: 0, line: 0, on: [5] }).change, true); });
