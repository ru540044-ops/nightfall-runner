import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS, CATEGORIES, COUNT } from '../addons/anim-data.js';
import { envelope, offsetAt, pickAnim, nextCombo, reachableIndexes } from '../addons/anim-pick.js';

test('攻撃アニメは 120 種: 8 区分 × 15 種', () => {
  assert.equal(COUNT, 120); assert.equal(ANIMS.length, 120); assert.equal(CATEGORIES.length, 8);
  for (const c of CATEGORIES) assert.equal(ANIMS.filter((a) => a.cat === c.id).length, 15, c.id);
});
test('120 種はすべて別物（名前も動きの数値も重ならない）', () => {
  assert.equal(new Set(ANIMS.map((a) => a.id)).size, 120);
  assert.equal(new Set(ANIMS.map((a) => a.name)).size, 120);
  assert.equal(new Set(ANIMS.map((a) => JSON.stringify([a.wind, a.hit, a.cam, a.react]))).size, 120);
});
test('数値は有限で、武器が画面から飛び出さない範囲に収まる', () => {
  for (const a of ANIMS) {
    for (const v of [...a.wind, ...a.hit, ...a.cam, a.react.stun, a.react.knock]) assert.ok(Number.isFinite(v), a.id);
    for (const v of a.wind.slice(0, 3).concat(a.hit.slice(0, 3))) assert.ok(Math.abs(v) <= 0.6, `${a.id} pos ${v}`);
    for (const v of a.wind.slice(3).concat(a.hit.slice(3))) assert.ok(Math.abs(v) <= 3.3, `${a.id} rot ${v}`);
    assert.ok(Math.abs(a.cam[0]) <= 2 && Math.abs(a.cam[1]) <= 2, a.id);
    assert.ok(a.react.stun >= 0.2 && a.react.stun <= 1.6 && a.react.knock >= 0.5 && a.react.knock <= 3, a.id);
  }
});
test('動きの重み: 待機（位相 1）と振り始め（0）はゼロ、一番強いのは振りの頂点', () => {
  for (const c of [0, 1, 0.51, 0.6]) { const e = envelope(c); assert.equal(e.wind, 0, `c=${c}`); assert.equal(e.hit, 0, `c=${c}`); }
  assert.equal(envelope(0).wind, 0);
  assert.ok(envelope(0.105).wind > 0.95, '構えの頂点');
  assert.ok(envelope(0.24).hit > 0.99, '当たりの頂点');
  assert.ok(envelope(0.4).hit < envelope(0.24).hit, '戻しで弱まる');
});
test('offsetAt: 待機ではゼロ、頂点では当たりのキーフレームそのもの', () => {
  const a = ANIMS[0];
  assert.deepEqual(offsetAt(a, 1).pos, [0, 0, 0]); assert.deepEqual(offsetAt(a, 1).rot, [0, 0, 0]); assert.equal(offsetAt(a, 1).cam, 0);
  const p = offsetAt(a, 0.24);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(p.pos[i] - a.hit[i]) < 1e-6);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(p.rot[i] - a.hit[3 + i]) < 1e-6);
});
test('選び方: 武器の種類と連続技の段で区分が決まる', () => {
  const r0 = () => 0, cat = (o, r = r0) => ANIMS[pickAnim(o, r)].cat;
  assert.equal(cat({ kind: 'gun', combo: 0, cool: 0.5 }), 'special');
  assert.equal(cat({ kind: 'throw', combo: 0, cool: 0.5 }), 'special');
  assert.equal(cat({ kind: 'bow', combo: 0, cool: 0.5 }), 'special');
  assert.equal(cat({ kind: 'sweep', combo: 0, cool: 0.6 }), 'spin');
  assert.equal(cat({ kind: 'melee', combo: 0, cool: 0.3 }), 'rapid');
  assert.equal(cat({ kind: 'melee', combo: 0, cool: 1.1 }), 'heavy');
  assert.equal(cat({ kind: 'melee', combo: 1, cool: 0.6 }), 'combo');
  assert.ok(['overhead', 'side', 'thrust'].includes(cat({ kind: 'melee', combo: 0, cool: 0.6 })));
  for (let s = 1; s <= 3; s++) { const i = pickAnim({ kind: 'melee', combo: s, cool: 0.6 }, r0); assert.equal(Math.floor((i - 60) / 5) % 3, s - 1, `段${s}`); }
});
test('選び方: どんな乱数でも 0〜119 に収まり、条件を変えれば 120 種すべてに届く', () => {
  const seen = reachableIndexes();
  assert.equal(seen.size, 120);
  for (const kind of ['melee', 'sweep', 'gun', 'throw', 'bow', 'spray', 'saw', 'rocket', '??', undefined]) for (const r of [() => 0, () => 0.999999, Math.random]) {
    const i = pickAnim({ kind, combo: 2, cool: 0.6 }, r); assert.ok(Number.isInteger(i) && i >= 0 && i < 120, `${kind}`);
  }
  assert.equal(ANIMS[pickAnim(null, () => 0)].cat, 'overhead', '入力がなくても落ちない');
});
test('連続技: 1.1 秒以内なら段が進み、3 段で最初に戻る。間が空けば 0 に戻る', () => {
  let s = { n: 0, t: -1e9 };
  s = nextCombo(s, 0); assert.equal(s.n, 0);
  s = nextCombo(s, 0.8); assert.equal(s.n, 1);
  s = nextCombo(s, 1.6); assert.equal(s.n, 2);
  s = nextCombo(s, 2.4); assert.equal(s.n, 3);
  s = nextCombo(s, 3.2); assert.equal(s.n, 0, '4 回目は最初に戻る');
  s = nextCombo(s, 3.9); assert.equal(s.n, 1);
  s = nextCombo(s, 6); assert.equal(s.n, 0, '間が空いた');
});
