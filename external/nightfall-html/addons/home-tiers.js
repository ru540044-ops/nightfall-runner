// 家の段階の表（純ロジック。ほかのどのファイルにも依存しない）。値段の順に並べる。
// 小・中・大は「育てる家」。タワマン・地下シェルター・セキュリティーハウスは豪華な家（部屋の効果・犬・エレベーターつき）。
export const WALL_T = 0.3;                 // 壁の厚み
export const BAY_W = 5;                    // ガレージ 1 台ぶんの幅
export const GH = 4.4;                     // ガレージの天井の高さ（大型トラックが入る）
export const BASIC = ['s', 'm', 'l'];
// どの家も「空中の邸宅」: 街（道路 y=-18）の上 ELEV m に浮かぶ台の上に建てる。街の建物は近づくと読み込まれるので、地面に建てると、あとから現れたビルと重なるため
export const ELEV = 62;
export const elevOf = (id) => (TIERS.find((t) => t.id === id) || {}).elev || 0;
// w×d = 本体の広さ（m）。floors = 階数・fh = 1 階の高さ。bays = 乗り物の台数（cols 列ずつ並べる）。gd = ガレージの奥行。pad = 塀のための余白。yard = 西側の庭の幅。
export const TIERS = [
  { id: 's', name: '自宅（小）', price: 0, w: 14, d: 11, h: 3.4, bays: 1, storage: 20, gd: 9, pad: 3, elev: ELEV },
  { id: 'm', name: '自宅（中）', price: 3000, w: 20, d: 14, h: 3.6, bays: 2, storage: 40, gd: 10, pad: 3, elev: ELEV },
  { id: 'l', name: '自宅（大）', price: 12000, w: 28, d: 18, h: 3.8, bays: 4, storage: 80, gd: 12, pad: 3, yard: 12, elev: ELEV },
  { id: 'tower', name: 'タワマン（6 階・空中）', price: 2000000, w: 22, d: 16, h: 4, fh: 4, floors: 6, bays: 4, cols: 4, storage: 200, gd: 14, pad: 1, yard: 12, lux: true, elev: ELEV },
  { id: 'shelter', name: 'シェルター（土をかぶった装甲ドーム・空中）', price: 50000000, w: 44, d: 26, h: 4.2, fh: 4.2, floors: 1, bays: 4, cols: 4, storage: 300, gd: 20, pad: 1, yard: 12, lux: true, elev: ELEV },
  { id: 'secure', name: 'セキュリティーハウス（2 階・塀つき・空中）', price: 3000000000, w: 40, d: 28, h: 4, fh: 4, floors: 2, bays: 8, cols: 4, storage: 500, gd: 20, pad: 5, yard: 12, lux: true, elev: ELEV },
];
export const tierOf = (id) => TIERS.find((t) => t.id === id) || TIERS[0];
export const nextTier = (id) => TIERS[TIERS.findIndex((t) => t.id === tierOf(id).id) + 1] || null;
export const colsOf = (t) => t.cols || t.bays;
export const rowsOf = (t) => Math.ceil(t.bays / colsOf(t));
export const garageW = (t) => colsOf(t) * BAY_W + 2 * WALL_T;
