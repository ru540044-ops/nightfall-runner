// 階級の能力（端末側）: 上限・倍率・差し戻し・配線（偽のゲームで）。サーバーの表と上限・段階が一致することも確かめる
import test from 'node:test';
import assert from 'node:assert/strict';
import { POWER_CAPS, POWER_KEYS, NONE, cleanPowers, mulOf, fallMul, giveBack, regenStep } from '../addons/power-core.js';
import { createPower } from '../addons/power-main.js';
import { TITLE_STAGES, titleStage, nextStage, loadKills, titleName, TIER_ORDER } from '../addons/duel-core.js';
import { POWER_CAPS as SERVER_CAPS, powersOf } from '../../../backend/shared/powers.js';
import { TITLE_STAGES as SERVER_STAGES, titleStage as serverStage, titleName as serverName } from '../../../backend/shared/duel.js';

test('上限・称号の段階・称号名は、サーバーの表と同じ', () => {
  assert.deepEqual({ ...POWER_CAPS }, { ...SERVER_CAPS }); assert.deepEqual(TITLE_STAGES, [...SERVER_STAGES]);
  for (const k of [0, 1, 9, 10, 49, 50, 999]) assert.equal(titleStage(k), serverStage(k));
  for (const t of TIER_ORDER) for (const st of [1, 2, 3]) assert.equal(titleName(t, st), serverName(t, st));
});
test('cleanPowers: 変な値・マイナス・上限超えを整える', () => {
  assert.deepEqual(cleanPowers(null), { ...NONE }); assert.deepEqual(cleanPowers('x'), { ...NONE });
  const c = cleanPowers({ speed: 9, jump: -1, melee: 'a', hp: 1e9, fall: NaN, regen: 2 });
  assert.equal(c.speed, POWER_CAPS.speed); assert.equal(c.jump, 0); assert.equal(c.melee, 0); assert.equal(c.hp, POWER_CAPS.hp); assert.equal(c.fall, 0); assert.equal(c.regen, 2);
  for (const t of TIER_ORDER) assert.deepEqual(cleanPowers(powersOf(t)), powersOf(t));
});
test('倍率・差し戻し・回復', () => {
  assert.equal(mulOf({ speed: 0.08 }, 'speed'), 1.08); assert.equal(mulOf({}, 'jump'), 1); assert.equal(fallMul({ fall: 0.3 }), 0.7); assert.equal(fallMul({}), 1);
  assert.equal(giveBack(1, 0.5, 0.2), 0.1); assert.equal(giveBack(0.5, 1, 0.2), 0); assert.equal(giveBack(null, 0.5, 0.2), 0); assert.equal(giveBack(1, 0.5, 0), 0);
  assert.equal(regenStep(50, 100, 2, 1), 52); assert.equal(regenStep(99, 100, 6, 1), 100); assert.equal(regenStep(0, 100, 2, 1), 0, '倒れているときは回復しない'); assert.equal(regenStep(100, 100, 2, 1), 100);
});
test('称号の段階: 次まで あと何回・保存の読み込み', () => {
  assert.equal(nextStage(0), 1); assert.equal(nextStage(1), 9); assert.equal(nextStage(10), 40); assert.equal(nextStage(50), null);
  assert.deepEqual(loadKills('{"petit":3,"zz":9,"head":-1,"admin":"x"}'), { petit: 3 }); assert.deepEqual(loadKills('bad'), {}); assert.deepEqual(loadKills(null), {});
});
function rig(powers, hp = 100) {
  const P = { energy: 1 }; const G = { hp, get maxHp() { return 100 + pow.hpAdd; } }; const X = { active: () => true, player: () => P };
  const pow = createPower({ G, X }); pow.onPresence({ me: { tier: 'creator', powers } }); return { pow, G, P };
}
test('配線: 最大体力が増えたぶん、いまの体力にも足される', () => {
  const r = rig({ hp: 250 }); assert.equal(r.pow.hpAdd, 250); assert.equal(r.G.maxHp, 350); assert.equal(r.G.hp, 350);
  r.pow.onPresence({ me: { tier: null, powers: null } }); assert.equal(r.pow.hpAdd, 0); assert.equal(r.G.hp, 100, '階級を外すと上限に収まる');
});
test('配線: 被ダメージ・スタミナ消費の一部が戻り、自然回復する。倒れていれば回復しない', () => {
  const r = rig({ guard: 0.5, stamina: 0.5, regen: 2 }); r.pow.tick(0.1);
  r.G.hp = 60; r.P.energy = 0.4; r.pow.tick(0); assert.equal(r.G.hp, 80, '40 のダメージの半分が戻る'); assert.ok(Math.abs(r.P.energy - 0.7) < 1e-9, '消費の半分が戻る');
  r.pow.tick(1); assert.equal(r.G.hp, 82, '1 秒で 2 回復');
  const d = rig({ regen: 2 }); d.G.hp = 0; d.pow.tick(1); assert.equal(d.G.hp, 0);
});
test('配線: 能力がなければ何も変えない・止められる・画面が動いていないとき何もしない', () => {
  const n = rig(null); assert.equal(n.pow.speed, 1); assert.equal(n.pow.melee, 1); assert.equal(n.pow.fall, 1); n.G.hp = 60; n.pow.tick(1); assert.equal(n.G.hp, 60);
  const off = createPower({ G: { hp: 1, maxHp: 100 }, X: { active: () => true, player: () => ({}) }, enabled: () => false }); off.onPresence({ me: { powers: { speed: 0.3 } } }); assert.equal(off.speed, 1, '?nopower では効かない');
  const idle = rig({ regen: 5 }); idle.pow.tick(0.1); const G2 = idle.G; G2.hp = 50;
  const stop = createPower({ G: G2, X: { active: () => false, player: () => ({ energy: 1 }) } }); stop.onPresence({ me: { powers: { regen: 5 } } }); stop.tick(1); assert.equal(G2.hp, 50);
  const s = rig({ speed: 0.28, jump: 0.32, melee: 0.75, fall: 0.9 }); assert.equal(s.pow.speed, 1.28); assert.equal(s.pow.jump, 1.32); assert.equal(s.pow.melee, 1.75); assert.ok(Math.abs(s.pow.fall - 0.1) < 1e-9);
});
