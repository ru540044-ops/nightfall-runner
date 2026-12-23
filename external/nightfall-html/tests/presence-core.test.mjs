import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lookOf } from '../addons/people-shape.js';
import { smooth, visibleOthers, labelText, colorOf, nextDelay, TIER_COLOR, DEFAULT_COLOR, bodyOf, stride, BODY_KINDS, RANK_KINDS, BODY_TALL } from '../addons/presence-core.js';

test('なめらかな移動: 最初はその場に置く・少しずつ近づく・遠いと一気に合わせる・向きは回り込まない', () => {
  assert.deepEqual(smooth(null, { x: 1, y: 2, z: 3, yaw: 0.5 }, 0.016), { x: 1, y: 2, z: 3, yaw: 0.5 });
  const a = smooth({ x: 0, y: 0, z: 0, yaw: 0 }, { x: 10, y: 0, z: 0, yaw: 0 }, 0.1); assert.ok(a.x > 0 && a.x < 10);
  const far = smooth({ x: 0, y: 0, z: 0, yaw: 0 }, { x: 500, y: 0, z: 0, yaw: 0 }, 0.016); assert.equal(far.x, 500);
  const turn = smooth({ x: 0, y: 0, z: 0, yaw: 3.0 }, { x: 0, y: 0, z: 0, yaw: -3.0 }, 0.1); assert.ok(turn.yaw > 3.0, '近い側に回る');
});
test('表示する人: 近い順・上限・範囲外と壊れた値は除く', () => {
  const me = { x: 0, z: 0 }, list = [{ id: 'a', x: 50, z: 0 }, { id: 'b', x: 10, z: 0 }, { id: 'c', x: 900, z: 0 }, { id: 'd', x: NaN, z: 0 }, null, { id: 5, x: 1, z: 1 }];
  assert.deepEqual(visibleOthers(list, me).map((o) => o.id), ['b', 'a']); assert.equal(visibleOthers(Array.from({ length: 30 }, (_, i) => ({ id: 'p' + i, x: i, z: 0 })), me, 20).length, 20); assert.deepEqual(visibleOthers(null, me), []);
});
test('名札と色: 階級があれば【肩書き】付き、色も変わる。知らない階級は普通の人', () => {
  assert.equal(labelText({ name: 'たろう', tier: 'head' }), '【ヘッドadmin】たろう'); assert.equal(labelText({ name: 'たろう', tier: 'x' }), 'たろう');
  assert.equal(colorOf({ tier: 'petit' }), TIER_COLOR.petit); assert.equal(colorOf({ tier: null }), DEFAULT_COLOR);
});
test('送る間隔: 失敗が続くと延びる（10 秒まで）・隠れている間は 10 秒', () => {
  assert.equal(nextDelay(0, false), 2000); assert.ok(nextDelay(2, false) > 2000); assert.equal(nextDelay(99, false), 10000); assert.equal(nextDelay(0, true), 10000);
});
test('他の人の体: 同じ ID はいつも同じ姿・背の高さがそろう・階級を持つと暗い服', () => {
  const have = JSON.parse(readFileSync(new URL('../assets/people/people.json', import.meta.url))), kinds = new Set();
  for (let i = 0; i < 80; i++) { const a = bodyOf({ id: 'u' + i }, have), b = bodyOf({ id: 'u' + i, tier: 'full' }, have); kinds.add(a.kind); assert.deepEqual(a, bodyOf({ id: 'u' + i, name: 'x' }, have)); assert.ok(BODY_KINDS.includes(a.kind) && RANK_KINDS.includes(b.kind)); assert.ok(Math.abs(a.scale * have[a.kind].h - BODY_TALL) < 1e-9); assert.equal(b.wear.top, 0x23242b); assert.equal(lookOf({ ...a, role: 'resident', name: '' }, have).kind, a.kind); }
  assert.ok(kinds.size >= 5, '姿がいろいろ出る');
});
test('他の人の歩き: 動いた分だけ足が進む・止まると止まる・乗り物では歩かない・ワープで足が暴れない', () => {
  const E = { moving: false, phase: 0 }; stride(E, 0.1, 0, 0.05, false); assert.equal(E.moving, true); assert.ok(E.phase > 0); const p = E.phase; stride(E, 0, 0, 0.05, false); assert.equal(E.moving, false); assert.equal(E.phase, p);
  stride(E, 1, 0, 0.05, true); assert.equal(E.moving, false); stride(E, 60, 0, 0.05, false); assert.equal(E.moving, false);
});
