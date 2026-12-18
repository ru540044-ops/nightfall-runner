import test from 'node:test'
import assert from 'node:assert/strict'
import { winValue, woundValue, pickLow, createPools } from '../addons/gfx-city.js'

test('窓の灯り: 夜ほど強い・倍率 0 で 0・段で切ると 0。傷は 0〜2 に丸める', () => {
  assert.equal(winValue(0, 1), 0); assert.equal(winValue(1, 1), 1); assert.equal(winValue(1, 0), 0); assert.equal(winValue(1, 1, false), 0); assert.equal(winValue(1, 9), 3)
  assert.equal(woundValue(1), 1); assert.equal(woundValue(9), 2); assert.equal(woundValue(-1), 0)
})

test('光だまりの置き場所: 足元付近の光源だけ、近い順に最大 max 個。y は地面の少し上', () => {
  const src = [{ x: 3, y: 2, z: 0 }, { x: 1, y: 40, z: 0 }, { x: 0, y: 3, z: 1 }, { x: 80, y: 2, z: 0 }, { x: 0, y: -9, z: 0 }]
  const out = { pos: new Float32Array(6), n: 0 }; const n = pickLow(src, 5, { x: 0, y: 0, z: 0 }, 0, 2, 40, out)
  assert.equal(n, 2); assert.deepEqual([...out.pos.slice(0, 6)].map((v) => +v.toFixed(2)), [0, 0.04, 1, 3, 0.04, 0])
  assert.equal(pickLow(src, 5, { x: 0, y: 0, z: 0 }, 20, 2, 40, out), 0, '地面が違えば拾わない')
})

test('光だまりの部品: 台数ぶんの行列を書き、強さ 0 で非表示', () => {
  const made = []
  class Mesh { constructor(g, m, n) { this.instanceMatrix = { array: new Float32Array(n * 16), needsUpdate: false }; this.count = 0; made.push(this) } }
  class Plane { rotateX() {} dispose() {} }
  class Mat { constructor(o) { Object.assign(this, o); this.color = { setRGB() {} } } dispose() {} }
  class Tex { dispose() {} }
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, set fillStyle(v) {} }) }) }
  const scene = { add() {}, remove() {} }
  const p = createPools({ Mesh, Plane, Material: Mat, Texture: Tex, Additive: 2, doc, scene, max: 4 })
  const m = p.retarget({ x: 0, y: 0, z: 0 }, [{ x: 2, y: 1, z: 0 }, { x: 4, y: 1, z: 0 }], 2, 0); assert.equal(m, 2); assert.equal(made[0].count, 2); assert.equal(made[0].instanceMatrix.array[12], 2)
  p.update(1); assert.equal(made[0].visible, true); p.update(0); assert.equal(made[0].visible, false)
})
