// 管理者の服装の表（描画に依存しない）。階級が上がるほど部品が増える。Creator だけ、金と黒の長いコートと光る目・背中の大きな光輪。
// 管理サイトの見本（backend/admin/public/js/outfit-preview.js）と同じ表を置き、単体テストで一致を確かめる。
export const OUTFIT_TIERS = ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator'];
export const PART_LABEL = { ring: '足元の光の輪', shoulders: '肩当て', cape: 'マント', halo: '頭の光輪', wings: '光の羽根', ring2: '足元の大きな輪', crown: '冠', orbs: '周りを回る光の玉', coat: '金と黒の長いコート', eyes: '光る目', bigHalo: '背中の大きな光輪' };
// 階級ごとに増える部品（上の階級は下の部品をすべて着る。coat を着る人は cape を外す）
export const STEP = { petit: ['ring'], normal: ['shoulders'], full: ['cape'], head: ['halo'], admin: ['wings'], super: ['ring2'], grand: ['crown'], over: ['orbs'], creator: ['coat', 'eyes', 'bigHalo'] };
export const TRIM = 0xffe45e, COAT = 0x0b0b10;
export function partsOf(tier) {
  const n = OUTFIT_TIERS.indexOf(tier) + 1; if (n <= 0) return [];
  const all = OUTFIT_TIERS.slice(0, n).flatMap((t) => STEP[t]);
  return all.includes('coat') ? all.filter((p) => p !== 'cape') : all;
}
// 近くに人が多いときは、飾りを減らす（軽さのため）
export const LITE_PARTS = ['ring', 'shoulders', 'cape', 'coat', 'eyes'];
export const partsFor = (tier, crowded) => { const all = partsOf(tier); return crowded ? all.filter((p) => LITE_PARTS.includes(p)) : all; };
export const CROWD = 8;
