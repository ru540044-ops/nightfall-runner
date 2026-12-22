import test from 'node:test'
import assert from 'node:assert/strict'
import { ASSETS, COMPANIES, CURRENCIES, GOODS, assetOf } from '../addons/market-data.js'
import { NEWS } from '../addons/market-news.js'
import { DAY_TICKS, HIST, addNews, gameEvent, newMarket, rateOf, reviveMarket, shock, step } from '../addons/market-core.js'
import { FEE, buyCost, sellGain } from '../addons/wallet-core.js'

const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length, net = (1 - FEE) / (1 + FEE)
test('表: 通貨 4 つ・会社 12 社。id と記号は重ならない。ニュースは会社ごとに良い 3・悪い 3', () => {
  assert.equal(CURRENCIES.length, 4); assert.equal(COMPANIES.length, 12); assert.equal(new Set(ASSETS.map((a) => a.id)).size, 16); assert.equal(new Set(COMPANIES.map((c) => c.code)).size, 12)
  for (const c of COMPANIES) { assert.equal(NEWS[c.id].g.length, 3); assert.equal(NEWS[c.id].b.length, 3); assert.ok(!!c.div !== !!c.grow, '配当か、育つか、どちらか 1 つ ' + c.id) }
  for (const g of GOODS) { assert.equal(assetOf(g.cur).kind, 'cur'); assert.ok(g.price > 0) }
})
test('同じ種なら同じ値動き。保存して戻しても、続きは同じ（開き直しで引き直せない）', () => {
  const a = newMarket(99), b = newMarket(99); for (let i = 0; i < 200; i++) { step(a); step(b) } assert.deepEqual(a, b)
  const c = reviveMarket(JSON.parse(JSON.stringify(a))); for (let i = 0; i < 200; i++) { step(a); step(c) } for (const x of ASSETS) assert.equal(rateOf(a, x.id), rateOf(c, x.id)); assert.deepEqual(a.news, c.news)
})
test('壊れた保存は使わない。おかしな数は直す', () => {
  for (const d of [null, 1, {}, { v: 2 }, { v: 1, t: -1 }, { v: 1, t: 1, s: 1 }]) assert.equal(reviveMarket(d), null)
  const a = JSON.parse(JSON.stringify(newMarket(5))); a.p.super = 'x'; a.f.nc = 1e9; a.news = [{ id: 'zzz', t: 1, text: 'a' }, 3]; a.due = [{ id: 'super', at: 9, j: 99 }]; a.h.uv = [1, 'a', null, 5]; const r = reviveMarket(a)
  assert.ok(rateOf(r, 'super') > 0 && rateOf(r, 'nc') > 0); assert.equal(r.news.length, 0); assert.equal(r.due[0].j, 0.2); assert.deepEqual(r.h.uv, [1, 5]); for (let i = 0; i < 50; i++) step(r); assert.ok(ASSETS.every((x) => Number.isFinite(rateOf(r, x.id))))
})
test('長く動かしても、もとの 1/10〜20 倍の間。グラフの点は 120 まで。1 日ごとに配当の日が来る', () => {
  for (let k = 0; k < 6; k++) { const s = newMarket(k * 77 + 1); let days = 0; for (let i = 0; i < 20000; i++) if (step(s).day) days++; assert.equal(days, Math.floor(20000 / DAY_TICKS)); for (const a of ASSETS) { const p = rateOf(s, a.id); assert.ok(p >= a.base * 0.099 && p <= a.base * 20.1, a.id + ' ' + p); assert.equal(s.h[a.id].length, HIST); assert.equal(s.H[a.id].length, HIST) } }
})
test('ニュース: 確かな知らせは、30 秒たってから、その向きへ動く', () => {
  let up = 0, down = 0, early = 0, n = 0
  for (let k = 0; k < 400; k++) { const s = newMarket(k + 1), c = COMPANIES[k % 12], w = addNews(s, c); if (w.rumor) continue; const p0 = rateOf(s, c.id); for (let i = 0; i < 2; i++) step(s, true); const p1 = rateOf(s, c.id); for (let i = 0; i < 25; i++) step(s, true); const p2 = rateOf(s, c.id), d = w.good ? 1 : -1; early += (p1 / p0 - 1) * d; n++; if ((p2 - p1) * d > 0) up++; else down++ }
  assert.ok(Math.abs(early / n) < 0.004, '出てすぐは動かない ' + early / n); assert.ok(up / (up + down) > 0.8, `向きが合う ${up}/${up + down}`)
})
// 1 時間（360 回）遊んだときの もうけの割合。pick(news) が真のニュースを買って 4 分持つ
const trade = (k, pick) => { const s = newMarket(k * 7919 + 3); let m = 1, pos = null; for (let i = 0; i < 360; i++) { const o = step(s); if (pos && i - pos.i >= 24) { m *= (rateOf(s, pos.id) / pos.p) * net; pos = null } if (!pos) { const id = pick(s, o, i); if (id) pos = { id, p: rateOf(s, id), i } } } return m - 1 }
const many = (n, f) => { const a = Array.from({ length: n }, (_, k) => f(k)); return { avg: avg(a), lose: a.filter((x) => x < 0).length / n } }
test('試算 1,000 通り・1 時間: 持つだけなら平均 +2〜8%（配当こみ）', () => {
  const r = many(1000, (k) => { const s = newMarket(k * 7919 + 3), start = Object.fromEntries(COMPANIES.map((c) => [c.id, rateOf(s, c.id)])); let div = 0; for (let i = 0; i < 360; i++) if (step(s).day) for (const c of COMPANIES) if (c.div) div += (c.div * rateOf(s, c.id)) / start[c.id] / 12; return avg(COMPANIES.map((c) => rateOf(s, c.id) / start[c.id])) + div - 1 })
  assert.ok(r.avg > 0.02 && r.avg < 0.08, '持つだけ ' + r.avg); assert.ok(r.lose > 0.05, '損する時間もある ' + r.lose)
})
test('試算 1,000 通り・1 時間: 確かな良いニュースを読んで買うと +25〜60%。うわさだけに賭けると、半分くらいは損', () => {
  const sure = many(1000, (k) => trade(k, (s, o) => o.news && o.news.good && !o.news.rumor && o.news.id)), rumor = many(1000, (k) => trade(k, (s, o) => o.news && o.news.good && o.news.rumor && o.news.id))
  assert.ok(sure.avg > 0.25 && sure.avg < 0.6, '確か ' + sure.avg); assert.ok(rumor.avg < 0.08 && rumor.lose > 0.35, 'うわさ ' + JSON.stringify(rumor))
})
test('試算 500 通り・1 時間: 上がっている株を追うだけでは、ほとんどもうからない（ニュースを読まない人の抜け道が無い）', () => {
  const r = many(500, (k) => trade(k, (s, o, i) => { if (i < 7) return null; let best = null, bv = 0.025; for (const c of COMPANIES) { const h = s.h[c.id], v = h.at(-1) / h.at(-4) - 1; if (v > bv) { bv = v; best = c.id } } return best })); assert.ok(r.avg < 0.1, '勢い ' + r.avg)
})
test('抜け道が無い: 買ってすぐ売ると必ず損。夜やボスの動きは、手数料より小さい', () => {
  for (const p of [1, 7, 31.4, 150.3, 1200, 12000, 250000]) for (const n of [1, 3, 10, 999]) assert.ok(sellGain(p, n) < buyCost(p, n), `${p}×${n}`)
  const r = []; for (let k = 0; k < 300; k++) { const s = newMarket(k + 11); for (let i = 0; i < 20; i++) step(s, true); const p = rateOf(s, 'guard'); gameEvent(s, 'boss', 0.9); assert.equal(gameEvent(s, 'boss', 0.9), false, '続けては効かない'); for (let i = 0; i < 30; i++) step(s, true); r.push((rateOf(s, 'guard') / p) * net - 1) } assert.ok(avg(r) < 0, 'ボスの後に売っても平均では損 ' + avg(r))
  const s = newMarket(3), p = rateOf(s, 'super'); shock(s, Math.log(1.5)); assert.ok(rateOf(s, 'super') > p * 1.2)
})
