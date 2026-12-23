// 日本の細かい形（屋根・鳥居・木・車・写し取ったモデル）と、写真の質感のデータの確認
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { LAYERS, LAYER_NAMES, isPhoto, layerOf, lowMat } from '../addons/jp-layers.js'
import { createMesher } from '../addons/jp-mesh.js'
import { SHAPES, buildFine, isFine } from '../addons/jp-shapes.js'
import { setScans } from '../addons/jp-props.js'
import { createJpBuild } from '../addons/jp-build.js'
import { CELLS, LEAF_COLS, LEAF_ROWS } from '../addons/jp-trees.js'

const read = (f) => JSON.parse(fs.readFileSync(new URL('../assets/japan/' + f, import.meta.url)))
const photos = read('surfaces.json'), props = read('props.json')
setScans(props)
const ARG = {
  roof: { w: 14, d: 10, wall: [10, 6], rise: 3 }, dormer: { w: 5, h: 1.6, dp: 3 }, gable: { w: 9, d: 6, rise: 2 }, thatch: { w: 12, d: 8, rise: 6, out: 1 }, torii: { w: 5, h: 5, c: 0xc23a26, rope: 1, plate: 1 }, toro: { s: 1 },
  hei: { len: 8, h: 2.2 }, koshi: { w: 1, h: 1.2 }, shoji: { w: 1.4, h: 2, lit: 1 }, hashira: { r: 0.2, h: 4, c: 0xb23422 }, tokyo: { len: 8, step: 2 }, shachi: { s: 1 }, jewel: {}, bell: {}, koma: { s: 1, open: 1 }, rope: { w: 3, r: 0.1 },
  take: { h: 12, seed: 3 }, bush: { h: 1, seed: 4 }, weed: { h: 0.8, a: 0.5 }, hill: { w: 20, h: 8, d: 18, c: 0x557240, seed: 1 }, car: { c: 0xffffff, len: 4, kind: 'van' }, pole: { h: 9.4, tank: 1 }, lamp: { h: 8 }, vend: { c: 0xc8262c, k: 1 }, bus: { c: 0x2f7a5a }, train: { len: 46.8, k: 1 }, bike: { c: 0x2f6fae }, signal: { on: 1 }, glow: { w: 0.2, h: 0.3 }, scan: { id: 'bench' }, rock: { w: 1.4, h: 0.8, d: 1.2, seed: 2 },
}
const make = (kind, o) => { const M = createMesher(), F = createMesher(); SHAPES[kind](M.at(0, 0, 0, 0.4), o, F.at(0, 0, 0, 0.4)); return [M, F].filter((q) => q.verts).map((q) => q.done()) }
const sound = (g, name) => {
  assert.ok(g.tris > 0, name + ' が空'); for (const v of g.pos) assert.ok(Number.isFinite(v), name + ' の位置が数でない'); for (const v of g.uv) assert.ok(Number.isFinite(v), name + ' の絵の位置が数でない')
  for (const i of g.idx) assert.ok(i < g.verts, name + ' の番号が範囲の外'); for (let i = 0; i < g.verts; i++) { const l = Math.hypot(g.nor[i * 4], g.nor[i * 4 + 1], g.nor[i * 4 + 2]); assert.ok(l > 100 && l < 140, name + ' の面の向きがおかしい ' + l) }
}

test('質感の一覧と写真のデータは、同じ順・同じ数', () => {
  assert.deepEqual(photos.names, LAYER_NAMES); assert.equal(photos.color.length, LAYER_NAMES.length); assert.equal(photos.height.length, LAYER_NAMES.length); assert.ok(photos.size <= 512)
  for (const k of LAYER_NAMES) { assert.ok(isPhoto(k)); assert.ok(['stone', 'plain', 'concrete'].includes(lowMat(k))); assert.ok(LAYERS[k].size.every((v) => v > 0.5)) }
  assert.equal(lowMat('gloss'), 'plain'); assert.equal(lowMat('glass'), 'glass'); assert.ok(layerOf('gloss') > 9 && layerOf('glow') > 13)
})
test('どの形も、壊れた頂点や裏返った向きがない', () => {
  for (const kind of Object.keys(SHAPES)) { if (kind === 'tree' || kind === 'slope' || kind === 'corner') continue; assert.ok(ARG[kind], kind + ' の見本がない'); for (const g of make(kind, ARG[kind])) sound(g, kind) }
  for (const k of ['sakura', 'maple', 'leaf', 'ginkgo', 'pine']) for (const h of [4, 9]) for (const g of make('tree', { kind: k, h, seed: 12 })) sound(g, k)
})
test('車・電柱・木・室外機は、数が多いので軽い（三角形の上限）', () => {
  const tris = (kind, o) => make(kind, o).reduce((s, g) => s + g.tris, 0)
  assert.ok(tris('car', ARG.car) <= 950); assert.ok(tris('pole', ARG.pole) <= 720); assert.ok(tris('pole', { h: 9.4 }) <= 480); assert.ok(tris('signal', ARG.signal) <= 560); assert.ok(tris('lamp', ARG.lamp) <= 200); assert.ok(tris('scan', { id: 'aircon' }) <= 200); assert.ok(tris('vend', ARG.vend) <= 2000, tris('vend', ARG.vend)); assert.ok(tris('bus', ARG.bus) <= 1700, tris('bus', ARG.bus)); assert.ok(tris('train', ARG.train) <= 3200, tris('train', ARG.train)); assert.ok(tris('bike', ARG.bike) <= 900, tris('bike', ARG.bike))
  for (const k of ['sakura', 'maple', 'leaf', 'ginkgo', 'pine']) assert.ok(tris('tree', { kind: k, h: 7, seed: 5 }) <= 900, k)
})
test('車は地面の上にあり、大きさが合っている。外から見て表が外を向く', () => {
  const [g] = make('car', { c: 0xffffff, len: 4, kind: 'sedan' }), M = createMesher(); SHAPES.car(M.at(0, 0, 0, 0), { c: 0xffffff, len: 4, kind: 'sedan' }); const q = M.done(); let lo = 9, hi = -9, z = 0, out = 0, all = 0
  for (let i = 0; i < q.verts; i++) { const [x, y, w] = [q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]]; lo = Math.min(lo, y); hi = Math.max(hi, y); z = Math.max(z, Math.abs(w)); if (Math.abs(x) > 0.8) { all++; if (Math.sign(q.nor[i * 4]) === Math.sign(x) || Math.abs(q.nor[i * 4]) < 60) out++ } }
  assert.ok(lo > -0.05 && lo < 0.05 && hi > 1.3 && hi < 1.6 && z < 2.15, [lo, hi, z].join()); assert.ok(out / all > 0.9, '横の面の向き ' + out / all); assert.ok(g.tris > 100)
})
test('葉の絵の場所は 8 つ。葉の板は絵の外へはみ出さない', () => {
  assert.equal(CELLS.length, LEAF_COLS * LEAF_ROWS); const F = createMesher(); SHAPES.tree(createMesher(), { kind: 'sakura', h: 7, seed: 3 }, F); const g = F.done(), c = CELLS.indexOf('sakura'); for (let i = 0; i < g.verts; i++) { const u = g.uv[i * 2] * LEAF_COLS, v = g.uv[i * 2 + 1] * LEAF_ROWS; assert.equal(Math.floor(u) + Math.floor(v) * LEAF_COLS, c) }
})
test('写し取ったモデルのデータは、数が合っている', () => {
  for (const [k, m] of Object.entries(props)) { const n = (b) => Buffer.from(b, 'base64').length; assert.equal(n(m.v), m.n * 6, k); assert.equal(n(m.nr), m.n * 3, k); assert.equal(n(m.c), m.n * 3, k); assert.equal(n(m.i) % 6, 0, k); assert.ok(m.box.every((v) => v > 0.1 && v < 6), k) }
})
test('区画の細かい形: 壊れた頂点がなく、重すぎない。簡単な形の印の部品は入らない', () => {
  const jp = createJpBuild(); let most = 0
  for (const [n, t] of [[66, -6], [106, -7], [86, -24], [88, -11], [90, -11], [81, 7], [85, 0], [64, 21]]) {
    const { list } = jp.chunk(n, t); const g = buildFine(list, n * 48, t * 52); for (const q of [g.solid, g.leaf]) if (q) { sound(q, n + ',' + t); assert.ok(q.main >= 0 && q.main <= q.idx.length && q.main % 3 === 0) } most = Math.max(most, (g.solid?.tris || 0) + (g.leaf?.tris || 0))
    const only = buildFine(list.filter((p) => p.low), n * 48, t * 52); assert.equal(only.solid, null); assert.equal(only.leaf, null)
  }
  assert.ok(most < 30000, '区画の三角形 ' + most)
})
test('細かい形と簡単な形で、当たり判定は同じ。簡単な形だけでも建物が立つ', () => {
  const { list } = createJpBuild().chunk(66, -6), low = list.filter((p) => p.low); assert.ok(low.length > 40); assert.ok(list.every((p) => p.t !== 'solid' || (!p.low && !p.fine)))
  assert.ok(list.every((p) => p.t !== 'mesh' || p.fine), '細かい形の部品には fine の印'); assert.ok(list.filter(isFine).length > 60)
})
test('写真と写し取ったモデルのファイルは、合わせて 1 MB 以下。出典の書類がある', () => {
  const size = (f) => fs.statSync(new URL('../assets/japan/' + f, import.meta.url)).size; assert.ok(size('surfaces.json') + size('props.json') < 1024 * 1024); const t = fs.readFileSync(new URL('../assets/japan/LICENSE.txt', import.meta.url), 'utf8'); for (const m of Object.values(props)) assert.ok(t.includes(m.id), m.id)
})
test('遠い区画と影では、小さい物（室外機・草・狛犬）を描かない', async () => {
  const { nearOnly, plainAttr } = await import('../addons/jp-surface.js'); const rg = []; const m = { geometry: { setDrawRange: (a, b) => rg.push(b) } }, cam = (x) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1] } })
  nearOnly(m, { idx: { length: 900 }, main: 600 }, 0, 0); m.onBeforeRender(null, null, cam(10)); m.onBeforeRender(null, null, cam(120)); m.onBeforeShadow(); assert.deepEqual(rg, [900, 600, 600])
  const same = {}; nearOnly(same, { idx: { length: 9 }, main: 9 }, 0, 0); assert.equal(same.onBeforeRender, undefined)
  const { solid } = buildFine(createJpBuild().chunk(81, 7).list, 81 * 48, 7 * 52); assert.ok(solid.main < solid.idx.length * 0.6, '室外機の多い区画は、遠くで半分近くになる ' + solid.main / solid.idx.length)
  class Raw {} class Inst extends Raw {} assert.equal(plainAttr({ InstAttr: Inst, Attribute: 1 }), Raw); assert.equal(plainAttr({ Attribute: 1 }), 1)
})
test('自動販売機: 印刷物は 1 台 7 枚。絵の場所が重ならず、機械の表面のすぐ前にある', async () => {
  const { vendPrints } = await import('../addons/jp-vend.js'), { VEND_ART, vendRect } = await import('../addons/jp-vend-art.js'), ids = [...[0, 1, 2, 3].flatMap((n) => ['jh' + n, 'ja' + n, 'js' + n]), ...Array.from({ length: 8 }, (_, i) => 'jp' + i)], R = ids.map((id) => vendRect(id).map((v) => Math.round(v * VEND_ART)))
  for (const [x, y, w, h] of R) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= VEND_ART && y + h <= VEND_ART)
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const [a, b] = [R[i], R[j]]; assert.ok(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1], ids[i] + ' と ' + ids[j] + ' が重なる') }
  for (const yaw of [0, Math.PI / 2, Math.PI]) for (let k = 0; k < 8; k++) { const L = vendPrints({ x: 100, y: 0, z: 50, yaw, o: { k } }); assert.equal(L.length, 7); for (const [id, x, y, z, w, h, a] of L) { assert.ok(ids.includes(id)); const d = (x - 100) * Math.sin(a) + (z - 50) * Math.cos(a), side = id[1] === 's'; assert.ok(d > (side ? 0.525 : 0.36) && d < 0.54, id + ' ' + d); assert.ok(y + 18 - h / 2 > 0.1 && y + 18 + h / 2 < 1.87 && w < 1) } }
})
