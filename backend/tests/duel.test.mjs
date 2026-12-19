import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUEL, REACH, DMG_BY_TIER, MAX_HP, TITLE_NAMES, weaponOf, hitDamage, currentHp, judgeHit, applyHit, canPrize, pickPrize, prizeCandidates } from '../shared/duel.js';
import { TIERS, TIER_NAMES, validateTier } from '../shared/tiers.js';
import { WEAPONS } from '../shared/weapon-catalog.js';

const row = (id, x, o = {}) => ({ player_id: id, x, y: 0, z: 0, deep: 0, updated_at: 1000, ...o });
const tp = (o = {}) => ({ tier: 'creator', duel_on: 1, banned: 0, ...o });
const base = { att: row('a', 0), tgt: row('t', 3), tgtPlayer: tp(), weapon: 'pipe', now: 2000 };

test('階級は弱い順に 9 つ。admin と Creator がある。称号名・体力が全部そろう', () => {
  assert.deepEqual(TIERS, ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator']);
  for (const t of TIERS) { assert.ok(TIER_NAMES[t]); assert.ok(TITLE_NAMES[t]); assert.ok(MAX_HP[t] > 0); }
  for (let i = 1; i < TIERS.length; i++) assert.ok(MAX_HP[TIERS[i]] > MAX_HP[TIERS[i - 1]], '上の階級ほど体力が多い');
  assert.equal(validateTier({ tier: 'creator' }).ok, true); assert.equal(validateTier({ tier: 'admin' }).ok, true); assert.equal(validateTier({ tier: 'boss' }).ok, false);
  assert.equal(TIER_NAMES.creator, 'Creator');
});
test('武器: 表にある種類だけ。威力は階級で決まり、管理者限定（階級 8）も 7 と同じが上限', () => {
  assert.ok(weaponOf('pipe')); assert.equal(weaponOf('nope'), null); assert.equal(weaponOf('__proto__'), null); assert.equal(weaponOf(5), null);
  assert.equal(hitDamage({ tier: 1 }), 5); assert.equal(hitDamage({ tier: 7 }), 38); assert.equal(hitDamage({ tier: 8 }), hitDamage({ tier: 7 }));
  assert.equal(hitDamage({ tier: 99 }), 38); assert.equal(hitDamage({ tier: -3 }), 5);
  for (const w of Object.values(WEAPONS)) assert.ok(REACH[w.kind], `kind ${w.kind} の届く距離がある`);
  assert.equal(DMG_BY_TIER.length, 9);
});
test('当たり判定: 近い・新しい・階級あり・対戦オン・同じ場所だけ通る', () => {
  const j = judgeHit(base); assert.equal(j.ok, true); assert.equal(j.dmg, 5);
  assert.equal(judgeHit({ ...base, weapon: 'xx' }).error, 'bad_weapon');
  assert.equal(judgeHit({ ...base, att: null }).error, 'no_presence');
  assert.equal(judgeHit({ ...base, att: row('a', 0, { updated_at: 2000 - DUEL.freshMs - 1 }) }).error, 'no_presence', '古い位置は無効');
  assert.equal(judgeHit({ ...base, tgt: row('t', 3, { updated_at: 2000 - DUEL.freshMs - 1 }) }).error, 'target_gone', '相手の位置が古い');
  assert.equal(judgeHit({ ...base, tgt: row('a', 3) }).error, 'self');
  assert.equal(judgeHit({ ...base, tgtPlayer: tp({ duel_on: 0 }) }).error, 'not_open', '対戦オフなら何も起きない');
  assert.equal(judgeHit({ ...base, tgtPlayer: tp({ tier: null }) }).error, 'not_open', '階級なしは対象外');
  assert.equal(judgeHit({ ...base, tgtPlayer: tp({ banned: 1 }) }).error, 'not_open');
  assert.equal(judgeHit({ ...base, tgt: row('t', 3, { deep: 1 }) }).error, 'other_place');
  assert.equal(judgeHit({ ...base, tgt: row('t', 3, { y: 10 }) }).error, 'too_far', '高さが違う');
});
test('距離: 近接は短く、銃は長い。余裕（通信の遅れ）までは通る', () => {
  const at = (x, weapon) => judgeHit({ ...base, tgt: row('t', x), weapon });
  assert.equal(at(REACH.melee + DUEL.slack, 'pipe').ok, true); assert.equal(at(REACH.melee + DUEL.slack + 0.5, 'pipe').ok, false);
  const gun = Object.keys(WEAPONS).find((k) => WEAPONS[k].kind === 'gun'); assert.ok(gun);
  assert.equal(at(40, gun).ok, true); assert.equal(at(REACH.gun + DUEL.slack + 1, gun).ok, false);
});
test('間隔・無敵: 速すぎる連打と、倒れている・復活直後は当たらない', () => {
  assert.equal(judgeHit({ ...base, lastAttackAt: 2000 - DUEL.hitGapMs + 10 }).error, 'too_fast');
  assert.equal(judgeHit({ ...base, lastAttackAt: 2000 - DUEL.hitGapMs }).ok, true);
  assert.equal(judgeHit({ ...base, state: { down_until: 3000, shield_until: 0, hp: 1, hit_at: 0 } }).error, 'shielded');
  assert.equal(judgeHit({ ...base, state: { down_until: 0, shield_until: 3000, hp: 1, hit_at: 0 } }).error, 'shielded');
  assert.equal(judgeHit({ ...base, state: { down_until: 0, shield_until: 1500, hp: 1, hit_at: 0 } }).ok, true);
});
test('体力: 殴ると減り、倒すと満タンに戻って倒れる・無敵になる。放っておくと戻る', () => {
  const max = MAX_HP.petit; let st = null, now = 0;
  const hit = (d) => { const r = applyHit(st, 'petit', d, now); st = { ...r.next }; return r; };
  let r = hit(30); assert.equal(r.killed, false); assert.equal(st.hp, max - 30); assert.equal(r.hpPct, Math.round(((max - 30) / max) * 100));
  now += 1000; r = hit(30); assert.equal(st.hp, max - 60);
  now += 1000; r = hit(30); assert.equal(r.killed, true); assert.equal(r.hpPct, 0); assert.equal(st.hp, max); assert.equal(st.down_until, now + DUEL.downMs); assert.equal(st.shield_until, now + DUEL.downMs + DUEL.shieldMs);
  assert.equal(currentHp({ hp: 10, hit_at: 0 }, 'petit', DUEL.regenAfterMs - 1), 10, '殴られた直後は戻らない');
  assert.equal(currentHp({ hp: 10, hit_at: 0 }, 'petit', DUEL.regenAfterMs + 1000), 10 + DUEL.regenPerSec);
  assert.equal(currentHp({ hp: 10, hit_at: 0 }, 'petit', 1e9), max, '上限を超えない');
  assert.equal(currentHp(null, 'creator', 0), MAX_HP.creator);
});
test('報酬: Creator だけ・1 日 1 回。候補は武器の表すべて（管理者限定を含む・鉄パイプを除く）', () => {
  assert.equal(canPrize('creator', null, 1e9), true); assert.equal(canPrize('admin', null, 1e9), false); assert.equal(canPrize('petit', null, 1e9), false);
  assert.equal(canPrize('creator', 1e9 - 1000, 1e9), false, '1 日たっていない');
  assert.equal(canPrize('creator', 1e9 - DUEL.prizeCooldownMs, 1e9), true);
  assert.equal(prizeCandidates(), Object.keys(WEAPONS).length - 1);
  assert.notEqual(pickPrize(() => 0), 'pipe'); assert.ok(WEAPONS[pickPrize(() => 0.999999)]);
  const seen = new Set(); for (let i = 0; i < 4000; i++) seen.add(pickPrize(Math.random));
  assert.ok([...seen].some((k) => WEAPONS[k].tier === 8), '管理者限定も出る'); assert.ok([...seen].some((k) => WEAPONS[k].tier === 1), '弱い武器も出る');
  assert.ok(seen.size > prizeCandidates() * 0.9, 'ほぼ全部が出る');
});
