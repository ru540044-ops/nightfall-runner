// 日本の質感の一覧（純データ）。番号 = 写真の重なり順（assets/japan/surfaces.json と同じ順）。
//   size: 1 枚の実寸 [横, たて] m ／ rough: 粗さ ／ bump: 凹凸の深さ m ／ grain: 木目（横向きの板の絵。細い柱では板 1 枚の中に収める）／ low: 質感を使わない時の材質
export const LAYERS = {
  ishi: { size: [3.8, 3.8], rough: 0.93, bump: 0.075, low: 'stone' },        // 石垣
  kawara: { size: [5.6, 3.7], rough: 0.5, bump: 0.07, low: 'plain' },         // 瓦（いぶし銀）
  kaya: { size: [3, 2.6], rough: 1, bump: 0.05, low: 'plain' },               // かやぶき
  shikkui: { size: [4, 4], rough: 0.88, bump: 0.003, low: 'plain' },          // 漆喰・塗った木
  ita: { size: [2.6, 2.4], rough: 0.78, bump: 0.02, grain: 8, low: 'plain' }, // 板
  mikage: { size: [2.6, 2.6], rough: 0.9, bump: 0.018, low: 'stone' },        // 古い石
  ishidatami: { size: [3.4, 3.4], rough: 0.88, bump: 0.03, low: 'stone' },    // 石だたみ
  kusa: { size: [4.6, 4.6], rough: 1, bump: 0.05, low: 'concrete' },          // 草地・こけ
  jari: { size: [2.6, 2.6], rough: 0.96, bump: 0.03, low: 'concrete' },       // 砂利
  kawa: { size: [1.6, 1.6], rough: 1, bump: 0.05, low: 'plain' },             // 木の皮
};
// 絵を使わない質感: gloss 塗った金属・つやのある物／glow その色で光る／flat つや消し
export const LAYER_NAMES = Object.keys(LAYERS), PLAIN = { gloss: 13, glow: 14, flat: 15 };
export const layerOf = (name) => PLAIN[name] || LAYER_NAMES.indexOf(name);
export const isPhoto = (m) => m in LAYERS || m === 'gloss';
/** 質感を使わない時の材質 */
export const lowMat = (m) => (LAYERS[m] ? LAYERS[m].low : m === 'gloss' ? 'plain' : m);
