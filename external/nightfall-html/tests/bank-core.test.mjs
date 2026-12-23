import test from 'node:test';
import assert from 'node:assert/strict';
import { createYen } from '../addons/yen-core.js';
import { BANK_KEY, CREW, BANK_DAY, DUE_DAYS, LOAN_FEE, INTEREST_MAX, LOAN_PER_LV, createBank } from '../addons/bank-core.js';

const mem = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, o });
const make = (o = {}) => { const storage = o.storage || mem(), yen = createYen(storage), log = []; if (o.yen) yen.set(o.yen); return { storage, yen, log, B: createBank({ storage, yen, lv: () => o.lv || 10, on: (e, v) => log.push([e, v]) }) }; };
const days = (B, n) => { for (let k = 0; k < n * 10; k++) B.tick(BANK_DAY / 10); };

test('預ける・引き出す: 合計は変わらない。足りない・おかしい数は断る', () => {
  const { B, yen, storage } = make({ yen: 50000 }); assert.equal(B.deposit(20000), 20000); assert.equal(yen.balance, 30000); assert.equal(B.balance, 20000); assert.equal(B.deposit('all'), 30000); assert.equal(yen.balance, 0); assert.equal(B.withdraw(15000), 15000); assert.equal(B.balance, 35000); assert.equal(yen.balance, 15000);
  for (const n of [0, -5, NaN, 'x', 1e12, 35001]) assert.equal(B.withdraw(n), 0, String(n)); for (const n of [0, -1, 15001, 'x']) assert.equal(B.deposit(n), 0); assert.equal(B.withdraw('all'), 35000); assert.equal(B.balance, 0); B.deposit(1000); assert.equal(make({ storage }).B.balance, 1000, '読み直しても残る');
});

test('利息: 1 日 0.2%。1 日 2,000 円まで', () => { const { B, log } = make({ yen: 100000 }); B.deposit('all'); days(B, 1); assert.equal(B.balance, 100200); assert.deepEqual(log.at(-1), ['interest', 200]); const c = make({ yen: 9e9 }); c.B.deposit('all'); days(c.B, 1); assert.equal(c.B.balance, 9e9 + INTEREST_MAX); });

test('死ぬと手持ちの 1 割だけ減る。預けた分は守られる', () => { const { B, yen } = make({ yen: 100000 }); B.deposit(60000); assert.equal(yen.loseOnDeath(), 4000); assert.equal(yen.balance, 36000); assert.equal(B.balance, 60000); });

test('借りる: Lv × 10,000 まで。手数料 5%。返すまで次は借りられない', () => {
  const { B, yen } = make({ lv: 5, yen: 1000 }); assert.equal(B.limit(), 5 * LOAN_PER_LV); assert.equal(B.borrow(50001), 0); assert.equal(B.borrow(20000), 20000); assert.equal(yen.balance, 21000); assert.equal(B.debt, 20000 * (1 + LOAN_FEE)); assert.equal(B.borrow(1000), 0); assert.equal(B.dueIn, DUE_DAYS);
  assert.equal(B.repay(1000), 1000); assert.equal(B.debt, 20000); B.deposit(5000); assert.equal(yen.balance, 15000); assert.equal(B.repay('all'), 20000, '手持ち、足りない分は預金から'); assert.equal(yen.balance, 0); assert.equal(B.balance, 0); assert.equal(B.debt, 0); assert.equal(B.borrow(100), 100, '返したらまた借りられる');
  const c = make({ lv: 1, yen: 100 }); c.B.borrow(10000); assert.equal(c.B.repay('all'), 10100, 'ある分だけ返す'); assert.equal(c.B.debt, 400); for (const n of [0, -1, 'x']) { assert.equal(c.B.repay(n), 0); assert.equal(c.B.borrow(n), 0); }
});

test('遅れ: 期限は 3 日。過ぎると 1 日 2% ずつ増え、借りた額の 1.5 倍で止まる', () => { const { B, log } = make({ lv: 10 }); B.borrow(100000); assert.equal(B.debt, 105000); days(B, 3); assert.equal(B.debt, 105000); assert.equal(B.dueIn, 0); assert.ok(log.some((q) => q[0] === 'due')); days(B, 1); assert.equal(B.debt, 107000); days(B, 60); assert.equal(B.debt, 150000); });

test('借金取り: 期限の次の日から来る。1 回だけ待ってくれる。倒すと次の日に 1 人増えて来る。返せば来ない', () => {
  const { B, yen } = make({ lv: 10 }); B.borrow(100000); days(B, 3); assert.equal(B.crew(), 0, '期限の日には来ない'); days(B, 1); assert.equal(B.crew(), CREW.min); assert.equal(B.wait(), true); assert.equal(B.crew(), 0); assert.equal(B.canWait, false); days(B, 1); assert.equal(B.crew(), 3); assert.equal(B.wait(), false, '2 回目は待たない');
  B.beaten(); assert.equal(B.crew(), 0); days(B, 1); assert.equal(B.crew(), 4); for (let k = 0; k < 6; k++) { B.beaten(); days(B, 1); } assert.equal(B.crew(), CREW.max); assert.ok(B.debt > 0, '倒しても借金は消えない');
  const y0 = yen.balance, d0 = B.debt, t = B.seize(); assert.ok(t > 0); assert.equal(yen.balance, y0 - t); assert.equal(B.debt, d0 - t); yen.set(0); assert.equal(B.seize(), 0, '手持ちが無ければ取れない'); yen.set(1e6); B.repay('all'); assert.equal(B.debt, 0); assert.equal(B.crew(), 0); B.borrow(1000); assert.equal(B.canWait, true); days(B, 4); assert.equal(B.crew(), CREW.min, '返し終わると、人数は元に戻る');
});

test('借金取りが引き上げる: 人数はそのままで、次の日に来る。命令で借金を作る・消す', () => {
  const { B } = make({ lv: 3 }); B.leave(); assert.equal(B.crew(), 0); assert.equal(B.owe(5000), 5000); assert.equal(B.crew(), CREW.min); B.leave(); assert.equal(B.crew(), 0); assert.equal(B.canWait, true); B.skip(1); assert.equal(B.crew(), CREW.min); B.beaten(); B.skip(1); assert.equal(B.crew(), CREW.min + 1); assert.equal(B.owe(0), 0); assert.equal(B.crew(), 0);
});

test('保存: 壊れた値でも始まる。記録は 20 件まで', () => {
  for (const v of ['', '{', 'null', '[]', '7', '{"bal":-5,"debt":"x","base":-1,"log":5}', '{"bal":1e99,"debt":1e99,"left":"x"}']) { const { B } = make({ storage: mem({ [BANK_KEY]: v }) }); assert.ok(Number.isSafeInteger(B.balance) && B.balance >= 0, v); assert.ok(Number.isSafeInteger(B.debt) && B.debt >= 0); assert.ok(B.crew() >= 0 && B.crew() <= CREW.max); B.tick(1); assert.ok(Array.isArray(B.log())); }
  const { B, storage } = make({ yen: 1000 }); for (let k = 0; k < 15; k++) { B.deposit(10); B.withdraw(10); } assert.equal(B.log().length, 20); assert.equal(B.income(500, '家賃'), 500); assert.deepEqual([B.log()[0].name, B.log()[0].n], ['家賃', 500]); const b2 = make({ storage, lv: 9 }).B; assert.equal(b2.balance, 500); b2.borrow(1000); days(b2, 4); assert.equal(make({ storage }).B.crew(), CREW.min, '開き直しても、借金取りは来る');
});
