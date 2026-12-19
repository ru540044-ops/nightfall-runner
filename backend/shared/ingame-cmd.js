// ゲーム内コマンド（サーバー側の純ロジック）。階級はサーバーの値だけを使う。端末の申告は信じない。
import { TIERS } from './tiers.js';
import { REASONS } from './ban-policy.js';

export const rankOf = (tier) => TIERS.indexOf(tier) + 1;   // 0 = 階級なし
export const NEED = { who: 'head', ban: 'head', unban: 'creator' };   // 使える最小の階級
export const PERM_NEED = 'creator';   // 永久 BAN
export const MAX_DAYS = 30;           // Creator 以外が決められる最長
export const DAYS = [1, 3, 7, 30];
export const RATE = { limit: 10, windowSec: 60 };
export const NEAR = { freshMs: 8000, range: 300 };

export const isCmd = (cmd) => typeof cmd === 'string' && Object.hasOwn(NEED, cmd);   // __proto__ などの名前を通さない
export const canUse = (tier, cmd) => isCmd(cmd) && rankOf(tier) >= rankOf(NEED[cmd]) && rankOf(tier) > 0;
// 自分より低い階級にだけ（階級なしの相手は最も低い）。同じ階級・上の階級・自分自身は断る
export const canActOn = (callerTier, targetTier) => rankOf(callerTier) > rankOf(targetTier);
// 相手の指定: ID（8 文字以上の 16 進数。ハイフン可）か、名前（1〜20 文字）
export function parseTarget(s) {
  if (typeof s !== 'string') return null; const t = s.trim(); if (!t) return null;
  const hex = t.toLowerCase().replace(/-/g, '');
  if (/^[0-9a-f]{8,32}$/.test(hex) && /^[0-9a-fA-F-]+$/.test(t)) return { kind: 'id', prefix: hex };
  if (t.length > 20 || /[\u0000-\u001f<>]/.test(t)) return null;
  return { kind: 'name', name: t };
}
// BAN の期間: 'auto'（段階制の自動）/ 1 / 3 / 7 / 30 / 'perm'。永久は Creator だけ。自動が無期限になるときも、Creator 以外は 30 日に丸める
export function resolveDays(callerTier, want, autoDays) {
  if (want === undefined || want === null || want === 'auto') want = 'auto';
  if (want === 'perm') return callerTier === PERM_NEED ? { ok: true, days: null } : { ok: false, error: 'perm_creator_only' };
  if (want === 'auto') return { ok: true, days: autoDays === null && callerTier !== PERM_NEED ? MAX_DAYS : autoDays };
  const n = Number(want); return DAYS.includes(n) ? { ok: true, days: n } : { ok: false, error: 'bad_days' };
}
export const validReason = (r) => (r === undefined || r === null ? 'abuse' : (typeof r === 'string' && Object.hasOwn(REASONS, r) ? r : null));
// 近くの人から名前で探す（位置の表の行。新しい・近い・自分以外）。1 人だけなら返す
export function pickByName(rows, name, me, now, opt = NEAR) {
  const hit = rows.filter((r) => r.name === name && r.player_id !== me.id && now - r.updated_at <= opt.freshMs && Math.hypot(r.x - me.x, r.z - me.z) <= opt.range);
  return hit.length === 1 ? { ok: true, id: hit[0].player_id } : { ok: false, error: hit.length ? 'ambiguous' : 'not_found' };
}
export const ERRORS = {
  forbidden: 'その階級では使えません', rate_limited: '短い間に使いすぎです', bad_command: '知らないコマンドです', bad_target: '相手の指定が正しくありません（ID は 8 文字以上）',
  not_found: '相手が見つかりません', ambiguous: '同じ名前の人が複数います。ID で指定してください', self: '自分には使えません', not_lower: '自分より低い階級の人にしか使えません',
  perm_creator_only: '永久 BAN は Creator だけです', bad_days: '期間は 1・3・7・30・auto・perm のどれかです', bad_reason: '理由は spam・abuse・exploit・severe のどれかです',
  not_banned: 'その人は BAN されていません', banned: 'BAN 中は使えません',
};
