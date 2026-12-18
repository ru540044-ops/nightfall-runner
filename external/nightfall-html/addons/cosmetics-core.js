// 見た目の交換（強さは変えない）。カタログ・買う・装備するの計算だけ。決済は付けない（premium は「準備中」表示のみ）。
export const SLOTS = { tint: '武器の色合い' };
export const CATALOG = [
  { id: 'tint-none', slot: 'tint', name: '標準', price: 0, rgb: null },
  { id: 'tint-dawn', slot: 'tint', name: '夜明けの金', price: 100, rgb: [1.25, 1.05, 0.6] },
  { id: 'tint-deep', slot: 'tint', name: '深海の青', price: 100, rgb: [0.55, 0.9, 1.3] },
  { id: 'tint-blood', slot: 'tint', name: '血の紅', price: 150, rgb: [1.35, 0.5, 0.5] },
  { id: 'tint-volt', slot: 'tint', name: '紫電', price: 150, rgb: [1.0, 0.6, 1.4] },
  { id: 'tint-ghost', slot: 'tint', name: '幽霊白', price: 250, rgb: [1.3, 1.3, 1.35] },
  { id: 'tint-premium-1', slot: 'tint', name: '創設者の黒金', price: null, premium: true, rgb: [0.5, 0.45, 0.3] },   // 実際の課金は未対応（準備中）
];
export const item = (id) => CATALOG.find((c) => c.id === id) || null;
export const emptyCos = () => ({ owned: ['tint-none'], eq: { tint: 'tint-none' } });
export function sanitizeCos(c) {
  const out = emptyCos(); if (!c || typeof c !== 'object') return out;
  if (Array.isArray(c.owned)) for (const id of c.owned) if (item(id) && !out.owned.includes(id) && !item(id).premium) out.owned.push(id);
  for (const slot of Object.keys(SLOTS)) { const id = c.eq && c.eq[slot]; if (id && item(id) && item(id).slot === slot && out.owned.includes(id)) out.eq[slot] = id; }
  return out;
}
// 買う: ポイントで払える（premium は買えない）。結果 { ok, why, points }
export function buy(cos, points, id) {
  const it = item(id); if (!it) return { ok: false, why: 'unknown', points };
  if (it.premium) return { ok: false, why: 'premium', points };
  if (cos.owned.includes(id)) return { ok: false, why: 'owned', points };
  if (points < it.price) return { ok: false, why: 'poor', points };
  cos.owned.push(id); return { ok: true, why: 'ok', points: points - it.price };
}
export function equip(cos, id) { const it = item(id); if (!it || !cos.owned.includes(id)) return false; cos.eq[it.slot] = id; return true; }
// 色合いを材質に掛ける。元の色は覚えておき、標準に戻せる。光る材質（emissive の強いもの）は触らない
export function applyTint(mats, rgb, memo) {
  let n = 0;
  for (const m of mats) {
    if (!m || !m.color) continue; if (m.emissiveIntensity > 0.6 && m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.4) continue;
    if (!memo.has(m)) memo.set(m, [m.color.r, m.color.g, m.color.b]);
    const o = memo.get(m); m.color.setRGB(o[0] * (rgb ? rgb[0] : 1), o[1] * (rgb ? rgb[1] : 1), o[2] * (rgb ? rgb[2] : 1)); n++;
  }
  return n;
}
