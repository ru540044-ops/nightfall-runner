import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, REPO, TUNE, createTimer, defineRepo, farAgent, lineOf, spotNear } from '../addons/debt-core.js';

test('種類: 走る敵を元にして、体力は多く、攻撃は弱い', () => { const Ne = { runner: { hp: 50, dmg: 20, speed: 1.45, loot: 'runner' }, walker: { hp: 60 } }; const r = defineRepo(Ne); assert.equal(Ne[REPO], r); assert.equal(r.hp, 80); assert.ok(r.dmg < 20 && r.speed < 1.45); assert.equal(Ne.runner.hp, 50, '元の敵は変えない'); });
test('来るまで: 期限を過ぎて、来てよい所にいる時だけ進む。帰った後は、しばらく来ない', () => {
  const t = createTimer(); for (let k = 0; k < 100; k++) assert.equal(t.step(1, 0, true), false); for (let k = 0; k < 100; k++) assert.equal(t.step(1, 3, false), false, '安全な所では来ない');
  let n = 0; while (!t.step(1, 3, true)) n++; assert.ok(n + 1 === TUNE.first, String(n)); t.retry(); n = 0; while (!t.step(1, 3, true)) n++; assert.equal(n + 1, TUNE.again); t.reset(); assert.equal(t.left, TUNE.first);
});
test('枠: いちばん遠い、何もしていない敵だけを借りる', () => {
  const a = (x, o = {}) => ({ roam: 0, type: 'walker', p: { x, z: 0 }, ...o }), l = [a(10), a(50), a(90, { hunt: true }), a(91, { ruin: 'dorm' }), a(92, { dead: true }), a(93, { type: 'adm_head' }), a(94, { type: REPO }), a(95, { boss: true }), a(96, { roam: null }), a(97, { type: 'lynel' })]; assert.equal(farAgent(l, { x: 0, z: 0 }), l[1]); assert.equal(farAgent([], { x: 0, z: 0 }), null); assert.equal(farAgent(null, { x: 0, z: 0 }), null);
});
test('現れる所: 20〜34 m。壁の中・安全な所には出ない。屋上では同じ高さの屋根の上', () => {
  const p = { x: 0, y: -17.9, z: 0 }, q = spotNear(p, { solids: [], solid: (x) => x > 0, safe: (x, y, z) => z > 0 }), d = Math.hypot(q.x, q.z); assert.ok(q.x <= 0 && q.z <= 0 && q.y === -18 && d >= TUNE.minR && d <= TUNE.maxR); assert.equal(spotNear(p, { solids: [], solid: () => true, safe: () => false }), null);
  const roof = [{ x: 10, X: 40, z: -40, Z: 40, Y: 6 }], r = spotNear({ x: 0, y: 6, z: 0 }, { solids: roof, solid: () => false, safe: () => false }); assert.ok(r && r.x > 10 && r.y === 6); assert.equal(spotNear({ x: 0, y: 6, z: 0 }, { solids: [], solid: () => false, safe: () => false }), null);
});
test('台詞: 人数が増えると変わる', () => { assert.ok(LINES.first.includes(lineOf(3))); assert.ok(LINES.again.includes(lineOf(4))); assert.ok(LINES.first.includes(lineOf(3, () => 1))); });
