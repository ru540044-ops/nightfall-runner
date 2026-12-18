// 発光: 暖色の光源だけを拾う・ブルームの倍率・夜の強さ
import test from 'node:test'
import assert from 'node:assert/strict'
import { isWarm, collectWarm, bloomMul, nightK } from '../addons/gfx-glow.js'

test('isWarm: ランプ・炎・窓の明かりは暖色。ゾンビの目・青白い光・赤いテールランプ・暗い色は違う', () => {
  assert.equal(isWarm(3, 1.4, 0.2), true, 'ランプ'); assert.equal(isWarm(7, 2.4, 0.3), true, '炎'); assert.equal(isWarm(2.1, 0.6, 0.1), true, '窓')
  assert.equal(isWarm(14, 2, 0.04), false, 'ゾンビの目は光源にしない（数が多い）')
  assert.equal(isWarm(0.6, 3, 6), false); assert.equal(isWarm(0.3, 1.2, 1.5), false); assert.equal(isWarm(3, 0, 0.1), false, '赤いテールランプ'); assert.equal(isWarm(1, 0.5, 0.1), false, '暗い')
  assert.equal(isWarm(2, 2, 0.2), false, '黄色すぎる（g が r に近い）')
})

const mat = (c, opt = {}) => opt.std ? { isMeshStandardMaterial: true, emissive: { r: c[0], g: c[1], b: c[2] }, emissiveIntensity: opt.k ?? 1 } : { isMeshBasicMaterial: true, transparent: !!opt.tr, blending: opt.add ? 2 : 1, color: { r: c[0], g: c[1], b: c[2] } }
const mw = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
const mesh = (c, opt = {}) => ({ isMesh: true, visible: opt.visible !== false, parent: opt.parent || null, matrixWorld: { elements: mw(opt.x ?? 1, opt.y ?? 2, opt.z ?? 3) }, material: mat(c, opt) })
const inst = (c, pts, opt = {}) => { const a = new Float32Array(pts.length * 16); pts.forEach((p, i) => { a[i * 16 + 12] = p[0]; a[i * 16 + 13] = p[1]; a[i * 16 + 14] = p[2] }); return { isMesh: true, isInstancedMesh: true, count: pts.length, instanceMatrix: { array: a }, visible: true, parent: null, matrixWorld: { elements: mw(opt.x ?? 0, opt.y ?? 0, opt.z ?? 0) }, material: mat(c, opt) } }
const sceneOf = (list) => ({ traverse: (f) => list.forEach(f) })

test('collectWarm: 暖色の Basic だけ・非表示と普通の半透明は除く（加算合成の炎は入れる）・位置は world 行列から', () => {
  const hidden = { visible: false, parent: null }
  const list = [mesh([3, 1.4, 0.2], { x: 5, y: 2.5, z: -1 }), mesh([0.6, 3, 6]), mesh([3, 1.4, 0.2], { tr: true }), mesh([7, 2.4, 0.3], { tr: true, add: true, x: 8, y: 1, z: 2 }), mesh([3, 1.4, 0.2], { parent: hidden }), mesh([3, 0, 0.1]), mesh([14, 2, 0.04])]
  const out = [], n = collectWarm(sceneOf(list), out)
  assert.equal(n, 2); assert.deepEqual(out.slice(0, n), [{ x: 5, y: 2.5, z: -1 }, { x: 8, y: 1, z: 2 }], 'ランプと、加算合成の炎だけ（赤いテールランプ・ゾンビの目は除く）')
})

test('collectWarm: 光る Standard（窓の emissive × 強さ）も暖色なら拾う。青や暗いものは除く', () => {
  const list = [mesh([1.8, 0.6, 0.1], { std: true, k: 1 }), mesh([0.9, 0.3, 0.05], { std: true, k: 2 }), mesh([0.9, 0.3, 0.05], { std: true, k: 0.2 }), mesh([2.1, 0.1, 9], { std: true }), mesh([1, 1, 1], { std: true, k: 0.1 })]
  assert.equal(collectWarm(sceneOf(list), []), 2, '強さを掛けて暖色になる 2 つだけ')
})

test('collectWarm: まとめて描く（instanced）ものは 1 つずつ world 座標で読む。窓だらけの大きなまとまりは読まない', () => {
  const small = inst([3, 1.4, 0.2], [[1, 2, 3], [10, 2, 3]], { x: 100, y: 0, z: -5 })
  const big = inst([3, 1.4, 0.2], Array.from({ length: 300 }, (_, i) => [i, 0, 0]))
  const out = [], n = collectWarm(sceneOf([small, big]), out)
  assert.equal(n, 2); assert.deepEqual(out.slice(0, 2), [{ x: 101, y: 2, z: -2 }, { x: 110, y: 2, z: -2 }])
})

test('collectWarm: 上限・out の要素の使い回し（毎回の生成をしない）', () => {
  const out = [], list = Array.from({ length: 50 }, (_, i) => mesh([3, 1.4, 0.2], { x: i }))
  assert.equal(collectWarm(sceneOf(list), out, 10), 10)
  const first = out[0]; assert.equal(collectWarm(sceneOf(list), out, 10), 10); assert.equal(out[0], first, '同じ要素を使い回す')
  assert.equal(collectWarm(sceneOf([]), out), 0)
})

test('bloomMul: 夜は昼より強く、DEV の倍率が効く。0 で消える', () => {
  assert.ok(bloomMul(1) > bloomMul(0)); assert.ok(bloomMul(0) < 1 && bloomMul(1) > 1)
  assert.ok(Math.abs(bloomMul(1, 2) - 2 * bloomMul(1)) < 1e-9); assert.equal(bloomMul(1, 0), 0); assert.ok(bloomMul(1, 1, true) < bloomMul(1, 1, false))
})

test('nightK: 昼 0・夜 1・夕暮れでなめらか', () => {
  assert.equal(nightK(1), 0); assert.equal(nightK(0), 1); assert.ok(nightK(0.45) > 0 && nightK(0.45) < 1); assert.equal(nightK(0.7), 0)
})
