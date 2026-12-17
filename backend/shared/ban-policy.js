// BAN の期間を自動で決める（段階制）。回数が増えるほど長く、重い違反ほど重い段階から始まる。
// 期間の単位は日。null = 無期限。管理者は手動で上書きもできる。
export const LADDER = [1, 3, 7, 30, null];
export const FORGIVE_DAYS = 180;   // この日数より前の処分は「回数」に数えない
export const REASONS = {
  spam:    { label: 'スパム・連続投稿', severity: 1 },
  abuse:   { label: '暴言・嫌がらせ', severity: 2 },
  exploit: { label: '不具合の悪用・チート', severity: 3 },
  severe:  { label: '悪質な違反', severity: 4 },
};
const DAY = 86400000;

// 直近 FORGIVE_DAYS 日以内の処分の回数
export function countStrikes(banLog, now = Date.now()) {
  return banLog.filter((b) => b.action === 'ban' && now - b.created_at <= FORGIVE_DAYS * DAY).length;
}
// 自動の期間: はしごの位置 = 過去の回数 + (重さ - 1)。範囲を超えたら最後（無期限）
export function autoDuration({ reason, strikes }) {
  const sev = (REASONS[reason] || REASONS.spam).severity;
  const idx = Math.min(LADDER.length - 1, Math.max(0, strikes + sev - 1));
  return { days: LADDER[idx], step: idx + 1, of: LADDER.length };
}
// 終了時刻（ms）。permanent は null
export const banUntil = (days, now = Date.now()) => (days === null ? null : now + days * DAY);
// プレイヤー行から現在の BAN 状態を判定する。until=null かつ banned=1 は無期限
export function banState(player, now = Date.now()) {
  if (!player || !player.banned) return { banned: false };
  if (player.banned_until !== null && player.banned_until !== undefined && player.banned_until <= now) return { banned: false, expired: true };
  return { banned: true, until: player.banned_until ?? null, reason: player.ban_reason || '' };
}
export const describeDuration = (days) => (days === null ? '無期限' : `${days}日間`);
