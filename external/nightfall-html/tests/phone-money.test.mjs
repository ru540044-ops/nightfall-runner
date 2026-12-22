import test from 'node:test'
import assert from 'node:assert/strict'
import { changeOf, niceTicks, pctText, scale } from '../addons/phone-chart.js'
import { createMoneyUi } from '../addons/phone-money.js'
import { createWallet } from '../addons/wallet-core.js'
import { createYen, isBig, isBoss, killYen } from '../addons/yen-core.js'
import { newMarket, rateOf } from '../addons/market-core.js'
import { COMPANIES, CURRENCIES, GOODS } from '../addons/market-data.js'
import { MONEY_FEATURES } from '../addons/cmd-feat-money.js'
import { runLine } from '../addons/cmd-slash.js'
import { validate } from '../addons/admin-bridge-core.js'
import { eurOf } from '../addons/site-quests.js'

const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v) } } }
const make = (bal = 50000, width = 360) => { const st = mem(), yen = createYen(st), mk = newMarket(5); yen.set(bal); const price = (id) => rateOf(mk, id), wallet = createWallet({ storage: st, yen, price }); const money = { wallet, price, hist: (id, l) => (l ? mk.H[id] : mk.h[id]), news: () => [{ id: 'uv', good: true, rumor: true, text: 'てすと', age: 70 }], site: () => null, siteName: (id) => id, buyGood: () => ({ ok: true, msg: 'かった', close: true }) }; return { ui: createMoneyUi({ money, yen, width: () => width }), wallet, yen } }
const flat = (b) => b.flatMap((x) => (x.t === 'cols' ? x.cols.flat() : [x]))
test('目盛りは、きりのよい数で 1〜6 本。変化の表示は符号つき', () => {
  for (const [a, b] of [[2480, 2660], [0.8, 1.4], [11900, 12400], [100, 100.4], [3, 900]]) { const t = niceTicks(a, b); assert.ok(t.length >= 1 && t.length <= 6, `${a}-${b} ${t}`); assert.ok(t.every((v) => v >= a && v <= b + 1e-6)) }
  assert.deepEqual(niceTicks(5, 5), [5]); assert.equal(pctText(changeOf([100, 110])), '+10.0%'); assert.equal(pctText(changeOf([100, 95])), '−5.0%'); assert.equal(changeOf([5]), 0)
})
test('グラフの点は、枠の中に収まる（全部同じ値段でも）', () => { for (const p of [[5, 5, 5], [1, 100, 3], [7]]) { const s = scale(p, 360, 150); p.forEach((v, i) => { assert.ok(s.x(i) >= 0 && s.x(i) <= 360); assert.ok(s.y(v) >= 0 && s.y(v) <= 150) }) } })
test('株の一覧: 12 社とニュース。会社を押すと詳しい画面、戻ると一覧', () => {
  const { ui } = make(), l = ui.blocks('stock'); assert.equal(l.filter((b) => b.t === 'asset').length, COMPANIES.length); assert.ok(l.some((b) => b.t === 'item' && b.text.startsWith('【うわさ】パープルライト工業'))); assert.ok(l.some((b) => /架空/.test(b.text || '')))
  assert.equal(ui.act('pick:uv').top, true); const d = flat(ui.blocks('stock')); assert.ok(d.some((b) => b.t === 'chart')); ui.act('back'); assert.ok(ui.blocks('stock').some((b) => b.t === 'asset'))
})
test('買う・売る: 買えない数は押せない。結果の文が出て、戻ると消える', () => {
  const { ui, wallet } = make(5000); ui.act('pick:super'); const acts = () => flat(ui.blocks('stock')).filter((b) => b.t === 'row' && b.text).flatMap((b) => b.acts); assert.equal(acts().find((a) => a.id === 'm:buy.super.100').off, true); assert.equal(acts().find((a) => a.id === 'm:sell.super.max').off, true)
  ui.act('buy.super.1'); assert.equal(wallet.have('super'), 1); assert.ok(flat(ui.blocks('stock')).some((b) => /1 株 買った/.test(b.text || ''))); ui.act('sell.super.max'); assert.equal(wallet.have('super'), 0); ui.act('back'); ui.act('pick:super'); assert.ok(!flat(ui.blocks('stock')).some((b) => /売った/.test(b.text || ''))); ui.act('buy.super.abc'); ui.act('buy.zzz.1'); assert.equal(wallet.total(), 0)
})
test('お金の一覧: 通貨 4 つと町の品物。その町にいない時は買えない', () => { const { ui, wallet } = make(); wallet.give('usd', 999); const l = ui.blocks('money'); assert.equal(l.filter((b) => b.t === 'asset').length, CURRENCIES.length); const g = l.filter((b) => b.t === 'item'); assert.equal(g.length, GOODS.length); assert.ok(g.every((b) => b.acts[0].off)); assert.equal(ui.act('good.arms').close, true) })
test('倒した敵の種類・ユーロのお礼', () => { assert.ok(isBoss('boss') && isBoss('adm_head') && isBoss('lynel') && !isBoss('walker') && !isBoss(null)); assert.ok(isBig('giant') && !isBig('runner')); assert.equal(killYen('lynel', 1), 300); assert.equal(eurOf({ yen: 1500 }), 5); assert.equal(eurOf({ yen: 9000 }), 30); assert.equal(eurOf({ yen: 1 }), 1) })
test('命令: ボタンの命令は全部、検証を通る。/money と /stock も同じ。変な入力は断る', async () => {
  for (const f of MONEY_FEATURES) assert.equal(validate({ nr: 'admin', ...f.msg }).ok, true, f.id)
  const sent = [], ctx = { tier: 'creator', exec: (x) => { const v = validate({ nr: 'admin', ...x }); if (!v.ok) throw new Error(v.why); sent.push(v.cmd); return 'ok' }, online: () => null, near: () => [] }
  for (const t of ['/money ドル 1000', '/money nc 5', '/money 金 3', '/stock up', '/stock reset']) await runLine(t, ctx)
  assert.deepEqual(sent, [{ type: 'money', cur: 'usd', n: 1000 }, { type: 'money', cur: 'nc', n: 5 }, { type: 'money', cur: 'gold', n: 3 }, { type: 'market', op: 'up' }, { type: 'market', op: 'reset' }])
  for (const t of ['/money', '/money ドル', '/money 石 5', '/money ドル -5', '/money ドル 1.5', '/money ドル 9999999', '/money constructor 5', '/stock', '/stock 1', '/stock up up']) await runLine(t, ctx); assert.equal(sent.length, 5)
  for (const x of [{ cmd: 'money', cur: 'super', n: 5 }, { cmd: 'money', cur: 'usd' }, { cmd: 'money', cur: 'usd', n: 'x' }, { cmd: 'market' }, { cmd: 'market', op: 'constructor' }]) assert.equal(validate({ nr: 'admin', ...x }).ok, false)
})
