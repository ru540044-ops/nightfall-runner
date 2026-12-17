// プレゼント（報酬武器）の状態遷移と武器カタログ。サーバーが保証するのは「記録」と「二重受け取りの防止」まで
import { WEAPONS } from './weapon-catalog.js';
export const TIERS = ['弱い', 'ちょい弱い', 'ちょい普通', '普通', 'ちょい強い', '強い', '最強', '管理者'];   // 1〜7 は通常、8 は管理者限定（ゲーム内には出ない）
export const GIFT_STATUS = ['pending', 'claimed', 'revoked'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 紛らわしい文字を除く

// 武器はゲームの武器表（weapon-catalog.js）にある種類だけ。名前・強さ・耐久は表から決め、送られた値は信用しない
export function validateItem(item) {
  if (!item || typeof item !== 'object' || typeof item.type !== 'string') return null;
  const w = Object.prototype.hasOwnProperty.call(WEAPONS, item.type) ? WEAPONS[item.type] : null;
  if (!w) return null;
  return { kind: 'weapon', type: item.type, name: w.name, tier: w.tier, tierName: TIERS[w.tier - 1], dur: w.dur };
}
export function makeCode(randomBytes) {
  let s = ''; for (const b of randomBytes) s += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}
// 受け取れるか: 本人宛て・未受け取り・取り消されていない
export function canClaim(gift, playerId) {
  if (!gift) return { ok: false, error: 'not_found' };
  if (gift.player_id !== playerId) return { ok: false, error: 'not_yours' };
  if (gift.status === 'claimed') return { ok: false, error: 'already_claimed' };
  if (gift.status === 'revoked') return { ok: false, error: 'revoked' };
  return { ok: true };
}
export const canRevoke = (gift) => !!gift && gift.status === 'pending';
