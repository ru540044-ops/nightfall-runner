// 本物の街の店・家・仕事・充電・飛行機: 場所の表と、入口・便・自動運転の決まり
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITY, routeOf, routesOf } from '../../openworld/src/core/routes.js';
import { TRIPS, flightPose, skyPose } from '../../openworld/src/core/travel.js';
import { MODELS } from '../../openworld/src/cars/models.js';
import { HOMES } from '../../openworld/src/play/data.js';
import { PLANS } from '../../openworld/src/world/home/plans.js';
import { BEND } from '../../openworld/src/world/bend.js';
import { stations } from '../../openworld/src/world/charge.js';
import { civicDoors } from '../../openworld/src/world/civic/sites.js';
import { funDoors } from '../../openworld/src/world/fun/sites.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { realAir, realDoors } from '../../openworld/src/world/real/doors.js';
import { createStreets } from '../../openworld/src/world/real/flow.js';
import { bayPaint, clearFronts, overFront } from '../../openworld/src/world/real/marks/fronts.js';
import { readNet } from '../../openworld/src/world/real/net.js';
import { laneAround, planTo } from '../../openworld/src/world/real/pilot.js';
import { createStore } from '../../openworld/src/world/real/store.js';
import { createWay } from '../../openworld/src/world/real/way.js';
import { brandDoors } from '../../openworld/src/world/shop/brands.js';

const REAL = ['tokyo', 'newyork'], ROOT = new URL('../../external/nightfall-html/release/city/', import.meta.url).pathname, seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const open = async (u) => { const b = readFileSync(u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; };
const all = (id) => [...brandDoors(id), ...funDoors(id), ...civicDoors(id), ...realDoors(id, 'home')];
test('入口: 名前が重ならず、街の中にあり、看板の前は空いている', () => {
  for (const id of REAL) {
    const D = all(id), b = Object.values(LANDS[id]().bounds); assert.ok(D.length >= 28, id + D.length); const N = D.filter((d) => d.name).map((d) => d.name); assert.equal(new Set(N).size, N.length); assert.equal(D.length - N.length, 4, '名前の無い入口は、家だけ'); for (const d of D) { assert.ok([d.x, d.z, d.yaw, d.w, d.h].every(Number.isFinite) && d.w >= 4 && d.h > 2, d.name); assert.ok(d.x > Math.min(b[0], b[1]) && d.x < Math.max(b[0], b[1]), d.name); assert.ok(overFront(id, d.x - Math.sin(d.yaw) * 1.2, d.z - Math.cos(d.yaw) * 1.2), d.name); }
    for (let i = 0; i < D.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(D[i].x - D[j].x, D[i].z - D[j].z) > 8, D[i].name + ' と ' + D[j].name); const d = D[0], art = ['h1', d.x, 4, d.z, 3, 1, d.yaw]; assert.equal(clearFronts(id, [art]).length, 0); assert.equal(clearFronts(id, [['h1', d.x + 400, 4, d.z, 3, 1, 0]]).length, 1);
  }
  assert.ok(brandDoors('jp').length > 0); assert.deepEqual(realDoors('jp', 'shop'), []);
});
test('家: 4 つの街に 4 軒ずつ。間取りがあり、本物の街の家は入口の場所にある', () => { for (const k of ['jp', 'us', ...REAL]) { const L = HOMES.filter((h) => h.land === k); assert.equal(L.length, 4, k); for (const h of L) { assert.ok(PLANS[h.plan || h.id] && (h.yen > 0 || h.rent > 0), h.id); if (REAL.includes(k)) assert.ok(realDoors(k, 'home').some((d) => Math.hypot(d.x - h.at[0], d.z - h.at[1]) < 0.1), h.id); } } assert.equal(new Set(HOMES.map((h) => h.id)).size, HOMES.length); });
test('飛行機: 4 つの街から 2 便ずつ。行きと帰りがあり、時差をたすと 1 日になる', () => {
  for (const a of Object.keys(CITY)) { const R = routesOf(a); assert.equal(R.length, 2); assert.equal(TRIPS[a].to, R[0].to); for (const r of R) { const q = routeOf(r.to, a); assert.ok(routesOf(r.to).some((o) => o.to === a), a + r.to); assert.ok(r.h >= 10 && r.h <= 14); const back = r.shift + r.days * 24 + q.shift + q.days * 24; assert.ok(Math.abs(back - (r.h + q.h)) <= 5, `${a} ${r.to} ${back}`); assert.equal(LANDS[r.to]().air !== null, true); } }
  assert.equal(new Set(Object.keys(CITY).flatMap((a) => routesOf(a).map((r) => r.fly))).size, 8); for (const id of REAL) { const a = realAir(id); assert.ok(a.stop && a.name && a.near > 2 && a.out.every(Number.isFinite) && a.run.every(Number.isFinite) && a.lift > 100); assert.ok(Math.hypot(a.out[0] - a.desk[0], a.out[2] - a.desk[1]) < a.near); }
  for (let t = 0, y = -1; t < 9; t += 0.5) { const p = skyPose('take', t); assert.ok(p.every(Number.isFinite) && p[1] >= y); y = p[1]; } assert.ok(skyPose('land', 5)[1] < 0); assert.equal(flightPose('take', 0)[1], 0);
});
test('充電: 自動運転で、止まる所にぴったり着く', async () => {
  for (const id of REAL) {
    const st = createStore(ROOT, id, open); await st.open(); BEND.use(id); const S = createStreets(readNet(await st.unzip('graph.bin')), { us: id === 'newyork', high: BEND.high }), rnd = seeded(7); S.way = createWay(S, { high: BEND.high }); let n = 0, bad = 0;
    for (const s of stations(id)) for (const b of s.bays) for (const k of ['ev', 'mare']) { let r = null; for (let i = 0; i < 40 && !r; i++) { const p = laneAround(S, s.x, s.z, 300, 900, rnd); if (p) r = { model: MODELS[k], ...p }; } const q = planTo(S, r, b); n++; if (typeof q === 'string') { bad++; continue; } const P = q.path, e = P.n - 1; assert.ok(Math.hypot(P.X[e] - b.x, P.Z[e] - b.z) < 1.6, `${id} ${s.name} ${k}`); }
    assert.ok(n >= 28 && bad <= 2, `${id} ${bad}/${n}`); for (const s of stations(id)) for (const b of s.bays) assert.ok(bayPaint(id, Math.floor(b.x / 48) * 48, Math.floor(b.z / 52) * 52, 48, 52).length >= 5);
  } BEND.use('jp');
});
