// 暖色の点光源プール: 計画（近い順・まとめる・範囲・上限）、割り当ての安定、強さの目標、プールの動き
import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, assign, target, createLightPool } from '../addons/gfx-lights.js'

const at = (x, z, y = 2) => ({ x, y, z })
const cam = { x: 0, y: 1.6, z: 0 }

test('plan: 近い順に max 個まで・range の外は捨てる', () => {
  const src = [at(10, 0), at(3, 0), at(40, 0), at(6, 6), at(14, 0)]
  const p = plan(src, cam, { range: 16, max: 3, merge: 0.5 })
  assert.equal(p.length, 3); assert.deepEqual(p.map((g) => Math.round(g.x)), [3, 6, 10])
  assert.ok(plan(src, cam, { range: 2, max: 3 }).length === 0)
})

test('plan: 近くの光源は 1 つにまとめ、重みが増える', () => {
  const p = plan([at(5, 0), at(5.5, 0.4), at(5.2, -0.3), at(12, 0)], cam, { merge: 1.6, max: 3 })
  assert.equal(p.length, 2); assert.equal(p[0].w, 3); assert.ok(Math.abs(p[0].x - 5.23) < 0.1)
})

test('plan: 空の入力でも壊れない・有効な数 n までしか読まない', () => { assert.deepEqual(plan([], cam), []); assert.equal(plan([at(3, 0), at(5, 0)], cam, { max: 3, merge: 0.5 }, 1).length, 1) })

test('assign: 動かない光源は同じ番号を保つ（ちらつかない）', () => {
  const a = plan([at(4, 0), at(8, 3)], cam, { max: 3 })
  const s1 = assign([null, null, null], a)
  const idx = a.map((g) => s1.indexOf(g))
  const b = plan([at(8.2, 3.1), at(4.1, 0.1), at(12, 0)], cam, { max: 3, merge: 0.5 })
  const s2 = assign(s1, b)
  assert.ok(Math.abs(s2[idx[0]].x - 4.1) < 0.2 && Math.abs(s2[idx[1]].x - 8.2) < 0.2, '番号が入れ替わった')
  assert.ok(s2.filter(Boolean).length === 3)
})

test('assign: 見えなくなった光源の番号は空き、新しいものが入る', () => {
  const s1 = assign([null, null], [{ x: 1, y: 2, z: 0, w: 1, d: 1 }, { x: 20, y: 2, z: 0, w: 1, d: 20 }])
  const s2 = assign(s1, [{ x: 20, y: 2, z: 0, w: 1, d: 20 }, { x: -9, y: 2, z: 3, w: 1, d: 9 }])
  assert.equal(s2[1].x, 20); assert.equal(s2[0].x, -9)
})

test('target: 昼は 0・夜で最大・重みで少し強くなる（上限あり）', () => {
  assert.equal(target(0, 3, 10), 0); assert.ok(target(1, 1, 10) <= 10)
  assert.ok(target(1, 3, 10) > target(1, 1, 10)); assert.ok(target(1, 99, 10) <= 14.0001)
  assert.ok(target(0.5, 1, 10) < target(1, 1, 10))
})

class FakeLight { constructor(c, i, d, k) { this.color = c; this.intensity = i; this.distance = d; this.decay = k; this.castShadow = true; this.visible = true; this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z } } } }
const fakeScene = () => { const a = []; return { a, add: (o) => a.push(o), remove: (o) => a.splice(a.indexOf(o), 1) } }

test('プール: 数は max で固定・影なし・消えていても visible のまま（光の数が変わるとシェーダーが作り直しになるため）', () => {
  const sc = fakeScene(), pool = createLightPool({ PointLight: FakeLight, scene: sc, max: 3 })
  assert.equal(sc.a.length, 3); assert.ok(sc.a.every((l) => l.castShadow === false && l.intensity === 0 && l.visible === true))
  pool.retarget(cam, [at(4, 0)], 1); pool.update(0.1, 0); assert.equal(pool.active(), 0)
})

test('プール: 夜になると近い光源の位置で点き、離れるとなめらかに消える', () => {
  const sc = fakeScene(), pool = createLightPool({ PointLight: FakeLight, scene: sc, max: 2 })
  assert.equal(pool.retarget(cam, [at(4, 0), at(7, 1), at(9, 0)], 3), 2)
  for (let i = 0; i < 30; i++) pool.update(0.05, 1)
  assert.equal(pool.active(), 2); const l = pool.lights.find((q) => q.intensity > 1); assert.ok(l.position.x === 4 || l.position.x === 7)
  pool.retarget({ x: 300, y: 0, z: 0 }, [at(4, 0)], 1)
  pool.update(0.05, 1); assert.ok(pool.lights.some((q) => q.intensity > 0), '一瞬で消えず、なめらかに下がる')
  for (let i = 0; i < 60; i++) pool.update(0.05, 1)
  assert.equal(pool.active(), 0); assert.ok(pool.lights.every((q) => q.visible === true), '消えても visible は変えない')
})

test('プール: dispose で scene から外す', () => {
  const sc = fakeScene(), pool = createLightPool({ PointLight: FakeLight, scene: sc, max: 3 }); pool.dispose(); assert.equal(sc.a.length, 0)
})
