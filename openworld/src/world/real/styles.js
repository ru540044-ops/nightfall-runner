// 本物の街の、壁の見た目の表（純データ）。形は写し取った物、窓の並びと色は、使いみち・高さ・広さから選ぶ
// 1 つの壁は板 1 枚で、窓・ベランダ・店の表は render/facade.js が描く
// [間口 m, 階の高さ m, 1 階の高さ m, 窓 [左, 右, 下, 上]（1 間口・1 階を 0..1 とする）, 窓の割り [横, たて], くぼみ m, 壁の写真, 種類（0 ふつう・1 ベランダ・2 帯の窓・3 全面ガラス・4 たての柱・5 レンガと石の縁・6 アーチ）, 窓の無い割合]
export const STYLES = {
  house: [3.4, 2.8, 2.9, [0.28, 0.76, 0.3, 0.78], [2, 1], 0.08, 'siding', 0, 0.34], mansion: [5.4, 2.95, 3.4, [0.12, 0.88, 0.02, 0.76], [4, 1], 1.15, 'tile', 1, 0], ribbon: [3.2, 3.6, 4, [0, 1, 0.28, 0.82], [2, 1], 0.12, 'tile', 2, 0], zakkyo: [2.7, 3.3, 3.8, [0.1, 0.9, 0.26, 0.84], [2, 2], 0.12, 'tile', 0, 0.06],
  glass: [1.6, 4, 6, [0, 1, 0.2, 1], [1, 1], 0.05, 'metal', 3, 0], fins: [1.7, 3.8, 6, [0.2, 0.8, 0.14, 0.97], [1, 1], 0.32, 'paint', 4, 0], tenement: [2.1, 3.15, 4, [0.27, 0.73, 0.2, 0.82], [1, 2], 0.16, 'brick', 5, 0.02], brown: [2.3, 3.4, 3.2, [0.26, 0.74, 0.14, 0.86], [1, 2], 0.2, 'mikage', 5, 0],
  prewar: [2.5, 3.5, 5, [0.2, 0.8, 0.2, 0.84], [2, 2], 0.2, 'granite', 5, 0], hotel: [2.9, 3.1, 4.6, [0.22, 0.78, 0.26, 0.8], [2, 1], 0.14, 'paint', 0, 0], depot: [6, 5, 4.6, [0.3, 0.7, 0.55, 0.78], [4, 1], 0.06, 'metal', 0, 0.5], plain: [3.6, 3.1, 3.3, [0.38, 0.62, 0.36, 0.74], [1, 1], 0.08, 'concrete', 0, 0.42],
  store: [6.4, 4.6, 4.8, [0.05, 0.95, 0.34, 0.68], [5, 1], 0.1, 'granite', 0, 0.24], school: [3, 3.7, 3.7, [0.06, 0.94, 0.26, 0.86], [4, 2], 0.16, 'concrete', 0, 0], church: [3.6, 9, 3.5, [0.3, 0.7, 0.1, 0.82], [2, 6], 0.4, 'ishi', 6, 0.1], hall: [2.4, 5.2, 5.4, [0.04, 0.96, 0.03, 0.97], [1, 2], 0.2, 'metal', 0, 0],
};
export const STYLE_NAMES = Object.keys(STYLES), FACADE = 80, styleOf = (n) => FACADE + STYLE_NAMES.indexOf(n);
/** 1 階の種類: 0 壁と小さい窓・1 店・2 玄関ホール（大きいガラス）・3 家の玄関と車庫・4 シャッター */
export const DOOR = { wall: 0, shop: 1, lobby: 2, home: 3, shutter: 4 };

const pick = (a, k) => a[Math.min(a.length - 1, Math.floor(k * a.length))];
const JP = { house: [0xe9e4d8, 0xd9d2c2, 0xf2efe8, 0xc9bda8, 0xb8ab98, 0x9c8f80, 0x8a8f93, 0xd8c8b0, 0x6f665d, 0xe4dcd0], tile: [0xd8cfc0, 0xc2b19a, 0xb59a80, 0xe6e0d4, 0x9a8878, 0xcfc9be, 0xa99c8e, 0xe9e6de, 0x8f7a68, 0xbfb8ad], office: [0xc9cccd, 0xb4b9bc, 0xdcdcd8, 0x9ba2a6, 0xd0c8bb, 0xe6e6e2, 0x878d92], glass: [0x5f7480, 0x6d8088, 0x4d626e, 0x7b8a90, 0x53606a] };
const US = { brick: [0x8f4a36, 0x7a3b2c, 0xa35c44, 0x9c6a50, 0x6b352a, 0xb98a6a, 0xc7b49a, 0x8a5a48, 0xd2c4ae], brown: [0x6f4a3a, 0x7d5644, 0x5f4034, 0x8a6552, 0xa98c74], stone: [0xcdbfa6, 0xd8cdb8, 0xbfae92, 0xa89a86, 0xc8bda8, 0xb39a7e, 0xe0d8c8], pale: [0xc9c4b8, 0xe2ded4, 0xb3b0a8, 0xa87a62, 0xd8d2c6], glass: [0x506a78, 0x5f7c86, 0x3f5560, 0x6f858c, 0x46525c], dark: [0x2c2f33, 0x3a3632, 0x4a4640, 0x26292c] };
/** 建物 1 つの見た目。b = { use, h, near }, a = 広さ m², k = 乱数 3 つ → { s 種類, c 色, side 横の壁の種類, door 1 階, roof 屋根の色, tilt 三角屋根か } */
export function look(us, b, a, k) {
  const { use, h } = b, [p, q, r] = k, o = { s: 'plain', c: 0xc8c4bc, side: '', door: DOOR.wall, roof: pick(us ? [0x3a3a3a, 0x56534e, 0x6d6a64, 0x8f8c85] : [0x8d9088, 0x7a8a7e, 0x9a9a94, 0x6f7a80, 0xa7a59c], r), tilt: false };
  if (us) {
    if (use === 10) Object.assign(o, { s: 'church', c: pick(US.stone, p) }); else if (use === 11) Object.assign(o, { s: 'plain', c: pick(US.pale, p) }); else if (use === 8) Object.assign(o, { s: h > 14 ? 'tenement' : 'depot', c: pick(US.brick, p), door: DOOR.shutter }); else if (use === 9) Object.assign(o, { s: 'hall', c: pick(US.stone, p), door: DOOR.lobby });
    else if (h > 110) { const s = p < 0.42 ? 'glass' : p < 0.66 ? 'fins' : 'prewar'; Object.assign(o, { s, c: pick(s === 'glass' ? US.glass : s === 'fins' ? (q < 0.5 ? US.dark : US.stone) : US.stone, q), door: DOOR.lobby }); }
    else if (h > 45) { const s = p < 0.24 ? 'glass' : p < 0.4 ? 'fins' : p < 0.56 ? 'ribbon' : p < 0.74 ? 'hotel' : 'prewar'; Object.assign(o, { s, c: pick(s === 'glass' ? US.glass : s === 'fins' ? US.dark : s === 'hotel' ? US.brick : s === 'ribbon' ? US.pale : US.stone, q), door: use === 5 ? DOOR.lobby : r < 0.6 ? DOOR.shop : DOOR.lobby }); }
    else if (h > 24) Object.assign(o, { s: p < 0.5 ? 'prewar' : p < 0.8 ? 'tenement' : 'hotel', c: pick(p < 0.3 ? US.stone : US.brick, q), side: p < 0.8 ? 'plain' : '', door: DOOR.shop });
    else if (use === 2) Object.assign(o, { s: 'store', c: pick(US.pale, p), door: DOOR.shop }); else if (use === 4 || (h < 13.5 && a < 130)) Object.assign(o, { s: 'brown', c: pick(q < 0.6 ? US.brown : US.brick, p), side: 'plain', door: DOOR.home }); else if (use === 7) Object.assign(o, { s: 'prewar', c: pick(US.stone, p), door: DOOR.lobby });
    else Object.assign(o, { s: 'tenement', c: pick(US.brick, p), side: 'plain', door: b.near && q < 0.62 ? DOOR.shop : DOOR.home }); if (o.side && a > 380) o.side = ''; if (o.side === 'plain' && o.s !== 'prewar') o.sc = o.c; return o;
  }
  if (use === 10) Object.assign(o, { s: 'house', c: 0xe8e0d0, tilt: true, roof: 0x4a5250 }); else if (use === 11) Object.assign(o, { s: 'plain', c: pick(JP.house, p) }); else if (use === 8 && h > 10 && a > 1800) Object.assign(o, { s: p < 0.55 ? 'ribbon' : 'hall', c: pick(JP.office, q), door: DOOR.lobby }); /* 大きな駅・物流の建物 */ else if (use === 8) Object.assign(o, { s: 'depot', c: pick(JP.office, p), door: DOOR.shutter }); else if (use === 9) Object.assign(o, { s: 'hall', c: 0xb8bcbe, door: DOOR.lobby }); else if (use === 7) Object.assign(o, { s: h > 40 ? 'ribbon' : 'school', c: pick(JP.house, p * 0.6), door: DOOR.wall });
  else if (use === 4 || (h < 9.5 && a < 150 && use !== 2)) Object.assign(o, { s: 'house', c: pick(JP.house, p), door: DOOR.home, tilt: h < 10.5 && a < 170, roof: pick([0x3a3d42, 0x4a4038, 0x5a4a40, 0x2f3438, 0x6a4a3c, 0x50565c, 0x7c7468], r) });
  else if (h > 75) { const s = use === 5 ? 'mansion' : p < 0.62 ? 'glass' : p < 0.85 ? 'fins' : 'ribbon'; Object.assign(o, { s, c: pick(s === 'mansion' ? JP.tile : s === 'glass' ? JP.glass : JP.office, q), door: DOOR.lobby }); }
  else if (use === 5) Object.assign(o, { s: h > 8 ? 'mansion' : 'house', c: pick(JP.tile, p), side: h > 8 && a < 900 ? 'plain' : '', door: DOOR.wall }); else if (use === 3) Object.assign(o, { s: 'hotel', c: pick(JP.tile, p), door: DOOR.lobby });
  else if (use === 2) Object.assign(o, { s: h > 14 && a > 700 ? 'store' : 'zakkyo', c: pick(JP.office, p), door: DOOR.shop }); else if (use === 6) Object.assign(o, { s: h > 18 && q < 0.5 ? 'mansion' : 'zakkyo', c: pick(JP.tile, p), side: a < 260 ? 'plain' : '', door: DOOR.shop });
  else Object.assign(o, { s: h > 34 ? (p < 0.4 ? 'ribbon' : p < 0.7 ? 'glass' : 'fins') : p < 0.5 ? 'zakkyo' : p < 0.82 ? 'ribbon' : 'hotel', c: pick(h > 34 && p >= 0.4 && p < 0.7 ? JP.glass : JP.office, q), side: a < 300 ? 'plain' : '', door: b.near && r < 0.66 ? DOOR.shop : DOOR.lobby });
  if (o.side) o.sc = o.c; return o;
}
