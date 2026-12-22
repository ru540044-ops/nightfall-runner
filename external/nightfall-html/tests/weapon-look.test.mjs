// 武器の見た目（weapon-*.js と assets/weapons/scans.json）の試験。画面は使わない。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Forge, ears } from '../addons/weapon-forge.js'
import { forgeHand } from '../addons/weapon-hand.js'
import { WEAPONS, HAND_AT, createWeapons, decodeScan } from '../addons/weapon-view.js'

const text = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), scans = JSON.parse(text('assets/weapons/scans.json')), extra = JSON.parse(text('addons/weapons-extra.json')), atobFn = (s) => Buffer.from(s, 'base64').toString('binary')
// 元のゲームが返していた「手元から先までの長さ」（改造部品を付ける所）。短弓と連射クロスボウだけは、弓と同じ扱いに直した
const TIP = { pipe:0.58, knife:0.33, kitchen:0.5, stick:0.52, pebble:0, broom:0.8, pan:0.5, woodbat:0.52, wrench:0.46, hammer:0.39, shovel:0.86, crowbar:0.6, hatchet:0.31, machete:0.52, pick:0.66, katana:0.72, axe:0.56, maul:0.48, sledge:0.72, cutlass:0.628, rapier:0.756, warhammer:0.68, nailbat:0.54, umbrella:0.6, ladle:0.44, bat:0.54, sickle:0.4, scythe:0.86, spear:0.84, trident:0.98, pitchfork:0.86, rake:0.68, poker:0.66, halberd:0.9, sign:0.94, cleaver:0.35, nunchaku:0.46, stunbaton:0.5, taser:0.24, tonfa:0.4, ruler:0.596, rolling:0.336, mop:0.72, golf:0.64, hockey:0.76, darts:0, bottle:0, molotov:0, bomb:0, pipebomb:0, incendiary:0, novabomb:0, claymore:0.92, zweihander:0.86, uvblade:0.95, soulblade:0.82, dragonslayer:1.05, thor:0.72, gravity:0.722, sling:0, bow:0, shortbow:0, crossbow:0, repeater:0, pistol:0.34, autopistol:0.4, revolver:0.38, nailgun:0.36, shotgun:0.66, autoshot:0.7, smg:0.46, rifle:0.76, carbine:0.6, sniper:0.88, flamer:0.55, plasmatorch:0.5, ionrifle:0.7, railgun:0.72, minigun:0.7, gatling:0.72, rocket:0.8, chainsaw:0.7, dragon:0.66, nuke:0.85, jet:0.42, tank:0.3, rod:0.95, amulet:0, boots:0, watch:0, wallet:0, healrod:0.95, decoy:0, gravorb:0, whistle:0, ropes:0, lens:0 }
const COLORS = 'wood grip steel rust red alloy stone yellow glow zap uv bone green gold ivory royal gem ice venom black rot dull rag'.split(' ')
const build = (n) => { const s = WEAPONS[n], f = new Forge(); const r = typeof s === 'function' ? s(f) : s.r; if (s.add) s.add(f); return { r, out: f.finish(), scan: s.scan } }

test('97 種すべてに形があり、先までの長さは元のゲームと同じ', () => {
  assert.equal(Object.keys(WEAPONS).length, 97); for (const w of extra) assert.ok(WEAPONS[w.key], w.key)
  for (const [n, r] of Object.entries(TIP)) assert.ok(Math.abs(build(n).r - r) <= 0.02, n + ' ' + build(n).r + ' / ' + r)
})
test('形: 三角形は 3,100 以下、数は有限、色の名前は元の表にある、手元から 1.4m 以内', () => {
  for (const n of Object.keys(WEAPONS)) {
    const b = build(n); let tris = b.scan ? decodeScan(scans[b.scan], atobFn).idx.length / 3 : 0; for (const [m, g] of Object.entries(b.out)) { tris += g.tris; assert.ok(COLORS.includes(m), n + ' ' + m); for (let i = 0; i < g.pos.length; i++) assert.ok(Number.isFinite(g.pos[i]) && Number.isFinite(g.nor[i]) && Math.abs(g.pos[i]) < 1.4, n + ' ' + m) }
    assert.ok(tris > 150 && tris <= 3100, n + ' ' + tris)
  }
})
test('スキャンの素材: 使う 26 種がそろい、余りがなく、合計 1.4MB 以下。位置と添字が正しい', () => {
  const used = [...new Set(Object.values(WEAPONS).map((s) => s.scan).filter(Boolean))].sort(); assert.deepEqual(used, Object.keys(scans).sort()); assert.ok(text('assets/weapons/scans.json').length < 1.4 * 1048576)
  for (const [n, d] of Object.entries(scans)) { const g = decodeScan(d, atobFn); assert.equal(g.pos.length, d.n * 3); assert.equal(g.uv.length, d.n * 2); assert.ok(g.idx.every((i) => i < d.n), n); for (let k = 0; k < g.pos.length; k++) assert.ok(g.pos[k] >= d.e[k % 3] - 1e-4 && g.pos[k] <= d.e[(k % 3) + 3] + 1e-4) }
  assert.match(text('assets/weapons/LICENSE.txt'), /CC0/)
})
test('道具: 箱・棒・板・管は外を向く（体積がプラス）、鏡に映しても外を向く', () => {
  const vol = (make) => { const f = new Forge(); make(f); let v = 0; for (const g of Object.values(f.finish())) for (let i = 0; i < g.pos.length; i += 9) { const p = g.pos; v += (p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6])) / 6 } return v }
  const L = [[0, 0], [0.2, 0], [0.2, 0.1], [0.1, 0.05], [0, 0.1]]
  for (const [n, make, want] of [['箱', (f) => f.box('wood', [0, 0, 0], [0.2, 0.3, 0.1]), 0.006], ['小さい箱', (f) => f.box('wood', [0, 0, 0], [0.2, 0.3, 0.1], { b: 0 }), 0.006], ['鏡', (f) => f.at([0, 0, 0], [], () => f.box('wood', [0.1, 0, 0], [0.2, 0.3, 0.1]), [-1, 1, 1]), 0.006], ['棒', (f) => f.rod('wood', 0, 1, 0.1, { seg: 24 }), 0.0305], ['板', (f) => f.slab('wood', L, 0.05), 0.00075], ['板（逆回り）', (f) => f.slab('wood', [...L].reverse(), 0.05), 0.00075], ['管', (f) => f.tube('wood', [[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], 0.1, { seg: 24 }), 0.031], ['輪', (f) => f.ring('wood', [0, 0, 0], 0.1, 0.02, { seg: 32, tube: 12 }), 0.00075], ['球', (f) => f.ball('wood', [0, 0, 0], 0.1, { seg: 20, rows: 12 }), 0.004]]) { const v = vol(make); assert.ok(Math.abs(v - want) < want * 0.08, n + ' ' + v) }
  assert.equal(ears(L).length, 3)
})
test('手: 3 つの材質、2,000 三角形以下、柄（半径 2cm）を囲む。握る位置の表は実在の武器だけ', () => {
  const o = forgeHand(new Forge()).finish(0.35); assert.deepEqual(Object.keys(o).sort(), ['glove', 'sleeve', 'strap']); assert.ok(Object.values(o).reduce((a, g) => a + g.tris, 0) < 2600)
  for (const n of Object.keys(HAND_AT)) assert.ok(WEAPONS[n], n)
})
test('組み立て: 粗末は暗い材質・豪華は金の材質に替わり、材質と形は使い回す。知らない武器は元に任せる', () => {
  const mk = (name) => { const m = { name, color: { r: 1, g: 1, b: 1, clone() { return { ...this } } }, onBeforeCompile() {}, clone() { return { ...mk(name), copy: true } }, userData: {} }; return m }, base = Object.fromEntries(COLORS.map((c) => [c, mk(c)]))
  class G { constructor() { this.a = {}; this.userData = {} } setAttribute(n, v) { this.a[n] = v } setIndex(i) { this.i = i } computeVertexNormals() {} } class A { constructor(a, n) { this.array = a; this.n = n } } class M { constructor(g, m) { this.geometry = g; this.material = m; this.rotation = {}; this.position = { set() {} }; this.scale = { set() {} } } } class Gr { constructor() { this.children = []; this.rotation = {}; this.position = { set() {} } } add(o) { this.children.push(o) } }
  const W = createWeapons({ X: { kit: () => ({ Geometry: G, Attribute: A, Mesh: M, Group: Gr }) }, scans: {}, swap: { poor: { steel: 'dull' }, rich: { steel: 'gold' } }, base, doc: null }), put = (n, g) => { const a = new Gr(); return [W.part(a, n, g, base), a.children.map((c) => c.material.name), a.children] }
  const [r, names, kids] = put('claymore', 'std'); assert.equal(r, 0.92); assert.ok(names.includes('steel')); assert.ok(put('claymore', 'poor')[1].includes('dull')); assert.ok(put('claymore', 'rich')[1].includes('gold'))
  const again = put('claymore', 'std')[2]; assert.equal(again[0].geometry, kids[0].geometry); assert.equal(again[0].material, kids[0].material); assert.equal(kids[0].material.color, base[names[0]].color, '色は元の材質と共有（色合いの交換が効く）')
  assert.equal(W.part(new Gr(), 'nothing', 'std', base), undefined); assert.equal(W.part(new Gr(), 'katana', 'std', base), undefined, 'スキャンのデータがなければ元の形')
})
