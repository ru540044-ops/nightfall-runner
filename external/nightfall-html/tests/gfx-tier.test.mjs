import test from 'node:test'
import assert from 'node:assert/strict'
import { createTier, settingsFor, TIERS } from '../addons/gfx-tier.js'

const mk = (over = {}) => {
  const tune = { tierAuto: true, tierFix: 0, slowMs: 43, psMin: 0.68, ...over.tune }
  const log = []
  let ps = over.ps ?? 1, active = over.active ?? true
  const t = createTier({ tune, getPs: () => ps, scalerActive: () => active, apply: (n) => log.push(n) })
  return { t, tune, log, setPs: (v) => { ps = v }, setActive: (v) => { active = v } }
}
const run = (t, ms, n) => { for (let i = 0; i < n; i++) t.step(ms) }

test('段の一覧は 0〜4 の 5 段で、重い機能から順に切れる', () => {
  assert.equal(TIERS, 5)
  const s = (n) => settingsFor(n, false)
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => s(n).shadow), ['full', 'full', 'light', 'light', 'frozen'])
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => s(n).bloom), [true, true, true, false, false])
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => s(n).ao), [true, true, true, false, false])
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => s(n).grade), [true, true, true, false, false])
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => s(n).halo), [true, true, true, false, false])
  assert.ok(s(2).redraw > s(0).redraw, '影の描き直しは落とすほど間引く')
  assert.ok(s(3).warm < s(0).warm, '暖色ライトは落とすほど弱い')
})

test('スマホは影マップが最初から 1024、PC は 2048。落としても 1024 まで', () => {
  assert.equal(settingsFor(0, true).shadowSize, 1024)
  assert.equal(settingsFor(0, false).shadowSize, 2048)
  assert.equal(settingsFor(2, false).shadowSize, 1024)
  assert.equal(settingsFor(2, true).shadowSize, 1024)
})

test('範囲外の段は丸める', () => {
  assert.deepEqual(settingsFor(-3, false), settingsFor(0, false))
  assert.deepEqual(settingsFor(99, false), settingsFor(4, false))
})

test('重いフレームが続くと 1 段ずつ落ちる（解像度が下限に届いてから）', () => {
  const { t, log, setPs } = mk()
  setPs(0.84); run(t, 80, 100); assert.deepEqual(log, [], '解像度に余地があるうちは落とさない')
  setPs(0.68); run(t, 80, 40); assert.equal(t.tier(), 1)
  run(t, 80, 40); assert.equal(t.tier(), 2); run(t, 80, 200); assert.equal(t.tier(), 4, '最大 4')
  assert.deepEqual(log, [1, 2, 3, 4])
})

test('軽いフレームが続くと 1 段ずつ戻る', () => {
  const { t, setPs } = mk(); setPs(0.68); run(t, 80, 400); assert.equal(t.tier(), 4)
  run(t, 10, 130); assert.equal(t.tier(), 3); run(t, 10, 130); assert.equal(t.tier(), 2)
  run(t, 10, 1000); assert.equal(t.tier(), 0)
})

test('落ちた直後は様子見（すぐ次の段へ落とさない）', () => {
  const { t, setPs } = mk(); setPs(0.68); run(t, 80, 40); assert.equal(t.tier(), 1)
  run(t, 80, 10); assert.equal(t.tier(), 1)
})

test('たまの重いフレーム（影の描き直し）では落ちない', () => {
  const { t, setPs } = mk(); setPs(0.68)
  for (let i = 0; i < 600; i++) t.step(i % 8 === 0 ? 70 : 16)
  assert.equal(t.tier(), 0)
})

test('解像度の調整が効かない端末（PC）は、解像度を待たずに落とす', () => {
  const { t, setActive } = mk(); setActive(false); run(t, 80, 40); assert.equal(t.tier(), 1)
})

test('固定のとき: 指定の段に固定され、自動では動かない', () => {
  const { t, tune, log } = mk({ tune: { tierAuto: false, tierFix: 3 } })
  run(t, 80, 300); assert.equal(t.tier(), 3); assert.deepEqual(log, [3]); tune.tierFix = 1; t.step(16); assert.equal(t.tier(), 1)
})

test('自動に戻すと 0 段から始める。reset も 0 段', () => {
  const { t, tune } = mk({ tune: { tierAuto: false, tierFix: 4 } }); t.step(16); assert.equal(t.tier(), 4)
  tune.tierAuto = true; t.step(16); assert.equal(t.tier(), 0)
  tune.tierAuto = false; tune.tierFix = 2; t.step(16); t.reset(); assert.equal(t.tier(), 0)
})

test('戻る直前は解像度を先に上げさせない（canRaise）', () => {
  const { t, setPs } = mk(); setPs(0.68); run(t, 80, 100); assert.ok(t.tier() >= 1); assert.equal(t.canRaise(), false)
  run(t, 10, 2000); assert.equal(t.tier(), 0); assert.equal(t.canRaise(), true)
})

test('1 秒を超えるフレーム（タブ切替・読み込み）は数えない', () => {
  const { t, setPs } = mk(); setPs(0.68); run(t, 5000, 200); assert.equal(t.tier(), 0)
})
