import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeProp, scatter, collectBuildings, createProps, surfaceAt } from '../addons/gfx-props.js'

const data = JSON.parse(readFileSync(new URL('../assets/props/props.json', import.meta.url), 'utf8'))

test('props.json: 3 種類とも三角形 1000 以下で、全体は 40KB 以下', () => {
  for (const k of ['barrier', 'hydrant', 'fence']) assert.ok(data[k].tris > 100 && data[k].tris <= 1000, k)
  assert.ok(readFileSync(new URL('../assets/props/props.json', import.meta.url)).length < 40000)
})

test('decodeProp: 頂点・色・添字の数が合い、添字が範囲内で、底が y=0 付近', () => {
  for (const k of ['barrier', 'hydrant', 'fence']) {
    const d = decodeProp(data[k])
    assert.equal(d.pos.length, d.n * 3); assert.equal(d.col.length, d.n * 3); assert.equal(d.idx.length, d.tris * 3)
    assert.ok(d.idx.every((i) => i < d.n))
    let lo = 1e9, hi = -1e9; for (let i = 1; i < d.pos.length; i += 3) { lo = Math.min(lo, d.pos[i]); hi = Math.max(hi, d.pos[i]) }
    assert.ok(Math.abs(lo) < 0.05 && hi > 0.5, `${k} lo=${lo} hi=${hi}`)
    assert.ok(d.col.every((c) => c >= 0 && c <= 1))
  }
})

const B = [{ x: 24, y: -10, z: 0, sx: 14, sy: 16, sz: 18 }, { x: -24, y: -10, z: 0, sx: 14, sy: 16, sz: 18 }, { x: 0, y: -21, z: -14, sx: 14, sy: 38, sz: 13 }]
// 屋上の面: 本体の上面（B.y + sy/2）に、厚さ 2m の屋根の板（3 つ目だけ。ほかは本体の上面がそのまま屋上）
const roofs = B.map((b, i) => { const top = b.y + b.sy / 2, cap = i === 2 ? 2 : 0; return { x: b.x - b.sx / 2, X: b.x + b.sx / 2, z: b.z - b.sz / 2, Z: b.z + b.sz / 2, y: top - 1 + cap, Y: top + cap } })
test('surfaceAt: 本体の上面の近くにある、一番高い歩ける面を返す。無い・soft だけなら null', () => {
  assert.equal(surfaceAt(roofs, 24, 0, -2), -2); assert.equal(surfaceAt(roofs, 0, -14, -2), 0)
  assert.equal(surfaceAt(roofs, 100, 100, -2), null)
  assert.equal(surfaceAt([{ ...roofs[0], soft: true }], 24, 0, -2), null)
  assert.equal(surfaceAt(roofs, 24, 0, 40), null)
})
test('scatter: 同じ入力なら同じ結果で、屋上（面の高さに合わせる）と足元の両方に置く', () => {
  const a = scatter(B, roofs), b = scatter(B, roofs)
  assert.deepEqual(a, b); assert.ok(a.length >= 8, `n=${a.length}`)
  assert.ok(a.some((p) => p.y === -2) && a.some((p) => p.y === 0) && a.some((p) => p.y === -18))
  assert.ok(['barrier', 'hydrant', 'fence'].every((t) => a.some((p) => p.type === t)))
  assert.ok(scatter(B, []).every((p) => p.y !== -2 && p.y !== 0), '屋上の面が分からないときは屋上に置かない')
})
test('scatter: 障害物と重ならず、スタート地点の近く（9m）は空ける', () => {
  const all = scatter(B, roofs)
  const obst = all.slice(0, 3).map((p) => ({ x: p.x - 0.5, X: p.x + 0.5, z: p.z - 0.5, Z: p.z + 0.5, y: p.y, Y: p.y + 2 }))
  const b = scatter(B, [...roofs, ...obst])
  for (const s of obst) assert.ok(!b.some((p) => p.x > s.x && p.x < s.X && p.z > s.z && p.z < s.Z))
  const near = scatter([{ x: 0, y: -10, z: 6, sx: 14, sy: 16, sz: 14 }], [{ x: -7, X: 7, z: -1, Z: 13, y: -3, Y: -2 }])
  assert.ok(near.every((p) => (p.x - 0) ** 2 + (p.z - 6) ** 2 >= 81))
})

test('collectBuildings: concrete の大きな箱だけを拾う（小さい物・回転した物は除く）', () => {
  const m = (x, y, z, sx, sy, sz, rot = 0) => [sx, 0, rot, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]
  const arr = new Float32Array([...m(1, 2, 3, 14, 38, 16), ...m(0, 0, 0, 2, 2, 2), ...m(5, 5, 5, 14, 14, 14, 0.7)])
  const mesh = { isInstancedMesh: true, count: 3, instanceMatrix: { array: arr }, material: { customProgramCacheKey: () => 'concrete' } }
  const other = { isInstancedMesh: true, count: 1, instanceMatrix: { array: new Float32Array(m(0, 0, 0, 20, 20, 20)) }, material: { customProgramCacheKey: () => 'road' } }
  const r = collectBuildings({ traverse: (f) => [mesh, other].forEach(f) })
  assert.deepEqual(r, [{ x: 1, y: 2, z: 3, sx: 14, sy: 38, sz: 16 }])
})

class FakeAttr { constructor(a, n) { this.array = a; this.n = n } }
class FakeGeo { constructor() { this.attrs = {}; this.disposed = false } setAttribute(k, v) { this.attrs[k] = v } setIndex(v) { this.index = v } computeVertexNormals() { this.normals = true } translate() {} dispose() { this.disposed = true } }
class FakeMat { constructor(o) { this.o = o; this.map = o.map } dispose() {} }
class FakeMesh { constructor(g, m, n) { this.geometry = g; this.material = m; this.instanceMatrix = { array: new Float32Array(n * 16), needsUpdate: false }; this.count = 0 } }
class FakeTex { constructor() { this.repeat = { set() {} } } dispose() {} }
const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} }) }) }
const mk = (touch = false) => { const added = [], scene = { add: (o) => added.push(o), remove() {} }
  return { added, p: createProps({ Mesh: FakeMesh, Geometry: FakeGeo, Attr: FakeAttr, Material: FakeMat, Plane: FakeGeo, Texture: FakeTex, doc, scene, data, atobFn: (s) => Buffer.from(s, 'base64').toString('binary'), touch }) } }

test('createProps: InstancedMesh は 4 つ（金網を含む）。近い順に上限まで並べ、amount 0 で全部隠す', () => {
  const { added, p } = mk(); assert.equal(added.length, 4)
  const list = scatter(B, roofs), cam = { x: 24, y: -2, z: 0 }
  const tris = p.retarget(cam, list, 1)
  assert.ok(p.count() > 0 && tris > 0 && tris < 30000, `count=${p.count()} tris=${tris}`)
  assert.ok(added.every((m) => m.count <= 10))
  p.retarget(cam, list, 0); assert.equal(p.count(), 0); assert.ok(added.every((m) => m.visible === false))
})
test('createProps: 小物の形に法線があり、添字は配列で渡す（本体の Attr は Float32 属性で、添字に使うと描画が壊れるため）', () => {
  const { added } = mk()
  const solid = added.filter((m) => m.geometry.attrs && m.geometry.attrs.color)
  assert.equal(solid.length, 3)
  for (const m of solid) { assert.equal(m.geometry.normals, true); assert.ok(Array.isArray(m.geometry.index)); assert.ok(m.geometry.index.length >= 300) }
})
test('createProps: スマホは上限が約 6 割。range の外と、高さが 14m 以上違うものは出さない', () => {
  const far = mk(true).p; far.retarget({ x: 500, y: 0, z: 500 }, scatter(B, roofs), 1); assert.equal(far.count(), 0)
  const high = mk(true).p; high.retarget({ x: 24, y: 50, z: 0 }, scatter(B, roofs), 1); assert.equal(high.count(), 0)
  const lots = Array.from({ length: 60 }, (_, i) => ({ type: 'barrier', x: i, y: 0, z: 0, yaw: 0 }))
  const t = mk(true).p; t.retarget({ x: 0, y: 0, z: 0 }, lots, 1); assert.equal(t.count(), 6)
  const d = mk(false).p; d.retarget({ x: 0, y: 0, z: 0 }, lots, 1); assert.equal(d.count(), 10)
})
