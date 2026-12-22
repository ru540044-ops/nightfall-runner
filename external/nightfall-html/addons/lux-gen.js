// 豪華な家の箱と家具の表をまとめる入口（純ロジック）。建物 = lux-shell、部屋 = lux-furnish / lux-areas、外まわり = lux-yard、並び = lux-layout。
// 箱: [x, 中心の高さ y, z, 幅, 高さ, 奥行, 材質, 固体か]。座標は home-plan と同じ（本体の中心が原点、ドアは +z、ガレージは +x）。材質 solid は当たり判定だけ（描かない）。
import { tierOf } from './home-tiers.js';
import { layoutOf, roomsOf, windowOf, zonesOf } from './lux-layout.js';
import { bag, roomFrame } from './lux-frame.js';
import { shell, STYLE } from './lux-shell.js';
import { furnishRoom } from './lux-furnish.js';
import { furnishZone } from './lux-areas.js';
import { curtains } from './lux-parts.js';
import { deck, garden, garage, dress } from './lux-yard.js';

export const liftPos = (id) => layoutOf(id).lift;
export const floorY = (id, f) => f * tierOf(id).fh;   // f 階の床の高さ（ローカル）
const cache = {};
/** 家 id の { boxes, items, tags }（tags = その箱を描く階。null はいつも）。同じ家は作り直さない */
export function luxPlan(id) {
  if (cache[id]) return cache[id];
  const t = tierOf(id), B = bag(), S = STYLE[id], T = S.t / 2, W = t.w / 2, H = t.fh - 0.3; shell(B, t); let beds = 0;
  roomsOf(id).forEach((r, i) => {
    B.floor = r.floor; const y = r.floor * t.fh + 0.024, at = (o) => { const F = roomFrame(B, { ...r, ...o }, y, i), flip = r.inner !== 's', x0 = o ? o.x0 : r.x0, x1 = o ? o.x1 : r.x1, wl = x0 <= -W + 1e-6 ? T : 0.1, wr = x1 >= W - 1e-6 ? T : 0.1; F.l = flip ? wr : wl; F.r = flip ? wl : wr; F.far = T; F.inset = T; return F; };
    if (r.kind === 'lounge' && r.open) { const C = at(); curtains(C.at(0, 0, T), windowOf(id, r).w, 3.3, 'curtain', 1.1); let x = -W; zonesOf(id, r.floor).forEach(([kind, w], n) => { const F = at({ x0: x, x1: x + w }), side = x <= -W + 1e-6 ? 1 : x + w >= W - 1e-6 ? -1 : 0; furnishZone(kind, F, H, r.floor + n, side); x += w; }); return; }
    furnishRoom(r.kind, at(), H, windowOf(id, r), r.kind === 'bedroom' ? beds++ : i);
  });
  B.floor = null; garage(B, t); garden(B, t); dress(B, t); if (t.elev) deck(B, t);
  return (cache[id] = { boxes: B.boxes, items: B.items, tags: B.tags });
}
export const luxBoxes = (id) => luxPlan(id).boxes;
export const luxItems = (id) => luxPlan(id).items;
