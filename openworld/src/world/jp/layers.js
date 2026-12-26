// 街の質感の一覧（純データ）。先頭から順に、写真の重なり順（tools/make_surfaces.py の S と同じ順。足す時は両方の最後に足す）。
//   size: 1 枚の実寸 [横, たて] m ／ bump: 凹凸の強さ ／ rough: 粗さに掛ける数 ／ grain: 木目（横向きの板の絵。細い柱では板 1 枚の中に収める）
export const LAYERS = {
  ishi: { size: [3.8, 3.8], bump: 1.3 }, kawara: { size: [5.6, 3.7], bump: 1.2, rough: 0.75 }, kaya: { size: [3, 2.6], bump: 1 }, shikkui: { size: [4, 4], bump: 0.6 }, ita: { size: [2.6, 2.4], bump: 1, grain: 8 },
  mikage: { size: [2.6, 2.6], bump: 1 }, ishidatami: { size: [3.4, 3.4], bump: 1.1 }, kusa: { size: [4.6, 4.6], bump: 1.2 }, jari: { size: [2.6, 2.6], bump: 1.2 }, kawa: { size: [1.6, 1.6], bump: 1.2 },
  road: { size: [5, 5], bump: 1 }, roadold: { size: [6, 6], bump: 1 }, concrete: { size: [5, 5], bump: 0.7 }, stain: { size: [5, 5], bump: 0.7 }, paint: { size: [3.2, 3.2], bump: 0.6 }, pave: { size: [1.8, 1.8], bump: 1 }, paver: { size: [1.6, 1.6], bump: 1 },
  metal: { size: [1.6, 1.6], bump: 1, rough: 0.8, metal: 0.35 }, shutter: { size: [2, 2], bump: 1.2, rough: 0.8, metal: 0.3 }, brick: { size: [1.6, 1.6], bump: 1.2 }, brickold: { size: [2.4, 2.4], bump: 1.2 }, tile: { size: [2, 2], bump: 1, rough: 0.55 },
  granite: { size: [2.4, 2.4], bump: 0.8, rough: 0.5 }, shingle: { size: [4.2, 4.2], bump: 1 }, siding: { size: [2.4, 2.4], bump: 1, rough: 0.8 }, sand: { size: [9, 9], bump: 1 }, desert: { size: [14, 14], bump: 1 }, lawn: { size: [2.4, 2.4], bump: 1 },
  floor: { size: [1.8, 1.8], bump: 0.5, rough: 0.6 }, scrub: { size: [5, 5], bump: 1 },
  cloth: { size: [0.9, 0.9], bump: 0.7 }, wool: { size: [0.8, 0.8], bump: 1.1 }, tatami: { size: [1.82, 1.82], bump: 0.8 }, oak: { size: [1.7, 1.7], bump: 0.4, rough: 0.7, grain: 1 }, marble: { size: [2.6, 2.6], bump: 0.4, rough: 0.35 },
  /* ビルの壁: いろいろなレンガを積んだ横の壁・石の板・細長いタイル・小さい四角のタイル */ party: { size: [2.1, 2.1], bump: 1.2 }, ashlar: { size: [4.4, 4.4], bump: 0.9, rough: 0.8 }, longtile: { size: [2.2, 2.2], bump: 0.9, rough: 0.5 }, mosaic: { size: [2, 2], bump: 0.8, rough: 0.5 },
};
export const LAYER_NAMES = Object.keys(LAYERS);
// 絵を使わない質感: gloss 塗った金属・つやのある物／glow いつもその色で光る／flat つや消し／window 部屋の見える窓／lamp 夜だけ光る灯り／neon 夜に強く光る看板／water 水面／shop 店の中が見える窓（棚・喫茶）／boutique・clothes 高級店・服の店の中が見える窓
export const PLAIN = { gloss: 60, glow: 61, flat: 62, window: 63, lamp: 64, neon: 65, water: 66, chrome: 67, shop: 68, boutique: 69, clothes: 70, /* 屋上の床（render/roof-map.js） */ roof: 72 };
export const layerOf = (name) => PLAIN[name] ?? LAYER_NAMES.indexOf(name);
const OLD = new Set(LAYER_NAMES.slice(0, 10));
/** 日本の細かい形（shapes.js）が受け持つ材質か */
export const isPhoto = (m) => OLD.has(m) || m === 'gloss';
export const FLOOD = 128;   // 夜のライトアップで照らす印（質感の番号に足す）
