// 監査ログの絞り込み条件を、安全な SQL（値は必ず ? で渡す）にする
import { LIMITS } from './limits.js';
export const AUDIT_RANGE_DAYS = [1, 7, 30, 90, 365];
const DAY = 86400000;
export function auditQuery(params, now) {
  const where = [], args = [];
  const action = (params.get('action') || '').toLowerCase().replace(/[^a-z_]/g, '').slice(0, 40);
  if (action) { where.push('action = ?'); args.push(action); }
  const target = (params.get('target') || '').trim().slice(0, 60);
  if (target) { where.push("target LIKE ? ESCAPE '\\'"); args.push(`%${target.replace(/[\\%_]/g, '\\$&')}%`); }
  const days = Number(params.get('days'));
  if (Number.isFinite(days) && days >= 1) { where.push('created_at >= ?'); args.push(now - Math.min(365, Math.floor(days)) * DAY); }
  args.push(LIMITS.listLimit * 2);
  return { sql: `SELECT action, target, detail, created_at FROM audit_log ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ?`, args };
}
