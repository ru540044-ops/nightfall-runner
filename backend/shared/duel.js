// 階級つきプレイヤーとの対戦の判定（純ロジック）。**判定・抽選・称号はサーバーだけが決める**（端末の申告は信用しない）
// 限界: 位置は端末の自己申告なので「近い」と偽るずるは防げない。そこで 攻撃の間隔・体力・1 日の上限・管理者がオンにした間だけ、で被害を小さくする
import { TIERS } from './tiers.js';
import { WEAPONS } from './weapon-catalog.js';

export const DUEL = Object.freeze({
  freshMs: 6000,        // 位置の送信がこれより古い人同士は当たらない
  slack: 3,             // 通信の遅れを見込む余裕（m）
  maxDy: 3,             // 高さの差の上限
  hitGapMs: 350,        // 1 人の攻撃の最短間隔
  regenAfterMs: 10000,  // 殴られなくなってから体力が戻り始めるまで
  regenPerSec: 8,
  downMs: 8000,         // 倒されたあと動けない時間（本人への知らせの表示）
  shieldMs: 5000,       // 復活したあとの無敵
  prizeCooldownMs: 86400000,   // Creator を倒した報酬は、同じ人につき 1 日 1 回
  repeatKillMs: 60000,  // 同じ相手を同じ人が続けて倒しても、この間は数えない
});
// 武器の届く距離（kind ごと）。端末の表と同じ値（addons/duel-core.js が参照する）
export const REACH = Object.freeze({ melee: 4.5, sweep: 5.5, saw: 4.5, gun: 60, bow: 50, throw: 20, rocket: 40, spray: 10 });
// 1 回の威力は武器の階級で決める。階級 8（管理者限定）は 7 と同じ（偽の申告で最強を名乗っても上限）
export const DMG_BY_TIER = Object.freeze([0, 5, 7, 10, 14, 20, 28, 38, 38]);
export const MAX_HP = Object.freeze({ petit: 80, normal: 140, full: 220, head: 330, admin: 500, super: 650, grand: 800, over: 1000, creator: 1400 });
// 称号は階級ごとに 3 段階: 初めて倒した / 10 回 / 50 回
export const TITLE_STAGES = Object.freeze([1, 10, 50]);
export const titleStage = (kills) => TITLE_STAGES.reduce((st, n, i) => (kills >= n ? i + 1 : st), 0);
const BASE = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
export const titleName = (tier, stage = 1) => (BASE[tier] ? `${BASE[tier]}を${stage >= 3 ? '50回' : stage === 2 ? '10回' : ''}倒した者` : '');
export const TITLE_NAMES = Object.freeze(Object.fromEntries(Object.keys(BASE).map((t) => [t, titleName(t, 1)])));

export const weaponOf = (type) => (typeof type === 'string' && Object.prototype.hasOwnProperty.call(WEAPONS, type) ? WEAPONS[type] : null);
export const hitDamage = (w) => DMG_BY_TIER[Math.max(1, Math.min(8, w.tier | 0))] || 0;
export const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// 体力: 殴られなくなってから時間で戻る
export function currentHp(state, tier, now) {
  const max = MAX_HP[tier] || 0; if (!state) return max;
  const quiet = now - state.hit_at - DUEL.regenAfterMs; if (quiet <= 0) return Math.min(max, state.hp);
  return Math.min(max, state.hp + (quiet / 1000) * DUEL.regenPerSec);
}
// 当たりの判定。att / tgt は { id, x, y, z, deep, updated_at }（位置の表の行）、tgtPlayer は { tier, duel_on, banned }。通れば { ok:true, dmg }
export function judgeHit({ att, tgt, tgtPlayer, weapon, now, lastAttackAt = 0, state = null }) {
  const w = weaponOf(weapon); if (!w) return { ok: false, error: 'bad_weapon' };
  if (!att || now - att.updated_at > DUEL.freshMs) return { ok: false, error: 'no_presence' };
  if (!tgt || !tgtPlayer || now - tgt.updated_at > DUEL.freshMs) return { ok: false, error: 'target_gone' };
  if (att.player_id === tgt.player_id) return { ok: false, error: 'self' };
  if (!TIERS.includes(tgtPlayer.tier) || !tgtPlayer.duel_on || tgtPlayer.banned) return { ok: false, error: 'not_open' };
  if (!!att.deep !== !!tgt.deep) return { ok: false, error: 'other_place' };
  if (now - lastAttackAt < DUEL.hitGapMs) return { ok: false, error: 'too_fast' };
  if (state && (state.down_until > now || state.shield_until > now)) return { ok: false, error: 'shielded' };
  if (Math.abs(att.y - tgt.y) > DUEL.maxDy) return { ok: false, error: 'too_far' };
  if (dist2d(att, tgt) > (REACH[w.kind] || REACH.melee) + DUEL.slack) return { ok: false, error: 'too_far' };
  return { ok: true, dmg: hitDamage(w) };
}
// 体力を減らす。倒したら次の体力は満タン・倒れている時間と無敵を設定
export function applyHit(state, tier, dmg, now) {
  const hp = currentHp(state, tier, now) - dmg;
  if (hp > 0) return { killed: false, next: { hp, hit_at: now, down_until: 0, shield_until: 0 }, hpPct: Math.round((hp / MAX_HP[tier]) * 100) };
  return { killed: true, next: { hp: MAX_HP[tier], hit_at: now, down_until: now + DUEL.downMs, shield_until: now + DUEL.downMs + DUEL.shieldMs }, hpPct: 0 };
}
// Creator を倒したときの武器: 1 日 1 回まで。候補は武器の表すべて（管理者限定を含む。素手代わりの鉄パイプを除く）
export const canPrize = (tier, lastPrizeAt, now) => tier === 'creator' && !(lastPrizeAt && now - lastPrizeAt < DUEL.prizeCooldownMs);
export function pickPrize(rnd) {
  const keys = Object.keys(WEAPONS).filter((k) => k !== 'pipe');
  return keys[Math.min(keys.length - 1, Math.floor(rnd() * keys.length))];
}
export const prizeCandidates = () => Object.keys(WEAPONS).filter((k) => k !== 'pipe').length;
