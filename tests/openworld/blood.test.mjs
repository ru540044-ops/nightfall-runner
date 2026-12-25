// 血と死ぬ決まり: だれが死ぬ・死なない・手配・片づけ・配信のチャット・設定
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BODIES, CAR_KILL, CRY, bloodOf, dies, edgeOf, goneBy, killHeat } from '../../openworld/src/play/death-rules.js';
import { ACTS, BAN_AT, freshLive, freshRun, moodOf, perform, tick } from '../../openworld/src/play/stream-rules.js';
import { commentOf } from '../../openworld/src/play/live-chat.js';
import { fresh, parse } from '../../openworld/src/core/save.js';
import { CLIPS, poseOf } from '../../openworld/src/people/motion.js';

const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
test('死ぬのは、銃・バットや木刀・車だけ。子ども・友だち・いっしょの人は死なない', () => {
  const p = { kind: 'suit' }; for (const by of ['gun', 'club', 'car']) { assert.ok(dies(p, by, true)); for (const q of [{ kind: 'kid' }, { kind: 'kidG' }, { kind: 'suit', pal: 'a1' }, { kind: 'suit', follow: {} }]) assert.ok(!dies(q, by, true), JSON.stringify(q)); assert.ok(!dies(p, by, false), '設定がオフ'); } assert.ok(!dies(p, 'fist', true)); assert.ok(!dies(p, 'なし', true));
});
test('手配・血の量・画面のふち・片づけ', () => {
  assert.equal(killHeat(1), 4); assert.equal(killHeat(2), 5); assert.ok(CAR_KILL * 3.6 >= 40); assert.ok(bloodOf('gun', 45) > bloodOf('fist', 12) * 3); assert.equal(bloodOf('x'), 0); for (const b of ['fist', 'club', 'car', 'gun']) for (const d of [5, 40, 300]) assert.ok(bloodOf(b, d) > 0 && bloodOf(b, d) <= 1);
  assert.equal(edgeOf(100, true), 0); assert.equal(edgeOf(10, false), 0); assert.ok(edgeOf(20, true) > edgeOf(50, true) && edgeOf(0, true) === 1); assert.ok(!goneBy(999, 5, true, 20), '見ている間は消えない'); assert.ok(!goneBy(20, 40, false, 2)); assert.ok(goneBy(BODIES.sec + 1, 5, false, 1)); assert.ok(goneBy(5, 40, false, BODIES.most + 1)); assert.ok(CRY.length >= 5);
});
test('配信: 死なせても止まらない。人が増え、投げ銭は止まり、チャットが「やばい」になる', () => {
  const L = { ...freshLive(), subs: 2000 }, R = freshRun(L), r = lcg(5); for (let t = 0; t < 60; t += 0.1) tick(L, R, 0.1, 20, r); const v = R.v; for (let i = 0; i < 6; i++) perform(L, R, 'kill'); assert.equal(R.kills, 6); assert.ok(L.heat < BAN_AT, '配信停止の線を、こえない'); let y = 0; for (let t = 0; t < 30; t += 0.1) y += tick(L, R, 0.1, 20, r); assert.ok(R.v > v * 1.8, `${v} → ${R.v}`); assert.equal(y, 0);
  let k = 0; for (let i = 0; i < 300; i++) if (moodOf(L, R, r) === 'kill') k++; assert.ok(k > 120, String(k)); assert.ok(Array.from({ length: 200 }, () => commentOf('kill', r).text).some((t) => t.includes('やばい'))); for (let t = 0; t < 90; t += 0.5) tick(L, R, 0.5, 20, r); assert.equal(R.rush, 0); assert.ok(ACTS.kill.heat > 0);
});
test('設定: はじめはオン。前のセーブにも足される', () => { assert.equal(fresh().set.blood, true); const old = fresh(); delete old.set.blood; old.set.first = true; const s = parse(JSON.stringify(old)); assert.equal(s.set.blood, true); assert.equal(s.set.first, true); const off = fresh(); off.set.blood = false; assert.equal(parse(JSON.stringify(off)).set.blood, false); });
test('うつぶせに倒れる動き・血の計算に、まん中でこわれる式が無い', () => { assert.ok(CLIPS.prone.once); for (const t of [0, 0.3, 0.9999]) assert.ok(poseOf('prone', t).every(Number.isFinite)); const s = readFileSync(new URL('../../openworld/src/render/blood.js', import.meta.url), 'utf8'); assert.ok(!/[^2.]atan\s*\(|normalize\s*\(|\bpow\s*\(/.test(s)); });
