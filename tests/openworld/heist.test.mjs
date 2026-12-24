// 強盗と盗難商: もうけ・取り上げ・逃げ切り・立ち入り禁止・買い値・場所
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPolice } from '../../openworld/src/life/police.js';
import { STOCK } from '../../openworld/src/play/goods.js';
import { CATS, FACE_DAYS, TOOLS, alarmIn, bagRoom, bankTake, carPrice, catOf, fenceAt, fenceOpen, freshHeist, hotCount, hotPrice, nightOf, placeKey, pocket, rateOf, seize, shutFor, shutText, tillTake, wantOf } from '../../openworld/src/play/heist-rules.js';
import { KIND_OF, isOpen } from '../../openworld/src/play/shops.js';
import { parse } from '../../openworld/src/core/save.js';
import { fill as full } from '../../openworld/src/play/wallet.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { LANDS } from '../../openworld/src/world/lands.js';

const fill = (o) => full(parse(JSON.stringify({ v: 1, ...o })));

test('もうけ: うまいほど多く、銀行 > 店。夜の金庫がいちばん大きい', () => {
  for (const r of [() => 0, () => 0.5, () => 0.999]) { assert.ok(tillTake('mart', 3, r) > tillTake('mart', 1, r)); assert.ok(bankTake(false, 4, r) > tillTake('grill', 3, r) * 2); assert.ok(bankTake(true, 5, r) > bankTake(false, 4, r) * 2); }
  assert.equal(bankTake(true, 2), 0); assert.ok(tillTake('知らない店', 3, () => 0) > 0); assert.ok(alarmIn(3, 3) > alarmIn(0, 3)); for (let i = 0; i < 200; i++) { const v = tillTake('mart', i % 4); assert.ok(v >= 5000 && v <= 42000 && v % 100 === 0); }
});
test('つかまると、盗んだお金と盗品だけが無くなる。逃げ切ると自分の物になる', () => {
  const s = fill({ v: 1, yen: 1000 }); s.heist.cash = 30000; s.heist.hot = { 'helvion-w1': 1 }; s.heist.mask = 1; assert.equal(pocket(s), 30000); assert.equal(s.yen, 31000); assert.equal(s.heist.cash, 0); assert.equal(hotCount(s.heist), 1);
  s.heist.cash = 5000; const t = seize(s.heist); assert.match(t, /お金/); assert.match(t, /1 点/); assert.equal(s.yen, 31000); assert.equal(s.heist.cash, 0); assert.equal(hotCount(s.heist), 0); assert.equal(s.heist.mask, 1); assert.equal(seize(s.heist), '');
});
test('前のセーブにも、強盗の欄が足される', () => { const a = fill({ v: 1, yen: 5 }), b = fill({ v: 1, yen: 5, heist: { mask: 1 } }); assert.deepEqual(a.heist, freshHeist()); assert.equal(b.heist.mask, 1); assert.equal(b.heist.cash, 0); assert.deepEqual(b.heist.hot, {}); assert.notEqual(fill({}).heist, fill({}).heist); assert.notEqual(fill({}).heist.hot, fill({}).heist.hot); });
test('顔を覚えられると 3 日、覆面なら次の日まで入れない', () => { const h = freshHeist(), k = placeKey('jp', 100, 200); assert.equal(shutText(h, k, 1), null); shutFor(h, k, 1, false); assert.match(shutText(h, k, FACE_DAYS), /顔/); assert.equal(shutText(h, k, 1 + FACE_DAYS), null); shutFor(h, k, 9, true); assert.match(shutText(h, k, 9), /今日/); assert.equal(shutText(h, k, 10), null); shutFor(h, 'x', 30, true); assert.deepEqual(Object.keys(h.shut), ['x']); });
test('盗難商: 夜だけ・毎晩場所が変わる・歩いて行ける所', () => {
  assert.ok(fenceOpen(20) && fenceOpen(2) && !fenceOpen(12) && !fenceOpen(6)); assert.equal(nightOf(5, 2), 4); assert.equal(nightOf(5, 21), 5);
  for (const make of Object.values(LANDS)) { const land = make(), set = new Set(); for (let n = 1; n < 12; n++) { const p = fenceAt(land, n), q = fenceAt(land, n), d = Math.hypot(p.x - land.start[0], p.z - land.start[2]); assert.deepEqual(p, q); assert.ok(d > 40 && d < 620, `${land.id} ${d}`); set.add(p.x + ',' + p.z); } assert.ok(set.size >= 5, land.id); }
});
test('買い値: 半分より安く始まり、取引で上がり、ほしい物は高い。普通に買うより得にはならない', () => {
  for (const id of Object.keys(STOCK)) { const c = catOf(id); assert.ok(CATS.includes(c)); for (let n = 1; n < 9; n++) { const a = hotPrice(id, 0, n), b = hotPrice(id, 40, n, 1.16); assert.ok(a > 0 && a < STOCK[id].yen * 0.5, id); assert.ok(b > a && b < STOCK[id].yen, id); } }
  const n = 3, w = wantOf(n); assert.ok(rateOf(0, w, n) > rateOf(0, CATS.find((c) => c !== w), n)); assert.ok(carPrice('sports', 0, 1) > carPrice('kei', 0, 1)); assert.ok(carPrice("sedan", 0, 1) > 20000 && carPrice('sports', 60, 1, 1.16) < 3_000_000); assert.equal(new Set(TOOLS.map((t) => t[0])).size, 4); assert.ok(bagRoom({ sack: 1 }) > bagRoom({}));
});
test('店の中にいる間は、手配が消えない。着替えると早く消える', () => {
  const land = LANDS.jp(), run = (o, sec, f) => { const p = createPolice(land, createSolids(() => 0), { rnd: () => 0.5, max: 0 }), me = { x: 0, y: 0, z: 0, v: 0, car: false, ...o }; p.report(2, 0.1); let at = -1; for (let i = 0; i < sec * 20; i++) { if (f && i === 60) f(p); if (p.step(0.05, me) === 'lost') { at = i / 20; break; } } return at; };
  assert.equal(run({ inside: true }, 60), -1); const a = run({}, 60), b = run({}, 60, (p) => p.fade(9)); assert.ok(a > 10 && b > 0 && b < a - 6, `${a} ${b}`);
});
test('銀行は両方の国にあって、昼だけ開く', () => { for (const l of ['jp', 'us']) assert.ok(KIND_OF[l].includes('bank'), l); assert.ok(isOpen('bank', 10) && !isOpen('bank', 20) && !isOpen('bank', 8)); });
