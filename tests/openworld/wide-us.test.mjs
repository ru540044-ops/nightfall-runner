// アメリカの広い地図（約 9 × 10 km）: 道のつながり・坂・湖・谷・高速・区画の作り・地図の名前
import test from 'node:test';
import assert from 'node:assert/strict';
import { BD, BEACH, BW, FWY, I0, I1, J0, J1, RAMPS, ZONES, armsAt, floorY, hillY, kindOf, lotOf, marinaAt, quarter, rampY, signalAt, streetH, streetV } from '../../openworld/src/world/us/plan.js';
import { CASINO, CORE, GHOST, HARBOR, LAKE_TOP, VIEW, inCore, lakeOut, lakeR, lakeY, outer } from '../../openworld/src/world/us/wide.js';
import { CX, CZ } from '../../openworld/src/world/jp/grid.js';
import { coastUs, reliefAt, riverUs } from '../../openworld/src/world/relief.js';
import { MID, createBend } from '../../openworld/src/world/bend.js';
import { createUs } from '../../openworld/src/world/us/index.js';
import { nearChunk } from '../../openworld/src/world/chunk.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { REGION } from '../../openworld/src/world/region.js';
import { US_BOARD, US_TALLNESS, usRect } from '../../openworld/src/world/us/art.js';
import { search } from '../../openworld/src/life/navi.js';

const o = [0, 0, 0], high = (x, z) => reliefAt('us', x, z, o)[2], count = (i, j) => { const m = armsAt(i * 4, j * 4); return !!m.n + !!m.s + !!m.w + !!m.e; };

test('広さは約 9 × 10 km。まん中の街の場所は変わらない', () => {
  const b = LANDS.us().bounds; assert.ok(b.x1 - b.x0 > 9000 && b.z1 - b.z0 > 9900, JSON.stringify(b)); assert.equal(kindOf(0, 0), 'square'); assert.equal(kindOf(-3, 0), 'cityhall'); assert.equal(quarter(3, 4), 'strip'); assert.equal(streetH(0, 0), 3); assert.equal(streetV(0, 0), 3); assert.equal(ZONES.find((q) => q.id === 'airport').x0, 6 * BW); assert.ok(inCore(9, -2));
});
test('道は全部つながっていて、行き止まりが無い。海と地図の端には出ない', () => {
  const seen = new Set(['0,0']), q = [[0, 0]]; for (let k = 0; k < q.length; k++) { const [i, j] = q[k], m = armsAt(i * 4, j * 4); for (const [w, x, y] of [[m.n, i, j - 1], [m.s, i, j + 1], [m.w, i - 1, j], [m.e, i + 1, j]]) { const s = x + ',' + y; if (w && !seen.has(s)) { seen.add(s); q.push([x, y]); } } }
  let lost = 0, ends = 0; for (let j = J0; j <= J1 + 1; j++) for (let i = I0; i <= I1 + 1; i++) { const n = count(i, j); if (n && !seen.has(i + ',' + j)) lost++; if (n === 1) ends++; if (i < -11 || i > I1 - 1 || j === J0 || j === J1 + 1) assert.equal(n, 0, `${i},${j}`); } assert.equal(lost, 0); assert.equal(ends, 0); assert.ok(seen.size > 2000, seen.size);
});
test('坂はゆるい（いちばん急な道でも 17 % より小さい）', () => {
  let max = 0; for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) for (let k = 0; k < 4; k++) { if (streetV(i * 4, j * 4)) max = Math.max(max, Math.abs(high(i * BW, j * BD + k * CZ) - high(i * BW, j * BD + (k + 1) * CZ)) / CZ); if (streetH(j * 4, i * 4)) max = Math.max(max, Math.abs(high(i * BW + k * CX, j * BD) - high(i * BW + (k + 1) * CX, j * BD)) / CX); } assert.ok(max < 0.17, max.toFixed(3));
});
test('海岸線は、砂浜の列と合う', () => { for (let z = J0 * BD; z < J1 * BD; z += 200) assert.ok(coastUs(z) > BEACH.x0 - 10 && coastUs(z) < BEACH.x1 + 10); });
test('湖: 岸は道にかからない。水に落ちたら岸へもどる', () => {
  const q = ZONES.find((z) => z.id === 'lake'); let deep = 0; for (let x = q.x0 - 30; x <= q.x1 + 30; x += 12) for (let z = q.z0 - 30; z <= q.z1 + 30; z += 12) { const y = floorY(x, z); assert.equal(y, lakeY(x, z)); if (y < LAKE_TOP) { deep++; assert.ok(x > q.x0 + 14 && x < q.x1 - 14 && z > q.z0 + 14 && z < q.z1 - 14, `${x},${z}`); } } assert.ok(deep > 1500, deep);
  const L = LANDS.us(); for (const [x, z] of [[2208, -2912], [2000, -3000], [2400, -2800]]) { const [a, , b] = L.rescue(x, z); assert.equal(floorY(a, b), 0); assert.ok(lakeR(a, b) > 1.05); } assert.deepEqual(L.rescue(-1200, 400)[0], BEACH.x1 + 10); assert.match(lakeOut(2300, -2900)[3], /湖/);
});
test('赤い谷: 見はらし台は平らで、すぐ東が 100 m より深い', () => { const x1 = (VIEW[1] + 1) * BW, y = high(VIEW[0] * BW + 20, -60); assert.ok(y > 120, y); for (let x = VIEW[0] * BW; x <= x1; x += 24) assert.ok(Math.abs(high(x, -52) - y) < 6); assert.ok(high(riverUs(-52), -52) < y - 100); assert.ok(y - high(7272, -52) > 35); assert.ok(high(5600, 900) > high(5600, -20) + 60, '谷の両側は高い'); });
test('曲がりと坂の表は、アメリカの東の端まで届く', () => { const B = createBend(); B.use('us'); assert.equal(MID.us, 132); const p = {}, q = {}; for (const [x, z] of [[7000, -50], [7700, 3000], [-1400, -4900], [2900, 0]]) { const s = reliefAt('us', Math.round(x / CX) * CX, Math.round(z / CZ) * CZ, o); assert.ok(Math.abs(B.high(Math.round(x / CX) * CX, Math.round(z / CZ) * CZ) - s[2]) < 0.01); B.to(x, 0, z, p); B.back(p.x, p.z, q); assert.ok(Math.hypot(q.x - x, q.z - z) < 0.05); } });
test('高速: 出入り口の坂は、まわりに道がある街区だけ。下の道とぶつからない', () => {
  for (const r of RAMPS) { assert.ok(streetV((FWY.i + (r.side > 0 ? 1 : 0)) * 4, r.j * 4), `坂の横に道が無い ${r.j}`); const x = FWY.x + r.side * 16; assert.equal(rampY(x, r.j * BD + (r.up > 0 ? 8 : 96)), 0); assert.ok(rampY(x, r.j * BD + (r.up > 0 ? 91 : 11)) > FWY.top * 0.95); } assert.equal(quarter(FWY.i, -30), 'freeway'); assert.equal(quarter(FWY.i, 40), 'freeway');
});
test('丘の山は、まわりの道にはみ出さない', () => { for (let i = -7; i <= 4; i++) for (const j of [-17, -10]) for (let k = 0; k < 8; k++) assert.equal(hillY(i * BW + k * 12, j * BD), 0); });
test('いろいろな街区を、壊れた値なしで作れる。道の上に木や固い物が無い', () => {
  const src = createUs(), seen = {}, bad = []; for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) { const k = quarter(i, j) + '/' + kindOf(i, j); if (inCore(i, j) || (seen[k] = (seen[k] || 0) + 1) > 2) continue; for (const [a, b] of [[0, 0], [1, 1]]) { const g = nearChunk(src, i * 2 + a, j * 2 + b); for (const m of [g.solid, g.leaf]) if (m) { assert.ok(m.pos.every(Number.isFinite), k); for (let q = 0; q < m.nor.length; q += 4) assert.ok(Math.hypot(m.nor[q], m.nor[q + 1], m.nor[q + 2]) > 60, k + ' 向きの長さが 0'); } } }
  assert.ok(Object.keys(seen).length >= 38, Object.keys(seen).join());
  for (let k = 0; k < 2600; k++) { const n = ((k * 7919) % 190) - 30, t = ((k * 6271) % 190) - 95, i = Math.floor(n / 2), j = Math.floor(t / 2); if (inCore(i, j) || outer(i, j) === 'freeway' || i < -12) continue; for (const p of src.chunk(n, t).list) { if (p.t !== 'tree' && !(p.t === 'solid' && p.y - p.h / 2 < 1.6 && p.y + p.h / 2 > 0.7)) continue; const a = Math.round(p.x / CX), b = Math.round(p.z / CZ), wv = streetV(a, Math.floor(p.z / CZ)), wh = streetH(b, Math.floor(p.x / CX)), H = [0, 4.3, 6.2, 8.8], w = p.t === 'tree' ? 0.2 : p.w / 2, d = p.t === 'tree' ? 0.2 : p.d / 2; if ((wv && Math.abs(p.x - a * CX) + 0.05 < H[wv] - 2.4 + w * 0) || (wh && Math.abs(p.z - b * CZ) + 0.05 < H[wh] - 2.4 + d * 0)) bad.push(`${quarter(i, j)}/${kindOf(i, j)} ${p.t} ${p.x.toFixed(1)},${p.z.toFixed(1)}`); } }
  assert.deepEqual([...new Set(bad)].slice(0, 8), []);
});
test('カジノ・港・西部の町・見はらし台の場所', () => { for (let i = CASINO[0]; i <= CASINO[1]; i++) for (let j = CASINO[2]; j <= CASINO[3]; j++) assert.equal(kindOf(i, j), 'casino'); assert.equal(streetV(30 * 4, 0), 3); assert.ok(signalAt(30 * 4, 0)); assert.equal(kindOf(GHOST[0], 0), 'ghost'); assert.equal(kindOf(VIEW[0], VIEW[2]), 'view'); assert.ok(marinaAt((HARBOR[2] + 1) * BD)); assert.equal(floorY(BEACH.x0 + 20, (HARBOR[2] + 1) * BD), 0); assert.ok(streetH(0, 72 * 4) && streetV(73 * 4, -2), '谷まで道がある'); });
test('看板の絵は、1 枚の中に収まり、重ならない', () => { const R = Object.keys(US_BOARD).map((id) => [id, usRect(id)]); assert.ok(R.length >= 25 && US_TALLNESS === 3072); for (const [id, [u, v, w, h]] of R) assert.ok(u >= 0 && v >= 0 && u + w <= 1 && v + h <= 1, id); for (let a = 0; a < R.length; a++) for (let b = 0; b < a; b++) { const p = R[a][1], q = R[b][1]; assert.ok(p[0] + p[2] <= q[0] + 1e-6 || q[0] + q[2] <= p[0] + 1e-6 || p[1] + p[3] <= q[1] + 1e-6 || q[1] + q[3] <= p[1] + 1e-6, R[a][0] + ' ' + R[b][0]); } });
test('道案内: 海ぞいから赤い谷まで、道すじが見つかる', () => {
  const R = LANDS.us().roads, from = R.nearest(-10 * BW, 30 * BD), to = R.nearest(73 * BW, -10); const d = [0, 1, 2, 3].find((e) => from.arm[e]), e = [0, 1, 2, 3].find((q) => to.arm[q]), t = Date.now(), r = search(R, { n: from, d, along: 2 }, [{ n: to, d: e, along: 9, cost: 0 }]); assert.ok(r && r.dirs.length > 80, '見つからない'); assert.ok(Date.now() - t < 900);
});
test('地図の名前と、遠くの景色の種類', () => { const names = LANDS.us().areas.map((a) => a.name); for (const n of ['ネオン・メサ', 'セリーナ湖', 'サンゴ・ハーバー', '赤い谷の見はらし台', 'グリーンヒルズ', 'メイプル・タウン']) assert.ok(names.includes(n), n); const q = {}; REGION.us(2900, 0, q); assert.ok(q.city > 0.8 && q.tall > 0.6); REGION.us(1900, 3000, q); assert.ok(q.field > 0.9); REGION.us(600, -4300, q); assert.ok(q.wood > 0.8); REGION.us(6000, 1500, q); assert.equal(q.rock, 1); void CORE; });
