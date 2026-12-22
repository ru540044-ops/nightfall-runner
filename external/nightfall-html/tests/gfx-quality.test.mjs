import test from 'node:test'
import assert from 'node:assert/strict'
import { createQuality } from '../addons/gfx-quality.js'
import { createScaler } from '../addons/dyn-scale.js'

const fakes = (over = {}) => {
  const renderer = { shadowMap: { needsUpdate: false } }
  const disposed = []
  const light = { target: { position: { x: 0, y: 0, z: 0 } }, shadow: { mapSize: { x: 2048, y: 2048, set(a, b) { this.x = a; this.y = b } }, map: { dispose: () => disposed.push(1) } } }
  const b = { enabled: true }
  const tune = { tierAuto: true, tierFix: 0, slowMs: 43, psMin: 0.68 }
  let ps = 0.68
  const q = createQuality({ renderer, light, bloom: () => b, isTouch: () => !!over.touch, tune, getPs: () => ps, scalerActive: () => true, enabled: over.enabled })
  q.step(16)
  return { q, renderer, light, b, tune, disposed, setPs: (v) => { ps = v } }
}
const fix = (f, n) => { f.tune.tierAuto = false; f.tune.tierFix = n; f.q.step(16) }

test('スマホは最初から影マップ 1024、PC は 2048 のまま', () => {
  assert.equal(fakes({ touch: true }).light.shadow.mapSize.x, 1024)
  assert.equal(fakes().light.shadow.mapSize.x, 2048)
})

test('段 2: 影マップ 1024・間引き・暖色ライト弱め。作り直しのため古いマップを捨てる', () => {
  const f = fakes(); fix(f, 2)
  assert.equal(f.light.shadow.mapSize.x, 1024); assert.equal(f.light.shadow.map, null); assert.equal(f.disposed.length, 1)
  assert.ok(f.q.state.redraw > 1 && f.q.state.warm < 1 && f.b.enabled && f.q.state.ao)
})

test('段 3: ブルームと AO を切る。段 0 に戻せば元通り', () => {
  const f = fakes(); fix(f, 3); assert.equal(f.b.enabled, false); assert.equal(f.q.state.ao, false); assert.equal(f.q.state.warm, 0)
  fix(f, 0); assert.equal(f.b.enabled, true); assert.equal(f.q.state.ao, true); assert.equal(f.q.state.warm, 1); assert.equal(f.light.shadow.mapSize.x, 2048)
})

test('段 4: 影の描き直しを減らす。遠くへ動くか時間がたてば描き直す（影が無くならない）。段 3 までは触らない', () => {
  const f = fakes(); fix(f, 3); f.renderer.shadowMap.needsUpdate = true; f.q.post(); assert.equal(f.renderer.shadowMap.needsUpdate, true)
  const want = (now) => { f.renderer.shadowMap.needsUpdate = true; f.q.post(now); return f.renderer.shadowMap.needsUpdate }, p = f.light.target.position
  fix(f, 4); f.light.shadow.map = null; assert.equal(want(0), true, 'まだ影の絵が無い'); f.light.shadow.map = { dispose() {} }; assert.equal(want(100), false)
  p.x = 10; assert.equal(want(200), false); p.x = 15; assert.equal(want(300), true, '14 m 動いた'); assert.equal(want(400), false); assert.equal(want(4400), true, '4 秒たった')
})

test('?nogfx（enabled=false）のときは何も変えない', () => {
  const f = fakes({ touch: true, enabled: false }); assert.equal(f.light.shadow.mapSize.x, 2048)
  fix(f, 4); assert.equal(f.b.enabled, true); f.renderer.shadowMap.needsUpdate = true; f.q.post(); assert.equal(f.renderer.shadowMap.needsUpdate, true)
  assert.equal(f.q.canRaise(), true)
})

test('自動: 解像度が下限で重いと段が落ち、軽くなれば戻る。段がある間は解像度を戻させない', () => {
  const f = fakes(); for (let i = 0; i < 20; i++) f.q.step(80); assert.equal(f.q.tier(), 1); assert.equal(f.q.canRaise(), false)
  for (let i = 0; i < 130; i++) f.q.step(10); assert.equal(f.q.tier(), 0); assert.equal(f.q.canRaise(), true)
})

test('動的スケールは canRaise が false の間は解像度を上げない', () => {
  let ps = 0.68, ok = false; const tune = { dyn: true, dynAll: true, slowMs: 43, psMin: 0.68 }
  const sc = createScaler({ get: () => ps, set: (v) => { ps = v }, isTouch: () => true, tune, canRaise: () => ok })
  for (let i = 0; i < 400; i++) sc.step(10); assert.equal(ps, 0.68)
  ok = true; for (let i = 0; i < 200; i++) sc.step(10); assert.ok(ps > 0.68)
})
