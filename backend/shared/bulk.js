import { REPORT_STATUS } from './limits.js';
export const BULK_MAX = 100;
export function validateBulk(b) {
  if (!b || !Array.isArray(b.ids) || !b.ids.length) return { ok: false, error: 'no_ids' };
  if (b.ids.length > BULK_MAX) return { ok: false, error: 'too_many' };
  const ids = [...new Set(b.ids)];
  if (!ids.every((x) => typeof x === 'string' && x.length <= 40 && /^[0-9A-Za-z-]+$/.test(x))) return { ok: false, error: 'bad_id' };
  if (!REPORT_STATUS.includes(b.status)) return { ok: false, error: 'bad_status' };
  return { ok: true, value: { ids, status: b.status } };
}
export const REPORT_SORTS = ['unresolved', 'new', 'old'];
export const normSort = (v) => (REPORT_SORTS.includes(v) ? v : 'unresolved');
export const sortSql = (s) => ({ unresolved: "CASE r.status WHEN 'new' THEN 0 WHEN 'open' THEN 1 ELSE 2 END, r.created_at DESC", new: 'r.created_at DESC', old: 'r.created_at ASC' }[normSort(s)]);
