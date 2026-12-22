import test from 'node:test'
import assert from 'node:assert/strict'
import { FEATURES } from '../addons/cmd-core.js'
import { SITES } from '../addons/layout.js'
import { BOUNDS, NEW, OLD, PLACES, ROADS, noStreet, open, outerPads, spotAt, spotCells, placeAt, placeCell, roadAt } from '../addons/city-bounds.js'

/** 前に公開した 15 か所と拠点の位置。拠点の番号は並び順で保存に入っているので、動かさない */
const OLD15 = [['airport', 48, -20, 1236, -92], ['port', 2, 46, 66, 1212], ['factory', -76, 1, -1230, 40], ['hospital', -17, -62, -60, -1240], ['forest', -79, 46, -1290, 1230], ['amuse', -14, 50, -40, 1430], ['mall', 2, -52, 60, -1340], ['school', 26, -46, 630, -1196], ['stadium', -52, -30, -1070, -770], ['prison', -79, -60, -1725, -1385], ['base', 66, -50, 1885, -1030], ['station', 44, -46, 1064, -1190], ['power', 56, 1, 1350, 32], ['lab', 14, -72, 476, -1868], ['grave', -38, -47, -774, -1072]]
// 本体の乱数（マスの番号から決まる）と同じ式
const rr = (n, t, e = 0) => { let i = (Math.imul(n + 512, 73856093) ^ Math.imul(t + 512, 19349663) ^ Math.imul(e + 1, 83492791)) >>> 0; const s = () => { i = (i + 1831565813) >>> 0; let o = Math.imul(i ^ (i >>> 15), 1 | i); o ^= o + Math.imul(o ^ (o >>> 7), 61 | o); return ((o ^ (o >>> 14)) >>> 0) / 4294967296 }; s(); return s }

test('広さ: 4 km 四方。もとの街（|i|≤41・|j|≤38）は 1 マスも空き地にしない', () => {
  assert.deepEqual(BOUNDS, { x0: -2004, x1: 2004, z0: -1989, z1: 1989 })
  for (let i = -OLD.i; i <= OLD.i; i++) for (let j = -OLD.j; j <= OLD.j; j++) { assert.equal(open(i, j), false); assert.equal(placeCell(i, j), null) }
})
test('道: 環状 2 本と放射 4 本がつながっている（どこからでも、全部の道のマスへ行ける）', () => {
  const all = new Set(); for (let i = -NEW.i; i <= NEW.i; i++) for (let j = -NEW.j; j <= NEW.j; j++) if (roadAt(i, j)) all.add(i + ',' + j)
  const seen = new Set(['42,0']), q = [[42, 0]]
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (all.has(k) && !seen.has(k)) { seen.add(k); q.push([i + a, j + b]) } } }
  assert.equal(seen.size, all.size); assert.ok(all.size > 1500)
  for (const [x, z, w, d] of ROADS) assert.ok(x >= BOUNDS.x0 && z >= BOUNDS.z0 && x + w <= BOUNDS.x1 && z + d <= BOUNDS.z1 && Math.min(w, d) === 30)
})
test('場所: 23。前からの 15 は順番も場所もそのまま。範囲の中にあり、道とも、たがいにも重ならない', () => {
  assert.equal(PLACES.length, 23); assert.deepEqual(PLACES.slice(0, 15).map((p) => [p.id, p.i0, p.j0, ...p.pad]), OLD15, '前からの 5 つは順番も同じ（拠点の番号が保存に入っている）')
  for (const p of PLACES) {
    let near = 9; assert.ok(Math.abs(p.i0) < NEW.i && Math.abs(p.i1) < NEW.i && Math.abs(p.j0) < NEW.j && Math.abs(p.j1) < NEW.j, p.id)
    for (let i = p.i0 - 2; i <= p.i1 + 2; i++) for (let j = p.j0 - 2; j <= p.j1 + 2; j++) { const inside = i >= p.i0 && i <= p.i1 && j >= p.j0 && j <= p.j1; if (inside) { assert.equal(roadAt(i, j), null, p.id); assert.equal(placeCell(i, j).id, p.id) } else if (roadAt(i, j)) near = 1 }
    if (PLACES.indexOf(p) < 15) assert.equal(near, 1, p.id + ' は道の隣'); else assert.ok(!noStreet(p.i0 - 1, p.j0) && !noStreet(p.i1 + 1, p.j1), p.id + ' は小道の隣'); assert.equal(placeAt(p.pad[0], p.pad[1], -6).id, p.id, '拠点は場所の中')
  }
})
test('UV 拠点: 外側にだけ 60〜130 か所。空き地・もとの街には置かない。毎回同じ', () => {
  const a = outerPads(rr, () => false); assert.ok(a.length >= 60 && a.length <= 130, String(a.length)); assert.deepEqual(a, outerPads(rr, () => false))
  for (const [i, j] of a) { assert.ok(Math.abs(i) > OLD.i || Math.abs(j) > OLD.j); assert.equal(open(i, j), false); assert.ok(Math.abs(i) < NEW.i && Math.abs(j) < NEW.j) }
  assert.equal(new Set(a.map((p) => p.slice(0, 2).join())).size, a.length)
})
test('管理者のワープ先は、23 の場所の UV 拠点と同じ座標', () => {
  for (const p of PLACES) { const f = FEATURES.find((q) => q.id === 'warp-' + p.id); assert.ok(f, p.id); const g = [].concat(typeof f.msg === 'function' ? f.msg({ x: 0, y: 0, z: 0, yaw: 0 }) : f.msg)[0]; assert.deepEqual([g.x, g.z], p.pad) }
})
test('道ばたの見どころ: 60 か所・7 種。外側だけ。道・場所・集落に重ならず、となり合わない。毎回同じ', () => {
  const s = [...spotCells().values()], by = {}; assert.equal(s.length, 60); for (const p of s) by[p.type] = (by[p.type] || 0) + 1; assert.equal(Object.keys(by).length, 7); assert.ok(Math.min(...Object.values(by)) >= 6)
  for (const p of s) {
    assert.ok(Math.abs(p.i) > OLD.i || Math.abs(p.j) > OLD.j); assert.equal(roadAt(p.i, p.j), null); assert.equal(placeCell(p.i, p.j), null); assert.equal(open(p.i, p.j), true); assert.equal(noStreet(p.i, p.j), false, 'まわりの小道は残す'); assert.equal(spotAt(p.i, p.j), p)
    assert.ok(!SITES.some((q) => p.i >= q.i0 && p.i <= q.i1 && p.j >= q.j0 && p.j <= q.j1), '集落の中'); assert.ok(!s.some((q) => q !== p && Math.abs(q.i - p.i) < 2 && Math.abs(q.j - p.j) < 2), 'となり合う')
  }
})
// 見つけた物資箱は位置で保存しているので、街を足しても、重ならない見どころは動かさない
const KEEP57 = 'gas-19,-41 gas68,-72 gas-82,19 gas79,-38 gas-79,25 gas7,75 gas44,32 gas17,72 gas79,-2 shop79,-28 shop44,-4 shop-37,72 shop0,-75 shop70,75 shop-75,-2 shop82,37 shop2,72 shop36,-72 shop-79,39 bus7,-41 bus51,72 bus-53,-2 bus-79,6 bus-13,41 bus-1,41 bus-44,18 bus-82,-43 crash63,47 crash56,40 crash-39,54 crash16,-48 crash-76,-17 crash-44,-42 crash-71,18 crash57,25 heli-35,45 heli-19,61 heli26,-69 heli-73,-65 heli77,40 heli-74,23 tower-4,63 tower-63,-18 tower63,-57 tower32,-57 tower-53,-71 tower-47,3 tower-44,47 camp-62,-60 camp25,-55 camp27,45 camp42,-71 camp-62,19 camp-63,-68 camp47,8 camp46,67 camp76,24';
test('道ばたの見どころ: 人が住む街と新しい場所を足しても、重ならない 57 か所は種類も位置もそのまま', () => {
  const now = new Set([...spotCells().values()].map((s) => s.type + s.i + ',' + s.j)), old = KEEP57.split(' '); assert.equal(old.length, 57); assert.deepEqual(old.filter((k) => !now.has(k)), []);
});
