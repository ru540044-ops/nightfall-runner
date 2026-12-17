// プレゼント（報酬武器）の状態遷移と武器カタログ。サーバーが保証するのは「記録」と「二重受け取りの防止」まで
export const TIERS = ['弱い', 'ちょい弱い', 'ちょい普通', '普通', 'ちょい強い', '強い', '最強'];   // 1〜7
export const GIFT_STATUS = ['pending', 'claimed', 'revoked'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 紛らわしい文字を除く

export function validateItem(item) {
  if (!item || typeof item !== 'object') return null;
  const name = typeof item.name === 'string' ? item.name.replace(/[\u0000-\u001F]/g, '').trim().slice(0, 30) : '';
  const tier = Number(item.tier);
  if (!name || !Number.isInteger(tier) || tier < 1 || tier > 7) return null;
  return { kind: 'weapon', name, tier, tierName: TIERS[tier - 1] };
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
