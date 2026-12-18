// プレイヤー 1 人分の出来事を、新しい順の 1 本にまとめる（純ロジック）
export const TIMELINE_LABEL = {
  report: '報告', ban: 'BAN', unban: 'BAN 解除', gift: 'プレゼント送付', gift_claimed: 'プレゼント受け取り', message: 'メッセージ',
};
const MAX = 100;
export function buildTimeline({ reports = [], bans = [], gifts = [], messages = [] }) {
  const out = [];
  for (const r of reports) out.push({ type: 'report', at: r.created_at, id: r.id, text: `${r.kind === 'bug' ? 'バグ報告' : '問い合わせ'}: ${r.subject}（${r.status}）`, href: `#/inbox/${r.id}` });
  for (const b of bans) out.push({ type: b.action === 'ban' ? 'ban' : 'unban', at: b.created_at, text: b.action === 'ban' ? `${b.reason}${b.days ? ` ${b.days} 日` : '（無期限）'}` : '解除' });
  for (const g of gifts) {
    const name = (g.item && g.item.name) || '武器';
    out.push({ type: 'gift', at: g.created_at, id: g.id, text: name });
    if (g.claimed_at) out.push({ type: 'gift_claimed', at: g.claimed_at, id: g.id, text: name });
  }
  for (const m of messages) out.push({ type: 'message', at: m.created_at, id: m.id, text: m.title });
  return out.sort((a, b) => b.at - a.at).slice(0, MAX);
}
