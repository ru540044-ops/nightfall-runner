import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodePerson, lookOf, pickNear, isFemale, inView } from '../addons/people-shape.js';

const data = JSON.parse(fs.readFileSync(new URL('../assets/people/people.json', import.meta.url)));
const NAMES = 'ケンジ ハルカ タケシ ミオ ゴロウ サクラ リュウ ナツミ ダイチ ユイ'.split(' '), ROLES = ['leader', 'merchant', 'doctor', 'smith', 'cook', 'guard', 'farmer', 'child', 'resident', 'grocer', '知らない役割'];

test('住人の形: 添字・重み・大きさが正しい', () => {
  assert.ok(Object.keys(data).length >= 8);
  for (const [k, e] of Object.entries(data)) {
    const d = decodePerson(e), n = d.pos.length / 3;
    assert.equal(n, e.n, k); assert.equal(d.uv.length, n * 2); assert.equal(d.nor.length, n * 3); assert.equal(d.w.length, n * 4); assert.equal(d.k.length, n * 2);
    assert.ok(d.near.length / 3 <= 3600 && d.far.length / 3 <= 620, `${k} が重い ${d.near.length / 3} / ${d.far.length / 3}`);
    for (const ix of [d.near, d.far]) assert.ok(Math.max(...ix) < n, k + ' の添字が範囲外');
    let lo = 9, hi = -9; for (let i = 1; i < d.pos.length; i += 3) { lo = Math.min(lo, d.pos[i]); hi = Math.max(hi, d.pos[i]); }
    assert.ok(lo > -0.08 && lo < 0.05, `${k} の足が地面に無い ${lo}`); assert.ok(hi > e.h - 0.06 && hi < e.h + 0.16, `${k} の背丈 ${hi}`);
    assert.ok([...d.pos, ...d.nor, ...d.uv].every(Number.isFinite)); assert.ok(e.mean.top > 0 && e.mean.hair > 0);
    // 手は体の横まで下りている（両手を広げたままになっていない）
    let wide = 0; for (let i = 0; i < d.pos.length; i += 3) wide = Math.max(wide, Math.abs(d.pos[i])); assert.ok(wide < e.h * 0.3, `${k} の腕が開いている ${wide}`);
  }
  assert.ok(JSON.stringify(data).length < 1.35e6, 'データが大きすぎる');
});
test('姿の決め方: 同じ人は同じ姿、名前と役割に合う', () => {
  for (const role of ROLES) for (const name of NAMES) for (const seed of [0, 5, 91, 1234]) {
    const p = { name, role, seed, scale: role === 'child' ? 0.66 : 1 }, a = lookOf(p, data);
    assert.deepEqual(a, lookOf({ ...p }, data)); assert.ok(data[a.kind], `${role} の姿が無い`); assert.equal(data[a.kind].sex, isFemale(name) ? 'f' : 'm', `${name} ${a.kind}`);
    assert.ok(a.scale > 0.9 && a.scale < 1.1); assert.equal(data[a.kind].h < 1.4, role === 'child'); for (const c of [a.top, a.bot, a.hair]) assert.ok(Number.isInteger(c) && c >= 0 && c <= 0xffffff);
  }
  assert.ok(new Set(Array.from({ length: 60 }, (_, i) => JSON.stringify(lookOf({ name: NAMES[i % 10], role: 'resident', seed: i * 37 }, data)))).size > 40, '見た目が似すぎ');
});
test('近い人だけ細かい形にする（人数の上限と、ちらつき防止）', () => {
  const l = Array.from({ length: 40 }, (_, i) => ({ d: i, near: false }));
  assert.deepEqual([...pickNear(l, { range: 14, max: 10 })], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(pickNear([{ d: 15, near: false }], { range: 14 }).size, 0); assert.equal(pickNear([{ d: 15, near: true }], { range: 14 }).size, 1); assert.equal(pickNear([{ d: 17, near: true }], { range: 14 }).size, 0);
});
test('画面の外の人は描かない', () => {
  assert.ok(inView(0, -30, 0, -1)); assert.ok(!inView(0, 30, 0, -1)); assert.ok(inView(0, 5, 0, -1), '近くは後ろでも描く（影）'); assert.ok(inView(20, -14, 0, -1)); assert.ok(!inView(40, -5, 0, -1)); assert.ok(inView(0, 30, 0.1, 0.1), '下を向いている時は全部');
});
