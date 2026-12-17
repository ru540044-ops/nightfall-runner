// 写真ベースの質感（Poly Haven, CC0。出典は docs/THIRD_PARTY.md、取得は scripts/fetch-polyhaven.py）。純データ
// tile: 1 リピートが覆うメートル数。d=色 / n=法線(OpenGL) / a=AO(R)・粗さ(G)・金属(B)
export const PHOTO_DIR = 'tex/';
export const PHOTO_SKY = { file: `${PHOTO_DIR}sky-sunset.webp` };
export const PHOTO_SETS = {
  ground:   { tile: 6 },   // 砂利まじりのアスファルト（路地）
  concrete: { tile: 5 },   // 屋上のコンクリート
  panel:    { tile: 4 },   // 打ちっぱなしの壁
  brick:    { tile: 2.4 }, // レンガ
  plaster:  { tile: 3.5 }, // 剥がれた漆喰（店舗の基壇）
  rust:     { tile: 2 },   // 錆びた金属（P3 の小物用）
  planks:   { tile: 1.6 }, // 木板（P3 の橋用）
  tin:      { tile: 2 },   // トタン（P3 のシート用）
};
// 壁の種類 → [重ねる質感, 強さ(0..1)]。窓や縁取りは元の手続き生成のまま、表面の汚れ・粒だけを重ねる
export const FACADE_DETAIL = { block: ['panel', 0.85], curtain: ['concrete', 0.35], brick: ['brick', 0.55], shop: ['plaster', 0.7] };
export const photoFile = (name, kind = 'd') => `${PHOTO_DIR}${name}_${kind}.webp`;
