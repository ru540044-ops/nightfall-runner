import test from 'node:test'
import assert from 'node:assert/strict'
import { createGradePass, gradeParams, GRADE_FRAG, wetValue, rimValue, dayFill } from '../addons/gfx-grade.js'
import { pickNearest } from '../addons/gfx-halo.js'

test('色づくり: 既定は強さ 1。スマホはグレインなし・ビネット控えめ。夜だけ黒を持ち上げる', () => {
  const d = gradeParams({ night: 0, touch: false, grade: 1, lift: 1 }), n = gradeParams({ night: 1, touch: false, grade: 1, lift: 1 }), t = gradeParams({ night: 1, touch: true, grade: 1, lift: 1 })
  assert.equal(d.amt, 1); assert.equal(d.lift, 0); assert.ok(n.lift > 0 && n.grain > 0 && n.vig > 0)
  assert.equal(t.grain, 0); assert.ok(t.vig < n.vig)
})

test('色づくり: 倍率 0 で何もしない。範囲外は丸める', () => {
  const z = gradeParams({ night: 1, touch: false, grade: 0, lift: 0 }); assert.equal(z.amt, 0); assert.equal(z.vig, 0); assert.equal(z.grain, 0); assert.equal(z.lift, 0)
  assert.equal(gradeParams({ night: 5, touch: false, grade: 9, lift: 9 }).amt, 2)
  assert.equal(gradeParams({ night: -3, touch: false, grade: 1, lift: 1 }).lift, 0)
})

test('色づくり: 値は、画面を描くパスが実際に使う uniform に届く（ShaderPass は uniforms を複製する）', () => {
  class ShaderPass { constructor(s) { this.uniforms = structuredClone(s.uniforms) } }
  const g = createGradePass({ ShaderPass, vertexShader: '' }); g.set(gradeParams({ night: 1, touch: true, grade: 1, lift: 1 }), 3)
  assert.equal(g.pass.uniforms.night.value, 1); assert.equal(g.pass.uniforms.lift.value, 1); assert.ok(g.pass.uniforms.sharp.value > 0); assert.equal(g.pass.uniforms.time.value, 3)
})

test('シェーダーは使う uniform を宣言している', () => {
  for (const u of ['tDiffuse', 'amt', 'night', 'vig', 'grain', 'lift', 'time', 'sharp']) assert.ok(new RegExp('uniform [A-Za-z0-9]+ [^;]*\\b' + u + '\\b').test(GRADE_FRAG), u)
  assert.ok(/gl_FragColor/.test(GRADE_FRAG))
})

test('濡れた路面: 夜は今までどおり、昼は乾く。1 より上げれば昼も濡れる', () => {
  assert.equal(wetValue(1, 0), 0); assert.ok(Math.abs(wetValue(1, 1) - 0.012) < 1e-9, '夜の値は変えない'); assert.ok(wetValue(1, 9) <= wetValue(1, 3) * 1.0001)
  assert.ok(wetValue(0, 1) <= -0.069, '昼は水たまりが 0 になる値'); assert.ok(wetValue(0, 2) > 0); let prev = -1; for (let n = 0; n <= 1.001; n += 0.05) { assert.ok(wetValue(n, 1) >= prev - 1e-9); prev = wetValue(n, 1) }
})

test('昼の日陰: 夜は 1 倍（元のまま）、昼だけ明るい。部屋の中と倍率 0 では足さない', () => {
  for (const f of [dayFill(1, 1), dayFill(0, 0), dayFill(0, 1, 1)]) { assert.deepEqual([f.hemi, f.env, f.exposure], [1, 1, 1]); const c = { r: 0.3, g: 0.5, b: 1 }; f.tint(c); assert.deepEqual(c, { r: 0.3, g: 0.5, b: 1 }) }
  const d = dayFill(0, 1); assert.ok(d.hemi > 1.5 && d.env > 1 && d.exposure > 1 && d.exposure < 1.2); assert.ok(dayFill(0.5, 1).hemi < d.hemi)
})

test('ハロ: 近い順に最大 max 個、範囲内だけ。out を使い回す', () => {
  const src = [{ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: -80 }, { x: 3, y: 1, z: -2 }, { x: 0, y: 0, z: -30 }, { x: 100, y: 0, z: 0 }]
  const out = { pos: new Float32Array(9), n: 0 }; const n = pickNearest(src, 5, { x: 0, y: 0, z: 0 }, 3, 50, out)
  assert.equal(n, 3); assert.equal(out.n, 3)
  assert.deepEqual([...out.pos.slice(0, 9)], [3, 1, -2, 0, 0, -5, 0, 0, -30])
  assert.equal(pickNearest(src, 0, { x: 0, y: 0, z: 0 }, 3, 50, out), 0)
  assert.equal(pickNearest(src, 5, { x: 0, y: 0, z: 0 }, 3, 1, out), 0)
})

test('ゾンビの輪郭の光: 夜ほど強い。倍率 0 で 0。上限あり', () => {
  assert.equal(rimValue(1, 0), 0); assert.ok(rimValue(1, 1) > rimValue(0, 1) && rimValue(0, 1) > 0); assert.equal(rimValue(1, 99), rimValue(1, 3))
})
