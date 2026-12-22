import test from 'node:test'
import assert from 'node:assert/strict'
import { CAP, WALLET_KEY, buyCost, createWallet, sellGain } from '../addons/wallet-core.js'
import { createYen } from '../addons/yen-core.js'

const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v) }, m } }
const make = (bal = 100000, P = { usd: 150.3, super: 1200, gold: 12000, pizza: 600 }, st = mem()) => { const yen = createYen(st); yen.set(bal); return { yen, P, st, w: createWallet({ storage: st, yen, price: (id) => P[id] || 0 }) } }
test('両替: 手数料 1% で買い、売ると手数料を引いて yen に戻る', () => {
  const { w, yen } = make(); const r = w.buy('usd', 10); assert.equal(r.ok, true); assert.equal(r.yen, Math.ceil(1503 * 1.01)); assert.equal(yen.balance, 100000 - r.yen); assert.equal(w.have('usd'), 10)
  const q = w.sell('usd', 'max'); assert.equal(q.yen, Math.floor(1503 * 0.99)); assert.ok(q.won < 0); assert.equal(w.have('usd'), 0); assert.ok(yen.balance < 100000)
})
test('株: 上がって売るともうけ、一部だけ売ると、買った値段の平均は変わらない', () => {
  const { w, P, yen } = make(); w.buy('super', 20); const c = w.cost('super') / 20; P.super = 1500; const r = w.sell('super', 5); assert.equal(r.won, Math.round(sellGain(1500, 5) - c * 5)); assert.ok(r.won > 0); assert.ok(Math.abs(w.cost('super') / w.have('super') - c) < 1e-6); assert.equal(w.profit, r.won); assert.ok(yen.balance > 0)
})
test('買えるだけ: yen を超えない。1 つに持てるのは ¥5 億分まで', () => {
  const { w, yen, P } = make(5000); assert.equal(w.most('super'), 4); assert.equal(w.buy('super', 5).ok, false); assert.equal(w.buy('super', 'max').ok, true); assert.ok(yen.balance >= 0); assert.equal(w.buy('super', 'max').ok, false)
  const b = make(9e10); assert.equal(b.w.buy('super', 'max').ok, true); assert.ok(b.w.have('super') * 1200 <= CAP); assert.equal(b.w.most('super'), 0); assert.equal(b.w.buy('super', 1).ok, false); P.super = 0; assert.equal(w.most('super'), 0)
})
test('おかしな数・知らない物は断る。お金は動かない', () => {
  const { w, yen } = make(); for (const n of [0, -1, 1.5, NaN, Infinity, '3', null, undefined]) { assert.equal(w.buy('super', n).ok, false); assert.equal(w.sell('super', n).ok, false) } assert.equal(w.buy('zzz', 1).ok, false); assert.equal(w.sell('usd', 1).ok, false); assert.equal(yen.balance, 100000)
  w.buy('super', 2); assert.equal(w.sell('super', 3).ok, false); assert.equal(w.have('super'), 2); assert.equal(w.give('usd', -5), 0); assert.equal(w.give('zzz', 5), 0); assert.equal(w.spend('usd', 1), false)
})
test('もらう・町で使う・配当。死んで減るのは yen だけ', () => {
  const { w, yen } = make(10000); assert.equal(w.give('usd', 5), 5); assert.equal(w.cost('usd'), Math.round(150.3 * 5)); assert.equal(w.spend('usd', 6), false); assert.equal(w.spend('usd', 2), true); assert.equal(w.have('usd'), 3)
  w.buy('super', 5); w.buy('pizza', 2); const b = yen.balance; assert.equal(w.dividend(), Math.floor(1200 * 5 * 0.005)); assert.equal(yen.balance, b + 30); yen.loseOnDeath(); assert.equal(w.have('usd'), 3); assert.equal(w.have('super'), 5)
})
test('保存: 開き直しても残る。壊れた保存でも動く', () => {
  const a = make(); a.w.buy('super', 3); a.w.give('gold', 1); const b = createWallet({ storage: a.st, yen: a.yen, price: (id) => a.P[id] }); assert.equal(b.have('super'), 3); assert.equal(b.have('gold'), 1); assert.equal(b.cost('super'), buyCost(1200, 3)); assert.equal(b.total(), 3600 + 12000)
  for (const bad of ['{x', '[]', 'null', '{"v":1}', '{"v":1,"own":{"super":{"n":-4},"usd":{"n":1e20},"gold":5}}']) { const w = createWallet({ storage: mem({ [WALLET_KEY]: bad }), yen: a.yen, price: () => 1 }); assert.equal(w.total(), 0, bad) }
})
