import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveEnding, ENDINGS } from '../../src/story/endings.js';
import { CHOICES, optionAvailability, computePerks } from '../../src/story/choices.js';
import { newState } from '../../src/story/save.js';

test('エンディング判定: 全フラグの組み合わせで有効な結果が返り、仕様表と一致する', () => {
  let n = 0;
  for (const faction of ['sky', 'iron', 'none']) for (const jin of ['spare', 'execute']) for (const kana of ['save', 'data'])
    for (const final of ['activate', 'destroy', 'release']) for (const gens of [0, 1, 2, 3, 4]) {
      const st = newState(); st.flags = { faction, jin, kana, final }; st.counters.gens = gens;
      const e = resolveEnding(st); n++;
      assert.ok(ENDINGS[e], `${faction}/${jin}/${kana}/${final}/${gens} -> ${e}`);
      if (final === 'destroy') assert.equal(e, 'lone_runner');
      if (final === 'release') assert.equal(e, gens >= 3 && kana === 'save' && jin === 'spare' ? 'shared_dawn' : 'eternal_night');
      if (final === 'activate') assert.equal(e, gens < 1 ? 'eternal_night' : faction === 'sky' ? 'sky_dawn' : faction === 'iron' ? 'iron_order' : 'eternal_night');
    }
  assert.equal(n, 180);
});
test('選択肢の可否: 起動は勢力必須、解放は発電機3基以上', () => {
  const st = newState();
  assert.equal(typeof optionAvailability('final', 'activate', st), 'string');
  st.flags.faction = 'sky'; assert.equal(optionAvailability('final', 'activate', st), true);
  assert.equal(typeof optionAvailability('final', 'release', st), 'string');
  st.counters.gens = 3; assert.equal(optionAvailability('final', 'release', st), true);
  assert.equal(optionAvailability('final', 'nope', st), 'invalid');
});
test('勢力ごとの支援が定義どおり', () => {
  const st = newState();
  st.flags.faction = 'sky'; assert.deepEqual([computePerks(st).staminaRegen, computePerks(st).bioDrain], [1.25, 0.9]);
  st.flags.faction = 'none'; st.flags.jin = 'execute'; assert.ok(Math.abs(computePerks(st).meleeDmg - 1.15 * 1.1) < 1e-9);
});
test('すべての選択肢が 2 択以上で set を持つ', () => {
  for (const c of Object.values(CHOICES)) { assert.ok(c.options.length >= 2); for (const o of c.options) assert.ok(o.set); }
});
