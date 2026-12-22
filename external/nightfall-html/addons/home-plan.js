// 自宅の設計（純ロジック。DOM・three に触らない）。座標は「家の中心が原点、ドアは +z 側、ガレージは +x 側（東）」の相対座標。
// 世界へ置くときは (ox, oz) を足すだけ（回転なし。箱だけなので当たり判定は軸に沿った箱で足りる）。
import { WALL_T, BAY_W, tierOf, garageW, colsOf, rowsOf } from './home-tiers.js';
import { luxPlan } from './lux-gen.js';
import { basicPlan } from './basic-plan.js';

// 家と庭ぜんぶの外枠（ローカル座標）。安全地帯・置き場所の判定に使う
export function plot(id, margin = 0) {
  const t = tierOf(id);
  const m = margin + (t.pad || 0);   // 塀・庭のぶんだけ広く取る
  return { x0: -t.w / 2 - m - (t.yard || 0), x1: t.w / 2 + garageW(t) + m, z0: -t.d / 2 - m, z1: t.d / 2 + m };
}
export function inside(id, home, x, z, margin = 1.5) {
  const p = plot(id, margin); const lx = x - home.x, lz = z - home.z;
  return lx >= p.x0 && lx <= p.x1 && lz >= p.z0 && lz <= p.z1;
}
// 乗り物を置く場所（ガレージの 1 台ぶんずつ。ローカル座標）。yaw はドアのほうを向く
export function bays(id) {
  const t = tierOf(id), cols = colsOf(t), rows = rowsOf(t);
  return Array.from({ length: t.bays }, (_, i) => ({ x: t.w / 2 + WALL_T + ((i % cols) + 0.5) * BAY_W, z: t.d / 2 - t.gd / 2 - 0.2 + (Math.floor(i / cols) - (rows - 1) / 2) * 7, yaw: 0 }));
}
export const terminal = (id) => { const t = tierOf(id); return { x: t.w / 2 + 0.9, z: t.d / 2 - t.gd + 1.2 }; };   // 端末の前に立つ位置
export const doorFront = (id) => ({ x: 0, z: tierOf(id).d / 2 + 2.6 });                                            // 「帰る」で着く位置（ドアの前）

// 描画と当たり判定に渡す一式: { boxes, items, tags }。箱: [x, 中心の高さ y, z, 幅, 高さ, 奥行, 材質, 固体か]（材質は home-mats の表、solid = 当たり判定だけ）
export const planOf = (id) => (tierOf(id).lux ? luxPlan(id) : basicPlan(tierOf(id).id));
export const boxesOf = (id) => planOf(id).boxes;

// 街の地面（道路）の上面の高さ。ビルの屋上は y=0、道は y=-18 にある
export const GROUND_Y = -18;
// 家の置き場所（スタート地点の少し北の空中。見上げると見える）。どの段階でも同じ
export const ESTATE = { x: -10, z: -70 };
