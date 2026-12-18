// 手続き生成テクスチャの配列計算: 再現性・範囲・つなぎ目・明るさ・錆の粗さ
import test from 'node:test'
import assert from 'node:assert/strict'
import { rng, noiseField, fbm, scratchField, rustSet, grimeSet, normalizeMean, smooth } from '../addons/gfx-noise.js'

const lum = (a) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += (a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722) / 255; return s / (a.length / 4) }
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

test('rng: 同じ種は同じ列・違う種は違う列・範囲は 0 以上 1 未満', () => {
  const a = rng(5), b = rng(5), c = rng(6)
  const xs = Array.from({ length: 50 }, () => a()), ys = Array.from({ length: 50 }, () => b()), zs = Array.from({ length: 50 }, () => c())
  assert.deepEqual(xs, ys); assert.notDeepEqual(xs, zs)
  assert.ok(xs.every((v) => v >= 0 && v < 1))
})

test('noiseField / fbm: 0〜1 の範囲で、左右・上下の端がなめらかにつながる', () => {
  for (const f of [noiseField(64, 4, 4, 3), fbm(64, 3, 4, 4)]) {
    let lo = 1, hi = 0; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v) }
    assert.ok(lo >= 0 && hi <= 1 && hi - lo > 0.2, `範囲 ${lo} ${hi}`)
    let seam = 0, inner = 0
    for (let y = 0; y < 64; y++) { seam += Math.abs(f[y * 64] - f[y * 64 + 63]); inner += Math.abs(f[y * 64 + 31] - f[y * 64 + 32]) }
    for (let x = 0; x < 64; x++) { seam += Math.abs(f[x] - f[63 * 64 + x]); inner += Math.abs(f[31 * 64 + x] - f[32 * 64 + x]) }
    assert.ok(seam < inner * 3 + 0.5, `つなぎ目が目立つ seam=${seam} inner=${inner}`)
  }
})

test('scratchField: 傷が入り、範囲は 0〜1、種で再現する', () => {
  const a = scratchField(64, 9, 30), b = scratchField(64, 9, 30)
  assert.ok(same(a, b)); assert.ok(a.some((v) => v > 0.3)); assert.ok(a.every((v) => v >= 0 && v <= 1))
  assert.equal(scratchField(64, 9, 0).some((v) => v > 0), false)
})

test('rustSet: 同じ種で同じ画像・違う種で違う画像・大きさは RGBA', () => {
  const a = rustSet(64, 1), b = rustSet(64, 1), c = rustSet(64, 2)
  for (const k of ['albedo', 'rough', 'bump']) { assert.equal(a[k].length, 64 * 64 * 4); assert.ok(same(a[k], b[k])); assert.ok(!same(a[k], c[k])) }
})

test('rustSet: 平均の明るさが 0.9 前後（材質の色の明るさを変えない）', () => {
  const m = lum(rustSet(128, 4).albedo); assert.ok(m > 0.86 && m < 0.94, `平均 ${m}`)
  const g = lum(grimeSet(128, 4).albedo); assert.ok(g > 0.84 && g < 0.92, `汚れの平均 ${g}`)
})

test('rustSet: 錆の強い所ほど粗く・赤みが強い。傷のある所は粗さが下がる', () => {
  const s = rustSet(128, 11), n = s.mask.length
  let rr = 0, rc = 0, cr = 0, cc = 0, redR = 0, redC = 0
  for (let i = 0; i < n; i++) {
    const g = s.rough[i * 4 + 1], red = s.albedo[i * 4] / Math.max(1, s.albedo[i * 4 + 2])
    if (s.mask[i] > 0.6) { rr += g; rc++; redR += red } else if (s.mask[i] < 0.2) { cr += g; cc++; redC += red }
  }
  assert.ok(rc > 50 && cc > 50, `錆 ${rc} 清浄 ${cc}`)
  assert.ok(rr / rc > cr / cc, `錆の粗さ ${rr / rc} 清浄 ${cr / cc}`)
  assert.ok(redR / rc > redC / cc, '錆は赤みが強い')
  const nos = rustSet(128, 11, { scratch: 0 }), withs = rustSet(128, 11, { scratch: 1 })
  assert.ok(lum(withs.rough) < lum(nos.rough), '傷で粗さが下がる')
})

test('rustSet: rust=0 なら錆が出ない', () => { assert.equal(rustSet(64, 3, { rust: 0 }).mask.every((v) => v === 0), true) })

test('normalizeMean: 指定した平均の明るさにそろえる', () => {
  const a = new Uint8ClampedArray(16 * 4).fill(100); for (let i = 3; i < a.length; i += 4) a[i] = 255
  assert.ok(Math.abs(lum(normalizeMean(a, 0.6)) - 0.6) < 0.01)
})

test('smooth: 端の外は 0 と 1', () => { assert.equal(smooth(-1, 0, 1), 0); assert.equal(smooth(2, 0, 1), 1); assert.ok(Math.abs(smooth(0.5, 0, 1) - 0.5) < 1e-9) })
