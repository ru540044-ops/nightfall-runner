// 日本の広い地図（約 10 km 四方）: 道のつながり・坂・建物と道の重なり・線路・高速・海
import test from 'node:test';
import assert from 'node:assert/strict';
import { BACK, CX, CZ } from './wide-kit.mjs';
import { HALF, armsAt, kindOf, lotOf, railCell, streetH, streetV } from '../../openworld/src/world/jp/plan.js';
import { CORE, HWY, INTER, LINE2, WA0, WA1, WB0, WB1, blockI, blockJ, blockType, hwyY, inCore, isHwy, lotsOf, rampT, typeAt } from '../../openworld/src/world/jp/wide.js';
import { STOPS2 } from '../../openworld/src/world/jp/express.js';
import { TOP } from '../../openworld/src/world/jp/pass-line.js';
import { coastJp, reliefAt } from '../../openworld/src/world/relief.js';
import { createJp } from '../../openworld/src/world/jp/index.js';
import { nearChunk } from '../../openworld/src/world/chunk.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { createRail } from '../../openworld/src/life/rail.js';
import { createFlow } from '../../openworld/src/life/freeway.js';
import { search } from '../../openworld/src/life/navi.js';

const o = [0, 0, 0], high = (a, b) => reliefAt('jp', a * CX, b * CZ, o)[2], road = (a, b) => { const m = armsAt(a, b); return m.n || m.s || m.w || m.e; }, count = (a, b) => { const m = armsAt(a, b); return !!m.n + !!m.s + !!m.w + !!m.e; };

test('広さは約 10 km 四方', () => { const b = LANDS.jp().bounds; assert.ok(b.x1 - b.x0 > 9700 && b.z1 - b.z0 > 8300, JSON.stringify(b)); });
test('まん中の街の、店・家・駅の場所は変わらない', () => {
  assert.equal(kindOf(0, 0), 'screen'); assert.equal(streetV(0, 5), 3); assert.equal(streetH(0, 5), 3); assert.equal(railCell(-31, 0), 'v'); assert.equal(typeAt(-60, -58), 'core'); assert.equal(typeAt(59, 55), 'core'); assert.notEqual(typeAt(60, 0), 'core'); for (const [a, b] of [[2, 0], [3, -1], [0, 14], [21, -5]]) assert.ok(inCore(a, b));
});
test('道は全部つながっていて、行き止まりが無い', () => {
  const seen = new Set(['0,0']), q = [[0, 0]]; for (let i = 0; i < q.length; i++) { const [a, b] = q[i], m = armsAt(a, b); for (const [w, x, y] of [[m.n, a, b - 1], [m.s, a, b + 1], [m.w, a - 1, b], [m.e, a + 1, b]]) { const k = x + ',' + y; if (w && !seen.has(k)) { seen.add(k); q.push([x, y]); } } }
  let lost = 0, ends = 0; for (let a = WA0; a <= WA1 + 1; a++) for (let b = WB0; b <= WB1 + 1; b++) if (road(a, b) && !(a > CORE.a0 && a <= CORE.a1 && b > CORE.b0 && b <= CORE.b1)) { if (!seen.has(a + ',' + b)) lost++; if (count(a, b) === 1) ends++; } assert.equal(lost, 0); assert.equal(ends, 0); assert.ok(seen.size > 25000, '交わる所 ' + seen.size);
});
test('地図の外と海には、道が出ない。外の端は山か海', () => {
  for (let a = WA0; a <= WA1; a++) { assert.ok(!road(a, WB0)); assert.ok(['edge', 'sea'].includes(kindOf(a, WB0))); } for (let b = WB0; b <= WB1; b++) for (const a of [WA0, WA1]) assert.ok(['edge', 'sea'].includes(kindOf(a, b)));
  let wet = 0; for (let a = WA0; a <= WA1; a++) for (let b = 50; b <= WB1; b++) if (typeAt(a, b) === 'sea' && (streetV(a, b) || streetH(b, a) || streetV(a + 1, b) || streetH(b + 1, a))) wet++; assert.equal(wet, 0);
});
test('坂はゆるい（いちばん急な道でも 17 % より小さい）', () => {
  let max = 0; for (let a = WA0 + 1; a < WA1; a++) for (let b = WB0 + 1; b < WB1; b++) { const h = streetV(a, b) || streetH(b, a) ? high(a, b) : 0; if (streetV(a, b)) max = Math.max(max, Math.abs(high(a, b + 1) - h) / CZ); if (streetH(b, a)) max = Math.max(max, Math.abs(high(a + 1, b) - h) / CX); } assert.ok(max < 0.17, max.toFixed(3));
});
test('天狗峠: 200 m の見はらし台へ、車で行ける', () => { assert.ok(high(TOP.a0, TOP.b0) > 190); let ring = 0; for (let a = TOP.a0; a <= TOP.a1; a++) ring += streetH(TOP.b0, a) > 0; for (let b = TOP.b0; b <= TOP.b1; b++) ring += streetV(TOP.a0, b) > 0; assert.ok(ring > 5); });
test('海岸線は、街区の形と合う', () => { for (let I = blockI(WA0) + 1; I < blockI(WA1); I++) { const u = (I * 6 + 3) * CX; let J = 5; while (blockType(I, J) !== 'sea' && J < 16) J++; if ([-11, -10, -5, 0, 10, 9, -1, -6].includes(I)) continue; assert.ok(Math.abs(coastJp(u) - (2 + J * 6) * CZ) < 2, `${I}: ${coastJp(u)} / ${(2 + J * 6) * CZ}`); } });
test('街区の土地は、道と線路と高速にかからない', () => {
  for (let I = -34; I <= 33; I++) for (let J = -38; J <= 15; J++) for (const { r: [u0, u1, v0, v1] } of lotsOf(I, J, BACK)) { assert.ok(u1 - u0 > 30 && v1 - v0 > 12, `${I},${J} ${u1 - u0} ${v1 - v0}`); for (let a = Math.floor(u0 / CX) + 1; a * CX < u1; a++) for (let b = Math.floor(v0 / CZ); b * CZ < v1; b++) assert.equal(streetV(a, b), 0, `南北の道 ${I},${J}`); for (let a = Math.floor((u0 + 1) / CX); a * CX < u1; a++) for (let b = Math.floor((v0 + 1) / CZ); b * CZ < v1; b++) { assert.equal(railCell(a, b), null); assert.ok(!isHwy(a, b)); } }
});
test('いろいろな場所の区画を、壊れた値なしで作れる。道の上に木や固い物が無い', () => {
  const src = createJp(), seen = {}; let n = 0; for (let k = 0; k < 4000 && n < 70; k++) { const x = ((k * 7919) % 200) - 100, y = ((k * 6271) % 158) - 111, t = typeAt(x * 2, y * 2); if ((seen[t] = (seen[t] || 0) + 1) > 3) continue; n++; const g = nearChunk(src, x, y); for (const m of [g.solid, g.leaf]) if (m) assert.ok(m.pos.every(Number.isFinite), t); }
  assert.ok(Object.keys(seen).length >= 22, Object.keys(seen).join());
  let bad = []; for (let k = 0; k < 900; k++) { const x = ((k * 7919) % 200) - 100, y = ((k * 6271) % 158) - 111; for (const p of src.chunk(x, y).list) { if (p.t !== 'tree' && !(p.t === 'solid' && p.y - p.h / 2 < 1.6 && p.y + p.h / 2 > 0.7)) continue; const a = Math.round(p.x / CX), b = Math.round(p.z / CZ), wv = streetV(a, Math.floor(p.z / CZ)), wh = streetH(b, Math.floor(p.x / CX)), w = p.w ? p.w / 2 : 0.2, d = p.d ? p.d / 2 : 0.2; if (inCore(Math.floor(p.x / CX), Math.floor(p.z / CZ))) continue; if ((wv && Math.abs(p.x - a * CX) + 0.3 < HALF[wv] + w) || (wh && Math.abs(p.z - b * CZ) + 0.3 < HALF[wh] + d)) bad.push([typeAt(Math.floor(p.x / CX), Math.floor(p.z / CZ)), p.t, Math.round(p.x), Math.round(p.z), (p.w || 0).toFixed(1), (p.d || 0).toFixed(1)].join(' ')); } } assert.deepEqual([...new Set(bad)].slice(0, 12), []);
});
test('都市高速: 出入り口の坂は、地面から高架までつながり、下を横切る道とぶつからない', () => {
  for (const B of INTER) for (const s of [-1, 1]) { assert.ok(streetH(B, HWY.a) === 3 && streetH(B, HWY.a + 1) === 3, '大通り ' + B); assert.equal(hwyY(HWY.x + s * 11, B * CZ + 12), 0); let last = 0; for (let z = 12; z < 92; z += 4) { const y = hwyY(HWY.x + s * 11, B * CZ + z); assert.ok(y >= last && y - last < 0.5); last = y; } assert.ok(last > HWY.top * 0.9); }
  for (let b = HWY.b0; b <= HWY.b1 + 1; b++) for (const a of [HWY.a, HWY.a + 1]) if (streetH(b, a)) for (const x of [HWY.x - 11, HWY.x, HWY.x + 11]) assert.ok(!(hwyY(x, b * CZ) > 0), `坂の上を道が横切る ${b}`); assert.ok(rampT(38, 38 * CZ + 92) === 1);
  const f = createFlow(LANDS.jp().flow, { rnd: (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() }); f.fill(HWY.x, 0, true); assert.ok(f.cars.length > 3); for (const c of f.cars) assert.equal(c.hz, c.x > HWY.x ? 1 : -1, '左側通行');
});
test('みなと線: 3 つの駅に止まり、2 つの路線の電車がまざらない', () => {
  const L = LANDS.jp(), R = createRail(L.ring, L.stations, { y: L.railY, more: L.lines }), hit = new Set(); assert.equal(R.trains.length, 14); for (const [x, z, w] of STOPS2) assert.equal(railCell(Math.floor(x / CX), Math.floor(z / CZ)), w === 'u' ? 'h' : 'v');
  for (let t = 0; t < 700; t += 0.1) { R.step(0.1); for (const q of R.trains) if (q.wait > 2 && q.last >= 0) { const s = q.stops[q.last], c = q.cars[2]; hit.add(s.name); assert.ok(Math.hypot(c.x - s.x, c.z - s.z) < 40, s.name); const p = R.platform(q, c); assert.ok(Math.abs(Math.abs(s.along ? p[1] - s.z : p[0] - s.x) - 7.4) < 0.01); } } assert.deepEqual([...hit].sort(), ['ひかり台駅', '東星渡駅', '星渡駅', 'みなと新都心駅'].sort()); void LINE2;
});
test('道案内: 地図の端から端まで、道すじが見つかる', () => {
  const R = LANDS.jp().roads, from = R.nearest(-130 * CX, -118 * CZ), to = R.nearest(180 * CX, 40 * CZ); assert.ok(from.arm.some(Boolean) && to.arm.some(Boolean)); const d = [0, 1, 2, 3].find((e) => from.arm[e]), e = [0, 1, 2, 3].find((q) => to.arm[q]), t = Date.now(), r = search(R, { n: from, d, along: 2 }, [{ n: to, d: e, along: 9, cost: 0 }]); assert.ok(r && r.dirs.length > 200, '見つからない'); assert.ok(Date.now() - t < 4000, Date.now() - t + 'ms');
});
test('道の無い所からでも、近くの道が見つかる', () => { const R = LANDS.jp().roads; let bad = 0; for (let k = 0; k < 300; k++) { const x = ((k * 7919) % 6000) - 3000, z = ((k * 6271) % 4600) - 3200; if (!R.nearest(x, z).arm.some(Boolean)) bad++; } assert.ok(bad < 12, bad); for (const n of [R.nearest(0, 0)]) assert.equal(n.k, '0,0'); });
test('都市高速: 坂を上ったあと、100 m ぐらいの合流の車線がすき間なく続く', () => {
  const src = createJp(), T = HWY.top; for (const B of [-22, 38]) for (const e of [1, -1]) for (const s of [1, -1]) { const list = []; for (let k = 3; k < 9; k++) for (const n of [30, 29]) list.push(...src.chunk(n, Math.floor((B + e * k) / 2)).list.filter((p) => p.t === 'solid')); const top = (x, z) => Math.max(0, ...list.filter((p) => Math.abs(p.x - x) <= p.w / 2 && Math.abs(p.z - z) <= p.d / 2 && p.y + p.h / 2 < T + 0.3).map((p) => p.y + p.h / 2)); for (let z = 96; z < 160; z += 3) for (const d of [8, 8.95, 10.5]) assert.ok(top(HWY.x + s * d, B * CZ + e * z) > T - 0.3, `${B} ${e} ${s} ${z} ${d}`); }
});
