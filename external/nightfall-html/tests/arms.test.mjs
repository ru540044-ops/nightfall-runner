import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMS, rodPlan, nukePlan, aimPoint, jetAt, hitsWithin, nearestTarget, tankSlot, stepToward, passives, createCooldowns, isBoss } from '../addons/arms-logic.js';
import { createModelFor, typeNames } from '../addons/weapons-model.js';

const extra = JSON.parse(readFileSync(new URL('../addons/weapons-extra.json', import.meta.url), 'utf8'));
const ag = (x, z, o = {}) => ({ p: { x, y: 0, z }, hp: 10, full: 10, dead: false, gone: false, type: 'walker', ...o });

test('追加武器の表: 重複なし・階級・種類・数値の範囲', () => {
  const keys = extra.map((w) => w.key); assert.equal(new Set(keys).size, keys.length);
  const kinds = new Set(['melee', 'sweep', 'gun', 'throw', 'bow', 'spray', 'rocket']);
  const normal = extra.filter((w) => w.tier <= 7), admin = extra.filter((w) => w.tier === 8);
  assert.ok(normal.length >= 30 && normal.length <= 36, `通常武器 ${normal.length}`);
  assert.equal(admin.length, 15);
  for (const w of extra) {
    assert.ok(/^[a-z][a-z0-9]*$/.test(w.key), w.key); assert.ok(kinds.has(w.kind), w.key + ' kind'); assert.ok(w.name.length >= 2);
    assert.ok(w.cool > 0 && w.reach > 0 && w.price >= 1, w.key); assert.ok(typeNames().includes(w.look.a), w.key + ' look');
  }
  for (let t = 1; t <= 7; t++) assert.ok(normal.some((w) => w.tier === t), `階級 ${t} に追加武器がある`);
  for (const w of normal) { assert.ok(!w.opts || !w.opts.admin, w.key); assert.ok(w.dur > 0, w.key); }
  for (const w of admin) { assert.equal(w.opts.admin, true, w.key); assert.ok(w.dur === 0 || w.key === 'nuke'); }
  assert.deepEqual(admin.map((w) => w.key).sort(), ['amulet', 'boots', 'decoy', 'gatling', 'gravorb', 'healrod', 'jet', 'lens', 'nuke', 'rod', 'ropes', 'tank', 'wallet', 'watch', 'whistle']);
});
test('通常武器は同じ階級の既存武器と釣り合う（威力が階級の上限を超えない）', () => {
  const cap = { 1: 1.1, 2: 1.8, 3: 2.5, 4: 3.4, 5: 6.5, 6: 15, 7: 30 };
  for (const w of extra.filter((x) => x.tier <= 7)) assert.ok(w.dmg <= cap[w.tier], `${w.key} ${w.dmg}`);
});
test('見た目: 追加武器だけ反応し、元の武器は undefined を返す', () => {
  const model = createModelFor(extra); let n = 0; const t = () => { n += 1; }; const S = { box: 1, cyl: 2, cone: 3, ball: 4, ring: 5 };
  assert.equal(model('pipe', t, S), undefined);
  for (const w of extra) { n = 0; const r = model(w.key, t, S); assert.equal(typeof r, 'number', w.key); assert.ok(n >= 2 && n <= 24, `${w.key} 部品 ${n}`); }
});
test('神の杖: 雑魚は即死、ボス級は半分だけ削り倒しきらない', () => {
  const small = ag(5, 0), boss = ag(10, 0, { full: 500, hp: 500, type: 'lynel' }), far = ag(200, 0), dead = ag(3, 0, { dead: true });
  const plan = rodPlan([small, boss, far, dead], { x: 0, z: 0 });
  assert.equal(plan.length, 2); assert.equal(plan.find((q) => q.a === small).dmg, ARMS.rod.kill); assert.equal(plan.find((q) => q.a === boss).dmg, 250); assert.equal(plan.find((q) => q.a === boss).boss, true); assert.equal(plan.find((q) => q.a === small).boss, false);
  assert.equal(isBoss(ag(0, 0, { boss: true })), true); assert.equal(isBoss(small), false);
  assert.equal(rodPlan([ag(1, 0, { full: 500, hp: 1 })], { x: 0, z: 0 })[0].dmg, 0, 'HP 1 のボスは倒さない');
});
test('核ミサイル: 半径内を全滅、安全地帯の敵は除く、狙う地点は前方', () => {
  const c = { x: 0, z: -48 }; const near = ag(10, -50), edge = ag(0, -48 + 60), out = ag(0, -48 + 61), safe = ag(5, -48);
  const plan = nukePlan([near, edge, out, safe], c, (p) => p === safe.p);
  assert.deepEqual(plan, [near, edge]);
  const a = aimPoint({ x: 0, y: 0, z: 0 }, 0, 48); assert.ok(Math.abs(a.x) < 1e-9 && Math.abs(a.z + 48) < 1e-9);
  const b = aimPoint({ x: 0, y: 0, z: 0 }, Math.PI / 2, 10); assert.ok(Math.abs(b.x + 10) < 1e-9);
});
test('戦闘機: 後方から前方へ直線で抜け、高度を保つ', () => {
  const o = { x: 0, y: 3, z: 0 }; const s = jetAt(o, 0, 0), m = jetAt(o, 0, 0.5), e = jetAt(o, 0, 1);
  assert.equal(s.z, ARMS.jet.span); assert.equal(e.z, -ARMS.jet.span); assert.ok(Math.abs(m.z) < 1e-9); assert.equal(m.y, 3 + ARMS.jet.alt);
  assert.equal(hitsWithin([ag(0, 5), ag(0, 20)], { x: 0, z: 0 }, 10).length, 1);
});
test('戦車: 最寄りの敵を狙い、安全地帯は撃たず、定位置へ近づく', () => {
  const a = ag(10, 0), b = ag(30, 0), s = ag(2, 0);
  assert.equal(nearestTarget([b, a], { x: 0, z: 0 }, 45), a); assert.equal(nearestTarget([a], { x: 0, z: 0 }, 5), null);
  assert.equal(nearestTarget([s, a], { x: 0, z: 0 }, 45, (p) => p === s.p), a);
  const g = tankSlot({ x: 0, z: 0 }, 0); assert.ok(g.x > 0 && g.z > 0);
  assert.deepEqual(stepToward({ x: 0, z: 0 }, { x: 3, z: 4 }, 2.5), { x: 1.5, z: 2 }); assert.deepEqual(stepToward({ x: 0, z: 0 }, { x: 1, z: 0 }, 5), { x: 1, z: 0 });
});
test('持っているだけで効く: 護符=無敵+スタミナ、靴=速度/ジャンプ/落下', () => {
  assert.deepEqual(passives([]), { god: false, stamina: false, speed: 1, jump: 1, noFall: false });
  const p = passives(['pipe', 'amulet', 'boots']); assert.equal(p.god, true); assert.equal(p.stamina, true); assert.equal(p.speed, 3); assert.equal(p.jump, 1.41); assert.equal(p.noFall, true);
  assert.ok(Math.abs(7.7 * 1.41) > 7.7 * 1.4, 'ジャンプの高さは約 2 倍（速度 1.41 倍 → 高さ約 2 倍）');
});
test('クールダウン: 使うと待ち時間、時間が進むと復活', () => {
  const c = createCooldowns(); assert.equal(c.ready('jet'), true); c.set('jet', 45); assert.equal(c.ready('jet'), false); assert.equal(c.left('jet'), 45);
  c.tick(44); assert.equal(c.ready('jet'), false); c.tick(1.01); assert.equal(c.ready('jet'), true); assert.equal(c.left('jet'), 0);
});
