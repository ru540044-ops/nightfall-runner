// 階級ごとの能力（階級を付けた人が、自分のゲームで使える力）。上の階級は下の階級の能力もすべて持つ（足し算・上限つき）。
// 自分の遊びにだけ効く。対戦（duel.js）の当たり・体力・称号・報酬には一切影響しない（それらはサーバーが決める）。
import { TIERS } from './tiers.js';

// 階級ごとの増え分。speed / jump / melee = +割合、stamina = スタミナ消費の軽減、fall = 落下ダメージの軽減、guard = 被ダメージの軽減、hp = 最大体力 +、regen = 1 秒あたりの回復
export const POWER_STEPS = Object.freeze({
  petit:   { speed: 0.08, stamina: 0.10 },
  normal:  { jump: 0.10, fall: 0.30 },
  full:    { melee: 0.15, regen: 0.5 },
  head:    { hp: 30, guard: 0.10 },
  admin:   { speed: 0.06, jump: 0.06, melee: 0.10, hp: 30 },
  super:   { stamina: 0.10, fall: 0.30, regen: 0.5, guard: 0.08 },
  grand:   { speed: 0.06, melee: 0.15, hp: 40, guard: 0.06 },
  over:    { jump: 0.08, stamina: 0.10, regen: 1, hp: 50, melee: 0.15 },
  creator: { speed: 0.08, jump: 0.08, melee: 0.20, hp: 100, regen: 2, guard: 0.06, fall: 0.30 },
});
export const POWER_CAPS = Object.freeze({ speed: 0.4, jump: 0.4, melee: 1, stamina: 0.6, fall: 0.9, guard: 0.5, hp: 300, regen: 6 });
export const POWER_KEYS = Object.freeze(Object.keys(POWER_CAPS));
export const NO_POWERS = Object.freeze(Object.fromEntries(POWER_KEYS.map((k) => [k, 0])));

// 階級 → 能力（なければ全部 0）。端末へは、小数を丸めて渡す
export function powersOf(tier) {
  const i = TIERS.indexOf(tier); if (i < 0) return { ...NO_POWERS };
  const out = { ...NO_POWERS };
  for (let k = 0; k <= i; k++) for (const [key, v] of Object.entries(POWER_STEPS[TIERS[k]] || {})) out[key] += v;
  for (const key of POWER_KEYS) out[key] = Math.round(Math.min(POWER_CAPS[key], out[key]) * 1000) / 1000;
  return out;
}
// 管理サイトの表示用: 階級ごとの能力（累計）の一覧
export const powerTable = () => TIERS.map((t) => ({ tier: t, powers: powersOf(t) }));
