// 入力の上限（公開 API と管理 API で共有）。長さは「文字数」
export const LIMITS = {
  name: 24, subject: 80, body: 2000, contact: 120, msgTitle: 80, msgBody: 2000, note: 1000,
  reason: 200, diagBytes: 4000, code: 24,
  reportsPerHour: 5, registerPerHour: 20, loginPerTenMin: 5, claimPerHour: 30,
  inboxLimit: 50, listLimit: 100,
};
export const REPORT_KINDS = ['inquiry', 'bug'];
export const REPORT_STATUS = ['new', 'open', 'resolved', 'rejected'];
// 解決済みの報告を自動で消すまでの日数
export const RETENTION_DAYS = 90;
