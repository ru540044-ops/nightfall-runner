// 階級の能力（端末側の純ロジック）。サーバーが渡した能力を、上限を超えない形に整えて、ゲームの倍率・差し戻しの量にする。
// 上限は backend/shared/powers.js の POWER_CAPS と同じ値（テストで一致を確かめる）。自分の遊びにだけ効く。
export const POWER_CAPS = Object.freeze({ speed: 0.4, jump: 0.4, melee: 1, stamina: 0.6, fall: 0.9, guard: 0.5, hp: 300, regen: 6 });
export const POWER_KEYS = Object.freeze(Object.keys(POWER_CAPS));
export const NONE = Object.freeze(Object.fromEntries(POWER_KEYS.map((k) => [k, 0])));

// サーバーの値（信用せず）→ 0 以上・上限以下の数だけにする
export function cleanPowers(raw) {
  const out = { ...NONE }; if (!raw || typeof raw !== 'object') return out;
  for (const k of POWER_KEYS) { const v = Number(raw[k]); if (Number.isFinite(v) && v > 0) out[k] = Math.min(POWER_CAPS[k], v); }
  return out;
}
export const mulOf = (p, k) => 1 + (p[k] || 0);            // speed / jump / melee: 1 + 割合
export const fallMul = (p) => 1 - (p.fall || 0);           // 落下ダメージの倍率
// 値が減ったぶん（スタミナ消費・被ダメージ）の一部を返す。増えたとき・減っていないときは 0
export const giveBack = (prev, cur, cut) => (prev != null && cur < prev && cut > 0 ? (prev - cur) * cut : 0);
export const regenStep = (hp, max, rate, dt) => (hp > 0 && hp < max && rate > 0 ? Math.min(max, hp + rate * Math.max(0, dt)) : hp);
