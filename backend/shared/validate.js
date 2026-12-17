// 公開 API・管理 API の入力検証（純ロジック）。どれも { ok, value } か { ok:false, error } を返す
import { LIMITS, REPORT_KINDS, REPORT_STATUS } from './limits.js';
import { clean, ok, bad, asInt } from './text.js';
import { validateItem } from './gift-state.js';
import { REASONS } from './ban-policy.js';

export function validateRegister(b) {
  return ok({ name: clean(b.name, LIMITS.name) });
}
export function validateReport(b) {
  if (b.website) return bad('spam');   // ハニーポット（人間には見えない欄）
  const kind = REPORT_KINDS.includes(b.kind) ? b.kind : null;
  const subject = clean(b.subject, LIMITS.subject), body = clean(b.body, LIMITS.body);
  if (!kind) return bad('bad_kind');
  if (subject.length < 2) return bad('subject_required');
  if (body.length < 5) return bad('body_required');
  let diag = null;
  if (b.diag && b.consent === true) {   // 診断情報は同意があるときだけ
    const text = JSON.stringify(b.diag);
    if (text.length > LIMITS.diagBytes) return bad('diag_too_large');
    diag = text;
  }
  return ok({ kind, subject, body, contact: clean(b.contact, LIMITS.contact), diag });
}
export function validateMessage(b) {
  const title = clean(b.title, LIMITS.msgTitle), body = clean(b.body, LIMITS.msgBody);
  if (!title) return bad('title_required');
  if (!body) return bad('body_required');
  const days = b.expiresInDays === undefined || b.expiresInDays === null || b.expiresInDays === '' ? null : asInt(b.expiresInDays, 1, 365);
  if (b.expiresInDays !== undefined && b.expiresInDays !== null && b.expiresInDays !== '' && days === null) return bad('bad_expiry');
  return ok({ title, body, expiresInDays: days });
}
export function validateBan(b) {
  if (!REASONS[b.reason]) return bad('bad_reason');
  const note = clean(b.note, LIMITS.reason);
  // duration: 'auto' | 'permanent' | 日数(1〜3650)
  let days = 'auto';
  if (b.duration === 'permanent') days = null;
  else if (b.duration !== undefined && b.duration !== 'auto') { days = asInt(b.duration, 1, 3650); if (days === null) return bad('bad_duration'); }
  return ok({ reason: b.reason, note, days });
}
export function validateGrant(b) {
  const item = validateItem(b.item);
  if (!item) return bad('bad_item');
  return ok({ item, reason: clean(b.reason, LIMITS.reason), reportId: typeof b.reportId === 'string' ? clean(b.reportId, 40) : null });
}
export function validateReportPatch(b) {
  const out = {};
  if (b.status !== undefined) { if (!REPORT_STATUS.includes(b.status)) return bad('bad_status'); out.status = b.status; }
  if (b.note !== undefined) out.note = clean(b.note, LIMITS.note);
  return Object.keys(out).length ? ok(out) : bad('nothing_to_update');
}
export function validateRedeem(b) {
  const code = typeof b.code === 'string' ? b.code.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, LIMITS.code) : '';
  return /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code) ? ok({ code }) : bad('bad_code');
}
