import { ZONES } from '../addons/jp-plan.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { NEW_SITES } from '../addons/site-list.js'
import { PLACES } from '../addons/city-bounds.js'
import { SITE_QUESTS } from '../addons/site-quest-data.js'
import { SQ_KEY, createSiteQuests } from '../addons/site-quests.js'

const mem = (m = {}) => ({ m, getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v } })
function env(storage = mem()) {
  const log = [], kitchen = { bag: {} }, y = { n: 0, add(v) { this.n += v } }, got = []
  const G = { toast: (t) => log.push(t), announce: (a) => log.push('!' + a), reward: (...a) => got.push(a) }
  return { log, kitchen, y, got, storage, q: createSiteQuests({ G, kitchen, yen: () => y, places: PLACES, storage }) }
}
const has = (r, c) => r.buttons.some((b) => b[0] === c), TYPES = ['walker', 'runner', 'bloater', 'ripper', 'crawler', 'screamer', 'exploder', 'armored', 'spitter', 'leaper', 'shadow', 'giant']

test('データ: 新しい集落 12 か所と日本の町 4 か所に 1 つずつ。行き先・敵は実在し、文は空でない', () => {
  assert.deepEqual(SITE_QUESTS.map((q) => q.site).sort(), NEW_SITES.filter((s) => !s.cls || s.cls === 'jp').map((s) => s.id).sort())
  for (const q of SITE_QUESTS) {
    for (const k of ['title', 'brief', 'todo', 'done']) assert.ok(q[k].length > 2, q.site + k); assert.ok(q.reward.screws > 0 && q.reward.exp > 0 && q.reward.yen > 0)
    if (q.goal.type === 'visit') assert.ok(PLACES.some((p) => p.id === q.goal.place) || ZONES.some((p) => 'jp:' + p.id === q.goal.place), q.goal.place); else assert.ok(q.goal.n > 0); for (const t of q.goal.types || []) assert.ok(TYPES.includes(t), t)
  }
})
test('受ける → 進む → 報告する。お礼は 1 回だけ', () => {
  const { q, got, y } = env(); assert.ok(has(q.step('sq', 'runway'), 'sq:yes')); q.visit('airport'); assert.deepEqual(q.state(), {}, '受ける前は進まない')
  q.step('sq:yes', 'runway'); assert.ok(!has(q.step('sq', 'runway'), 'sq:end')); assert.equal(q.marks()[0].x, PLACES[0].x); q.visit('port'); assert.ok(!has(q.step('sq', 'runway'), 'sq:end')); q.visit('airport'); q.visit('airport')
  assert.ok(has(q.step('sq', 'runway'), 'sq:end')); q.step('sq:end', 'runway'); q.step('sq:end', 'runway'); assert.deepEqual(got, [[70, 90]]); assert.equal(y.n, 1500); assert.equal(q.marks().length, 0)
})
test('倒す: 決まった敵だけ数える。いくつも同時に受けられる', () => {
  const { q } = env(); for (const s of ['anvil', 'clinic', 'farmland']) q.step('sq:yes', s); for (const t of ['walker', 'screamer', 'runner', 'spitter', 'giant']) q.kill({ type: t })
  const s = q.state(); assert.equal(s.anvil.p, 5); assert.equal(s.clinic.p, 2); assert.equal(s.farmland.p, 1)
})
test('届ける: 足りないと報告できず、報告すると食材が減る。箱: 5 つ開けると達成', () => {
  const { q, kitchen } = env(); q.step('sq:yes', 'beacon'); kitchen.bag = { りんご: 1 }; q.step('sq:end', 'beacon'); assert.equal(kitchen.bag['りんご'], 1); kitchen.bag['薬草'] = 3; q.step('sq:end', 'beacon'); assert.equal(q.state().beacon.done, true); assert.deepEqual(kitchen.bag, { りんご: 0, 薬草: 2 })
  q.step('sq:yes', 'market'); for (let k = 0; k < 9; k++) q.loot(); assert.equal(q.state().market.p, 5)
})
test('保存: 続きから遊べる。壊れた保存でも動く', () => {
  const s = mem(), a = env(s).q; a.step('sq:yes', 'anvil'); a.kill({ type: 'walker' }); const b = env(s).q; assert.equal(b.state().anvil.p, 1); assert.match(b.hud('', 0), /1 \/ 20/); assert.equal(b.hud('メイン', 0), 'メイン'); assert.match(b.hud('メイン', 6000), /頼みごと/)
  for (const bad of ['{x', 'null', '[]', '{"anvil":3,"clinic":{"p":"zz"},"market":{"p":-4}}', '{"anvil":{"p":9999}}']) { const c = env(mem({ [SQ_KEY]: bad })).q; assert.ok(c.step('sq', 'anvil').text); if (c.state().anvil) assert.ok(c.state().anvil.p <= 20) } assert.equal(env().q.hud('', 0), '')
})
