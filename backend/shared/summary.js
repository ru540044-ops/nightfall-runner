// ダッシュボードの集計: 割合・受け取り率の計算（純ロジック）
export const pct = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0);
export const claimRate = ({ total, claimed }) => (total > 0 ? pct(claimed, total) : null);
export function summarize({ kinds = [], statuses = [], gifts = {}, bansActive = 0, bansTotal = 0, players = 0, active7 = 0, new7 = 0 }) {
  const kTotal = kinds.reduce((s, k) => s + k.n, 0), sTotal = statuses.reduce((s, k) => s + k.n, 0);
  return {
    kinds: Object.fromEntries(kinds.map((k) => [k.kind, { n: k.n, pct: pct(k.n, kTotal) }])),
    statuses: Object.fromEntries(statuses.map((k) => [k.status, { n: k.n, pct: pct(k.n, sTotal) }])),
    gifts: { ...gifts, rate: claimRate(gifts) },
    bansActive, bansTotal, players, active7, new7, active7Pct: pct(active7, players),
  };
}
