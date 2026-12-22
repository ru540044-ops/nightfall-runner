// 通貨 yen（純ロジック）。ネジとは別。敵を倒す・日替わり目標・店に売る、で増え、家などを買うのに使う。
// 保存は localStorage `nr-yen`。壊れた値・負の値・巨大な値は丸める。
export const YEN_KEY = 'nr-yen';
export const MAX = 99999999999;   // 30 億円のセキュリティーハウスを買えるように、999,999,999 から上げた
export const DEATH_LOSS = 0.1;   // 死ぬと持っている yen のこの割合を失う

const BIG = ['giant', 'king', 'armored', 'bloater'];
const BOSS = ['boss', 'lynel'];
export const isBoss = (type) => BOSS.includes(String(type || '')) || String(type || '').startsWith('adm_'), isBig = (type) => BIG.includes(String(type || ''));
// 倒した敵 1 体の yen。ゲームが決めている経験値（exp）の 1/4（最低 2）。大型は 30 以上、ボス・ライネル・管理者ボスは 300
export function killYen(type, exp) {
  const t = String(type || '');
  if (isBoss(t)) return 300;
  const base = Number.isFinite(exp) && exp > 0 ? Math.max(2, Math.round(exp / 4)) : 4;
  return BIG.includes(t) ? Math.max(30, base) : base;
}
// 品物（家の買い増しは home-plan 側の値段を使う）
export const CATALOG = [
  { id: 'screws', name: 'ネジ 1000 個', price: 500, give: { scrap: 1000 } },
  { id: 'bandage', name: '包帯 5 個', price: 300, give: { bandages: 5 } },
  { id: 'rope', name: '縄 5 本', price: 250, give: { rope: 5 } },
];
export const clampYen = (n) => (Number.isFinite(n) ? Math.min(MAX, Math.max(0, Math.floor(n))) : 0);

export function createYen(storage) {
  let bal = 0, on = () => {};
  try { bal = clampYen(Number(JSON.parse(storage.getItem(YEN_KEY)))); } catch { bal = 0; }
  const save = () => { try { storage.setItem(YEN_KEY, String(bal)); } catch { /* 保存できなくても遊べる */ } };
  const api = {
    get balance() { return bal; },
    onChange(f) { on = f; },
    add(n) { const v = Math.floor(Number(n)); if (!Number.isFinite(v) || v <= 0) return 0; const before = bal; bal = clampYen(bal + v); save(); on(bal, bal - before); return bal - before; },
    set(n) { bal = clampYen(Number(n)); save(); on(bal, 0); return bal; },
    canSpend: (n) => Number.isFinite(n) && n >= 0 && bal >= n,
    spend(n) { const v = Math.floor(Number(n)); if (!Number.isFinite(v) || v < 0 || bal < v) return false; bal -= v; save(); on(bal, -v); return true; },
    loseOnDeath() { const lost = Math.floor(bal * DEATH_LOSS); if (lost > 0) { bal -= lost; save(); on(bal, -lost); } return lost; },
  };
  return api;
}
export const fmt = (n) => '¥' + Math.floor(n).toLocaleString('en-US');
