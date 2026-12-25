// 電気自動車: 電池の決まり・充電スタンドの場所・自動運転の道と運転
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../../openworld/src/cars/models.js';
import { edgeNear, facing, goalsAt, search, trace } from '../../openworld/src/life/navi.js';
import { DX, DZ } from '../../openworld/src/life/roads.js';
import { signalState } from '../../openworld/src/life/signals.js';
import { charge, reach, use, warned } from '../../openworld/src/play/battery.js';
import { pullOut } from '../../openworld/src/life/pull-out.js';
import { bayAt, freeBay, planTo, wander } from '../../openworld/src/play/route-plan.js';
import { createPilot } from '../../openworld/src/player/autopilot.js';
import { createDrive } from '../../openworld/src/player/drive.js';
import { CITY, stations } from '../../openworld/src/world/charge.js';
import { LANDS } from '../../openworld/src/world/lands.js';

const L = { jp: LANDS.jp(), us: LANDS.us() }, drive = createDrive({ push: () => false, ground: () => 0 }), seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const car = (x, z, yaw, kind = 'ev') => ({ x, y: 0, z, yaw, vx: 0, vz: 0, steer: 0, roll: 0, model: MODELS[kind] });
/** 道を走らせる。things = 止まっている物。戻り値 { t 秒, off 道からのずれ, red 赤で入った回数, A, c } */
function go(R, c, q, { max = 700, may = () => true, things = [], each = null } = {}) { const A = createPilot(q.path, { legs: q.legs }), env = { may, free() {}, blocked: () => false, cars: [], things, dirs: R.dirs, near: R.near }; let t = 0, off = 0, on = false; while (!A.done && t < max && !A.lost) { const i = A.step(c, 1 / 30, env); drive(c, i, 1 / 30); t += 1 / 30; const w = A.way, k = Math.min(w.n - 2, Math.max(1, A.at)), ax = w.X[k + 1] - w.X[k - 1], az = w.Z[k + 1] - w.Z[k - 1], e = Math.abs((c.x - w.X[k]) * az - (c.z - w.Z[k]) * ax) / (Math.hypot(ax, az) || 1); if (e < 0.4) on = true; if (on && A.at > 2 && A.at < w.n - 3) off = Math.max(off, e); each?.(c, A, t); } return { t, off, A, c }; }

test('電池: 減り方・充電の速さ・お金・知らせ', () => {
  const ev = MODELS.ev; let b = 100, km = 0; while (b > 0) { b -= use(ev, 100, 13); km += 0.1; } assert.ok(Math.abs(km - 24) < 3, `ふつうの速さで ${km.toFixed(1)} km`); assert.ok(use(ev, 1000, 60) > use(ev, 1000, 10) * 1.6); assert.equal(reach(ev, 50), 12);
  let v = 0, t = 0, pay = 0; while (v < 80) { const k = charge(v, 0.1, 1e6); v += k.up; pay += k.pay; t += 0.1; } assert.ok(t > 18 && t < 22, `80 % まで ${t.toFixed(0)} 秒`); assert.ok(Math.abs(pay - 3200) < 20); assert.ok(charge(90, 1, 1e6).up < charge(50, 1, 1e6).up); assert.equal(charge(100, 1, 1e6).up, 0); assert.equal(charge(50, 1, 40).up, 1); assert.equal(charge(50, 1, 0).pay, 0);
  assert.equal(warned(20.1, 19.9), 20); assert.equal(warned(19, 18), 0); assert.equal(warned(5.1, 4.9), 5); assert.equal(Object.values(MODELS).filter((m) => m.ev && m.range).length, 4); for (const k of CITY) assert.ok(MODELS[k]?.ev, k);
});
test('充電スタンド: 日本 11・アメリカ 12 か所。大通りに面し、場所は土地の中で、車どうしが重ならない', () => {
  for (const id of ['jp', 'us']) { const S = stations(id), R = L[id].roads; assert.equal(S.length, id === 'jp' ? 11 : 12); for (const s of S) { assert.equal(s.road.w, 3, s.name); const ok = s.bays.filter((b) => b.auto); assert.ok(ok.length >= 3, s.name); for (const b of s.bays) { assert.ok(b.x > s.rect[0] + 0.8 && b.x < s.rect[1] - 0.8 && b.z > s.rect[2] + 0.8 && b.z < s.rect[3] - 0.8, `${s.name} 土地の外`); const e = edgeNear(R, b.x, b.z); assert.ok(e.dist > R.HALF[e.n.arm[e.d]] + 1.8, `${s.name} 道に出ている`); for (const c of s.bays) assert.ok(b === c || Math.hypot(b.x - c.x, b.z - c.z) > 2.8); } } for (const a of S) for (const b of S) assert.ok(a === b || Math.hypot(a.x - b.x, a.z - b.z) > 350, `${a.name} と ${b.name} が近い`); }
});
for (const id of ['jp', 'us']) {
  const R = L[id].roads, B = L[id].bounds, S = stations(id), spot = (rnd, s) => { for (;;) { const x = s ? s.x + (rnd() - 0.5) * 1100 : B.x0 + 90 + rnd() * (B.x1 - B.x0 - 180), z = s ? s.z + (rnd() - 0.5) * 1100 : B.z0 + 90 + rnd() * (B.z1 - B.z0 - 180), e = edgeNear(R, x, z); if (e && e.dist < 18) return { x, z, e }; } };
  /* near = このまわりだけから選ぶ（地図全体から当たるまで引くと、1 分以上かかる） */
  const from = (rnd, near) => { for (;;) { const a = spot(rnd, near), d = a.e.d + (rnd() < 0.5 ? 2 : 0), s = facing(R, a.e, d); if (!R.options(R.to(s.n, s.d), s.d).length || s.along < 8 || s.along > 18) continue; const p = R.point(s.n, s.d, 1, s.along); return car(p[0], p[1], Math.atan2(DX[s.d], DZ[s.d])); } };
  test(`${id}: 決まった 20 本の道を、車線を守って自分で走り、着いて止まる`, () => {
    const rnd = seeded(41); let dead = 0; for (let k = 0; k < 20; k++) { const c = from(rnd), to = spot(rnd), q = planTo(R, c, S, to); if (q === 'dead') { dead++; continue; } assert.equal(typeof q, 'object', `${k}: ${q}`); const r = go(R, c, q, { max: 900 }); assert.ok(r.A.done, `${k}: 着かない（${r.t.toFixed(0)} 秒・残り ${r.A.left.toFixed(0)} m）`); assert.ok(r.off < 1.35, `${k}: ${r.off.toFixed(2)} m ずれた`); assert.ok(Math.hypot(c.vx, c.vz) < 0.4); const e = edgeNear(R, c.x, c.z); assert.ok(e.dist < R.HALF[e.n.arm[e.d]], `${k}: 道の外で止まった`); } assert.ok(dead <= 2, `行き止まり ${dead}`);
  });
  test(`${id}: 充電スタンドへ入って止まり、うしろへ出て、また走れる`, () => {
    for (const s of S) for (const kind of ['coco', 'block']) { const rnd = seeded(7 + S.indexOf(s)); let c = null, q = null; while (typeof q !== 'object' || !q) { const a = from(rnd, s); if (Math.hypot(a.x - s.x, a.z - s.z) > 500) continue; c = car(a.x, a.z, a.yaw, kind); q = planTo(R, c, S, { bay: freeBay(s, () => false) }); } const r = go(R, c, q); assert.ok(r.A.done, `${s.name}: 着かない 残り ${r.A.left.toFixed(1)}`); const b = bayAt(S, c); assert.ok(b, `${s.name} ${kind}: 場所からずれた`); assert.ok(Math.cos(b.yaw - c.yaw) > 0.97, `${s.name}: 斜めに止まった`); assert.ok(Math.hypot(b.x - c.x, b.z - c.z) < 1, s.name);
      const w = wander(R, c, S, rnd); assert.ok(w.legs[0]?.back, 'うしろへ出る道'); let back = 0; const o = go(R, c, w, { max: 60, each: (v, A) => { if (A.back) back++; } }); assert.ok(back > 30 && !o.A.lost && !o.A.back, `${s.name} ${kind}: 出られない`); assert.ok(edgeNear(R, c.x, c.z).dist < 8, s.name); }
  });
  test(`${id}: 赤信号では交差点に入らない。人の前で止まり、止まった車はよけて通る`, () => {
    const rnd = seeded(5); let n = 0, red = 0; for (let k = 0; k < 6; k++) { const c = from(rnd), q = planTo(R, c, S, spot(rnd)); if (typeof q === 'string') continue; let T = 0; const seen = new Set(); go(R, c, q, { may: (A, line, next, gap) => { const m = line.node; if (!m.sig) return true; const v = signalState(m.a, m.b, T, m.all)[line.d % 2 ? 'v' : 'h']; return v === 'g' || (v === 'y' && gap < A.v ** 2 / 7); }, each: (v, A, t) => { T = t; for (const s of q.path.stops) if (!seen.has(s) && s.i < A.at) { seen.add(s); const m = s.line.node; if (m.sig && t > 1.5) { n++; const g = signalState(m.a, m.b, T - 1.2, m.all)[s.line.d % 2 ? 'v' : 'h'], h = signalState(m.a, m.b, T, m.all)[s.line.d % 2 ? 'v' : 'h']; if (g === 'r' && h === 'r') red++; } } } }); } assert.ok(n > 5, `信号 ${n}`); assert.equal(red, 0, `赤で入った ${red}/${n}`);
    const c = from(seeded(23)), q = wander(R, c, S, seeded(3)), i = Math.round(q.path.n * 0.3), man = { x: q.path.X[i], z: q.path.Z[i], r: 0.35, vx: 0, vz: 0 }; let close = 9; const r = go(R, c, q, { max: 60, things: [man], each: (v) => { const s = Math.sin(v.yaw), k = Math.cos(v.yaw), x = man.x - v.x, z = man.z - v.z, f = Math.max(0, Math.abs(x * s + z * k) - v.model.L / 2), g = Math.max(0, Math.abs(x * k - z * s) - v.model.W); close = Math.min(close, Math.hypot(f, g)); } }); assert.ok(close > 0.3, `人に ${close.toFixed(2)} m まで近づいた`); assert.ok(!r.A.done && Math.hypot(c.vx, c.vz) < 0.3);
  });
}
test('道の探し方: 遠い所でも速く見つかり、道はつながっている', () => { for (const id of ['jp', 'us']) { const R = L[id].roads, a = edgeNear(R, -700, -300), t = performance.now(), q = search(R, facing(R, a, a.d), goalsAt(R, 900, 700)); assert.ok(q && q.dirs.length > 20); assert.ok(performance.now() - t < 900); for (let i = 1; i < q.dirs.length; i++) assert.equal(R.to(q.dirs[i - 1].n, q.dirs[i - 1].d).k, q.dirs[i].n.k); const p = trace(R, q.dirs, q.goal); for (let i = 1; i < p.n; i++) assert.ok(Math.hypot(p.X[i] - p.X[i - 1], p.Z[i] - p.Z[i - 1]) < 2.6, `${id} ${i} 点が飛んだ`); assert.equal(p.V[p.n - 1], 0); } });
for (const id of ['jp', 'us']) test(`${id}: 歩道・横向き・逆向き・駐車場からでも、自分で道に出て走る`, () => {
  const R = L[id].roads, B = L[id].bounds, S = stations(id), rnd = seeded(77); let n = 0, slow = 0; while (n < 24) { const x = B.x0 + 120 + rnd() * (B.x1 - B.x0 - 240), z = B.z0 + 120 + rnd() * (B.z1 - B.z0 - 240), e = edgeNear(R, x, z), w = e?.n.arm[e.d]; const to = { x: x * 0.7, z: z * 0.7 }; if (!e || e.dist > R.HALF[w] + 9 || !goalsAt(R, to.x, to.z).length) continue; n++; const c = car(x, z, rnd() * 6.283), t = performance.now(), q = planTo(R, c, S, to); slow = Math.max(slow, performance.now() - t); assert.equal(typeof q, 'object', `${n} ${q}`); const r = go(R, c, q, { max: 500 }); assert.ok(r.A.done, `${n}: 着かない（残り ${r.A.left.toFixed(0)} m・外れた ${r.A.lost}・うしろ ${r.A.back}）`); } assert.ok(slow < 1500, `探すのに ${slow.toFixed(0)} ms`);
  // 壁にはさまれた所（前が壁）からは、うしろへ出る
  let c = null; for (let k = 0; !c; k++) { const e = edgeNear(R, B.x0 + 300 + k * 31, (B.z0 + B.z1) / 2 + 60), d = e?.d; if (!e || e.n.arm[d] !== 2 || !R.options(R.to(e.n, d), d).length) continue; const p = R.point(e.n, d, 1, (d % 2 ? R.CZ : R.CX) / 2), ox = DZ[d] * R.side, oz = -DX[d] * R.side; c = car(p[0] + ox * 9, p[1] + oz * 9, Math.atan2(ox, oz)); c.w = { x: c.x + ox * 3.2, z: c.z + oz * 3.2, ox, oz }; }
  const wall = (x, z, yaw) => { for (const k of [-1.5, 0, 1.5]) if ((x + Math.sin(yaw) * k - c.w.x) * c.w.ox + (z + Math.cos(yaw) * k - c.w.z) * c.w.oz > -0.9) return true; return false; }, q = pullOut(R, c, wall); assert.ok(q && q.legs[0]?.back, 'うしろへ出る'); assert.equal(pullOut(R, c, (x, z) => Math.hypot(x - c.x, z - c.z) > 1.5), null);
});
