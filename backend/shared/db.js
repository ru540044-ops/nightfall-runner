// D1 の小さな部品（公開 API・管理 API 共通）
import { rateKey, windowStart, allowed } from './rate-limit.js';

// 回数制限: 今回を含めた回数が limit 以内なら true。D1 の 1 文で原子的に数える
export async function hit(db, scope, id, limit, windowSec, now = Date.now()) {
  const exp = windowStart(now, windowSec) + windowSec * 1000 + 60_000;
  const row = await db.prepare('INSERT INTO rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count')
    .bind(rateKey(scope, id, now, windowSec), exp).first();
  return allowed(row.count, limit);
}
export const audit = (db, action, target = '', detail = '', now = Date.now()) =>
  db.prepare('INSERT INTO audit_log(id,action,target,detail,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(), action, target, String(detail).slice(0, 500), now).run();
// 期限切れの BAN を解除済みにする（読むたびに自動で整える）
export async function expireBan(db, player, now = Date.now()) {
  if (player.banned && player.banned_until !== null && player.banned_until <= now) {
    await db.prepare('UPDATE players SET banned=0, banned_until=NULL, ban_reason=\'\' WHERE id=?').bind(player.id).run();
    return { ...player, banned: 0, banned_until: null, ban_reason: '' };
  }
  return player;
}
export const playerBanStrikes = async (db, playerId) =>
  (await db.prepare('SELECT action, created_at FROM ban_log WHERE player_id=?').bind(playerId).all()).results;
