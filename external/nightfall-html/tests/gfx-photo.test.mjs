import test from 'node:test'
import assert from 'node:assert/strict'
import { createPhoto, photoAmount } from '../addons/gfx-photo.js'

const mk = (over = {}) => {
  const imgs = []; const made = []
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }) }), defaultView: {} }
  class Tex { constructor(c) { this.image = c; made.push(this) } dispose() { this.disposed = true } }
  const targets = { road: { value: null }, wall: { value: null } }, amountU = { value: 0 }
  const p = createPhoto({ Texture: Tex, doc, data: { road: 'data:r', wall: 'data:w' }, targets, amountU, makeImage: () => { const i = { width: 512, height: 512 }; imgs.push(i); return i }, ...over })
  return { p, imgs, made, targets, amountU }
}

test('強さ: 読み込み前は 0、読み込み後は倍率（上限 2・下限 0）', () => {
  assert.equal(photoAmount(0, 1), 0); assert.equal(photoAmount(1, 1), 1); assert.equal(photoAmount(2, 9), 2); assert.equal(photoAmount(1, -3), 0)
})

test('読み込めるまでは元の見た目（強さ 0）。読み込めたら uniform に入る', () => {
  const m = mk(); m.p.update({ photo: 1 }); assert.equal(m.amountU.value, 0); assert.equal(m.imgs.length, 2)
  m.imgs[0].onload(); m.p.update({ photo: 1 }); assert.equal(m.amountU.value, 1); assert.ok(m.targets.road.value); assert.equal(m.targets.wall.value, null)
  m.imgs[1].onload(); assert.ok(m.targets.wall.value); assert.equal(m.p.loaded(), 2)
  assert.equal(m.made[0].wrapS, 1000, '繰り返し'); assert.equal(m.made[0].needsUpdate, true)
})

test('?nogfx（enabled=false）では読み込まず、強さは常に 0', () => {
  const m = mk({ enabled: false }); assert.equal(m.imgs.length, 0); m.p.update({ photo: 2 }); assert.equal(m.amountU.value, 0)
})

test('画像の読み込みに失敗しても落ちない', () => {
  const m = mk(); m.imgs[0].onerror(); m.p.update({ photo: 1 }); assert.equal(m.amountU.value, 0)
})

test('dispose でテクスチャを捨てる', () => {
  const m = mk(); m.imgs[0].onload(); m.p.dispose(); assert.equal(m.made[0].disposed, true)
})
