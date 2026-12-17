import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../addons/rank-drops.js';
import * as D from '../addons/difficulty.js';
import * as T from '../addons/travel.js';
import { createTrash } from '../addons/auto-trash.js';

// 元のドロップ表（バイター系と大型）
const WALKER = { 1: 0.4, 2: 0.35, 3: 0.2, 4: 0.05 };
const BLOAT = { 4: 0.3, 5: 0.34, 6: 0.3, 7: 0.06 };
const lcg = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

function dist(tiers, rank, n = 200000) {
  const rand = lcg(rank * 7919 + 1), c = Array(8).fill(0);
  for (let i = 0; i < n; i++) c[R.pick(tiers, rank, rand)]++;
  return c.map((v) => v / n);
}

test('Lv1: 段階 3 以上は出ない（最強も出ない）', () => {
  for (const t of [WALKER, BLOAT]) { const c = dist(t, 1); for (let k = 3; k <= 7; k++) assert.equal(c[k], 0, `tier ${k}`); }
});
test('Lv2 は 2 まで、Lv3〜4 は 3 まで', () => {
  const c2 = dist(WALKER, 2), c4 = dist(WALKER, 4);
  assert.equal(c2[3], 0); assert.ok(c4[3] > 0); assert.equal(c4[4], 0); assert.equal(c4[5], 0);
});
test('Lv4 までは ちょい強い・強い・最強は 0%', () => {
  for (const r of [1, 2, 3, 4]) assert.deepEqual([5, 6, 7].map((k) => R.extraChance(k, r)), [0, 0, 0]);
});
test('Lv5 で ちょい強い・強い が各 0.1%、Lv が上がると少しずつ増え上限 2%', () => {
  assert.equal(R.extraChance(5, 5), 0.001); assert.equal(R.extraChance(6, 5), 0.001);
  assert.ok(R.extraChance(5, 6) > R.extraChance(5, 5));
  assert.equal(R.extraChance(5, 50), 0.02);
  const c = dist(WALKER, 5, 2000000);
  assert.ok(Math.abs(c[5] - 0.001) < 0.0004 && Math.abs(c[6] - 0.001) < 0.0004, `実測 ${c[5]} / ${c[6]}`);
});
test('最強は Lv10 から 0.05%、上限 1%', () => {
  assert.equal(R.extraChance(7, 9), 0); assert.equal(R.extraChance(7, 10), 0.0005);
  assert.equal(R.extraChance(7, 99), 0.01);
});
test('大型の表（4〜7 段階）も Lv1 では 2 に丸められる', () => {
  const c = dist(BLOAT, 1); assert.ok(c[2] > 0.999);
});
test('落下率: 武器が出にくくなる（バイター 55% → 15%）', () => {
  assert.ok(Math.abs(R.chance('walker', 0.55) - 0.15) < 1e-9);
  assert.ok(Math.abs(R.chance('runner', 0.6) - 0.2) < 1e-9);
  assert.ok(R.chance('bloater', 1) === 0.5 && R.chance('ripper', 0.9) === 0.45);
  assert.ok(R.MAT < 0.65 && R.BANDAGE < 0.14);
});
test('宝箱の段階にも制限（Lv1 では 7 は 2 に、Lv5 では 6 が稀に残る）', () => {
  assert.equal(R.gate(7, 1, () => 0), 2);
  assert.equal(R.gate(6, 1, () => 0), 2);
  assert.equal(R.gate(6, 5, () => 0), 6, '確率に当たれば残る');
  assert.equal(R.gate(6, 5, () => 0.99), 4);
  assert.equal(R.gate(2, 1), 2);
});
test('ランクは setRank で切り替わる', () => {
  R.setRank(() => 7); assert.equal(R.rank(), 7); R.setRank(() => 0); assert.equal(R.rank(), 1);
});

test('難易度: 体力×2・攻撃×1.4、二重適用しない、数 ×1.3', () => {
  const t = { walker: { hp: 3, dmg: 25 }, exploder: { hp: 2, dmg: 0 } };
  D.apply(t); D.apply(t);
  assert.equal(t.walker.hp, 6); assert.equal(t.walker.dmg, 35); assert.equal(t.exploder.dmg, 0);
  assert.equal(D.count(10), 13); assert.equal(D.count(3), 4);
});

test('ワープ: ネジ・夜・追跡中・クールダウン', () => {
  const base = { dist: 200, balance: 1000, night: false, chased: false, last: 0, now: 10 * 60 * 1000 };
  assert.equal(T.check(base).ok, true); assert.equal(T.check(base).cost, 50);
  assert.equal(T.cost(10), 30, '最低 30');
  assert.equal(T.check({ ...base, night: true }).ok, false);
  assert.equal(T.check({ ...base, chased: true }).ok, false);
  assert.equal(T.check({ ...base, balance: 20 }).ok, false);
  assert.equal(T.check({ ...base, last: base.now - 1000 }).ok, false);
  assert.equal(T.check({ ...base, last: base.now - T.COOLDOWN_MS - 1 }).ok, true);
});

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
test('自動ゴミ箱: ON の段階だけ捨てる・OFF は拾う・保存して復元', () => {
  const TIERS = ['弱い', 'ちょい弱い', 'ちょい普通', '普通', 'ちょい強い', '強い', '最強'], COLORS = Array(7).fill('#fff');
  const storage = mem(); let t = createTrash({ TIERS, COLORS, storage });
  assert.equal(t.trash('weapon', 1), false, '既定は全 OFF');
  t.toggle('w1'); t.toggle('m2');
  assert.equal(t.trash('weapon', 1), true); assert.equal(t.trash('weapon', 2), false);
  assert.equal(t.trash('mat', 2), true); assert.equal(t.trash('mat', 1), false, '武器と素材は別');
  t = createTrash({ TIERS, COLORS, storage });
  assert.equal(t.trash('weapon', 1), true, '再読み込みで復元');
  t.toggle('w1'); assert.equal(t.trash('weapon', 1), false, 'もう一度で OFF');
  assert.ok(t.menu().includes('data-act="trash:w1"') && t.menu().includes('data-act="trash:m7"'));
  t.toggle('x9'); t.toggle('w0'); // 不正入力で壊れない
  assert.equal(createTrash({ TIERS, COLORS, storage: { getItem: () => '{broken', setItem() {} } }).trash('weapon', 3), false, '壊れた保存値でも落ちない');
});
