// 線路への転落と、電車の急停止の決まり
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LETHAL, bloodOf, dies } from '../../openworld/src/play/death-rules.js';
import { FALL, KILL_V, brakeAt, canPush, fallPose, inWay, pushable, speedAt } from '../../openworld/src/play/rail/accident-rules.js';
import { TALK } from '../../openworld/src/play/live-lines.js';
import { ACTS } from '../../openworld/src/play/stream-rules.js';
import { EDGE, RISE } from '../../openworld/src/world/real/platform.js';

const man = (o) => ({ kind: 'suit', down: 0, ...o });
test('子ども・友だち・いっしょの人・たおれた人は、押せない', () => { assert.ok(pushable(man())); for (const o of [{ kind: 'kid' }, { kind: 'kidG' }, { pal: 'a' }, { follow: {} }, { dead: 1 }, { fell: {} }, { down: 3 }]) assert.ok(!pushable(man(o)), JSON.stringify(o)); });
test('電車で死ぬのは、血の表現がオンで、大人だけ', () => { assert.ok(LETHAL.has('train')); assert.ok(dies(man(), 'train', true)); assert.ok(!dies(man(), 'train', false)); assert.ok(!dies(man({ kind: 'kid' }), 'train', true)); assert.ok(!dies(man({ pal: 'a' }), 'train', true)); assert.ok(bloodOf('train', 60) > bloodOf('car', 60)); });
test('血の表現がオフなら、どの速さでも、人の手前で止まる', () => { for (let v = 1; v <= 34; v++) assert.equal(speedAt(v, brakeAt(v, false) - 3), 0, `${v}`); });
test('オンの時: ゆっくりの電車は止まれる。速い電車は止まりきれない', () => { assert.equal(speedAt(6, brakeAt(6, true)), 0); assert.equal(speedAt(8, brakeAt(8, true)), 0); assert.ok(speedAt(12, brakeAt(12, true)) > KILL_V); assert.ok(speedAt(18, brakeAt(18, true)) > 9); });
test('押せるのは、ふちの近くに立つ人の、すぐ後ろにいる時だけ', () => { assert.ok(canPush(2.4, 1.5, 0)); assert.ok(!canPush(1.4, 1.5, 0)); assert.ok(!canPush(4, 1.5, 0)); assert.ok(!canPush(3.2, 2.6, 0)); assert.ok(!canPush(2.4, 1.5, 1.2)); });
test('落ちた人は、しばらくたおれて、自分で上がって来る', () => {
  const end = FALL.drop + FALL.lie + FALL.rise + FALL.walk + FALL.climb; let y = 0, seen = new Set(); for (let t = 0; t < end; t += 0.05) { const q = fallPose(t, 0.4, RISE); assert.ok(q && q.every((v) => typeof v === 'string' || Number.isFinite(v))); seen.add(q[2]); if (t > FALL.drop && t < FALL.drop + FALL.lie) { assert.equal(q[1], -RISE); assert.ok(inWay(q[0]), '線路の上'); } y = q[1]; } assert.ok(y > -0.15); assert.equal(fallPose(end + 0.01, 0.4, RISE), null); assert.deepEqual([...seen], ['fall', 'down', 'cower', 'walk']); assert.ok(!inWay(0.5) && !inWay(-EDGE * 2 - 0.35), 'ホームの上と、線路のわきは当たらない');
});
test('配信: 落ちた時・止まった時のコメントに、ふざけた文が無い', () => { for (const k of ['push', 'railstop']) { assert.ok(ACTS[k]); assert.ok(TALK[k].length > 5); for (const s of TALK[k]) assert.ok(!/[wｗ草笑]/.test(s), s); } });
