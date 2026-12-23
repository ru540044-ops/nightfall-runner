import test from 'node:test'
import assert from 'node:assert/strict'
import { BOUNDS, GY, NEW, PLACES, open, placeAt, roadAt, spotAt, spotCells } from '../addons/city-bounds.js'
import { FAR_SPOTS, farMesh, farParts, CAP } from '../addons/city-far.js'
import { NEW_SITES } from '../addons/site-list.js'
import { SPAN, byChunk, createParts } from '../addons/city-parts.js'
import { roadCell, wallCell } from '../addons/city-road.js'
import { cityParts, createBuilder } from '../addons/city-build.js'
import { COLS, ROWS, signCells, signQuad } from '../addons/city-signs.js'
import { LOOT_KEY, PRIZE, createLoot, lootId } from '../addons/city-loot.js'
import { createCity } from '../addons/city-main.js'
import { SPLIT_X } from '../addons/world-list.js'

// 日本の町の飾りも同じ部品置き場に入る（描くのは日本の区画。world.test.mjs で確かめる）。ここでは今の街の分だけを見る
const P = cityParts(); P.list = P.list.filter((p) => !(p.x > SPLIT_X)); const solids = P.list.filter((p) => p.t === 'solid'), MATS = ['plain', 'concrete', 'metal', 'glass', 'lit', 'street', 'beacon', 'red', 'water', 'stone', 'neon']
// 集落の飾りの当たり判定は、集落と一緒に本体が作る（site-list.js の keep）
const keeps = NEW_SITES.flatMap((s) => { const cx = ((s.i0 + s.i1) / 2) * 24, cz = ((s.j0 + s.j1) / 2) * 26; return (s.opt.keep || []).map(([x, z, w, d, h]) => ({ x: cx + x, z: cz + z, y: h / 2, w, h, d })) }), base = [...solids, ...keeps]
const inSite = (x, z, m = 0) => NEW_SITES.some((s) => x > s.i0 * 24 - 12 - m && x < s.i1 * 24 + 12 + m && z > s.j0 * 26 - 13 - m && z < s.j1 * 26 + 13 + m)
const over = (p, x, z, r) => Math.abs(p.x - x) < p.w / 2 + r && Math.abs(p.z - z) < p.d / 2 + r
const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v }, m } }

test('部品: 数がすべて有効で、大きすぎる板は切り分け済み、街の外へはみ出さない', () => {
  for (const p of P.list) {
    for (const [k, v] of Object.entries(p)) if (typeof v === 'number') assert.ok(Number.isFinite(v), p.t + ' ' + k)
    assert.ok(p.x > BOUNDS.x0 && p.x < BOUNDS.x1 && p.z > BOUNDS.z0 && p.z < BOUNDS.z1)
    if (p.t === 'box') { assert.ok(MATS.includes(p.m), p.m); assert.ok(p.w <= SPAN + 0.01 && p.d <= SPAN + (p.r ? 10 : 0.01), '長い板 ' + [p.x, p.z, p.w, p.d]) }
    if (p.t === 'box' || p.t === 'solid') assert.ok(p.w > 0 && p.h > 0 && p.d > 0)
  }
})
test('重さ: 1 区画の部品は 700 個まで（ふつうの街の区画より軽い）', () => {
  const n = [...byChunk(P.list).entries()].map(([k, a]) => [k, a.length]).sort((a, b) => b[1] - a[1]); assert.ok(n[0][1] <= 700, n[0].join())
})
test('部品の当たり判定は、場所・集落・見どころのマスの中だけ（道路と、もとの街をふさがない）', () => {
  for (const p of solids) {
    if (placeAt(p.x, p.z, 0.5) || inSite(p.x, p.z)) continue; const i = Math.round(p.x / 24), j = Math.round(p.z / 26); if (spotAt(i, j)) { assert.ok(Math.abs(p.x - i * 24) + p.w / 2 <= 12 && Math.abs(p.z - j * 26) + p.d / 2 <= 13, '見どころは 1 マスに収まる ' + [i, j, p.x - i * 24, p.z - j * 26, p.w, p.d]); continue }
    assert.equal(p.w, 0.5, '場所の外の当たり判定は案内板の柱だけ'); assert.ok(roadAt(i, j)) }
})
test('UV 拠点と物資箱: 壁の中に埋まっていない。箱は地面か、何かの上に載っている', () => {
  for (const p of PLACES) { const [x, z] = p.pad; assert.ok(!solids.some((s) => over(s, x, z, 3) && s.y - s.h / 2 < 3 && s.y + s.h / 2 > 0.3), p.id) }
  assert.ok(P.loot.length >= 170, String(P.loot.length)); assert.equal(new Set(P.loot.map(lootId)).size, P.loot.length, '番号（場所）が重なる箱はない')
  for (const [x, z] of [[1804, -326], [-1583, 1527]]) assert.ok(P.loot.some((c) => lootId(c) === x + ',' + z), '前からの箱の番号は変えない')
  for (const c of P.loot) {
    assert.ok(!base.some((s) => over(s, c.x, c.z, 0.2) && s.y - s.h / 2 < c.y + 0.7 && s.y + s.h / 2 > c.y + 0.3), 'うまっている ' + lootId(c))
    assert.ok(c.y < 0.1 || base.some((s) => over(s, c.x, c.z, 0.05) && Math.abs(s.y + s.h / 2 - c.y) < 0.35), '浮いている ' + lootId(c) + ' y=' + c.y); assert.ok(PRIZE[c.rank])
  }
  for (const p of PLACES) assert.ok(P.loot.filter((c) => placeAt(c.x, c.z)?.id === p.id).length >= 4, p.id)
})
test('はしご: 上り切った所に足場がある', () => {
  for (const l of P.list.filter((p) => p.t === 'ladder')) assert.ok(base.some((s) => over(s, l.x - l.nx * 1.1, l.z - l.nz * 1.1, 0.4) && Math.abs(s.y + s.h / 2 - l.top) < 0.5), `${l.x},${l.z} top=${l.top}`)
})
test('滑走路: ジェットが降りられるように、当たり判定が 1 つも無い', () => {
  assert.equal(solids.filter((s) => s.x + s.w / 2 > 1160 && s.x - s.w / 2 < 1840 && Math.abs(s.z + 440) < 23 + s.d / 2).length, 0)
})
test('高速道路: 車道の中（中央の壁以外）に、止まった車以外の当たり判定が無い。小道と合う所はあいている', () => {
  for (let j = -70; j <= 70; j++) for (const i of [42, 80, -43, -81]) {
    const r = roadAt(i, j); if (!r || r.h) continue
    for (const s of roadCell(i, j).filter((p) => p.t === 'solid')) { const u = Math.abs(s.x - (i * 24 + 12)); assert.ok(u < 0.5 || (u > 11 && u < 14.5) || (u > 16 && s.d <= 19.1), `${i},${j} u=${u}`) }
  }
  assert.ok(wallCell(NEW.i, 0).some((p) => p.t === 'solid' && p.h === 13)); assert.equal(wallCell(5, 5).length, 0)
})
test('組み立て: もとの街の区画には何も置かない。外側は、部品の数だけ本体へ渡す', () => {
  const calls = [], kit = new Proxy({ tuft: ['g', 'm'], twig: ['g', 'm'] }, { get: (o, k) => o[k] || (k === 'put' || k === 'solid' ? (...a) => { calls.push([k, ...a]) } : k) })
  const three = { Std: class {}, Cyl: class {}, Cone: class {} }, b = createBuilder({ three }), lad = [], uv = []
  const run = (n, t) => b.chunk(kit, n, t, { ladder: (...a) => lad.push(a), ladders: [], uv: (...a) => uv.push(a) })
  for (const [n, t] of [[0, 0], [-20, -18], [19, 18], [5, -9]]) assert.equal(run(n, t), 0); assert.equal(calls.length, 0)
  assert.ok(run(21, 5) > 20); for (const c of calls) for (const v of c.slice(4)) if (typeof v === 'number') assert.ok(Number.isFinite(v))
  for (const p of PLACES) run(Math.floor((p.pad[0] + 12) / 48), Math.floor((p.pad[1] + 13) / 52)); assert.equal(uv.length, PLACES.length); assert.equal(uv[0][1], GY)
})
test('看板: 絵の種類は 56 まで（1 枚に入る数）。同じ文は使い回す。どの向きも、向いている側が表', () => {
  const cells = signCells(P.signs); assert.ok(cells.list.length <= COLS * ROWS && cells.list.length < P.signs.length, String(cells.list.length)); P.signs.forEach((s, k) => assert.equal(cells.list[cells.at[k]].text, s.text))
  P.signs.forEach((s, k) => { const q = signQuad(s, cells.at[k]), [a, b, , d] = q.pos, u = b.map((v, i) => v - a[i]), v = d.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; assert.ok(n[0] * q.n[0] + n[2] * q.n[2] > 0); for (const [x, y] of q.uv) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1) })
})
test('物資箱: 近づくと 1 回だけ開く。保存され、壊れた保存でも動く', () => {
  const st = mem(), got = [], c = P.loot[0], L = createLoot({ crates: P.loot, storage: st, give: (p, q) => got.push([p, q]) }), at = { x: c.x + 1, y: GY + c.y + 0.4, z: c.z }
  assert.equal(L.step({ ...at, x: c.x + 5 }), null); assert.equal(L.step({ ...at, y: at.y + 9 }), null); assert.equal(L.step(at), c); assert.equal(L.step(at), null); assert.equal(got.length, 1); assert.equal(L.left(), P.loot.length - 1)
  assert.equal(createLoot({ crates: P.loot, storage: st, give() {} }).left(), P.loot.length - 1); assert.equal(createLoot({ crates: P.loot, storage: mem({ [LOOT_KEY]: '{x' }), give() {} }).left(), P.loot.length)
})
test('クリアの条件は、もとの街の 95 か所だけ。群れは、場所の壁の中だけ避ける', () => {
  const c = createCity({ kit: () => ({}), doc: {}, win: {} }), all = new Set(Array.from({ length: 95 }, (_, i) => i)); assert.equal(c.secured(all), true); all.delete(3); all.add(120); assert.equal(c.secured(all), false)
  const wall = [{ x: 1490, X: 1510, y: GY, Y: GY + 10, z: -200, Z: -180 }]; assert.equal(c.blocked(wall, 1500, -202, -178), true); assert.equal(c.blocked(wall, 1500, -300, -276), false); assert.equal(c.blocked([{ ...wall[0], x: 100, X: 120 }], 108, -200, -180), false)
  assert.equal(c.nameAt(1500, -200), 'AIRPORT'); assert.equal(c.nameAt(0, 0), '')
})
test('見どころ: 60 か所とも、部品があって、歩いて入れる向き（道の側）があいている', () => {
  for (const s of spotCells().values()) {
    const x = s.i * 24, z = s.j * 26, own = P.list.filter((p) => Math.abs(p.x - x) < 12 && Math.abs(p.z - z) < 13); assert.ok(own.length >= 30, s.type + ' ' + own.length)
    const near = own.filter((p) => p.t === 'solid' && p.h > 1.2), n = [[0, 11.5], [0, -11.5], [10.5, 0], [-10.5, 0]].filter(([a, b]) => !near.some((p) => over(p, x + a, z + b, 0.6))).length; assert.ok(n >= 3, s.type + ' の入口 ' + n)
  }
})
test('遠くの目印: 場所ごとに上限まで。数はすべて有効で、高い物だけ。印（区画の中心・光・高さ）が付く', () => {
  const by = farParts(P.list); assert.equal(by.size, FAR_SPOTS.length); assert.ok(by.has('bayside') && by.has('danchi')); let tris = 0
  for (const [id, a] of by) {
    assert.ok(a.length > 0 && a.length <= CAP, id + ' ' + a.length); const m = farMesh(a); tris += m.tris; assert.equal(m.pos.length / 3, m.mark.length / 4); assert.equal(m.pos.length, m.col.length); assert.ok(m.pos.every(Number.isFinite) && m.col.every((v) => v >= 0 && v <= 1.1), id)
    for (let k = 0; k < m.mark.length; k += 4) { assert.ok(m.mark[k + 3] >= 8, id); assert.ok(Math.abs(m.mark[k] - m.pos[(k / 4) * 3]) < 60, id) }
  }
  assert.ok(tris < 60000, String(tris)); assert.ok(by.get('amuse').some((p) => p.c === 0xc0392b), '観覧車が入っている')
})
