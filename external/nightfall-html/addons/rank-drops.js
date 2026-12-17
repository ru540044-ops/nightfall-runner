// ランク（プレイヤー Lv）制のドロップ。段階 1〜7 = 弱い/ちょい弱い/ちょい普通/普通/ちょい強い/強い/最強（純ロジック）
let rankFn = () => 1;
export const setRank = (fn) => { rankFn = fn; };
export const rank = () => Math.max(1, rankFn() | 0);

// 落下率: [元の率, 新しい率]。倍率で元の表に掛ける（大型・王のまとめ落としは別扱いで維持）
export const CHANCE_MAP = { walker: 0.15 / 0.55, runner: 0.2 / 0.6, bloater: 0.5, ripper: 0.5 };
export const chance = (lootClass, base) => base * (CHANCE_MAP[lootClass] ?? 0.4);
export const MAT = 0.3;          // 素材の落下率（元 65%）
export const BANDAGE = 0.08;     // 包帯（元 14%）

// 通常ドロップで出せる段階の上限（Lv1〜2 → 2、Lv3〜4 → 3、Lv5 以上 → 4）
export const capTier = (r) => (r >= 5 ? 4 : r >= 3 ? 3 : 2);

// 「ちょい強い」5 / 「強い」6 は Lv5 から 0.1%、Lv が 1 上がるごとに +0.1%（上限 2%）。
// 「最強」7 は Lv1 では出ず、Lv10 から 0.05%、1 上がるごとに +0.05%（上限 1%）
export function extraChance(tier, r) {
  if (tier === 5 || tier === 6) return r >= 5 ? Math.min(0.02, 0.001 * (r - 4)) : 0;
  if (tier === 7) return r >= 10 ? Math.min(0.01, 0.0005 * (r - 9)) : 0;
  return 0;
}

// 元の表（{段階: 確率}）から段階を 1 つ選ぶ。上限を超える段階は上限へ丸め、希少な段階は extraChance で別に抽選する
export function pick(tiers, r = rank(), rand = Math.random) {
  const x = rand();
  const p7 = extraChance(7, r), p6 = extraChance(6, r), p5 = extraChance(5, r);
  if (x < p7) return 7;
  if (x < p7 + p6) return 6;
  if (x < p7 + p6 + p5) return 5;
  const cap = capTier(r);
  let t = rand(), last = 1;
  for (const [k, v] of Object.entries(tiers)) {
    const tier = Math.min(+k, cap);
    last = tier;
    if ((t -= v) < 0) return tier;
  }
  return last;
}

// 宝箱など別経路で決まった段階にも同じ制限をかける（希少段階は extraChance の 20 倍まで許す）
export function gate(tier, r = rank(), rand = Math.random) {
  const cap = capTier(r);
  if (tier <= cap) return tier;
  const p = extraChance(tier, r);
  return p > 0 && rand() < p * 20 ? tier : cap;
}
