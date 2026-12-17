// 日別の集計に使う純ロジック（DB に触らない）。日付はブラウザのタイムゾーン（分）に合わせる
const DAY = 86400000;
export const clampTz = (min) => Math.max(-14 * 60, Math.min(14 * 60, Math.trunc(Number(min) || 0)));
const pad = (n) => String(n).padStart(2, '0');
export function dayKey(ms, offsetMs = 0) {
  const d = new Date(ms + offsetMs);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
// 直近 days 日（今日を含む）。rows は [{day:'2026-12-17', n:3}]。無い日は 0 で埋める
export function fillDays(rows, days, now, offsetMs = 0) {
  const map = new Map((rows || []).map((r) => [r.day, Number(r.n) || 0]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) { const day = dayKey(now - i * DAY, offsetMs); out.push({ day, n: map.get(day) || 0 }); }
  return out;
}
export const DAYS_OPTIONS = [7, 14, 30];
export const normDays = (v) => (DAYS_OPTIONS.includes(Number(v)) ? Number(v) : 14);
