// ライブ設定・イベントの D1 読み書き（公開 API は読むだけ、管理 API が書く）
import { normalizeConfig, effectiveLive } from './live-config.js';

export async function readConfig(db) {
  const row = await db.prepare('SELECT json FROM live_config WHERE id=1').first();
  if (!row) return normalizeConfig(null);
  try { return normalizeConfig(JSON.parse(row.json)); } catch { return normalizeConfig(null); }
}
export async function readEvents(db, now) {
  // 終了から 1 日たったものは一覧から外す（管理サイトの履歴はこの範囲）
  const rows = await db.prepare('SELECT id, kind, title, starts_at, ends_at, target_player, created_at FROM live_events WHERE ends_at > ? ORDER BY starts_at DESC LIMIT 100').bind(now - 86400_000).all();
  return rows.results;
}
// 1 人のプレイヤーに届ける最終値（失敗しても既定値で動く）
export async function liveFor(db, playerId, now) {
  try {
    const [config, events] = await Promise.all([readConfig(db), readEvents(db, now)]);
    return effectiveLive(config, events, now, playerId);
  } catch { return effectiveLive(null, [], now, playerId); }
}
