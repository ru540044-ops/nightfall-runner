import test from 'node:test'
import assert from 'node:assert/strict'
import { createDisplay, ratioOf, nextMode, labelOf, MODES, KEY } from '../addons/display-mode.js'
import { createScaler } from '../addons/dyn-scale.js'
import { createTier } from '../addons/gfx-tier.js'

test('画質: iPhone は今までより細かく、上限を超えない。軽量は今までと同じ', () => {
  const w = 844, h = 390
  assert.ok(Math.abs(ratioOf('light', w, h, 3, true) * w - 970.6) < 1, '今までの細かさ')
  assert.equal(Math.round(ratioOf('auto', w, h, 3, true) * w), 1400); assert.equal(Math.round(ratioOf('high', w, h, 3, true) * w), 2000)
  assert.equal(ratioOf('auto', 1180, 820, 2, true) * 1180, 1400); assert.ok(ratioOf('high', 1180, 820, 2, true) <= 2)
  assert.equal(ratioOf('high', 1920, 1080, 1, false) * 1920, 3840, 'パソコンの高画質は 4K'); assert.equal(ratioOf('auto', 1920, 1080, 1, false), 1)
  assert.equal(ratioOf('high', 1920, 1080, 1, false, 2048) * 1920, 2048, '端末の上限を守る')
  assert.equal(ratioOf('こわれた値', w, h, 3, true), ratioOf('auto', w, h, 3, true))
})
test('画質: 押すたびに 自動 → 高画質 → 軽量。保存して次回も使う。壊れた保存は自動', () => {
  assert.deepEqual(MODES.map(nextMode), ['high', 'light', 'auto']); assert.equal(labelOf('high', true), '高画質'); assert.equal(labelOf('high', false), '高画質 4K')
  const m = new Map(), storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, tune = {}; let n = 0
  const d = createDisplay({ tune, storage, onChange: () => n++ }); assert.equal(d.mode(), 'auto'); d.set('light'); assert.equal(m.get(KEY), 'light'); assert.equal(n, 1); assert.equal(d.base(), 2)
  assert.equal(createDisplay({ tune: {}, storage }).mode(), 'light'); m.set(KEY, 'x'); assert.equal(createDisplay({ tune: {}, storage }).mode(), 'auto')
  assert.equal(createDisplay({ tune: {}, storage: { getItem() { throw new Error('x') } } }).mode(), 'auto')
})
const rig = (msOf, over = {}) => {
  let ps = 1; const tune = { dyn: true, dynAll: true, slowMs: 43, resMs: 25, psMin: 0.5, ...over }, log = []
  const s = createScaler({ get: () => ps, set: (v) => { ps = v; log.push(v) }, isTouch: () => true, tune })
  return { run(n) { for (let i = 0; i < n; i++) s.step(msOf(ps)) }, ps: () => ps, log, s }
}
test('動的解像度: 描く量が原因で遅い時は、速くなる所まで下げる', () => {
  const r = rig((ps) => 6 + 26 * ps * ps); r.run(400); assert.ok(r.ps() <= 0.84 && r.ps() >= 0.6, String(r.ps()))
  const h = rig((ps) => 20 + 60 * ps * ps); h.run(400); assert.equal(h.ps(), 0.5, '重ければ下限まで')
})
test('動的解像度: 30fps 固定（省電力モード）では、無駄に粗くしない', () => {
  const r = rig(() => 33.4); r.run(2000); assert.equal(r.ps(), 1); assert.ok(r.log.length <= 3, '試すのは 1 回だけ ' + r.log)
})
test('動的解像度: 上げ下げを繰り返さない', () => {
  const r = rig((ps) => (ps > 0.8 ? 30 : 12)); r.run(3000); assert.ok(r.log.length <= 6, String(r.log)); assert.ok(r.ps() <= 0.8)
})
test('品質の段: 軽量モードの底（base）より上には戻らない', () => {
  let base = 0; const seen = [], t = createTier({ tune: { tierAuto: true, tierFix: 0, slowMs: 43, psMin: 0.5 }, getPs: () => 1, scalerActive: () => false, apply: (n) => seen.push(n), base: () => base })
  base = 2; t.reset(); assert.equal(t.tier(), 2); for (let i = 0; i < 500; i++) t.step(10); assert.equal(t.tier(), 2); assert.ok(t.canRaise(), '底なら解像度は戻してよい')
  for (let i = 0; i < 60; i++) t.step(80); assert.ok(t.tier() > 2); base = 0; t.reset(); assert.equal(t.tier(), 0)
})
