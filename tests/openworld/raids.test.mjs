// 強盗 11 種: 表・下見と仲間・もうけ・光の線・見回り・場所・部屋の中を歩いて行けるか
import assert from 'node:assert/strict';
import test from 'node:test';
import { CATS, LEVEL, bagRoom, catOf, freshHeist, goodOf, hotPrice } from '../../openworld/src/play/heist-rules.js';
import { createGuard, createLasers, cross } from '../../openworld/src/play/raids/laser.js';
import { PAINTINGS, RELICS, TREASURES } from '../../openworld/src/play/raids/relics.js';
import { CREW, ID_OF, NEW_RAIDS, RAIDS, atmTake, cargoTake, edge, freshPlan, hoursText, lootOf, openAt, safeTake, share, vanTake, vaultTake } from '../../openworld/src/play/raids/table.js';
import { STOCK } from '../../openworld/src/play/goods.js';
import { fill } from '../../openworld/src/play/wallet.js';
import { buildRoom, planOf } from '../../openworld/src/world/home/build.js';
import { LANDS } from '../../openworld/src/world/lands.js';
import { BRANDS } from '../../openworld/src/world/shop/brands.js';
import { SHOPS } from '../../openworld/src/world/shop/plans.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { raidRect } from '../../openworld/src/world/raid/art.js';
import { BACKROOM, MUSE, SEARCH, shopLasers, withLasers } from '../../openworld/src/world/raid/plans.js';
import { MUSEUM, atmSpots, emptyHomes, museumDoors, truckAt } from '../../openworld/src/world/raid/sites.js';

/** 入口から歩いて行ける点の全部 */
function walk(Q, id) { const h = buildRoom(Q, Q.tone, [0, 0, 0], id), S = createSolids(() => 0), ST = 0.2, seen = new Set(), out = [], q = [[0, 0]], [dx, dy, dz, yaw] = h.door; S.add('r', h.solids); const x0 = dx + Math.sin(yaw) * 0.9, z0 = dz + Math.cos(yaw) * 0.9; while (q.length) { const [i, j] = q.pop(), k = i + ',' + j; if (seen.has(k)) continue; seen.add(k); const p = { x: x0 + i * ST, z: z0 + j * ST }; if (p.x < 0 || p.x > Q.w || p.z < 0 || p.z > Q.d || S.push({ ...p }, 0.26, dy + 0.4, dy + 1.6)) continue; out.push([p.x, p.z]); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return { at: (x, z, r) => out.some(([a, b]) => Math.hypot(a - x, b - z) < r), h, S }; }

test('表: 11 種。新しい 7 種と手配の重さ、時間の決まり', () => {
  assert.equal(Object.keys(RAIDS).length, 11); assert.equal(NEW_RAIDS.length, 7); for (const [k, q] of Object.entries(RAIDS)) { const heist = Object.keys(ID_OF).find((a) => ID_OF[a] === k) || k; assert.equal(LEVEL[heist], q.lv, k); assert.ok(q.text && q.gain && hoursText(k)); }
  assert.ok(openAt('museum', 23) && openAt('museum', 3) && !openAt('museum', 12) && !openAt('museum', 6)); assert.ok(openAt('van', 12) && !openAt('van', 20)); assert.ok(openAt('bank', 2) && openAt('bank', 20) && !openAt('bank', 12)); assert.ok(openAt('atm', 4));
});
test('下見と仲間は、きき目がある。取り分も引かれる', () => {
  const p = freshPlan(), a = edge(p, 'museum'); assert.deepEqual([a.wide, a.late, a.bag, a.cut, a.car], [0, 0, 0, 0, false]); p.scout.museum = 1; p.crew = Object.keys(CREW); const b = edge(p, 'museum'); assert.ok(b.wide > 0.08 && b.late >= 14 && b.dark > 0.8 && b.car && Math.abs(b.cut - 0.26) < 1e-9); assert.ok(edge(p, 'atm').late < b.late); assert.equal(share(100000, 0.1), 90000);
  const h = freshHeist(); assert.equal(bagRoom(h), 3); h.plan.crew.push('go'); assert.equal(bagRoom(h), 7);
});
test('前のセーブにも、計画の項目が足される', () => { const s = { heist: { cash: 0, lv: 0, hot: {}, shut: {}, mask: 1 }, homes: [] }; fill(s); assert.equal(s.heist.mask, 1); assert.deepEqual(s.heist.plan, freshPlan()); assert.deepEqual(s.heist.rest, {}); });
test('もうけ: うまくやるほど多い。0 回なら 0 円', () => {
  const r = () => 0.5; assert.equal(atmTake(0, 4, r), 0); assert.ok(atmTake(4, 4, r) > atmTake(1, 4, r)); assert.ok(vanTake(4, 4, r) > 2_000_000 && vanTake(1, 4, r) < vanTake(4, 4, r)); assert.equal(vaultTake(1, 6, r), 0); assert.ok(vaultTake(6, 6, r) > 7_000_000); assert.ok(cargoTake(100) > cargoTake(40) && cargoTake(0) > 0); assert.equal(safeTake(0, 3, r), 0); const L = lootOf(5); assert.equal(L.length, 5); assert.equal(L.filter((q) => q[0] === 'code').length, 1); for (const [k, v] of L) if (k === 'hot') assert.ok(goodOf(v));
});
test('美術品と宝石: 名前が店の商品とぶつからず、盗難商が買う', () => { assert.equal(PAINTINGS.length, 8); for (const [k, q] of Object.entries(RELICS)) { assert.ok(!STOCK[k], k); assert.ok(CATS.includes(catOf(k))); const y = hotPrice(k, 0, 3); assert.ok(y > 0 && y < q.yen * 0.6, `${k} ${y}`); } for (const k of PAINTINGS) assert.ok(raidRect(k).every((v) => v >= 0 && v <= 1)); });
test('光の線: ついている時だけ見つかる。消える時間は、仲間で長くなる', () => {
  assert.ok(cross(0, 0, 0, 2, { x0: -1, z0: 1, x1: 1, z1: 1 }) && !cross(0, 0, 0, 0.5, { x0: -1, z0: 1, x1: 1, z1: 1 }));
  const dark = (d) => { const L = createLasers([[-1, 1, 1, 1, 3.4, 0]], d); let n = 0; for (let t = 0; t < 40; t += 0.05) { L.step(0.05, 5, 5); if (!L.list[0].on) n++; } return n / 800; }; assert.ok(dark(0) > 0.3 && dark(0.9) > dark(0) + 0.05);
  const L = createLasers([[-1, 1, 1, 1, 3.4, 0]]); L.step(0.1, 0, 0); assert.equal(L.step(0.1, 0, 2), false); while (!L.list[0].on) L.step(0.1, 0, 2); assert.equal(L.step(0.05, 0, 0), true);
});
test('見回り: 前の明るい所では見つかり、後ろや壁の向こうでは見つからない', () => {
  const see = (me, clear, sec = 3) => { const g = createGuard([[0, 0], [0, 30]]); let v = 0; for (let i = 0; i < sec * 20; i++) v = Math.max(v, g.step(0.05, me(g), clear)); return v; };
  assert.equal(see((g) => ({ x: g.x, z: g.z + 3 })), 1); assert.ok(see((g) => ({ x: g.x, z: g.z - 3 })) < 0.05); assert.ok(see((g) => ({ x: g.x, z: g.z + 3 }), () => false) < 0.05); assert.ok(see((g) => ({ x: g.x, z: g.z - 3, run: true })) > 0.5); assert.ok(see((g) => ({ x: g.x, z: g.z + 12 })) < 0.05);
});
test('場所: ATM・留守の家・トラック・美術館が、街の中にある', () => {
  for (const make of Object.values(LANDS)) {
    const land = make(), B = land.bounds, inn = (q) => q.x > B.x0 && q.x < B.x1 && q.z > B.z0 && q.z < B.z1, A = atmSpots(land); assert.ok(A.length >= 6, `${land.id} ATM ${A.length}`); assert.ok(A.every(inn)); for (let d = 1; d < 9; d++) { const H = emptyHomes(land, d); assert.equal(H.length, 3, `${land.id} ${d}`); for (const q of H) { assert.ok(inn(q)); assert.ok(SEARCH[q.plan]); const n = land.roads.nearest(q.x, q.z); assert.ok(Math.min(Math.abs(n.x - q.x), Math.abs(n.z - q.z)) < 26, `${land.id} 道から遠い`); } } assert.notDeepEqual(emptyHomes(land, 1), emptyHomes(land, 2)); assert.deepEqual(emptyHomes(land, 3), emptyHomes(land, 3)); const T = truckAt(land); assert.ok(inn(T) && Number.isFinite(T.yaw)); const q = MUSEUM[land.id], D = museumDoors(land.id); assert.ok(D.front.z > q.z + q.d / 2 && D.back.x < q.x - q.w / 2); assert.equal(land.kindOf?.(q.x, q.z) ?? 'museum', 'museum');
  }
});
test('美術館: 12 の作品の前まで歩ける。光の線は、部屋の中', () => { const W = walk(withLasers(MUSE, MUSE.lasers), 'raidmuseum'); assert.equal(MUSE.sell.length, 12); for (const [k, x, z] of MUSE.sell) { assert.ok(RELICS[k]); assert.ok(W.at(x, z, 0.6), `${k} へ行けない`); } assert.equal(MUSE.relics.length, TREASURES.length); for (const path of MUSE.guards) for (const [x, z] of path) assert.ok(W.at(x, z, 0.5), `見回り ${x},${z}`); for (const [x, z] of MUSE.guests.map((g) => [g[1], g[2]])) assert.ok(W.at(x, z, 0.5), `客 ${x},${z}`); });
test('見回りの道は、壁や物にぶつからない', () => { for (const [Q, id] of [[MUSE, 'raidmuseum'], [BACKROOM, 'raidvault']]) { const { S } = walk(Q, id); for (const path of Q.guards) path.forEach(([x, z], i) => { const [a, b] = path[(i + 1) % path.length]; assert.equal(S.ray(x, 0.8, z, a, 0.8, b, 0.18), 1, `${id} ${x},${z} → ${a},${b}`); }); } });
test('カジノの裏: 金庫の前まで歩ける', () => { const W = walk(withLasers(BACKROOM, BACKROOM.lasers), 'raidvault'); assert.ok(W.at(BACKROOM.safe[0], BACKROOM.safe[1], 0.5)); });
test('豪邸: 探す所と金庫へ、全部行ける', () => { for (const [k, F] of Object.entries(SEARCH)) { const W = walk(planOf(k), 'raidhome'); for (const [n, x, z] of [...F.find, F.safe]) assert.ok(W.at(x, z, 0.8), `${k} ${n}`); } });
test('高級店の夜: 光の線の箱を足しても、商品へ行ける', () => { for (const k of Object.keys(BRANDS).filter((q) => BRANDS[q].rank === 'lux')) { const Q = { ...SHOPS[k], shop: 1 }, L = shopLasers(Q), W = walk(withLasers(Q, L), 'raidsneak'); for (const q of L) assert.ok(q[1] > 0.5 && q[1] < Q.d - 1.2, k); assert.ok(Q.sell.filter(([, x, z]) => W.at(x, z, 1.1)).length >= Q.sell.length - 1, k); } });
test('入ったばかりの所で、すぐには見つからない（10 秒）', () => {
  for (const [Q, id] of [[MUSE, 'raidmuseum'], [BACKROOM, 'raidvault']]) { const { S } = walk(Q, id), [x, z, yaw] = Q.door, me = { x: x + Math.sin(yaw) * 1.2, z: z + Math.cos(yaw) * 1.2 }, clear = (a, b, c, d) => S.ray(a, 1.5, b, c, 1.5, d) >= 1; for (const path of Q.guards) { const g = createGuard(path); let v = 0, at = 0; for (let i = 0; i < 200; i++) { const n = g.step(0.05, me, clear); if (n > v) { v = n; at = i / 20; } } assert.ok(v < 1, `${id} ${at} 秒`); } }
});
test('山手の豪邸街: 全部の区画を形にでき、へいが道にかからない', async () => {
  const [{ nearChunk }, { createJp }, { VILLA }, { lotsOf }, { BACK, CX, CZ, HALF, streetH, streetV }] = await Promise.all(['world/chunk.js', 'world/jp/index.js', 'world/jp/villa.js', 'world/jp/wide.js', 'world/jp/plan.js'].map((f) => import('../../openworld/src/' + f)));
  const src = createJp(), done = new Set(); let tris = 0; for (const [I, J] of VILLA) for (const l of lotsOf(I, J, BACK)) for (let u = l.r[0] + 6; u < l.r[1]; u += 24) for (let v = l.r[2] + 6; v < l.r[3]; v += 26) {
    const n = Math.floor(u / 48), t = Math.floor(v / 52), k = n + ',' + t; if (done.has(k)) continue; done.add(k); for (const p of src.chunk(n, t).list) { if (p.t === 'mesh') assert.equal(typeof src.shapes[p.kind], 'function', p.kind); if (p.t !== 'solid' || p.y - p.h / 2 > 1.5) continue; const a = Math.round(p.x / CX), b = Math.round(p.z / CZ), w = streetV(a, Math.floor(p.z / CZ)), h = streetH(b, Math.floor(p.x / CX)); assert.ok(!w || Math.abs(p.x - a * CX) >= HALF[w] + p.w / 2 - 0.3, `x ${p.x} ${p.z}`); assert.ok(!h || Math.abs(p.z - b * CZ) >= HALF[h] + p.d / 2 - 0.3, `z ${p.x} ${p.z}`); }
    const g = nearChunk(src, n, t); for (const m of [g.solid, g.leaf]) if (m) { assert.ok(m.pos.every(Number.isFinite)); tris = Math.max(tris, m.idx.length / 3); }
  }
  assert.ok(done.size >= 12 && tris < 60000, `${done.size} 区画 ${tris} 三角形`);
});
