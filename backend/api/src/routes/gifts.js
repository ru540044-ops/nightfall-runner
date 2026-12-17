import { json, fail } from '../../../shared/http.js';
import { validateRedeem } from '../../../shared/validate.js';
import { LIMITS } from '../../../shared/limits.js';
import { hit } from '../../../shared/db.js';

// 受け取り: 「本人宛て・未受領」のときだけ 1 回の UPDATE で claimed にする（同時に押しても 1 回しか成功しない）
export async function claimGift(auth, env, now, giftId) {
  if (!(await hit(env.DB, 'claim', auth.player.id, LIMITS.claimPerHour, 3600, now))) return fail(429, 'rate_limited');
  const r = await env.DB.prepare("UPDATE gifts SET status='claimed', claimed_at=? WHERE id=? AND player_id=? AND status='pending' RETURNING item_json, reason").bind(now, giftId, auth.player.id).first();
  if (!r) {
    const g = await env.DB.prepare('SELECT player_id, status FROM gifts WHERE id=?').bind(giftId).first();
    if (!g || g.player_id !== auth.player.id) return fail(404, 'not_found');
    return fail(409, g.status === 'claimed' ? 'already_claimed' : g.status);
  }
  return json({ ok: true, item: JSON.parse(r.item_json), reason: r.reason });
}
// 引換コード: コードが未使用なら、このプレイヤーに紐づけて受け取り済みにする
export async function redeem(auth, env, now, body) {
  if (!(await hit(env.DB, 'claim', auth.player.id, LIMITS.claimPerHour, 3600, now))) return fail(429, 'rate_limited');
  const v = validateRedeem(body);
  if (!v.ok) return fail(400, v.error);
  const r = await env.DB.prepare("UPDATE gifts SET player_id=?, status='claimed', claimed_at=? WHERE code=? AND status='pending' AND player_id IS NULL RETURNING item_json, reason").bind(auth.player.id, now, v.value.code).first();
  return r ? json({ ok: true, item: JSON.parse(r.item_json), reason: r.reason }) : fail(404, 'code_invalid');
}
