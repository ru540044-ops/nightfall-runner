// 株: 値動き・売り買い・配当・ニュース・保存
import assert from 'node:assert/strict';
import test from 'node:test';
import { FEE, HIST, LIMIT, addNews, backOf, buy, costOf, dawn, freshBook, happen, mend, mostOf, moveOf, newMarket, payday, priceOf, revive, sell, shock, step, worthOf } from '../../openworld/src/market/core.js';
import { COMPANIES, NEWS } from '../../openworld/src/market/data.js';

const day = 288;
test('会社は 12 社。表とニュースがそろっている', () => { assert.equal(COMPANIES.length, 12); assert.equal(new Set(COMPANIES.map((c) => c.id)).size, 12); assert.equal(new Set(COMPANIES.map((c) => c.code)).size, 12); for (const c of COMPANIES) { assert.ok(c.base > 0 && c.fv > 0 && c.tags.length && (c.div || c.grow), c.id); for (const k of ['g', 'b']) { assert.equal(NEWS[c.id][k].length, 3); for (const t of NEWS[c.id][k]) assert.ok(t.length < 34, t); } } });
test('同じ種なら同じ動き。長く動かしても、つぶれず・ふくらみすぎない', () => {
  const a = newMarket(7), b = newMarket(7); for (let i = 0; i < 500; i++) { step(a); step(b); } assert.deepEqual(a.p, b.p); assert.notDeepEqual(newMarket(8).p, newMarket(9).p);
  for (const seed of [1, 2, 3]) { const s = newMarket(seed); for (let i = 0; i < day * 40; i++) step(s); for (const c of COMPANIES) { const p = priceOf(s, c.id); assert.ok(Number.isFinite(p) && p >= c.base * 0.1 && p <= c.base * 20.1, `${c.id} ${p}`); assert.ok(s.h[c.id].length === HIST && s.H[c.id].length === HIST); } }
});
test('買ってすぐ売ると、手数料のぶん損をする。お金と上限より多くは買えない', () => {
  const s = newMarket(3), b = freshBook(); let yen = 1_000_000; const y = buy(s, b, 'tsuki', 100, yen); assert.equal(y, costOf(s, 'tsuki', 100)); yen -= y; assert.deepEqual(b.own.tsuki, [100, y]); const r = sell(s, b, 'tsuki', 1000); assert.equal(r, backOf(s, 'tsuki', 100)); assert.ok(r < y && y - r < y * FEE * 2.2); assert.equal(b.own.tsuki, undefined); assert.ok(b.gain < 0);
  assert.equal(buy(s, b, 'orca', 5000, 1000), 0); assert.equal(buy(s, b, 'orca', -3, 1e9), 0); assert.equal(buy(s, b, 'なし', 3, 1e9), 0); assert.equal(sell(s, b, 'orca', 3), 0); const m = mostOf(s, 'orca', 1e12); assert.ok(m * priceOf(s, 'orca') <= LIMIT); assert.ok(buy(s, b, 'orca', m, 1e12) > 0); assert.equal(mostOf(s, 'orca', 1e12, m), 0); assert.equal(buy(s, b, 'orca', 1, 1e12), 0); assert.ok(worthOf(s, b) > LIMIT * 0.99);
});
test('良い確かなニュースは上がり、悪い出来事は下がる', () => {
  let up = 0, all = 0; for (let k = 0; k < 160; k++) { const s = newMarket(k + 50), c = COMPANIES[k % 12], p = priceOf(s, c.id), n = addNews(s, c); if (n.rumor) continue; for (let i = 0; i < 9; i++) step(s, true); all++; if (priceOf(s, c.id) > p === n.good) up++; } assert.ok(up / all > 0.9, `${up}/${all}`);
  const s = newMarket(4), p = priceOf(s, 'minato'), n = happen(s, 'bank', -0.5, '強盗'); assert.equal(n.id, 'minato'); assert.equal(s.news[0], n); for (let i = 0; i < 8; i++) step(s, true); const r = priceOf(s, 'minato') / p; assert.ok(r < 0.97 && r > 0.8, r); assert.equal(happen(s, 'なし', 1), null);
});
test('配当は持ち株だけ・今日の動きは朝から数える・急な上げ下げ', () => { const s = newMarket(5), b = freshBook(); assert.equal(payday(s, b), 0); buy(s, b, 'hoshi', 100, 1e9); buy(s, b, 'koma', 100, 1e9); const y = payday(s, b); assert.equal(y, Math.floor(priceOf(s, 'hoshi') * 100 * 0.004)); assert.equal(b.div, y); dawn(s); assert.equal(moveOf(s, 'hoshi'), 0); shock(s, 0.3, 'hoshi'); assert.ok(moveOf(s, 'hoshi') > 0.15); assert.equal(moveOf(s, 'koma'), 0); });
test('保存 → 戻す で同じ。こわれた保存は捨てる', () => {
  const s = newMarket(6); for (let i = 0; i < 100; i++) step(s); const r = revive(JSON.parse(JSON.stringify(s))); assert.deepEqual(r.p, s.p); assert.deepEqual(r.h, s.h); assert.deepEqual(r.news, s.news); step(s); step(r); assert.deepEqual(r.p, s.p); for (const d of [null, {}, { v: 1 }, { v: 1, t: -1, s: 3, p: {}, f: {} }, 'x']) assert.equal(revive(d), null);
  assert.deepEqual(mend(undefined), freshBook()); assert.deepEqual(mend({ own: { orca: [3, 50], bad: [1, 1], luna: [-1, 2], koma: 'x' }, gain: 5 }).own, { orca: [3, 50] }); assert.ok(JSON.stringify(s).length < 40000);
});
