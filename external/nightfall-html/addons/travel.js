// ワープ（集落への移動）の制限（純ロジック）。ネジ消費・夜間不可・追跡中不可・クールダウン
export const COOLDOWN_MS = 5 * 60 * 1000;
export const cost = (dist) => Math.max(30, Math.round(dist * 0.25));

export function check({ dist, balance, night, chased, last, now }) {
  if (chased) return { ok: false, msg: '追われている間は移動できない' };
  if (night) return { ok: false, msg: '夜は危険で移動できない。朝を待とう' };
  const left = (last || 0) + COOLDOWN_MS - now;
  if (left > 0) return { ok: false, msg: `まだ移動できない（あと ${Math.ceil(left / 1000)} 秒）` };
  const c = cost(dist);
  if (balance < c) return { ok: false, msg: `ネジが足りない（移動には ネジ ${c}）` };
  return { ok: true, cost: c };
}
