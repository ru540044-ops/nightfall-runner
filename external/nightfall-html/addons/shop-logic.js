// 食料品店の品揃え・価格・在庫（純ロジック。DOM もゲーム本体も触らない）
export const PRICE = { 1: 6, 2: 12, 3: 24, 4: 40, 5: 90, 6: 140, 7: 200 };
export const MAX_GRADE = { M: 3, L: 5, XL: 7 };      // 店の規模ごとに並ぶ最高ランク
export const STOCK_MAX = { 1: 5, 2: 5, 3: 3, 4: 3, 5: 1, 6: 1, 7: 1 };
const CHANCE = { 1: 100, 2: 100, 3: 75, 4: 65, 5: 60, 6: 45, 7: 35 };   // 入荷率 %（10分ごとに入れ替わる）
export const BAG_CAP = 99;
export const BUCKET_MS = 10 * 60 * 1000;
export const bucketOf = (now) => Math.floor(now / BUCKET_MS);

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; return Math.imul(h, 0x5bd1e995) >>> 0; };

// 店が扱える品（拾える食材のみ。感染者のドロップ品と、空島専用の「空の実」は売らない）
export const sellable = (it) => !it.loot && it.name !== '空の実';

// その店・その時間帯の品揃え。戻り値: [{name,kind,grade,price,max}]（種類→ランク順）
export function assortment(siteId, size, items, bucket) {
  const maxGrade = MAX_GRADE[size] || 0, out = [];
  for (const it of items) {
    if (!sellable(it) || it.grade > maxGrade) continue;
    if (hash(`${siteId}|${it.name}|${bucket}`) % 100 >= CHANCE[it.grade]) continue;
    out.push({ name: it.name, kind: it.kind, grade: it.grade, price: PRICE[it.grade], max: STOCK_MAX[it.grade] });
  }
  return out.sort((p, q) => (p.kind < q.kind ? -1 : p.kind > q.kind ? 1 : p.grade - q.grade));
}

// 売り切れ管理: state = { bucket, sold: { siteId: { name: n } } }（localStorage に保存する形）
export function freshState(state, bucket) {
  return state && state.bucket === bucket && state.sold ? state : { bucket, sold: {} };
}
export const soldCount = (state, siteId, name) => (state.sold[siteId] && state.sold[siteId][name]) || 0;
export const remaining = (state, siteId, entry) => Math.max(0, entry.max - soldCount(state, siteId, entry.name));

// 購入の可否判定。戻り値: { ok, reason?: 'money'|'soldout'|'cap'|'none' }
export function canBuy({ state, siteId, entry, balance, held }) {
  if (!entry) return { ok: false, reason: 'none' };
  if (remaining(state, siteId, entry) <= 0) return { ok: false, reason: 'soldout' };
  if (held >= BAG_CAP) return { ok: false, reason: 'cap' };
  if (balance < entry.price) return { ok: false, reason: 'money' };
  return { ok: true };
}
export function recordSale(state, siteId, name) {
  const s = (state.sold[siteId] = state.sold[siteId] || {});
  s[name] = (s[name] || 0) + 1;
  return state;
}
