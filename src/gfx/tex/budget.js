import { KINDS } from './facade-sets.js';

// テクスチャの GPU メモリ見積もり（MB）。RGBA8 + ミップマップ(×4/3)。facade は 色+発光(+法線は 512 以上のみ)、地面は 1 枚
export function textureMB(tier) {
  const px = tier.tex * tier.tex * 4 * (4 / 3), kinds = Object.keys(KINDS).length;
  const facade = kinds * (2 + (tier.tex >= 512 ? 1 : 0));
  return (facade + 1) * px / (1024 * 1024);
}
export const TEXTURE_BUDGET_MB = { mid: 8, high: 24 };
