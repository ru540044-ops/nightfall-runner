import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMode, canDismember, chance, decide, partGroup, effects } from '../addons/dismember-logic.js';
import { bindable, bindSeconds, createBind, hitGauge, tickBind, outcome, reward, ropeCount, addRope, useRope, ROPE_PRICE, ROPE_CAP, nearestBindable } from '../addons/rope-logic.js';

const zed = (o = {}) => ({ type: 'walker', hp: 5, full: 10, dead: false, gone: false, phase: 0.5, ...o });

test('欠損表現の設定: 未知の値は「標準」', () => {
  assert.equal(normalizeMode('soft'), 'soft'); assert.equal(normalizeMode('off'), 'off'); assert.equal(normalizeMode('normal'), 'normal');
  assert.equal(normalizeMode('xx'), 'normal'); assert.equal(normalizeMode(null), 'normal');
});
test('欠損の対象: 感染者だけ。ボス級・自爆型・もう取れた部位は対象外', () => {
  assert.ok(canDismember(zed()));
  for (const type of ['giant', 'king', 'lynel', 'hunter', 'exploder', 'bloater']) assert.ok(!canDismember(zed({ type })), type);
  assert.ok(!canDismember(zed({ boss: true }))); assert.ok(!canDismember(zed({ dead: true }))); assert.ok(!canDismember(zed({ gone: true })));
  assert.ok(!canDismember(null)); assert.ok(!canDismember(zed({ bound: true })), '縛られている間は取れない');
  assert.ok(!canDismember(zed({ type: 'npc' })), '住民などは対象にしない（敵の表にない種類）');
});
test('欠損の確率: 強く殴るほど上がり、頭の一撃（クリティカル）で上がり、上限は 6 割', () => {
  assert.ok(chance({ ratio: 0.05 }) < chance({ ratio: 0.3 }));
  assert.ok(chance({ ratio: 0.3 }) < chance({ ratio: 0.6 }));
  assert.ok(chance({ ratio: 0.3, crit: true }) > chance({ ratio: 0.3 }));
  assert.ok(chance({ ratio: 5, crit: true }) <= 0.6 + 1e-9); assert.equal(chance({ ratio: 5, crit: true }), 0.6);
  assert.ok(chance({ ratio: 0.3, kind: 'gun' }) < chance({ ratio: 0.3, kind: 'melee' }), '飛び道具は少し低い');
  assert.ok(chance({ ratio: 0 }) >= 0 && chance({ ratio: -1 }) >= 0, 'マイナスでも 0 以上');
});
test('欠損の判定: 標準なら外れる / 控えめなら怯むだけ / オフなら何も起きない', () => {
  const a = zed(), hit = { dmg: 5, crit: false, kind: 'melee', mode: 'normal' };
  const sure = () => 0, never = () => 0.999;
  assert.equal(decide({ agent: a, ...hit, rng: never }), null);
  const d = decide({ agent: a, ...hit, rng: sure }); assert.ok(d && !d.flinch && ['head', 'arm'].includes(d.part)); assert.ok([1, 2, 4].includes(d.group));
  const s = decide({ agent: a, ...hit, mode: 'soft', rng: sure }); assert.ok(s && s.flinch && s.group === null);
  assert.equal(decide({ agent: a, ...hit, mode: 'off', rng: sure }), null);
});
test('欠損の判定: 倒した一撃・対象外・もう取れた部位は選ばない', () => {
  const sure = () => 0, hit = { dmg: 5, crit: false, kind: 'melee', mode: 'normal', rng: sure };
  assert.equal(decide({ agent: zed({ hp: 0 }), ...hit }), null, '倒した一撃は元の倒れ方に任せる');
  assert.equal(decide({ agent: zed({ type: 'giant' }), ...hit }), null);
  assert.equal(decide({ agent: zed({ lost: { 1: true } }), ...hit, crit: true, rng: sure }).part, 'arm', '頭が取れていたら腕');
  assert.equal(decide({ agent: zed({ lost: { 2: true, 4: true } }), ...hit, crit: true, rng: sure }).part, 'head', '腕が取れていたら頭');
  assert.equal(decide({ agent: zed({ lost: { 1: true, 2: true, 4: true } }), ...hit }), null, '全部取れた');
});
test('クリティカルは頭、そうでなければ腕が多い', () => {
  let heads = 0, arms = 0;
  for (let i = 0; i < 200; i++) { const k = (i % 100) / 100, seq = [() => 0, () => k]; let n = 0; const rng = () => seq[n++ % 2]();
    const d = decide({ agent: zed(), dmg: 6, crit: true, kind: 'melee', mode: 'normal', rng }); if (d && d.part === 'head') heads++; else if (d) arms++; }
  assert.ok(heads > arms * 2, `crit heads=${heads} arms=${arms}`);
  heads = arms = 0;
  for (let i = 0; i < 200; i++) { const k = (i % 100) / 100, seq = [() => 0, () => k]; let n = 0; const rng = () => seq[n++ % 2]();
    const d = decide({ agent: zed(), dmg: 6, crit: false, kind: 'melee', mode: 'normal', rng }); if (d && d.part === 'head') heads++; else if (d) arms++; }
  assert.ok(arms > heads, `normal heads=${heads} arms=${arms}`);
});
test('部位の番号: 元ゲームの「取れる腕」の偶奇に合わせる', () => {
  assert.equal(partGroup('head', 0.3), 1); assert.equal(partGroup('arm', 0.3), 2); assert.equal(partGroup('arm', 1.5), 4); assert.equal(partGroup('arm', 2.5), 2);
});
test('欠損の影響: 腕がなければ攻撃が弱く、頭がなければ倒れる', () => {
  assert.deepEqual(effects(undefined), { dmgMul: 1, dies: false });
  assert.deepEqual(effects({ 2: true }), { dmgMul: 0.6, dies: false });
  assert.deepEqual(effects({ 1: true }), { dmgMul: 1, dies: true });
});

test('縄: 縛れるのは生きている感染者だけ。ボス級と、すでに縛った敵は縛れない', () => {
  assert.ok(bindable(zed()));
  for (const type of ['giant', 'king', 'lynel', 'hunter']) assert.ok(!bindable(zed({ type })), type);
  assert.ok(!bindable(zed({ boss: true }))); assert.ok(!bindable(zed({ dead: true }))); assert.ok(!bindable(zed({ bound: true }))); assert.ok(!bindable(null));
});
test('縛る時間: 敵ごとに決まり、上限と下限がある', () => {
  for (const t of ['walker', 'runner', 'crawler', 'ripper', 'armored', 'screamer', 'leaper', 'spitter', 'shadow', '??']) { const s = bindSeconds(t); assert.ok(s >= 5 && s <= 14, `${t} ${s}`); }
  assert.ok(bindSeconds('runner') < bindSeconds('walker'), '速い敵は短い');
});
test('吐かせるゲージ: 殴るほど進み、電撃と炎は効きが良く、満タンで完了', () => {
  const b = createBind(zed({ full: 10 }), 0);
  assert.equal(b.gauge, 0); assert.ok(b.left > 0);
  const g1 = hitGauge(b, { dmg: 3, kind: 'melee' }); assert.ok(g1.gauge > 0 && !g1.done);
  const b2 = createBind(zed({ full: 10 }), 0), b3 = createBind(zed({ full: 10 }), 0);
  hitGauge(b2, { dmg: 3, kind: 'melee' }); hitGauge(b3, { dmg: 3, kind: 'melee', zap: true });
  assert.ok(b3.gauge > b2.gauge, '電撃は進みが速い');
  let n = 0, r; const b4 = createBind(zed({ full: 10 }), 0); do { r = hitGauge(b4, { dmg: 4, kind: 'melee' }); n++; } while (!r.done && n < 50);
  assert.ok(r.done && n >= 3 && n <= 12, `回数 ${n}`); assert.equal(b4.gauge, 100);
  assert.ok(hitGauge(createBind(zed({ full: 1000 }), 0), { dmg: 0.1, kind: 'melee' }).gauge >= 3, '小さな一撃でも少しは進む');
});
test('縄が切れる: 時間が尽きると snap、それまでは ok', () => {
  const b = createBind(zed(), 0); assert.equal(tickBind(b, 1), 'ok');
  assert.equal(tickBind(b, 100), 'snap'); assert.ok(b.left <= 0);
});
test('吐かせたあとの敵: 半々くらいで倒れるか、縄が切れて暴れる', () => {
  assert.equal(outcome(() => 0), 'die'); assert.equal(outcome(() => 0.999), 'rage');
});
test('報酬: ネジと経験値はレベルとともに増える。ヒントの文面もつく', () => {
  const lo = reward(() => 0.5, 1), hi = reward(() => 0.5, 40);
  assert.ok(lo.screws > 0 && hi.screws > lo.screws); assert.ok(hi.exp >= lo.exp);
  assert.ok(typeof lo.hint === 'string' && lo.hint.length > 0);
  for (const r of [() => 0, () => 0.999]) { const x = reward(r, 10); assert.ok(Number.isInteger(x.screws) && x.screws > 0); }
});
test('縄の持ち数: 保存・加算・使う・上限', () => {
  const mem = new Map(), st = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.equal(ropeCount(st), 0); assert.equal(useRope(st), false);
  assert.equal(addRope(st, 3), 3); assert.equal(ropeCount(st), 3); assert.equal(useRope(st), true); assert.equal(ropeCount(st), 2);
  assert.equal(addRope(st, 999), ROPE_CAP); assert.ok(ROPE_PRICE > 0);
  mem.set('nr-rope', 'abc'); assert.equal(ropeCount(st), 0, '壊れた値は 0');
  mem.set('nr-rope', '-5'); assert.equal(ropeCount(st), 0);
});
test('一番近い縛れる敵: 距離と正面の向きで選ぶ', () => {
  const p = { x: 0, z: 0, y: 0 }, mk = (x, z, o = {}) => zed({ p: { x, y: 0, z }, ...o });
  const list = [mk(0, -2), mk(0, -1.2), mk(0, 5), mk(0, 1, { type: 'giant' }), mk(0, -0.8, { dead: true })];
  const yaw = 0;    // 元ゲームの正面は (-sin(yaw), -cos(yaw)) = -z 方向
  assert.equal(nearestBindable(list, p, yaw, 3), list[1]);
  assert.equal(nearestBindable(list, p, Math.PI, 3), null, '背後は届かない');
  assert.equal(nearestBindable([], p, 0, 3), null);
});
