// 豪華な家の間取り（純ロジック）。部屋の並びだけを決める。壁・家具は lux-gen / lux-furnish が作る。
// strip = 横に部屋を並べた 1 列（inner: 廊下に向く側 's' 南 / 'n' 北、items: [種類, 幅, {open}]）。open = 壁なしで廊下とつながる広間。
// area = 壁のない家具だけの広場。lift = エレベーターの乗り場（本体の中心からの相対座標）。
// 部屋の種類: bedroom sauna bath changing power food hall lounge
import { tierOf } from './home-tiers.js';

const strip = (z0, z1, inner, items) => ({ z0, z1, inner, items });
const bedrooms = (n, w) => Array.from({ length: n }, () => ['bedroom', w]);

export function layoutOf(id) {
  const t = tierOf(id), zb = -t.d / 2, zf = t.d / 2;
  if (id === 'tower') {
    // 1 階: 北に 更衣室・大浴場・サウナ・発電所、南に 食料庫・ロビー（玄関の広間）・ラウンジ。2〜6 階: 北に寝室 2、南は広いリビング
    const ground = { strips: [
      strip(zb, -1.5, 's', [['changing', 3], ['bath', 8], ['sauna', 5], ['power', 6]]),
      strip(1.5, zf, 'n', [['food', 5], ['hall', 12, { open: true }], ['lounge', 5]]),
    ], areas: [] };
    const upper = { strips: [strip(zb, -1.5, 's', bedrooms(2, 11))], areas: [{ kind: 'lounge', x0: -t.w / 2, x1: t.w / 2, z0: 1.5, z1: zf, inner: 'n' }] };
    return { floors: [ground, upper, upper, upper, upper, upper], lift: { x: 8, z: 0 } };
  }
  if (id === 'shelter') {
    // 1 階だけ。北に寝室 8、南に 寝室 2・食料庫・玄関の広間・サウナ・大浴場・更衣室・発電所
    return { floors: [{ strips: [
      strip(zb, -1.5, 's', bedrooms(8, 5.5)),
      strip(1.5, zf, 'n', [['bedroom', 6.3], ['bedroom', 6.3], ['food', 6.4], ['hall', 6, { open: true }], ['sauna', 4.5], ['bath', 6], ['changing', 4], ['power', 4.5]]),
    ], areas: [] }], lift: null };
  }
  if (id === 'secure') {
    // 1 階: 北に寝室 5、南に 食料庫・サウナ・玄関の広間・大浴場・更衣室・発電所。2 階: 北に寝室 5、南は広いリビング
    const ground = { strips: [
      strip(zb, -1.5, 's', bedrooms(5, 8)),
      strip(1.5, zf, 'n', [['food', 7.5], ['sauna', 7.5], ['hall', 10, { open: true }], ['bath', 6], ['changing', 4.5], ['power', 4.5]]),
    ], areas: [] };
    const upper = { strips: [strip(zb, -1.5, 's', bedrooms(5, 8))], areas: [{ kind: 'lounge', x0: -t.w / 2, x1: t.w / 2, z0: 1.5, z1: zf, inner: 'n' }] };
    return { floors: [ground, upper], lift: { x: 14, z: 0 } };
  }
  return { floors: [], lift: null };
}

// 部屋の一覧（壁のある部屋 + 広場）。floor は 0 始まり。x0 x1 z0 z1 は本体の中心からの相対座標
export function roomsOf(id) {
  const t = tierOf(id), out = []; const L = layoutOf(id);
  L.floors.forEach((f, floor) => {
    for (const s of f.strips) { let x = -t.w / 2; for (const [kind, w, o] of s.items) { out.push({ kind, floor, x0: x, x1: x + w, z0: s.z0, z1: s.z1, inner: s.inner, open: !!(o && o.open) }); x += w; } }
    for (const a of f.areas) out.push({ ...a, floor, open: true });
  });
  return out;
}
export const bedroomCount = (id) => roomsOf(id).filter((r) => r.kind === 'bedroom').length;
