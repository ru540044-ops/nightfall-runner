// 定期掃除: 解決済み/却下の報告、期限切れのメッセージ・回数制限
import { RETENTION_DAYS } from '../../shared/limits.js';

export async function cleanup(db, now) {
  const cut = now - RETENTION_DAYS * 86400000;
  await db.batch([
    db.prepare("DELETE FROM reports WHERE status IN ('resolved','rejected') AND updated_at<?").bind(cut),
    db.prepare('DELETE FROM messages WHERE expires_at IS NOT NULL AND expires_at<?').bind(now),
    db.prepare('DELETE FROM rate_limits WHERE expires_at<?').bind(now),
    db.prepare('DELETE FROM presence WHERE updated_at<?').bind(now - 3600000),
    db.prepare('DELETE FROM duel_attacker WHERE last_at<?').bind(now - 3600000),
    db.prepare('DELETE FROM duel_kills WHERE at<?').bind(now - 90 * 86400000),
  ]);
}
